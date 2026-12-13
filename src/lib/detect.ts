import "server-only";
import { getToken } from "./coingecko/onchain";

const TOKEN_PROGRAMS = new Set([
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
]);

export type AddressKind = "wallet" | "token" | "unknown";

/**
 * Decide whether an address is a token mint or a wallet.
 * 1. Ask Solana RPC who owns the account: mint accounts are owned by the SPL Token programs.
 * 2. Fall back to CoinGecko: if it knows the address as a token, it is a token.
 */
export async function detectAddressKind(address: string): Promise<{ kind: AddressKind; source: "solana-rpc" | "coingecko" | "none" }> {
  const rpc = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  try {
    const res = await fetch(rpc, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getAccountInfo", params: [address, { encoding: "jsonParsed" }] }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (res.ok) {
      const j = await res.json();
      const v = j?.result?.value;
      if (v) {
        const owner: string | undefined = v.owner;
        const type: string | undefined = v.data?.parsed?.type;
        if (owner && TOKEN_PROGRAMS.has(owner) && type === "mint") return { kind: "token", source: "solana-rpc" };
        if (owner === "11111111111111111111111111111111") return { kind: "wallet", source: "solana-rpc" };
      } else if (j?.result && v === null) {
        // Account does not exist on chain (never funded). Could still be a token CoinGecko knows? Unlikely.
      }
    }
  } catch {
    // RPC unavailable, fall back to CoinGecko
  }
  const t = await getToken(address);
  if (t && (t.priceUsd !== null || t.name)) return { kind: "token", source: "coingecko" };
  return { kind: "wallet", source: "none" };
}
