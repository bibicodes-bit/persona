import type { CompareResult, WalletAnalysis } from "../types";
import { duration, pct, usd } from "../format";

/** Wilson score lower bound (95%) for a win rate. Penalises small samples. */
function wilsonLower(wins: number, n: number) {
  if (n === 0) return 0;
  const z = 1.96;
  const p = wins / n;
  return (p + (z * z) / (2 * n) - z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / (1 + (z * z) / n);
}

/**
 * Follow-worthiness score (0-100). Deliberately NOT based on PnL alone:
 *   35% performance (win rate + realised PnL direction/size)
 *   25% consistency (Wilson lower bound of win rate, punishes tiny samples)
 *   20% risk control (share of buys NOT in sub-$50K liquidity tokens)
 *   20% track-record depth (closed positions, capped at 30)
 */
export function followScore(w: WalletAnalysis): { score: number | null; parts: Record<string, number> } {
  const m = w.metrics;
  if (w.verdict.label === "INSUFFICIENT DATA" || m.closedPositions < 3) return { score: null, parts: {} };
  const winRate = m.winRate ?? 0;
  const pnl = w.overview.realizedPnlUsd ?? 0;
  const pnlScore = 0.5 + 0.5 * Math.tanh(pnl / 10_000);
  const perf = 0.6 * winRate + 0.4 * pnlScore;
  const consistency = wilsonLower(m.wins, m.closedPositions);
  const risk = 1 - (m.lowLiquidityShare ?? 0.5);
  const depth = Math.min(1, m.closedPositions / 30);
  const score = Math.round(100 * (0.35 * perf + 0.25 * consistency + 0.2 * risk + 0.2 * depth));
  return { score, parts: { perf, consistency, risk, depth } };
}

export function compareWallets(a: WalletAnalysis, b: WalletAnalysis): CompareResult {
  const sa = followScore(a);
  const sb = followScore(b);
  const ma = a.metrics;
  const mb = b.metrics;

  const edge = (x: number | null, y: number | null, higherBetter = true): "a" | "b" | "tie" | null => {
    if (x === null || y === null) return null;
    if (Math.abs(x - y) < 1e-9) return "tie";
    return (x > y) === higherBetter ? "a" : "b";
  };

  const breakdown: CompareResult["breakdown"] = [
    { label: "Realised PnL", a: usd(a.overview.realizedPnlUsd, { sign: true }), b: usd(b.overview.realizedPnlUsd, { sign: true }), edge: edge(a.overview.realizedPnlUsd, b.overview.realizedPnlUsd) },
    { label: "Win rate", a: ma.winRate !== null ? pct(ma.winRate * 100) : "n/a", b: mb.winRate !== null ? pct(mb.winRate * 100) : "n/a", edge: edge(ma.winRate, mb.winRate) },
    { label: "Winning / losing trades", a: `${ma.wins} / ${ma.losses}`, b: `${mb.wins} / ${mb.losses}`, edge: null },
    { label: "Typical hold", a: duration(ma.medianHoldHours), b: duration(mb.medianHoldHours), edge: null },
    { label: "Swaps per active day", a: a.overview.tradesPerActiveDay?.toFixed(1) ?? "n/a", b: b.overview.tradesPerActiveDay?.toFixed(1) ?? "n/a", edge: null },
    { label: "Early entries", a: ma.earlyEntryShare !== null ? pct(ma.earlyEntryShare * 100) : "n/a", b: mb.earlyEntryShare !== null ? pct(mb.earlyEntryShare * 100) : "n/a", edge: edge(ma.earlyEntryShare, mb.earlyEntryShare) },
    { label: "Typical buy size", a: usd(ma.medianBuyUsd), b: usd(mb.medianBuyUsd), edge: null },
    { label: "Low-liquidity buys (risk)", a: ma.lowLiquidityShare !== null ? pct(ma.lowLiquidityShare * 100) : "n/a", b: mb.lowLiquidityShare !== null ? pct(mb.lowLiquidityShare * 100) : "n/a", edge: edge(ma.lowLiquidityShare, mb.lowLiquidityShare, false) },
    { label: "Largest holding share", a: ma.concentrationPct !== null ? pct(ma.concentrationPct) : "n/a", b: mb.concentrationPct !== null ? pct(mb.concentrationPct) : "n/a", edge: null },
    { label: "Memecoin share", a: ma.memeShare !== null ? pct(ma.memeShare * 100) : "n/a", b: mb.memeShare !== null ? pct(mb.memeShare * 100) : "n/a", edge: null },
    { label: "Closed positions (track record)", a: String(ma.closedPositions), b: String(mb.closedPositions), edge: edge(ma.closedPositions, mb.closedPositions) },
  ];

  let result: CompareResult["result"];
  let explanation: string;
  if (sa.score === null || sb.score === null) {
    result = "INSUFFICIENT DATA";
    const which = sa.score === null && sb.score === null ? "Neither wallet has" : sa.score === null ? "Wallet A does not have" : "Wallet B does not have";
    explanation = `${which} enough closed trades to compare fairly. PERSONA needs at least a few closed positions with recorded profit or loss.`;
  } else if (Math.abs(sa.score - sb.score) < 8) {
    result = "BOTH HAVE DIFFERENT STRENGTHS";
    explanation = strengthsText(a, b, sa.parts, sb.parts);
  } else {
    const aWins = sa.score > sb.score;
    result = aWins ? "WALLET A HAS THE EDGE" : "WALLET B HAS THE EDGE";
    explanation = edgeText(aWins ? "A" : "B", aWins ? a : b, aWins ? b : a, aWins ? sa.parts : sb.parts, aWins ? sb.parts : sa.parts);
  }

  const pa = a.personality?.name ?? "UNCLASSIFIED";
  const pb = b.personality?.name ?? "UNCLASSIFIED";
  const styleDiff =
    pa === pb
      ? `Both wallets trade in a similar style (${pa}). The difference is in execution and results.`
      : `Wallet A trades like ${pa.toLowerCase().replace(/^the /, "a ")}, while Wallet B trades like ${pb.toLowerCase().replace(/^the /, "a ")}.`;

  // Common tokens
  const setB = new Set(b.tokenSet);
  const symA = new Map(a.profile.buys.map((x) => [x.token, x.symbol]));
  const symB = new Map(b.profile.buys.map((x) => [x.token, x.symbol]));
  const commonTokens = a.tokenSet.filter((t) => setB.has(t)).map((t) => ({ address: t, symbol: symA.get(t) ?? symB.get(t) ?? null }));

  const habits: string[] = [];
  const differences: string[] = [];
  if (ma.memeShare !== null && mb.memeShare !== null && ma.memeShare > 0.6 && mb.memeShare > 0.6) habits.push("Both focus on memecoins and long-tail tokens.");
  if (ma.launchpadShare !== null && mb.launchpadShare !== null && ma.launchpadShare > 0.4 && mb.launchpadShare > 0.4) habits.push("Both often buy launchpad tokens (such as pump.fun).");
  if (ma.topDex && ma.topDex === mb.topDex) habits.push(`Both trade most often on ${ma.topDex}.`);
  if (commonTokens.length) habits.push(`They have traded ${commonTokens.length} of the same token${commonTokens.length === 1 ? "" : "s"} in the last ${a.window.days} days.`);
  if (ma.earlyEntryShare !== null && mb.earlyEntryShare !== null)
    differences.push(
      Math.abs(ma.earlyEntryShare - mb.earlyEntryShare) < 0.1
        ? "Similar entry timing."
        : `Wallet ${ma.earlyEntryShare > mb.earlyEntryShare ? "A" : "B"} enters earlier (${pct(Math.max(ma.earlyEntryShare, mb.earlyEntryShare) * 100)} early entries vs ${pct(Math.min(ma.earlyEntryShare, mb.earlyEntryShare) * 100)}).`,
    );
  if (ma.medianHoldHours !== null && mb.medianHoldHours !== null)
    differences.push(`Wallet ${ma.medianHoldHours > mb.medianHoldHours ? "A" : "B"} holds longer (${duration(Math.max(ma.medianHoldHours, mb.medianHoldHours))} vs ${duration(Math.min(ma.medianHoldHours, mb.medianHoldHours))}).`);

  const advice: CompareResult["advice"] = [];
  const better = (x: number | null, y: number | null, hi = true) => (x === null || y === null ? null : (x > y) === hi ? "Wallet A" : "Wallet B");
  const perfBetter = better(a.overview.realizedPnlUsd, b.overview.realizedPnlUsd);
  if (perfBetter) advice.push({ label: "Stronger historical performance", value: perfBetter });
  const consBetter = sa.parts.consistency !== undefined && sb.parts.consistency !== undefined ? better(sa.parts.consistency, sb.parts.consistency) : null;
  if (consBetter) advice.push({ label: "More consistent trading", value: consBetter });
  const riskier = better(ma.lowLiquidityShare, mb.lowLiquidityShare);
  if (riskier) advice.push({ label: "Takes greater risks", value: riskier });
  const fast = better(ma.medianHoldHours, mb.medianHoldHours, false);
  if (fast) advice.push({ label: "Better for fast, short-term traders", value: fast });
  const patient = fast ? (fast === "Wallet A" ? "Wallet B" : "Wallet A") : null;
  if (patient) advice.push({ label: "Better for patient traders", value: patient });

  return {
    a,
    b,
    scores: { a: sa.score, b: sb.score },
    breakdown,
    result,
    explanation: `${explanation} Neither wallet is guaranteed to make money in the future.`,
    styleDiff,
    common: { tokens: commonTokens.slice(0, 12), habits, differences },
    advice,
  };
}

function edgeText(label: string, w: WalletAnalysis, other: WalletAnalysis, p: Record<string, number>, q: Record<string, number>) {
  const r: string[] = [];
  if (p.consistency > q.consistency) r.push("a more consistent record of profitable closed trades");
  if (p.perf > q.perf) r.push("better overall results");
  if (p.risk > q.risk) r.push("less exposure to very thin, low-liquidity tokens");
  if (p.depth > q.depth) r.push("a longer track record");
  if ((w.metrics.earlyEntryShare ?? 0) > (other.metrics.earlyEntryShare ?? 0) + 0.1) r.push("more early entries");
  return `Wallet ${label} has ${r.length ? r.slice(0, 3).join(", ") : "a stronger combined score"}.`;
}

function strengthsText(a: WalletAnalysis, b: WalletAnalysis, pa: Record<string, number>, pb: Record<string, number>) {
  const aS: string[] = [];
  const bS: string[] = [];
  (pa.perf > pb.perf ? aS : bS).push("results");
  (pa.consistency > pb.consistency ? aS : bS).push("consistency");
  (pa.risk > pb.risk ? aS : bS).push("risk control");
  if ((a.metrics.earlyEntryShare ?? 0) !== (b.metrics.earlyEntryShare ?? 0)) ((a.metrics.earlyEntryShare ?? 0) > (b.metrics.earlyEntryShare ?? 0) ? aS : bS).push("early entries");
  return `The two wallets score closely overall. Wallet A is stronger on ${aS.join(", ") || "nothing in particular"}; Wallet B is stronger on ${bS.join(", ") || "nothing in particular"}.`;
}
