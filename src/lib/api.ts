import "server-only";
import { CoinGeckoError } from "./coingecko/client";
import { extractAddress } from "./solana";

export function jsonError(e: unknown) {
  if (e instanceof CoinGeckoError) {
    return Response.json({ error: e.message, code: e.code }, { status: e.status });
  }
  console.error(e);
  return Response.json({ error: "Something went wrong while analysing this address.", code: "internal" }, { status: 500 });
}

export function requireAddress(raw: string | null | undefined, label = "address"): string | Response {
  const a = raw ? extractAddress(decodeURIComponent(raw)) : null;
  if (!a) return Response.json({ error: `That does not look like a valid Solana ${label}.`, code: "invalid_address" }, { status: 400 });
  return a;
}
