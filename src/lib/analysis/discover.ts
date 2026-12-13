import "server-only";
import { getTokenTrades, getTrendingPools, type PoolInfo } from "../coingecko/onchain";
import { MAJOR_TOKENS } from "../solana";

/**
 * Discover: wallets surfaced from REAL large trades (>= $500, last 24h) on the tokens that are
 * trending on Solana right now (CoinGecko trending pools). Nothing here is ranked by anything
 * other than observed trades.
 */

export type DiscoverWallet = {
  address: string;
  volumeUsd: number;
  trades: number;
  buys: number;
  sells: number;
  buyUsd: number;
  sellUsd: number;
  tokens: { address: string; symbol: string | null }[];
  lastAt: string;
  highFrequency: boolean;
};

export type MarketTrade = {
  side: "buy" | "sell";
  usd: number | null;
  wallet: string | null;
  token: string;
  symbol: string | null;
  timestamp: string;
  txHash: string;
};

export type DiscoverData = {
  generatedAt: string;
  tokens: { address: string; symbol: string | null; name: string | null; priceUsd: number | null; change24h: number | null; volume24h: number | null; liquidityUsd: number | null; marketCapUsd: number | null }[];
  trendingWallets: DiscoverWallet[];
  interestingWallets: DiscoverWallet[];
  notable: MarketTrade[];
  scannedTrades: number;
};

/** Longest list a "See all" page shows. */
export const LIST_MAX = 50;

const sym = (p: PoolInfo) => p.name?.split(" / ")[0]?.trim() || null;

const memo = globalThis as unknown as { __discover?: { at: number; p: Promise<DiscoverData> } };

export function getDiscover(): Promise<DiscoverData> {
  if (memo.__discover && Date.now() - memo.__discover.at < 5 * 60_000) return memo.__discover.p;
  const p = build();
  memo.__discover = { at: Date.now(), p };
  p.catch(() => (memo.__discover = undefined));
  return p;
}

async function build(): Promise<DiscoverData> {
  const pools = await getTrendingPools(3); // up to 60 pools, enough for 50 distinct tokens
  const seen = new Set<string>();
  const top = pools.filter((p) => {
    const a = p.baseTokenAddress;
    if (!a || seen.has(a) || MAJOR_TOKENS.has(a)) return false;
    seen.add(a);
    return true;
  });
  const scan = top.slice(0, 8);
  const tradesPer = await Promise.all(scan.map((p) => getTokenTrades(p.baseTokenAddress!, 500)));

  const wallets = new Map<string, DiscoverWallet & { tokenSet: Map<string, string | null> }>();
  const notable: MarketTrade[] = [];
  let scanned = 0;
  scan.forEach((p, i) => {
    const token = p.baseTokenAddress!;
    const symbol = sym(p);
    for (const t of tradesPer[i]) {
      scanned++;
      const side = t.kind === "sell" ? "sell" : "buy";
      notable.push({ side, usd: t.volumeUsd, wallet: t.from, token, symbol, timestamp: t.timestamp, txHash: t.txHash });
      if (!t.from) continue;
      let w = wallets.get(t.from);
      if (!w) {
        w = { address: t.from, volumeUsd: 0, trades: 0, buys: 0, sells: 0, buyUsd: 0, sellUsd: 0, tokens: [], lastAt: t.timestamp, highFrequency: false, tokenSet: new Map() };
        wallets.set(t.from, w);
      }
      const usd = t.volumeUsd ?? 0;
      w.volumeUsd += usd;
      w.trades++;
      if (side === "buy") {
        w.buys++;
        w.buyUsd += usd;
      } else {
        w.sells++;
        w.sellUsd += usd;
      }
      w.tokenSet.set(token, symbol);
      if (Date.parse(t.timestamp) > Date.parse(w.lastAt)) w.lastAt = t.timestamp;
    }
  });

  const all = [...wallets.values()].map(({ tokenSet, ...w }) => ({
    ...w,
    tokens: [...tokenSet.entries()].map(([address, symbol]) => ({ address, symbol })),
    highFrequency: w.trades >= 60,
  }));
  const trendingWallets = [...all].sort((a, b) => b.volumeUsd - a.volumeUsd).slice(0, LIST_MAX);
  const trendingSet = new Set(trendingWallets.map((w) => w.address));
  const interestingWallets = all
    .filter((w) => w.tokens.length >= 2 && !trendingSet.has(w.address))
    .sort((a, b) => b.tokens.length - a.tokens.length || b.volumeUsd - a.volumeUsd)
    .slice(0, LIST_MAX);

  notable.sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0));
  const recentCut = Date.now() - 3 * 3_600_000;
  const recentBig = notable.filter((t) => Date.parse(t.timestamp) >= recentCut).slice(0, 12);

  return {
    generatedAt: new Date().toISOString(),
    tokens: top.slice(0, LIST_MAX).map((p) => ({
      address: p.baseTokenAddress!,
      symbol: sym(p),
      name: sym(p),
      priceUsd: p.priceUsd,
      change24h: p.priceChange.h24,
      volume24h: p.volume24h,
      liquidityUsd: p.reserveUsd,
      marketCapUsd: p.marketCapUsd ?? p.fdvUsd,
    })),
    trendingWallets,
    interestingWallets,
    notable: recentBig.length >= 4 ? recentBig : notable.slice(0, 12),
    scannedTrades: scanned,
  };
}
