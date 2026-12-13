import "server-only";

/**
 * Reusable CoinGecko API client.
 * - API key stays on the server (env var COINGECKO_API_KEY).
 * - In-memory TTL cache with request de-duplication.
 * - Retries with backoff on 429 / 5xx, respects Retry-After.
 * - Simple client-side throttle so we stay under the plan's rate limit.
 */

export class CoinGeckoError extends Error {
  status: number;
  code: "missing_key" | "not_found" | "rate_limited" | "unauthorized" | "bad_request" | "upstream" | "network";
  constructor(message: string, status: number, code: CoinGeckoError["code"]) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type CacheEntry = { expires: number; value: unknown };
const g = globalThis as unknown as {
  __cgCache?: Map<string, CacheEntry>;
  __cgInflight?: Map<string, Promise<unknown>>;
  __cgTimes?: number[];
  __cgStats?: { calls: number; cacheHits: number };
};
const cache = (g.__cgCache ??= new Map());
const inflight = (g.__cgInflight ??= new Map());
const callTimes = (g.__cgTimes ??= []);
export const cgStats = (g.__cgStats ??= { calls: 0, cacheHits: 0 });

const MAX_CACHE_ENTRIES = 2000;
const RPM_LIMIT = Number(process.env.COINGECKO_RPM_LIMIT || 400); // stay under the 500 RPM Analyst limit

function baseUrl() {
  return process.env.COINGECKO_API_TIER === "demo"
    ? "https://api.coingecko.com/api/v3"
    : "https://pro-api.coingecko.com/api/v3";
}

export function hasApiKey() {
  return Boolean(process.env.COINGECKO_API_KEY && process.env.COINGECKO_API_KEY !== "your_coingecko_api_key");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function throttle() {
  const now = Date.now();
  while (callTimes.length && now - callTimes[0] > 60_000) callTimes.shift();
  if (callTimes.length >= RPM_LIMIT) {
    const wait = 60_000 - (now - callTimes[0]) + 50;
    await sleep(wait);
  }
  callTimes.push(Date.now());
}

export type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query) {
  const url = new URL(baseUrl() + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === "") continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

/**
 * GET a CoinGecko endpoint. `ttl` is cache lifetime in seconds (0 disables caching).
 */
export async function cgGet<T = unknown>(path: string, query?: Query, ttl = 60): Promise<T> {
  if (!hasApiKey()) {
    throw new CoinGeckoError(
      "CoinGecko API key is missing. Add COINGECKO_API_KEY to .env.local and restart the server.",
      500,
      "missing_key",
    );
  }
  const url = buildUrl(path, query);
  const now = Date.now();
  const hit = cache.get(url);
  if (ttl > 0 && hit && hit.expires > now) {
    cgStats.cacheHits++;
    return hit.value as T;
  }
  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;

  const p = (async () => {
    let attempt = 0;
    // up to 3 attempts
    for (;;) {
      attempt++;
      await throttle();
      cgStats.calls++;
      let res: Response;
      try {
        const keyHeader = process.env.COINGECKO_API_TIER === "demo" ? "x-cg-demo-api-key" : "x-cg-pro-api-key";
        res = await fetch(url, {
          headers: { accept: "application/json", [keyHeader]: process.env.COINGECKO_API_KEY as string },
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        });
      } catch (e) {
        if (attempt < 3) {
          await sleep(400 * attempt);
          continue;
        }
        throw new CoinGeckoError(`Could not reach CoinGecko (${(e as Error).message})`, 502, "network");
      }

      if (res.ok) {
        const json = (await res.json()) as T;
        if (ttl > 0) {
          if (cache.size > MAX_CACHE_ENTRIES) {
            const firstKey = cache.keys().next().value;
            if (firstKey) cache.delete(firstKey);
          }
          cache.set(url, { expires: Date.now() + ttl * 1000, value: json });
        }
        return json;
      }

      if ((res.status === 429 || res.status >= 500) && attempt < 3) {
        const ra = Number(res.headers.get("retry-after"));
        await sleep(Number.isFinite(ra) && ra > 0 ? Math.min(ra, 10) * 1000 : 800 * attempt);
        continue;
      }

      let detail = "";
      try {
        detail = (await res.text()).slice(0, 300);
      } catch {}
      if (res.status === 404) throw new CoinGeckoError("Not found on CoinGecko", 404, "not_found");
      if (res.status === 429) throw new CoinGeckoError("CoinGecko rate limit reached. Please try again in a minute.", 429, "rate_limited");
      if (res.status === 401 || res.status === 403)
        throw new CoinGeckoError(
          "CoinGecko rejected the API key or this endpoint is not included in the current plan.",
          res.status,
          "unauthorized",
        );
      if (res.status === 400 || res.status === 422) throw new CoinGeckoError(`CoinGecko rejected the request: ${detail}`, 400, "bad_request");
      throw new CoinGeckoError(`CoinGecko error ${res.status}: ${detail}`, 502, "upstream");
    }
  })();

  inflight.set(url, p);
  try {
    return await p;
  } finally {
    inflight.delete(url);
  }
}

/** Like cgGet but returns null on 404 / plan errors instead of throwing (for optional data). */
export async function cgTry<T = unknown>(path: string, query?: Query, ttl = 60): Promise<T | null> {
  try {
    return await cgGet<T>(path, query, ttl);
  } catch (e) {
    if (e instanceof CoinGeckoError && (e.code === "missing_key" || e.code === "rate_limited")) throw e;
    return null;
  }
}
