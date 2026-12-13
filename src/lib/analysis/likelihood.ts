import "server-only";
import { getMarketSample } from "../coingecko/onchain";
import { launchpadFromAddress, MAJOR_TOKENS } from "../solana";
import type { BuyVerdict, FactorResult, MatchResult, TokenAnalysis, WalletAnalysis } from "../types";
import { duration, pct, usd } from "../format";

/**
 * PERSONA buying-likelihood engine.
 *
 * 1. Every token is described by five features at the moment of decision:
 *    market cap (log10), age since launch (log10 hours), liquidity (log10),
 *    launchpad origin, and whether it is a long-tail memecoin.
 *    For the wallet's past buys we use the entry market cap (entry price x supply) and the
 *    entry age (first buy time minus the token's first pool creation time).
 * 2. The wallet's "buy profile" is the distribution of those features over its past buys.
 * 3. Match score = weighted average of per-feature similarity between the token and the profile.
 *    Numeric features use a Gaussian similarity around the wallet's median, scaled by its spread (IQR).
 *    Categorical features use the share of past buys with the same value.
 * 4. Calibration (per wallet): we score each past buy against a profile built WITHOUT it
 *    (leave-one-out) and score a sample of current Solana tokens the wallet did NOT buy
 *    (CoinGecko trending + new pools). AUC tells us how well the score separates the two.
 * 5. Buy likelihood = P(buy | score) from a logistic (Platt) calibration fitted per wallet on those
 *    two score sets with equal class weights (a balanced prior). It is monotonic in the score. It is only shown when there are >= 8 past buys, >= 15
 *    comparison tokens and AUC >= 0.65. Otherwise only the verdict band and match score are shown.
 */

import { WEIGHTS, computeLikelihood, log, type Features } from "./likelihood-core";

function buyFeatures(b: WalletAnalysis["profile"]["buys"][number]): Features {
  const age = b.preGraduation ? 0 : b.entryAgeHours;
  return {
    mcap: log(b.entryMcapUsd),
    age: age !== null ? Math.log10(1 + age) : null,
    liq: log(b.liquidityUsd),
    launchpad: b.launchpad ?? "none",
    meme: b.isMeme,
  };
}

function tokenFeatures(t: TokenAnalysis): Features {
  return {
    mcap: log(t.marketCapUsd),
    age: t.ageHours !== null ? Math.log10(1 + t.ageHours) : null,
    liq: log(t.liquidityUsd),
    launchpad: t.launchpad ?? "none",
    meme: t.isMeme,
  };
}


const fmtAge = (logAge: number) => duration(Math.pow(10, logAge) - 1);
const fmtUsd = (logV: number) => usd(Math.pow(10, logV));

export async function predictBuy(w: WalletAnalysis, t: TokenAnalysis): Promise<MatchResult> {
  const positives = w.profile.buys.filter((b) => !MAJOR_TOKENS.has(b.token) && b.known).map(buyFeatures);
  const target = tokenFeatures(t);
  const traded = w.profile.buys.find((b) => b.token === t.address);
  const sold = w.tokenSet.includes(t.address) && !traded;

  // Negatives: current Solana market tokens this wallet did not trade.
  const tradedSet = new Set(w.tokenSet);
  const sample = await getMarketSample();
  const negatives: Features[] = sample
    .filter((p) => p.baseTokenAddress && !tradedSet.has(p.baseTokenAddress) && p.baseTokenAddress !== t.address && !MAJOR_TOKENS.has(p.baseTokenAddress))
    .map((p) => {
      const created = p.createdAt ? Date.parse(p.createdAt) : NaN;
      const ageH = Number.isFinite(created) ? (Date.now() - created) / 3_600_000 : null;
      const cap = p.marketCapUsd ?? p.fdvUsd;
      return {
        mcap: log(cap),
        age: ageH !== null ? Math.log10(1 + ageH) : null,
        liq: log(p.reserveUsd),
        launchpad: launchpadFromAddress(p.baseTokenAddress!) ?? "none",
        meme: (cap ?? 0) < 1e9,
      };
    });

  const r = computeLikelihood(positives, negatives, target);
  const numericProfiled = (["mcap", "age", "liq"] as const).filter((k) => r.profile.num[k]).length;
  const enough = positives.length >= 5 && numericProfiled >= 2 && r.score !== null && r.coverage >= 0.5;
  const reliable = enough && positives.length >= 8 && r.negScores.length >= 15 && (r.auc ?? 0) >= 0.65;

  // ---------- Factors ----------
  const factors: FactorResult[] = [];
  const pn = r.profile.num;
  factors.push({
    id: "mcap",
    label: "Market cap",
    weight: WEIGHTS.mcap,
    similarity: r.sims.mcap,
    walletTypical: pn.mcap ? `${fmtUsd(pn.mcap.lo)} to ${fmtUsd(pn.mcap.hi)} at entry` : "not measurable",
    token: usd(t.marketCapUsd),
  });
  factors.push({
    id: "age",
    label: "Token age",
    weight: WEIGHTS.age,
    similarity: r.sims.age,
    walletTypical: pn.age ? `${fmtAge(pn.age.lo)} to ${fmtAge(pn.age.hi)} after launch` : "not measurable",
    token: duration(t.ageHours),
  });
  factors.push({
    id: "liq",
    label: "Liquidity",
    weight: WEIGHTS.liq,
    similarity: r.sims.liq,
    walletTypical: pn.liq ? `${fmtUsd(pn.liq.lo)} to ${fmtUsd(pn.liq.hi)}` : "not measurable",
    token: usd(t.liquidityUsd),
  });
  const lpShare = positives.length ? (r.profile.launchpad.get(target.launchpad) ?? 0) / positives.length : null;
  factors.push({
    id: "launchpad",
    label: "Launch platform",
    weight: WEIGHTS.launchpad,
    similarity: r.sims.launchpad,
    walletTypical: (() => {
      const top = [...r.profile.launchpad.entries()].sort((a, b) => b[1] - a[1])[0];
      return top ? `${pct((top[1] / Math.max(1, positives.length)) * 100)} ${top[0] === "none" ? "non-launchpad tokens" : `${top[0]} tokens`}` : "n/a";
    })(),
    token: target.launchpad === "none" ? "not a launchpad token" : target.launchpad,
  });
  factors.push({
    id: "meme",
    label: "Token type",
    weight: WEIGHTS.meme,
    similarity: r.sims.meme,
    walletTypical: `${pct(r.profile.meme * 100)} memecoins`,
    token: target.meme ? "memecoin / long-tail" : "established asset",
  });

  // ---------- Reasons ----------
  const whyBuy: string[] = [];
  const whyNot: string[] = [];
  const s = r.sims;
  if (s.mcap !== null && pn.mcap) {
    if (s.mcap >= 0.6) whyBuy.push(`Its market cap (${usd(t.marketCapUsd)}) is within the range this wallet usually buys at (${fmtUsd(pn.mcap.lo)} to ${fmtUsd(pn.mcap.hi)}).`);
    else if (s.mcap <= 0.3)
      whyNot.push(`Its market cap (${usd(t.marketCapUsd)}) is ${target.mcap! > pn.mcap.med ? "well above" : "well below"} what this wallet usually buys at (${fmtUsd(pn.mcap.lo)} to ${fmtUsd(pn.mcap.hi)}).`);
  }
  if (s.age !== null && pn.age) {
    if (s.age >= 0.7) whyBuy.push(`The wallet usually buys tokens ${fmtAge(pn.age.med)} after launch, and this token is at a similar stage (${duration(t.ageHours)} old).`);
    else if (s.age <= 0.3)
      whyNot.push(
        target.age! > pn.age.med
          ? `This token is ${duration(t.ageHours)} old. The wallet usually buys much earlier, around ${fmtAge(pn.age.med)} after launch.`
          : `This token is very new (${duration(t.ageHours)}). The wallet usually waits until about ${fmtAge(pn.age.med)} after launch.`,
      );
  }
  if (s.liq !== null && pn.liq) {
    if (s.liq >= 0.6) whyBuy.push(`Liquidity (${usd(t.liquidityUsd)}) matches what it typically trades.`);
    else if (s.liq <= 0.3)
      whyNot.push(`Liquidity (${usd(t.liquidityUsd)}) is ${target.liq! < pn.liq.med ? "below" : "above"} its usual preference (${fmtUsd(pn.liq.lo)} to ${fmtUsd(pn.liq.hi)}).`);
  }
  if (lpShare !== null && target.launchpad !== "none" && lpShare >= 0.4) whyBuy.push(`${pct(lpShare * 100)} of its past buys were ${target.launchpad} tokens, like this one.`);
  if (lpShare !== null && target.launchpad !== "none" && lpShare < 0.1) whyNot.push(`It rarely buys ${target.launchpad} tokens (${pct(lpShare * 100)} of past buys).`);
  if (target.meme && r.profile.meme >= 0.7) whyBuy.push(`Memecoins are its usual hunting ground (${pct(r.profile.meme * 100)} of buys).`);
  if (target.meme && r.profile.meme < 0.3) whyNot.push(`It mostly trades established assets, not memecoins (${pct(r.profile.meme * 100)} memecoin buys).`);
  if (!target.meme && r.profile.meme > 0.8) whyNot.push("It mostly trades memecoins, and this is an established asset.");

  const dormant = w.profile.dormantDays;
  if (dormant !== null && dormant > 30) whyNot.push(`The wallet has not swapped in ${Math.round(dormant)} days.`);
  else if (dormant !== null && dormant <= 2) whyBuy.push("It is actively trading right now (swapped in the last 48 hours).");
  if (t.risk.label === "EXTREME RISK" && (w.metrics.lowLiquidityShare ?? 0) < 0.3) whyNot.push("This token carries extreme risk flags, and this wallet mostly avoids very risky tokens.");

  // ---------- Verdict ----------
  let verdict: BuyVerdict;
  const prob = reliable && r.probability !== null ? Math.round(r.probability * 100) : null;
  const ms = r.score !== null ? Math.round(r.score * 100) : null;
  if (!enough) verdict = "NOT ENOUGH INFORMATION";
  else {
    const basis = prob ?? ms!;
    const hi = prob !== null ? 65 : 62;
    const lo = prob !== null ? 40 : 38;
    verdict = basis >= hi ? "LIKELY TO BUY" : basis >= lo ? "MAY BUY" : "UNLIKELY TO BUY";
    if (dormant !== null && dormant > 30) verdict = verdict === "LIKELY TO BUY" ? "MAY BUY" : "UNLIKELY TO BUY";
  }

  // ---------- What to expect ----------
  const m = w.metrics;
  const expect: { label: string; value: string }[] = [];
  if (m.earlyEntryShare !== null)
    expect.push({
      label: "Likely entry style",
      value:
        m.earlyEntryShare >= 0.4
          ? `Early entry. ${pct(m.earlyEntryShare * 100)} of its measured entries came within a day of launch.`
          : `Momentum entry. It usually buys after a token has been trading for a while.`,
    });
  if (m.medianHoldHours !== null)
    expect.push({ label: "Typical holding", value: `${m.medianHoldHours < 24 ? "Short-term" : "Longer-term"}: usually holds about ${duration(m.medianHoldHours)} before first selling.` });
  if (m.medianBuyUsd !== null && w.overview.buys >= 5) expect.push({ label: "Historical position size", value: `Around ${usd(m.medianBuyUsd)} per buy (median of ${w.overview.buys} buys).` });
  const soldBuys = w.profile.buys.filter((b) => b.sellCount > 0);
  if (soldBuys.length >= 3) {
    const multi = soldBuys.filter((b) => b.sellCount >= 2).length / soldBuys.length;
    expect.push({
      label: "Likely exit behaviour",
      value: `${multi >= 0.5 ? "Scales out over several sells" : "Usually exits in one go"}${m.quickExitShare !== null ? `, and ${pct(m.quickExitShare * 100)} of exits happen within an hour of buying` : ""}.`,
    });
  }

  // ---------- Text ----------
  const alreadyTraded = traded
    ? { buys: traded.buyCount, sells: traded.sellCount, firstBuyAt: traded.firstBuyAt, buyUsd: traded.buyUsd }
    : sold
      ? { buys: 0, sells: 1, firstBuyAt: null, buyUsd: 0 }
      : null;

  const lowest = factors.filter((f) => f.similarity !== null).sort((a, b) => (a.similarity ?? 1) - (b.similarity ?? 1))[0];
  const biggestMismatch = lowest && (lowest.similarity ?? 1) < 0.5 ? `${lowest.label}: wallet usually ${lowest.walletTypical}, token is ${lowest.token}.` : null;
  const mainRisk = t.risk.reasons[0] ?? null;

  let explanation: string;
  if (verdict === "NOT ENOUGH INFORMATION") {
    explanation =
      positives.length < 5
        ? `PERSONA found only ${positives.length} past token buy${positives.length === 1 ? "" : "s"} it could measure for this wallet in the last ${w.window.days} days. That is not enough to estimate its preferences honestly.`
        : "CoinGecko does not have enough data about this token (market cap, age or liquidity) to compare it with the wallet's history.";
  } else {
    const good = whyBuy.length;
    const bad = whyNot.length;
    const lead =
      verdict === "LIKELY TO BUY"
        ? "This token matches many of the wallet's historical buying preferences."
        : verdict === "MAY BUY"
          ? "This token matches some of the wallet's habits but not all of them."
          : "This token looks different from what this wallet usually buys.";
    explanation = `${lead} Based on ${positives.length} past buys, ${good} signal${good === 1 ? "" : "s"} point towards a buy and ${bad} point${bad === 1 ? "s" : ""} against.`;
  }
  if (alreadyTraded) explanation = `Observed fact: this wallet has already traded this token in the last ${w.window.days} days. ${explanation}`;

  const headline =
    verdict === "LIKELY TO BUY"
      ? "Strong behavioural match. This wallet has repeatedly bought tokens with similar characteristics."
      : verdict === "MAY BUY"
        ? "Partial match. Some of this token's traits fit the wallet's habits."
        : verdict === "UNLIKELY TO BUY"
          ? "Weak match. This token is outside the wallet's usual pattern."
          : "Not enough history to make an honest call.";

  return {
    wallet: { address: w.address, personality: w.personality, verdict: w.verdict.label, summary: w.summary },
    token: { address: t.address, name: t.name, symbol: t.symbol, imageUrl: t.imageUrl, personality: t.personality, risk: t.risk.label },
    verdict,
    matchScore: enough ? ms : null,
    probability: verdict === "NOT ENOUGH INFORMATION" ? null : prob,
    calibration: {
      positives: r.posScores.length,
      negatives: r.negScores.length,
      auc: r.auc !== null ? Math.round(r.auc * 100) / 100 : null,
      reliable,
      note: reliable
        ? `Back-tested on this wallet: the score separated its ${r.posScores.length} past buys from ${r.negScores.length} current Solana tokens it did not buy with an AUC of ${(r.auc ?? 0).toFixed(2)} (1.0 is perfect, 0.5 is a coin flip). The percentage is a logistic calibration of the match score on that back-test, assuming an even chance before looking at the token, so read it as: compared with a typical token trading on Solana right now, how likely is this wallet to pick this one.`
        : enough
          ? `The match score could not be reliably back-tested for this wallet (${r.posScores.length} past buys, ${r.negScores.length} comparison tokens${r.auc !== null ? `, AUC ${r.auc.toFixed(2)}` : ""}), so no percentage likelihood is shown.`
          : "Not enough data to back-test.",
    },
    alreadyTraded,
    explanation,
    whyBuy: whyBuy.slice(0, 5),
    whyNot: whyNot.slice(0, 5),
    expect,
    factors,
    biggestMismatch,
    mainRisk,
    headline,
    generatedAt: new Date().toISOString(),
  };
}

export type { Features } from "./likelihood-core";
