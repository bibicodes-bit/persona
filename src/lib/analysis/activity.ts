import "server-only";
import { getTokenTrades, getTokensMulti, getWalletTrades } from "../coingecko/onchain";
import { tradesToLegs } from "./wallet";
import { getDiscover } from "./discover";
import type { Device } from "../alerts/engine";

/** One item in the activity feed. Every item comes from an observed trade or a generated alert. */
export type FeedItem = {
  id: string;
  source: "following" | "market";
  kind: "wallet_buy" | "wallet_add" | "wallet_sell" | "token_large_buy" | "token_large_sell" | "insight";
  title: string;
  detail: string | null;
  timestamp: string;
  usd: number | null;
  wallet: string | null;
  walletLabel: string | null;
  token: string | null;
  symbol: string | null;
  txHash: string | null;
  href: string;
};

const INSIGHT_TYPES = new Set(["behaviour_change", "personality_change", "performance_change", "risk_change", "price_move", "liquidity_drop", "sell_pressure", "buy_surge", "concentration_change", "volume_spike", "holders_change", "whale_move", "accumulating", "burst", "large_exit"]);

export async function buildFeed(d: Device): Promise<{ following: FeedItem[]; market: FeedItem[]; generatedAt: string }> {
  const items: FeedItem[] = [];
  const wallets = d.watches.filter((w) => w.kind === "wallet").slice(0, 12);
  const tokens = d.watches.filter((w) => w.kind === "token").slice(0, 12);

  const [walletTrades, tokenTrades, discover] = await Promise.all([
    Promise.all(wallets.map((w) => getWalletTrades(w.address, { days: 7, maxPages: 1 }).catch(() => null))),
    Promise.all(tokens.map((w) => getTokenTrades(w.address, 2000).catch(() => []))),
    getDiscover().catch(() => null),
  ]);

  // Followed wallets: their own swaps.
  const legsPer = walletTrades.map((r) => (r ? tradesToLegs(r.trades) : []));
  const tokenAddrs = [...new Set(legsPer.flatMap((ls) => ls.slice(-10).map((l) => l.token)))];
  const meta = tokenAddrs.length ? await getTokensMulti(tokenAddrs) : new Map();
  wallets.forEach((w, i) => {
    const legs = legsPer[i];
    const recent = legs.slice(-10);
    for (const l of recent) {
      const symbol = meta.get(l.token)?.symbol ?? null;
      const name = symbol ? `$${symbol}` : `${l.token.slice(0, 4)}...${l.token.slice(-4)}`;
      const added = l.side === "buy" && legs.some((x) => x.token === l.token && x.side === "buy" && x.ts < l.ts);
      items.push({
        id: `w:${l.tx}:${l.token}:${l.side}`,
        source: "following",
        kind: l.side === "sell" ? "wallet_sell" : added ? "wallet_add" : "wallet_buy",
        title: l.side === "sell" ? `sold ${name}` : added ? `added to its ${name} position` : `bought ${name}`,
        detail: null,
        timestamp: new Date(l.ts).toISOString(),
        usd: l.usd,
        wallet: w.address,
        walletLabel: w.nickname || w.label,
        token: l.token,
        symbol,
        txHash: l.tx,
        href: `/token/${l.token}`,
      });
    }
  });

  // Watched tokens: large trades (>= $2K) in the last 24h.
  tokens.forEach((w, i) => {
    const big = [...tokenTrades[i]].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).slice(0, 6);
    for (const t of big) {
      const sell = t.kind === "sell";
      items.push({
        id: `t:${t.txHash}:${w.address}:${t.kind}:${t.volumeUsd}`,
        source: "following",
        kind: sell ? "token_large_sell" : "token_large_buy",
        title: `${sell ? "Large sell" : "Large buy"} of ${w.label ?? "token"}`,
        detail: null,
        timestamp: t.timestamp,
        usd: t.volumeUsd,
        wallet: t.from,
        walletLabel: null,
        token: w.address,
        symbol: w.label?.replace(/^\$/, "") ?? null,
        txHash: t.txHash,
        href: t.from ? `/wallet/${t.from}` : `/token/${w.address}`,
      });
    }
  });

  // Insights PERSONA generated from watched addresses.
  for (const n of d.notifications.filter((x) => INSIGHT_TYPES.has(x.type)).slice(0, 20)) {
    items.push({
      id: `n:${n.id}`,
      source: "following",
      kind: "insight",
      title: n.title,
      detail: n.body,
      timestamp: n.occurredAt ?? n.createdAt,
      usd: null,
      wallet: n.walletAddress ?? (n.kind === "wallet" ? n.address : null),
      walletLabel: null,
      token: n.tokenAddress ?? null,
      symbol: null,
      txHash: n.txHash ?? null,
      href: n.href,
    });
  }

  const market: FeedItem[] = (discover?.notable ?? []).map((t, i) => ({
    id: `m:${t.txHash}:${t.token}:${i}`,
    source: "market",
    kind: t.side === "sell" ? "token_large_sell" : "token_large_buy",
    title: `${t.side === "sell" ? "sold" : "bought"} ${t.symbol ? `$${t.symbol}` : "a trending token"}`,
    detail: "Trending on Solana",
    timestamp: t.timestamp,
    usd: t.usd,
    wallet: t.wallet,
    walletLabel: null,
    token: t.token,
    symbol: t.symbol,
    txHash: t.txHash,
    href: t.wallet ? `/wallet/${t.wallet}` : `/token/${t.token}`,
  }));

  const byTime = (a: FeedItem, b: FeedItem) => Date.parse(b.timestamp) - Date.parse(a.timestamp);
  const uniq = new Map(items.map((x) => [x.id, x]));
  return { following: [...uniq.values()].sort(byTime).slice(0, 80), market: market.sort(byTime), generatedAt: new Date().toISOString() };
}
