import "server-only";
import {
  getHoldersChart,
  getToken,
  getTokenInfo,
  getTokenOhlcv,
  getTokenPools,
  getTokenTrades,
  getTopHolders,
} from "../coingecko/onchain";
import { CoinGeckoError } from "../coingecko/client";
import { MAJOR_TOKENS, launchpadFromAddress } from "../solana";
import type { TokenAnalysis } from "../types";
import { goodConcernsChecks, tokenRisk, tokenSummary, tokenTraits } from "./token-personality";
import { isMemeToken, launchTime } from "./wallet";

const memo = globalThis as unknown as { __tokenMemo?: Map<string, { at: number; p: Promise<TokenAnalysis> }> };
const tokenMemo = (memo.__tokenMemo ??= new Map());

export function analyzeToken(address: string, maxAgeMs = 2 * 60_000): Promise<TokenAnalysis> {
  const hit = tokenMemo.get(address);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.p;
  const p = runTokenAnalysis(address);
  tokenMemo.set(address, { at: Date.now(), p });
  p.catch(() => tokenMemo.delete(address));
  return p;
}

async function runTokenAnalysis(address: string): Promise<TokenAnalysis> {
  const data = await getToken(address);
  if (!data) throw new CoinGeckoError("CoinGecko has no Solana token at this address. It may be a wallet, or a token with no trading pool yet.", 404, "not_found");

  const [info, holders, chart, pools, trades, ohlcv] = await Promise.all([
    getTokenInfo(address),
    getTopHolders(address),
    getHoldersChart(address, "30"),
    getTokenPools(address),
    getTokenTrades(address, 1000),
    getTokenOhlcv(address, "hour", 4, 42),
  ]);

  const notes: string[] = [];
  const allPools = pools.length ? pools : data.topPools;
  const main = data.topPools[0] ?? allPools[0] ?? null;
  const launch = launchTime({ ...data, topPools: allPools });
  const ageHours = launch !== null ? (Date.now() - launch) / 3_600_000 : null;
  const marketCapIsFdv = data.marketCapUsd === null && data.fdvUsd !== null;
  const marketCap = data.marketCapUsd ?? data.fdvUsd;
  const liquidity = data.totalReserveUsd ?? allPools.reduce((s, p) => s + (p.reserveUsd ?? 0), 0) ?? null;

  // Holder trend
  let holdersChange7dPct: number | null = null;
  if (chart && chart.length >= 2) {
    const last = chart[chart.length - 1];
    const target = Date.parse(last[0]) - 7 * 86400_000;
    const prev = [...chart].reverse().find((p) => Date.parse(p[0]) <= target) ?? chart[0];
    if (prev[1] > 0) holdersChange7dPct = ((last[1] - prev[1]) / prev[1]) * 100;
  }

  // Price chart + 7d change
  const priceChart = (ohlcv ?? []).map((c) => ({ t: c[0] * 1000, price: c[4] }));
  const d7 = priceChart.length >= 2 && priceChart[0].price > 0 ? ((priceChart[priceChart.length - 1].price - priceChart[0].price) / priceChart[0].price) * 100 : null;

  // Activity: aggregate pool transaction counts across top pools.
  const sumTx = (k: "buys" | "sells" | "buyers" | "sellers", w: "tx24h" | "tx1h") => {
    const v = allPools.map((p) => p[w][k]).filter((x): x is number => x !== null);
    return v.length ? v.reduce((a, b) => a + b, 0) : null;
  };
  const largeBuys = trades.filter((t) => t.kind === "buy" && (t.volumeUsd ?? 0) >= 1000).reduce((s, t) => s + (t.volumeUsd ?? 0), 0);
  const largeSells = trades.filter((t) => t.kind === "sell" && (t.volumeUsd ?? 0) >= 1000).reduce((s, t) => s + (t.volumeUsd ?? 0), 0);

  const top10 = info?.distribution?.top10 ?? null;
  const launchpad = launchpadFromAddress(address) ?? (data.launchpad ? "launchpad" : null);

  const a: TokenAnalysis = {
    address,
    generatedAt: new Date().toISOString(),
    name: data.name,
    symbol: data.symbol,
    imageUrl: data.imageUrl,
    coingeckoId: data.coingeckoId,
    priceUsd: data.priceUsd,
    marketCapUsd: marketCap,
    marketCapIsFdv,
    fdvUsd: data.fdvUsd,
    volume24h: data.volume24h,
    liquidityUsd: liquidity,
    ageHours,
    launchedAt: launch ? new Date(launch).toISOString() : null,
    launchpad,
    launchpadGraduated: data.launchpad ? data.launchpad.completed : null,
    holders: info?.holdersCount ?? (chart?.length ? chart[chart.length - 1][1] : null),
    holdersChange7dPct,
    top10Pct: top10,
    topHolders: (holders?.holders ?? []).slice(0, 10).map((h) => ({ address: h.address, label: h.label, percentage: h.percentage })),
    mintAuthority: info?.mintAuthority ?? null,
    freezeAuthority: info?.freezeAuthority ?? null,
    isHoneypot: info?.isHoneypot ?? null,
    gtScore: info?.gtScore ?? null,
    developerHoldingPct: info?.developerHoldingPct ?? null,
    categories: info?.categories ?? [],
    priceChange: { h1: main?.priceChange.h1 ?? null, h6: main?.priceChange.h6 ?? null, h24: main?.priceChange.h24 ?? null, d7 },
    activity: {
      buys24h: sumTx("buys", "tx24h"),
      sells24h: sumTx("sells", "tx24h"),
      buyers24h: sumTx("buyers", "tx24h"),
      sellers24h: sumTx("sellers", "tx24h"),
      buys1h: sumTx("buys", "tx1h"),
      sells1h: sumTx("sells", "tx1h"),
      largeBuysUsd: trades.length ? largeBuys : null,
      largeSellsUsd: trades.length ? largeSells : null,
      recentTradesObserved: trades.length,
    },
    pools: allPools.slice(0, 5).map((p) => ({ address: p.address, name: p.name, dex: p.dex, liquidityUsd: p.reserveUsd, volume24h: p.volume24h, createdAt: p.createdAt })),
    chart: priceChart,
    largeTrades: [...trades]
      .sort((x, y) => Date.parse(y.timestamp) - Date.parse(x.timestamp))
      .slice(0, 12)
      .map((t) => ({ side: t.kind === "sell" ? ("sell" as const) : ("buy" as const), usd: t.volumeUsd, wallet: t.from, timestamp: t.timestamp, txHash: t.txHash })),
    isMeme: isMemeToken(address, data),
    personality: null,
    traits: [],
    risk: { label: "INSUFFICIENT DATA", score: 0, reasons: [] },
    good: [],
    concerns: [],
    checks: [],
    summary: "",
    notes,
  };

  if (!info) notes.push("Security and holder details were not available from CoinGecko for this token.");
  if (!holders) notes.push("Top holder list was not available.");
  if (marketCapIsFdv) notes.push("Market cap is not verified for this token, so fully diluted value (FDV) is shown instead.");
  if (top10 !== null) notes.push("Top-holder share can include liquidity pool and exchange accounts.");

  const traits = tokenTraits(a);
  a.personality = traits[0] && traits[0].score >= 45 ? traits[0] : null;
  a.traits = traits.filter((t) => t !== a.personality && t.score >= 40).slice(0, 3);
  a.risk = tokenRisk(a);
  const gcc = goodConcernsChecks(a);
  a.good = gcc.good;
  a.concerns = gcc.concerns;
  a.checks = gcc.checks;
  a.summary = tokenSummary(a);
  return a;
}

export function isEstablished(address: string) {
  return MAJOR_TOKENS.has(address);
}
