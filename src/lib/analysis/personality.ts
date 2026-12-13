import type { Trait, WalletAnalysis } from "../types";
import { duration, pct, usd } from "../format";
import { clamp } from "./stats";

/**
 * Wallet personality rules. Each personality gets a 0-100 evidence score computed from
 * observed metrics only. A personality is only assigned when its score is >= 50 and
 * the wallet has enough observed activity.
 */
type M = WalletAnalysis["metrics"] & { tradesPerActiveDay: number | null; uniqueTokens: number; buys: number; sells: number };

const lin = (v: number | null, lo: number, hi: number) => (v === null ? 0 : clamp((v - lo) / (hi - lo)));

export function walletTraits(m: M): Trait[] {
  const t: Trait[] = [];

  if (m.earlyEntryShare !== null && m.earlyMeasured >= 3) {
    t.push({
      id: "sniper",
      name: "THE SNIPER",
      short: "Often enters tokens early.",
      score: Math.round(100 * lin(m.earlyEntryShare, 0.15, 0.6)),
      evidence: `${pct(m.earlyEntryShare * 100)} of measured entries (${m.earlyMeasured} tokens) happened within 24 hours of launch or before the token left its launchpad.`,
    });
  }

  if (m.tradesPerActiveDay !== null && m.quickExitShare !== null) {
    const s = 0.55 * lin(m.tradesPerActiveDay, 3, 20) + 0.45 * lin(m.quickExitShare, 0.2, 0.6);
    t.push({
      id: "flipper",
      name: "THE FLIPPER",
      short: "Buys and sells frequently.",
      score: Math.round(100 * s),
      evidence: `Averages ${m.tradesPerActiveDay.toFixed(1)} trades per active day and sold ${pct(m.quickExitShare * 100)} of exited positions within an hour.`,
    });
  }

  if (m.medianHoldHours !== null || m.accumulationShare !== null) {
    const holdScore = lin(m.medianHoldHours, 24, 24 * 14);
    t.push({
      id: "diamond",
      name: "DIAMOND HANDS",
      short: "Holds tokens for long periods.",
      score: Math.round(100 * holdScore),
      evidence:
        m.medianHoldHours !== null
          ? `Typical time before first selling a position is ${duration(m.medianHoldHours)}.`
          : "Rarely sells positions in the observed window.",
    });
  }

  if (m.lowLiquidityShare !== null && m.memeShare !== null) {
    const s = 0.6 * lin(m.lowLiquidityShare, 0.2, 0.7) + 0.4 * lin(m.memeShare, 0.5, 0.95);
    t.push({
      id: "degen",
      name: "THE DEGEN",
      short: "Frequently takes high-risk positions.",
      score: Math.round(100 * s),
      evidence: `${pct(m.lowLiquidityShare * 100)} of buys went into tokens that now have under $50K liquidity, and ${pct(m.memeShare * 100)} of buys were long-tail memecoins.`,
    });
  }

  if (m.uniqueTokens >= 5 && m.buys > 0) {
    const breadth = m.uniqueTokens / Math.max(1, m.buys); // close to 1 = one buy per token
    const s = 0.5 * lin(m.uniqueTokens, 8, 40) + 0.3 * lin(breadth, 0.4, 0.9) + 0.2 * lin(m.memeShare, 0.5, 0.95);
    t.push({
      id: "narrative",
      name: "THE NARRATIVE CHASER",
      short: "Moves between trending memecoins.",
      score: Math.round(100 * s),
      evidence: `Bought ${m.uniqueTokens} different tokens in the window, usually without returning to the same one.`,
    });
  }

  if (m.accumulationShare !== null) {
    t.push({
      id: "accumulator",
      name: "THE ACCUMULATOR",
      short: "Gradually builds positions.",
      score: Math.round(100 * lin(m.accumulationShare, 0.1, 0.45)),
      evidence: `${pct(m.accumulationShare * 100)} of its positions were built with 3 or more separate buys and little selling.`,
    });
  }

  if (m.quickExitShare !== null && m.winRate !== null) {
    const s = 0.6 * lin(m.quickExitShare, 0.25, 0.7) + 0.4 * lin(1 - m.winRate, 0.4, 0.8);
    t.push({
      id: "paper",
      name: "THE PAPER HANDS",
      short: "Frequently exits positions quickly.",
      score: Math.round(100 * s),
      evidence: `Exits ${pct(m.quickExitShare * 100)} of positions within an hour, and ${pct((1 - m.winRate) * 100)} of closed positions were not profitable.`,
    });
  }

  return t.sort((a, b) => b.score - a.score);
}

export function walletSummary(a: Pick<WalletAnalysis, "personality" | "traits" | "metrics" | "overview">): string {
  const { metrics: m, overview: o, personality: p } = a;
  if (!p) {
    if (o.observedTrades === 0) return "No swaps were observed for this wallet in the analysis window, so PERSONA cannot read a trading style yet.";
    return `Only ${o.observedTrades} swap${o.observedTrades === 1 ? "" : "s"} observed. That is not enough to describe a reliable trading personality yet.`;
  }
  const parts: string[] = [];
  const intro: Record<string, string> = {
    sniper: "This wallet likes finding tokens before everyone else.",
    flipper: "This wallet lives in the fast lane, in and out of trades all day.",
    diamond: "This wallet is patient. It buys and then waits.",
    degen: "This wallet is comfortable at the risky end of the market.",
    narrative: "This wallet hops from one hot token to the next.",
    accumulator: "This wallet builds positions step by step instead of all at once.",
    paper: "This wallet is quick to hit the exit button.",
    bot: "This wallet does not trade like a person. It fires off swaps at machine speed.",
  };
  parts.push(intro[p.id] ?? "");
  if (m.earlyEntryShare !== null && p.id !== "sniper" && m.earlyEntryShare >= 0.3) parts.push("It often gets in early.");
  if (m.medianHoldHours !== null) {
    if (m.medianHoldHours < 2) parts.push("It rarely stays in a position for long.");
    else if (m.medianHoldHours > 72) parts.push("It tends to hold for days, not minutes.");
  }
  if (m.winRate !== null && m.closedPositions >= 5) {
    if (m.winRate >= 0.55) parts.push(`More of its closed trades made money than lost it (${pct(m.winRate * 100)} win rate).`);
    else if (m.winRate < 0.4) parts.push(`Most of its closed trades did not make money (${pct(m.winRate * 100)} win rate).`);
  }
  if (m.medianBuyUsd !== null) parts.push(`Typical buy size is around ${usd(m.medianBuyUsd)}.`);
  const tail: Record<string, string> = {
    sniper: "A hunter, not a holder.",
    flipper: "A fast-moving trader, not a patient holder.",
    diamond: "Conviction over speed.",
    degen: "High risk, high variance.",
    narrative: "Follows the crowd's attention.",
    accumulator: "Slow and deliberate.",
    paper: "Protects capital, sometimes too early.",
    bot: "Impressive numbers, but not a wallet to copy by hand.",
  };
  parts.push(tail[p.id] ?? "");
  return parts.filter(Boolean).join(" ");
}
