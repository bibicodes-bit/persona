import type { TokenAnalysis, TokenRisk, Trait } from "../types";
import { duration, pct, usd } from "../format";
import { clamp } from "./stats";

/** Pure token personality + risk rules (no I/O, unit tested). */

const lin = (v: number | null, lo: number, hi: number) => (v === null ? 0 : clamp((v - lo) / (hi - lo)));

export function tokenTraits(a: TokenAnalysis): Trait[] {
  const t: Trait[] = [];
  const act = a.activity;
  const buyRatio = act.buys24h !== null && act.sells24h !== null && act.buys24h + act.sells24h > 0 ? act.buys24h / (act.buys24h + act.sells24h) : null;
  const turnover = a.volume24h !== null && a.liquidityUsd ? a.volume24h / a.liquidityUsd : null;
  const liqRatio = a.liquidityUsd !== null && a.marketCapUsd ? a.liquidityUsd / a.marketCapUsd : null;

  if (!a.isMeme && (a.marketCapUsd ?? 0) >= 1e9) {
    t.push({ id: "established", name: "ESTABLISHED ASSET", short: "Large, mature market. Not a typical memecoin.", score: 90, evidence: `Market cap of ${usd(a.marketCapUsd)} with deep liquidity of ${usd(a.liquidityUsd)}.` });
  }

  if (a.ageHours !== null) {
    const young = 1 - lin(a.ageHours, 24 * 3, 24 * 14);
    const growth = a.holdersChange7dPct !== null ? lin(a.holdersChange7dPct, 0, 40) : buyRatio !== null ? lin(buyRatio, 0.5, 0.65) : 0;
    const liqOk = a.liquidityUsd !== null ? lin(a.liquidityUsd, 20_000, 150_000) : 0;
    t.push({
      id: "early_gem",
      name: "EARLY GEM",
      short: "Promising early activity, but unproven.",
      score: Math.round(100 * (0.45 * young + 0.35 * growth + 0.2 * liqOk) * (a.isMeme ? 1 : 0.5)),
      evidence: `Launched ${duration(a.ageHours)} ago${a.holdersChange7dPct !== null ? `, holders ${pct(a.holdersChange7dPct, { sign: true })} over 7 days` : ""}, liquidity ${usd(a.liquidityUsd)}.`,
    });
  }

  if (a.top10Pct !== null) {
    t.push({
      id: "whale",
      name: "WHALE PLAYGROUND",
      short: "A small number of wallets hold a large share.",
      score: Math.round(100 * lin(a.top10Pct, 30, 70)),
      evidence: `The top 10 holders control ${pct(a.top10Pct)} of supply.`,
    });
    if (a.holders !== null && a.ageHours !== null) {
      const s = 0.4 * (1 - lin(a.top10Pct, 20, 45)) + 0.35 * lin(a.holders, 1500, 20000) + 0.25 * lin(a.ageHours, 24 * 7, 24 * 60);
      t.push({
        id: "community",
        name: "COMMUNITY DRIVEN",
        short: "Distributed ownership and sustained activity.",
        score: Math.round(100 * s),
        evidence: `${a.holders.toLocaleString()} holders, top 10 hold ${pct(a.top10Pct)}, active for ${duration(a.ageHours)}.`,
      });
    }
  }

  const absMove = Math.max(Math.abs(a.priceChange.h24 ?? 0), Math.abs(a.priceChange.h6 ?? 0) * 1.5);
  if (a.priceChange.h24 !== null || turnover !== null) {
    const s = 0.55 * lin(absMove, 30, 150) + 0.45 * lin(turnover, 2, 15);
    t.push({
      id: "fast_burner",
      name: "FAST BURNER",
      short: "Intense speculation and rapid price moves.",
      score: Math.round(100 * s * (a.isMeme ? 1 : 0.4)),
      evidence: `Price moved ${pct(a.priceChange.h24, { sign: true })} in 24h and daily volume is ${turnover !== null ? `${turnover.toFixed(1)}x` : "n/a"} its liquidity.`,
    });
  }

  if (a.holdersChange7dPct !== null && buyRatio !== null) {
    const flat = 1 - lin(Math.abs(a.priceChange.h24 ?? 0), 10, 40);
    const s = 0.4 * lin(a.holdersChange7dPct, 3, 25) + 0.3 * lin(buyRatio, 0.5, 0.62) + 0.3 * flat;
    t.push({
      id: "stealth",
      name: "STEALTH ACCUMULATION",
      short: "Holdings are growing quietly.",
      score: Math.round(100 * s),
      evidence: `Holder count ${pct(a.holdersChange7dPct, { sign: true })} over 7 days while price moved ${pct(a.priceChange.h24, { sign: true })} in 24h and ${pct(buyRatio * 100)} of trades were buys.`,
    });
  }

  if (liqRatio !== null || turnover !== null) {
    const s = 0.6 * (liqRatio !== null ? 1 - lin(liqRatio, 0.01, 0.06) : 0) + 0.4 * lin(turnover, 5, 25);
    t.push({
      id: "liquidity_trap",
      name: "LIQUIDITY TRAP",
      short: "Thin liquidity relative to trading interest.",
      score: Math.round(100 * s * (a.liquidityUsd !== null && a.liquidityUsd > 500_000 ? 0.4 : 1)),
      evidence: `Liquidity is ${liqRatio !== null ? pct(liqRatio * 100) : "n/a"} of market cap (${usd(a.liquidityUsd)}).`,
    });
  }

  if (buyRatio !== null) {
    const sellPressure = 1 - lin(buyRatio, 0.38, 0.5);
    const holdersDown = a.holdersChange7dPct !== null ? 1 - lin(a.holdersChange7dPct, -10, 0) : 0;
    const priceDown = 1 - lin(a.priceChange.h24, -40, 0);
    const largeSell = act.largeSellsUsd !== null && act.largeBuysUsd !== null && act.largeSellsUsd > act.largeBuysUsd * 1.5 ? 1 : 0;
    const s = 0.35 * sellPressure + 0.25 * holdersDown + 0.25 * priceDown + 0.15 * largeSell;
    t.push({
      id: "distribution",
      name: "DISTRIBUTION PHASE",
      short: "Patterns consistent with holders selling.",
      score: Math.round(100 * s),
      evidence: `${pct((1 - buyRatio) * 100)} of 24h trades were sells and price moved ${pct(a.priceChange.h24, { sign: true })}.`,
    });
  }

  return t.sort((x, y) => y.score - x.score);
}

export function tokenRisk(a: TokenAnalysis): TokenAnalysis["risk"] {
  if (a.priceUsd === null && a.liquidityUsd === null) return { label: "INSUFFICIENT DATA", score: 0, reasons: ["CoinGecko has no price or liquidity data for this token."] };
  let s = 0;
  const reasons: string[] = [];
  const add = (pts: number, r: string) => {
    s += pts;
    reasons.push(r);
  };
  const enabled = (v: string | null) => v !== null && v !== "no" && v !== "" && v !== "false";
  if (a.isHoneypot === true) add(6, "Flagged as a possible honeypot (you may not be able to sell).");
  if (enabled(a.mintAuthority)) add(3, "Mint authority is still active: new tokens can be created, diluting holders.");
  if (enabled(a.freezeAuthority)) add(3, "Freeze authority is still active: holder accounts could be frozen.");
  if (a.liquidityUsd !== null) {
    if (a.liquidityUsd < 10_000) add(4, `Very low liquidity (${usd(a.liquidityUsd)}). Even small sells move the price a lot.`);
    else if (a.liquidityUsd < 50_000) add(2, `Low liquidity (${usd(a.liquidityUsd)}).`);
    else if (a.liquidityUsd < 150_000) add(1, `Modest liquidity (${usd(a.liquidityUsd)}).`);
  }
  if (a.top10Pct !== null) {
    if (a.top10Pct > 60) add(3, `Top 10 holders own ${pct(a.top10Pct)} of supply.`);
    else if (a.top10Pct > 40) add(1, `Top 10 holders own ${pct(a.top10Pct)} of supply.`);
  }
  if (a.developerHoldingPct !== null && a.developerHoldingPct > 10) add(2, `The developer wallet holds ${pct(a.developerHoldingPct)} of supply.`);
  if (a.ageHours !== null) {
    if (a.ageHours < 24) add(2, `Brand new: launched ${duration(a.ageHours)} ago.`);
    else if (a.ageHours < 24 * 7) add(1, `Young token: launched ${duration(a.ageHours)} ago.`);
  }
  if (a.gtScore !== null && a.gtScore < 30) add(1, `Low GeckoTerminal trust score (${Math.round(a.gtScore)}/100).`);
  if (Math.abs(a.priceChange.h24 ?? 0) > 80) add(1, `Extreme price swing of ${pct(a.priceChange.h24, { sign: true })} in 24h.`);
  const act = a.activity;
  if (act.buys24h !== null && act.sells24h !== null && act.sells24h > act.buys24h * 1.5 && act.sells24h > 50) add(1, "Sellers clearly outnumber buyers over 24h.");

  const missingSecurity = a.mintAuthority === null && a.freezeAuthority === null && a.top10Pct === null;
  let label: TokenRisk;
  if (s >= 9) label = "EXTREME RISK";
  else if (s >= 5) label = "HIGH RISK";
  else if (s >= 2) label = "MODERATE RISK";
  else label = missingSecurity ? "MODERATE RISK" : "LOWER OBSERVED RISK";
  if (missingSecurity) reasons.push("Security checks (mint, freeze, holder concentration) were not available, so risk could be understated.");
  if (!reasons.length) reasons.push("No major red flags in the data CoinGecko provides. That does not make it safe.");
  return { label, score: s, reasons };
}

export function goodConcernsChecks(a: TokenAnalysis) {
  const good: string[] = [];
  const concerns: string[] = [];
  const checks: string[] = [];
  if (a.mintAuthority === "no") good.push("Mint authority is renounced: supply cannot be increased.");
  if (a.freezeAuthority === "no") good.push("Freeze authority is renounced: wallets cannot be frozen.");
  if (a.liquidityUsd !== null && a.liquidityUsd >= 150_000) good.push(`Healthy liquidity of ${usd(a.liquidityUsd)}.`);
  if (a.top10Pct !== null && a.top10Pct <= 30) good.push(`Ownership is fairly spread out (top 10 hold ${pct(a.top10Pct)}).`);
  if (a.holdersChange7dPct !== null && a.holdersChange7dPct > 5) good.push(`Holder count grew ${pct(a.holdersChange7dPct, { sign: true })} over 7 days.`);
  if (a.holders !== null && a.holders >= 5000) good.push(`${a.holders.toLocaleString()} holders.`);
  if (a.gtScore !== null && a.gtScore >= 70) good.push(`Good GeckoTerminal trust score (${Math.round(a.gtScore)}/100).`);
  if (a.ageHours !== null && a.ageHours > 24 * 30) good.push(`Has been trading for ${duration(a.ageHours)}.`);

  for (const r of a.risk.reasons) if (!r.startsWith("No major")) concerns.push(r);
  if (a.holdersChange7dPct !== null && a.holdersChange7dPct < -5) concerns.push(`Holder count fell ${pct(a.holdersChange7dPct)} over 7 days.`);

  checks.push("Check who the top holders are. Large shares may belong to the team, an exchange or the liquidity pool.");
  if (a.liquidityUsd !== null && a.liquidityUsd < 100_000) checks.push("Size your trade to the liquidity: a large order will move the price against you.");
  if (a.ageHours !== null && a.ageHours < 24 * 7) checks.push("New tokens can lose most of their value quickly. Only use money you can afford to lose.");
  checks.push("Verify the token address from an official source before buying. Copycat tokens are common.");
  if (a.mintAuthority === null || a.freezeAuthority === null) checks.push("Confirm mint and freeze authority status on a Solana explorer.");
  return { good: good.slice(0, 5), concerns: concerns.slice(0, 5), checks: checks.slice(0, 4) };
}

export function tokenSummary(a: TokenAnalysis): string {
  const name = a.symbol ? `$${a.symbol}` : "This token";
  const p = a.personality;
  const lines: Record<string, string> = {
    established: `${name} is a large, established market rather than a fresh memecoin.`,
    early_gem: `${name} is young and showing early traction, but it has not proven itself yet.`,
    whale: `${name} is dominated by a handful of big wallets. Their moves will drive the price.`,
    community: `${name} has a broad holder base and steady activity.`,
    fast_burner: `${name} is moving fast. Heavy speculation and big swings.`,
    stealth: `${name} is quietly gaining holders without a big price move yet.`,
    liquidity_trap: `${name} has a lot of trading interest but thin liquidity. Getting out could be hard.`,
    distribution: `${name} shows signs of holders selling into the market.`,
  };
  const first = p ? lines[p.id] : `${name} does not fit a clear pattern right now.`;
  const second = `Risk reading: ${a.risk.label.toLowerCase()}.`;
  return `${first} ${second}`;
}

