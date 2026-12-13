import { describe, expect, it } from "vitest";
import { auc, plattFit, plattPredict, median } from "../src/lib/analysis/stats";
import { computeLikelihood, type Features } from "../src/lib/analysis/likelihood-core";
import { walletTraits } from "../src/lib/analysis/personality";
import { tokenRisk, tokenTraits } from "../src/lib/analysis/token-personality";
import { followScore } from "../src/lib/analysis/compare";
import { extractAddress, isValidSolanaAddress, launchpadFromAddress } from "../src/lib/solana";
import type { TokenAnalysis, WalletAnalysis } from "../src/lib/types";

// deterministic pseudo-random
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const jitter = (v: number, spread: number) => v + (rnd() - 0.5) * 2 * spread;

const memeBuy = (): Features => ({ mcap: jitter(6, 0.4), age: Math.log10(1 + jitter(10, 8)), liq: jitter(4.7, 0.3), launchpad: "pump.fun", meme: true });
const bigCap = (): Features => ({ mcap: jitter(8.5, 0.5), age: Math.log10(1 + jitter(20000, 5000)), liq: jitter(6.3, 0.3), launchpad: "none", meme: rnd() > 0.5 });

describe("stats", () => {
  it("AUC is 1 for perfect separation and 0.5 for identical sets", () => {
    expect(auc([0.9, 0.8, 0.7], [0.1, 0.2, 0.3])).toBe(1);
    expect(auc([0.5, 0.5], [0.5, 0.5])).toBe(0.5);
    expect(auc([1], [0])).toBeNull(); // too few samples
  });
  it("Platt calibration is monotonic and centred between the classes", () => {
    const fit = plattFit([0.8, 0.7, 0.9, 0.75], [0.2, 0.3, 0.25, 0.4])!;
    expect(fit.a).toBeGreaterThan(0);
    expect(plattPredict(fit, 0.9)).toBeGreaterThan(plattPredict(fit, 0.5));
    expect(plattPredict(fit, 0.5)).toBeGreaterThan(plattPredict(fit, 0.1));
    expect(plattPredict(fit, 0.55)).toBeGreaterThan(0.3);
    expect(plattPredict(fit, 0.55)).toBeLessThan(0.7);
  });
  it("median works", () => expect(median([3, 1, 2])).toBe(2));
});

describe("buying-likelihood engine", () => {
  const positives = Array.from({ length: 30 }, memeBuy);
  const negatives = [...Array.from({ length: 20 }, bigCap), ...Array.from({ length: 10 }, memeBuy)];

  it("scores a token matching the wallet's habits highly", () => {
    const r = computeLikelihood(positives, negatives, { mcap: 6.05, age: Math.log10(11), liq: 4.7, launchpad: "pump.fun", meme: true });
    expect(r.score!).toBeGreaterThan(0.75);
    expect(r.probability!).toBeGreaterThan(0.5);
  });

  it("scores a large established token low", () => {
    const r = computeLikelihood(positives, negatives, { mcap: 9, age: Math.log10(30000), liq: 6.5, launchpad: "none", meme: false });
    expect(r.score!).toBeLessThan(0.3);
    expect(r.probability!).toBeLessThan(0.5);
  });

  it("probability increases with match score (monotonic)", () => {
    const near = computeLikelihood(positives, negatives, { mcap: 6, age: 1, liq: 4.7, launchpad: "pump.fun", meme: true });
    const mid = computeLikelihood(positives, negatives, { mcap: 7, age: 2, liq: 5.3, launchpad: "none", meme: true });
    const far = computeLikelihood(positives, negatives, { mcap: 9, age: 4.5, liq: 6.5, launchpad: "none", meme: false });
    expect(near.score!).toBeGreaterThan(mid.score!);
    expect(mid.score!).toBeGreaterThan(far.score!);
    expect(near.probability!).toBeGreaterThan(mid.probability!);
    expect(mid.probability!).toBeGreaterThan(far.probability!);
  });

  it("back-test separates the wallet's buys from unlike tokens", () => {
    const r = computeLikelihood(positives, Array.from({ length: 30 }, bigCap), memeBuy());
    expect(r.auc!).toBeGreaterThan(0.9);
  });

  it("does not invent numeric similarity when the wallet has too few buys", () => {
    const r = computeLikelihood([memeBuy(), memeBuy()], negatives, memeBuy());
    expect(r.profile.num.mcap).toBeNull();
    expect(r.sims.mcap).toBeNull();
  });

  it("ignores missing token features instead of guessing", () => {
    const r = computeLikelihood(positives, negatives, { mcap: null, age: null, liq: null, launchpad: "pump.fun", meme: true });
    expect(r.coverage).toBeCloseTo(0.25);
  });
});

const baseMetrics: WalletAnalysis["metrics"] = {
  winRate: 0.5, closedPositions: 20, wins: 10, losses: 10, medianBuyUsd: 200, medianHoldHours: 5, quickExitShare: 0.2, earlyEntryShare: 0.1,
  earlyMeasured: 10, memeShare: 0.6, lowLiquidityShare: 0.2, accumulationShare: 0.05, launchpadShare: 0.3, topDex: "raydium",
  medianEntryMcapUsd: 1e6, concentrationPct: 20, recentChange: null,
};

describe("wallet personalities", () => {
  it("identifies a flipper", () => {
    const t = walletTraits({ ...baseMetrics, tradesPerActiveDay: 30, quickExitShare: 0.85, uniqueTokens: 20, buys: 300, sells: 280 });
    expect(t[0].id).toBe("flipper");
    expect(t[0].score).toBeGreaterThanOrEqual(50);
  });
  it("identifies diamond hands", () => {
    const t = walletTraits({ ...baseMetrics, tradesPerActiveDay: 1, medianHoldHours: 24 * 20, quickExitShare: 0.05, uniqueTokens: 6, buys: 10, sells: 3 });
    expect(t[0].id).toBe("diamond");
  });
  it("identifies a sniper", () => {
    const t = walletTraits({ ...baseMetrics, tradesPerActiveDay: 2, earlyEntryShare: 0.75, earlyMeasured: 12, uniqueTokens: 12, buys: 20, sells: 15 });
    expect(t[0].id).toBe("sniper");
  });
  it("never claims sniper without enough measured entries", () => {
    const t = walletTraits({ ...baseMetrics, tradesPerActiveDay: 2, earlyEntryShare: 1, earlyMeasured: 2, uniqueTokens: 3, buys: 3, sells: 1 });
    expect(t.find((x) => x.id === "sniper")).toBeUndefined();
  });
});

const tokenBase = (o: Partial<TokenAnalysis>): TokenAnalysis => ({
  address: "x", generatedAt: "", name: "T", symbol: "T", imageUrl: null, coingeckoId: null, priceUsd: 0.01, marketCapUsd: 1e6, marketCapIsFdv: false,
  fdvUsd: 1e6, volume24h: 1e5, liquidityUsd: 1e5, ageHours: 500, launchedAt: null, launchpad: null, launchpadGraduated: null, holders: 3000,
  holdersChange7dPct: 2, top10Pct: 25, topHolders: [], mintAuthority: "no", freezeAuthority: "no", isHoneypot: false, gtScore: 70,
  developerHoldingPct: 0, categories: [], priceChange: { h1: 1, h6: 2, h24: 3, d7: 5 },
  activity: { buys24h: 500, sells24h: 480, buyers24h: 200, sellers24h: 190, buys1h: 20, sells1h: 18, largeBuysUsd: 0, largeSellsUsd: 0, recentTradesObserved: 0 },
  pools: [], chart: [], largeTrades: [], isMeme: true, personality: null, traits: [], risk: { label: "INSUFFICIENT DATA", score: 0, reasons: [] }, good: [], concerns: [], checks: [], summary: "", notes: [], ...o,
});

describe("token risk and personality", () => {
  it("flags active mint + freeze authority and thin liquidity as extreme", () => {
    expect(tokenRisk(tokenBase({ mintAuthority: "yes", freezeAuthority: "yes", liquidityUsd: 5000, ageHours: 3 })).label).toBe("EXTREME RISK");
  });
  it("renounced authorities, deep liquidity and spread ownership give lower observed risk", () => {
    expect(tokenRisk(tokenBase({ liquidityUsd: 2e6, top10Pct: 15 })).label).toBe("LOWER OBSERVED RISK");
  });
  it("returns insufficient data without price and liquidity", () => {
    expect(tokenRisk(tokenBase({ priceUsd: null, liquidityUsd: null })).label).toBe("INSUFFICIENT DATA");
  });
  it("detects a whale playground", () => {
    expect(tokenTraits(tokenBase({ top10Pct: 80 }))[0].id).toBe("whale");
  });
  it("detects a fast burner", () => {
    const t = tokenTraits(tokenBase({ priceChange: { h1: 20, h6: 90, h24: 180, d7: 300 }, volume24h: 2e6, liquidityUsd: 1e5 }));
    expect(t[0].id).toBe("fast_burner");
  });
});

describe("wallet comparison", () => {
  const w = (m: Partial<WalletAnalysis["metrics"]>, pnl: number, label: WalletAnalysis["verdict"]["label"] = "WORTH WATCHING") =>
    ({ metrics: { ...baseMetrics, ...m }, overview: { realizedPnlUsd: pnl }, verdict: { label } }) as unknown as WalletAnalysis;
  it("returns no score for insufficient data", () => {
    expect(followScore(w({}, 100, "INSUFFICIENT DATA")).score).toBeNull();
  });
  it("does not rank on PnL alone", () => {
    const lucky = followScore(w({ winRate: 0.2, wins: 1, losses: 4, closedPositions: 5, lowLiquidityShare: 0.9 }, 50_000));
    const steady = followScore(w({ winRate: 0.65, wins: 26, losses: 14, closedPositions: 40, lowLiquidityShare: 0.2 }, 8_000));
    expect(steady.score!).toBeGreaterThan(lucky.score!);
  });
});

describe("address handling", () => {
  it("validates Solana addresses", () => {
    expect(isValidSolanaAddress("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263")).toBe(true);
    expect(isValidSolanaAddress("0x1234")).toBe(false);
    expect(isValidSolanaAddress("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB26O")).toBe(false); // 'O' is not base58
  });
  it("extracts an address from a pasted link", () => {
    expect(extractAddress("https://solscan.io/token/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263?x=1")).toBe("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263");
  });
  it("recognises pump.fun mints", () => {
    expect(launchpadFromAddress("HSvdX4Z7UfMDcPtVZQtMNSDqchJqs6FAygCXuHCkpump")).toBe("pump.fun");
  });
});
