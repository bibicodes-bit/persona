import "server-only";
import { cgGet, cgTry } from "./client";

/**
 * Typed wrappers around the CoinGecko onchain (GeckoTerminal) endpoints PERSONA uses.
 * All responses are validated defensively: missing fields become null, never invented values.
 */

export const NETWORK = "solana";

export const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null);
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

// ---------- Types ----------
export type PoolInfo = {
  address: string;
  name: string | null;
  dex: string | null;
  createdAt: string | null;
  reserveUsd: number | null;
  volume24h: number | null;
  priceUsd: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  priceChange: { m5: number | null; h1: number | null; h6: number | null; h24: number | null };
  tx24h: { buys: number | null; sells: number | null; buyers: number | null; sellers: number | null };
  tx1h: { buys: number | null; sells: number | null; buyers: number | null; sellers: number | null };
  baseTokenAddress: string | null;
  quoteTokenAddress: string | null;
};

export type TokenData = {
  address: string;
  name: string | null;
  symbol: string | null;
  decimals: number | null;
  imageUrl: string | null;
  coingeckoId: string | null;
  priceUsd: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  totalReserveUsd: number | null;
  volume24h: number | null;
  normalizedSupply: number | null;
  lastTradeAt: string | null;
  launchpad: { graduationPct: number | null; completed: boolean | null; completedAt: string | null } | null;
  topPools: PoolInfo[];
};

export type TokenInfo = {
  description: string | null;
  categories: string[];
  gtCategoryIds: string[];
  gtScore: number | null;
  gtVerified: boolean | null;
  holdersCount: number | null;
  distribution: { top10: number | null; r11_20: number | null; r21_40: number | null; rest: number | null } | null;
  holdersUpdated: string | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  isHoneypot: boolean | "unknown" | null;
  developerAddress: string | null;
  developerHoldingPct: number | null;
  twitter: string | null;
  telegram: string | null;
  websites: string[];
};

export type Trade = {
  txHash: string;
  timestamp: string;
  kind: "buy" | "sell" | null;
  from: string | null; // tx_from_address
  fromToken: string;
  toToken: string;
  fromAmount: number | null;
  toAmount: number | null;
  priceFromUsd: number | null;
  priceToUsd: number | null;
  volumeUsd: number | null;
  poolAddress: string | null;
  poolDex: string | null;
};

export type WalletBalance = {
  address: string;
  name: string | null;
  symbol: string | null;
  tokenType: string | null;
  balance: number | null;
  priceUsd: number | null;
  valueUsd: number | null;
  change24h: number | null;
  reserveUsd: number | null;
  coingeckoId: string | null;
};

export type WalletBalances = { totalValueUsd: number | null; totalHoldings: number | null; balances: WalletBalance[] };

export type PnlTokenStat = {
  address: string;
  name: string | null;
  symbol: string | null;
  realizedPnlUsd: number | null;
  unrealizedPnlUsd: number | null;
  avgBuyPriceUsd: number | null;
  avgSellPriceUsd: number | null;
  buyCount: number;
  sellCount: number;
  totalBuyUsd: number | null;
  totalSellUsd: number | null;
};

export type WalletPnl = {
  totalRealizedUsd: number | null;
  totalUnrealizedUsd: number | null;
  totalTokens: number | null;
  tokens: PnlTokenStat[];
};

export type TopHolder = {
  rank: number | null;
  address: string;
  label: string | null;
  percentage: number | null;
  valueUsd: number | null;
};

// ---------- Parsers ----------
function parseTx(v: unknown) {
  const o = obj(v);
  return { buys: num(o.buys), sells: num(o.sells), buyers: num(o.buyers), sellers: num(o.sellers) };
}

function relId(rel: unknown): string | null {
  const id = str(obj(obj(rel).data).id);
  if (!id) return null;
  return id.startsWith(`${NETWORK}_`) ? id.slice(NETWORK.length + 1) : id;
}

export function parsePool(raw: unknown): PoolInfo {
  const o = obj(raw);
  const a = obj(o.attributes);
  const r = obj(o.relationships);
  const pc = obj(a.price_change_percentage);
  const tx = obj(a.transactions);
  const vol = obj(a.volume_usd);
  return {
    address: str(a.address) ?? "",
    name: str(a.name),
    dex: relId(r.dex),
    createdAt: str(a.pool_created_at),
    reserveUsd: num(a.reserve_in_usd),
    volume24h: num(vol.h24),
    priceUsd: num(a.base_token_price_usd),
    fdvUsd: num(a.fdv_usd),
    marketCapUsd: num(a.market_cap_usd),
    priceChange: { m5: num(pc.m5), h1: num(pc.h1), h6: num(pc.h6), h24: num(pc.h24) },
    tx24h: parseTx(tx.h24),
    tx1h: parseTx(tx.h1),
    baseTokenAddress: relId(r.base_token),
    quoteTokenAddress: relId(r.quote_token),
  };
}

function parseTokenData(raw: unknown, included: unknown[]): TokenData {
  const o = obj(raw);
  const a = obj(o.attributes);
  const lp = a.launchpad_details ? obj(a.launchpad_details) : null;
  const poolIds = arr(obj(obj(o.relationships).top_pools).data).map((p) => str(obj(p).id));
  const pools = included
    .filter((i) => obj(i).type === "pool" && poolIds.includes(str(obj(i).id)))
    .map(parsePool);
  return {
    address: str(a.address) ?? "",
    name: str(a.name),
    symbol: str(a.symbol),
    decimals: num(a.decimals),
    imageUrl: str(a.image_url) && a.image_url !== "missing.png" ? str(a.image_url) : null,
    coingeckoId: str(a.coingecko_coin_id),
    priceUsd: num(a.price_usd),
    fdvUsd: num(a.fdv_usd),
    marketCapUsd: num(a.market_cap_usd),
    totalReserveUsd: num(a.total_reserve_in_usd),
    volume24h: num(obj(a.volume_usd).h24),
    normalizedSupply: num(a.normalized_total_supply),
    lastTradeAt: str(a.last_trade_timestamp),
    launchpad: lp
      ? {
          graduationPct: num(lp.graduation_percentage),
          completed: typeof lp.completed === "boolean" ? lp.completed : null,
          completedAt: str(lp.completed_at),
        }
      : null,
    topPools: pools,
  };
}

function parseTrade(raw: unknown): Trade | null {
  const a = obj(obj(raw).attributes);
  const fromToken = str(a.from_token_address);
  const toToken = str(a.to_token_address);
  const ts = str(a.block_timestamp);
  if (!fromToken || !toToken || !ts) return null;
  const kind = a.kind === "buy" || a.kind === "sell" ? a.kind : null;
  return {
    txHash: str(a.tx_hash) ?? "",
    timestamp: ts,
    kind,
    from: str(a.tx_from_address),
    fromToken,
    toToken,
    fromAmount: num(a.from_token_amount),
    toAmount: num(a.to_token_amount),
    priceFromUsd: num(a.price_from_in_usd),
    priceToUsd: num(a.price_to_in_usd),
    volumeUsd: num(a.volume_in_usd),
    poolAddress: str(a.pool_address),
    poolDex: str(a.pool_dex),
  };
}

// ---------- Endpoints ----------

/** Token data by address (with top pools). */
export async function getToken(address: string): Promise<TokenData | null> {
  const json = await cgTry<Obj>(`/onchain/networks/${NETWORK}/tokens/${address}`, { include: "top_pools" }, 60);
  if (!json || !json.data) return null;
  return parseTokenData(json.data, arr(json.included));
}

/** Tokens data by addresses, up to 30 per call. Falls back to single calls if the multi endpoint fails. */
export async function getTokensMulti(addresses: string[]): Promise<Map<string, TokenData>> {
  const out = new Map<string, TokenData>();
  const uniq = [...new Set(addresses)].filter(Boolean);
  for (let i = 0; i < uniq.length; i += 30) {
    const chunk = uniq.slice(i, i + 30);
    const json = await cgTry<Obj>(
      `/onchain/networks/${NETWORK}/tokens/multi/${chunk.join(",")}`,
      { include: "top_pools" },
      300,
    );
    if (json && Array.isArray(json.data)) {
      const inc = arr(json.included);
      for (const d of json.data) {
        const t = parseTokenData(d, inc);
        if (t.address) out.set(t.address, t);
      }
    } else {
      const res = await Promise.all(chunk.map((a) => getToken(a)));
      res.forEach((t) => t && out.set(t.address, t));
    }
  }
  return out;
}

export async function getTokenInfo(address: string): Promise<TokenInfo | null> {
  const json = await cgTry<Obj>(`/onchain/networks/${NETWORK}/tokens/${address}/info`, undefined, 600);
  if (!json || !json.data) return null;
  const a = obj(obj(json.data).attributes);
  const h = obj(a.holders);
  const d = obj(h.distribution_percentage);
  const hasDist = Object.keys(d).length > 0;
  return {
    description: str(a.description),
    categories: arr(a.categories).filter((c): c is string => typeof c === "string"),
    gtCategoryIds: arr(a.gt_category_ids).filter((c): c is string => typeof c === "string"),
    gtScore: num(a.gt_score),
    gtVerified: typeof a.gt_verified === "boolean" ? a.gt_verified : null,
    holdersCount: num(h.count),
    distribution: hasDist
      ? { top10: num(d.top_10), r11_20: num(d["11_20"]), r21_40: num(d["21_40"]), rest: num(d.rest) }
      : null,
    holdersUpdated: str(h.last_updated),
    mintAuthority: str(a.mint_authority),
    freezeAuthority: str(a.freeze_authority),
    isHoneypot: typeof a.is_honeypot === "boolean" ? a.is_honeypot : a.is_honeypot === "unknown" ? "unknown" : null,
    developerAddress: str(a.developer_address),
    developerHoldingPct: num(a.developer_holding_percentage),
    twitter: str(a.twitter_handle),
    telegram: str(a.telegram_handle),
    websites: arr(a.websites).filter((c): c is string => typeof c === "string"),
  };
}

export async function getTopHolders(address: string): Promise<{ holders: TopHolder[]; updatedAt: string | null } | null> {
  const json = await cgTry<Obj>(`/onchain/networks/${NETWORK}/tokens/${address}/top_holders`, { holders: 40 }, 600);
  if (!json || !json.data) return null;
  const a = obj(obj(json.data).attributes);
  return {
    updatedAt: str(a.last_updated_at),
    holders: arr(a.holders)
      .map((x) => {
        const h = obj(x);
        return {
          rank: num(h.rank),
          address: str(h.address) ?? "",
          label: str(h.label),
          percentage: num(h.percentage),
          valueUsd: num(h.value),
        };
      })
      .filter((h) => h.address),
  };
}

export async function getHoldersChart(address: string, days: "7" | "30" | "max" = "30"): Promise<[string, number][] | null> {
  const json = await cgTry<Obj>(`/onchain/networks/${NETWORK}/tokens/${address}/holders_chart`, { days }, 1800);
  if (!json || !json.data) return null;
  const list = arr(obj(obj(json.data).attributes).token_holders_list);
  return list
    .map((p) => (Array.isArray(p) ? ([String(p[0]), num(p[1])] as [string, number | null]) : null))
    .filter((p): p is [string, number] => !!p && p[1] !== null);
}

export async function getTokenPools(address: string): Promise<PoolInfo[]> {
  const json = await cgTry<Obj>(`/onchain/networks/${NETWORK}/tokens/${address}/pools`, { include: "dex" }, 120);
  if (!json) return [];
  return arr(json.data).map(parsePool).filter((p) => p.address);
}

export async function getTokenTrades(address: string, minUsd = 0): Promise<Trade[]> {
  const json = await cgTry<Obj>(
    `/onchain/networks/${NETWORK}/tokens/${address}/trades`,
    { trade_volume_in_usd_greater_than: minUsd, per_page: 300 },
    60,
  );
  if (!json) return [];
  return arr(json.data).map(parseTrade).filter((t): t is Trade => !!t);
}

/** Token OHLCV (uses the most liquid pool). Each candle: [ts, o, h, l, c, v]. */
export async function getTokenOhlcv(
  address: string,
  timeframe: "day" | "hour" | "minute",
  aggregate = 1,
  limit = 100,
): Promise<number[][] | null> {
  const json = await cgTry<Obj>(
    `/onchain/networks/${NETWORK}/tokens/${address}/ohlcv/${timeframe}`,
    { aggregate, limit },
    300,
  );
  if (!json || !json.data) return null;
  const list = arr(obj(obj(json.data).attributes).ohlcv_list);
  return list
    .filter(Array.isArray)
    .map((c) => (c as unknown[]).map((x) => Number(x)))
    .filter((c) => c.length >= 6 && c.every(Number.isFinite))
    .sort((a, b) => a[0] - b[0]);
}

export async function getWalletBalances(wallet: string): Promise<WalletBalances | null> {
  const json = await cgTry<Obj>(`/onchain/wallets/${wallet}/balances`, { networks: NETWORK, per_page: 100 }, 120);
  if (!json || !json.data) return null;
  const a = obj(obj(json.data).attributes);
  return {
    totalValueUsd: num(a.total_value_usd),
    totalHoldings: num(a.total_holdings),
    balances: arr(a.balances).map((x) => {
      const b = obj(x);
      return {
        address: str(b.address) ?? "",
        name: str(b.name),
        symbol: str(b.symbol),
        tokenType: str(b.token_type),
        balance: num(b.balance),
        priceUsd: num(b.price_usd),
        valueUsd: num(b.value_usd),
        change24h: num(b.h24_price_change_percentage),
        reserveUsd: num(b.total_reserve_in_usd),
        coingeckoId: str(b.coingecko_coin_id),
      };
    }),
  };
}

export async function getWalletPnl(wallet: string): Promise<WalletPnl | null> {
  const json = await cgTry<Obj>(`/onchain/wallets/${wallet}/pnl`, { networks: NETWORK, per_page: 300 }, 300);
  if (!json || !json.data) return null;
  const a = obj(obj(json.data).attributes);
  return {
    totalRealizedUsd: num(a.total_realized_pnl_usd),
    totalUnrealizedUsd: num(a.total_unrealized_pnl_usd),
    totalTokens: num(a.total_tokens),
    tokens: arr(a.token_stats).map((x) => {
      const t = obj(x);
      return {
        address: str(t.address) ?? "",
        name: str(t.name),
        symbol: str(t.symbol),
        realizedPnlUsd: num(t.realized_pnl_usd),
        unrealizedPnlUsd: num(t.unrealized_pnl_usd),
        avgBuyPriceUsd: num(t.average_buy_price_usd),
        avgSellPriceUsd: num(t.average_sell_price_usd),
        buyCount: num(t.total_buy_count) ?? 0,
        sellCount: num(t.total_sell_count) ?? 0,
        totalBuyUsd: num(t.total_buy_usd),
        totalSellUsd: num(t.total_sell_usd),
      };
    }),
  };
}

/**
 * Wallet trades. The endpoint returns at most a 30 day window per call, so the period is split
 * into 30 day windows fetched in parallel, each following its cursor up to its share of `maxPages`.
 */
export async function getWalletTrades(
  wallet: string,
  opts: { days?: number; maxPages?: number; token?: string } = {},
): Promise<{ trades: Trade[]; complete: boolean; windowStart: number }> {
  const days = opts.days ?? 90;
  const now = Math.floor(Date.now() / 60_000) * 60; // round to the minute so repeat calls hit the cache
  const start = now - days * 86400;
  const windows: [number, number][] = [];
  for (let end = now; end > start; end -= 30 * 86400) windows.push([Math.max(start, end - 30 * 86400 + 1), end]);
  const perWindow = Math.max(1, Math.ceil((opts.maxPages ?? 9) / windows.length));
  let complete = true;
  const results = await Promise.all(
    windows.map(async ([from, to]) => {
      const out: Trade[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < perWindow; page++) {
        const json: Obj | null = await cgTry<Obj>(
          `/onchain/networks/${NETWORK}/wallets/${wallet}/trades`,
          { from, to, per_page: 300, cursor: cursor ?? undefined, token: opts.token },
          120,
        );
        if (!json) {
          complete = false;
          return out;
        }
        for (const t of arr(json.data)) {
          const p = parseTrade(t);
          if (p) out.push(p);
        }
        cursor = str(obj(json.meta).next_cursor);
        if (!cursor) return out;
      }
      complete = false; // more pages existed than we fetched
      return out;
    }),
  );
  const trades = results.flat();
  // dedupe
  const seen = new Set<string>();
  const out = trades.filter((t) => {
    const k = `${t.txHash}:${t.fromToken}:${t.toToken}:${t.fromAmount}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  out.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  return { trades: out, complete, windowStart: start };
}

/** Current Solana market sample (trending + new pools) used as "tokens the wallet did not buy". */
export async function getMarketSample(): Promise<PoolInfo[]> {
  const [t1, t2, n1] = await Promise.all([
    cgTry<Obj>(`/onchain/networks/${NETWORK}/trending_pools`, { page: 1, duration: "24h" }, 900),
    cgTry<Obj>(`/onchain/networks/${NETWORK}/trending_pools`, { page: 2, duration: "24h" }, 900),
    cgTry<Obj>(`/onchain/networks/${NETWORK}/new_pools`, { page: 1 }, 900),
  ]);
  const pools = [t1, t2, n1].flatMap((j) => (j ? arr(j.data).map(parsePool) : []));
  const seen = new Set<string>();
  return pools.filter((p) => {
    const k = p.baseTokenAddress;
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Trending Solana pools, 20 per page. Pages are fetched in parallel and kept in order. */
export async function getTrendingPools(pages = 1): Promise<PoolInfo[]> {
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      cgTry<Obj>(`/onchain/networks/${NETWORK}/trending_pools`, { page: i + 1, duration: "24h", include: "base_token" }, 600),
    ),
  );
  return results.flatMap((j) => (j ? arr(j.data).map(parsePool) : []));
}

export { cgGet };
