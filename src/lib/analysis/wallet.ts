import "server-only";
import {
  getTokensMulti,
  getWalletBalances,
  getWalletPnl,
  getWalletTrades,
  type TokenData,
  type Trade,
} from "../coingecko/onchain";
import { CoinGeckoError } from "../coingecko/client";
import { MAJOR_TOKENS, QUOTE_TOKENS, launchpadFromAddress } from "../solana";
import type { BuyRecord, Confidence, HeldToken, TimelineEvent, WalletAnalysis, WalletVerdict } from "../types";
import { median, share } from "./stats";
import { walletSummary, walletTraits } from "./personality";
import { duration, pct, usd } from "../format";

export const WINDOW_DAYS = 90;
const LOW_LIQ = 50_000;

type Leg = { token: string; side: "buy" | "sell"; ts: number; usd: number | null; amount: number | null; priceUsd: number | null; tx: string; dex: string | null };

/** Turn raw swaps into buy / sell legs of non-quote tokens. */
export function tradesToLegs(trades: Trade[]): Leg[] {
  const legs: Leg[] = [];
  for (const t of trades) {
    const ts = Date.parse(t.timestamp);
    const fromQuote = QUOTE_TOKENS.has(t.fromToken);
    const toQuote = QUOTE_TOKENS.has(t.toToken);
    if (fromQuote && toQuote) continue;
    const vol = t.volumeUsd;
    if (!toQuote) {
      const amt = t.toAmount;
      const p = t.priceToUsd ?? (vol && amt ? vol / amt : null);
      legs.push({ token: t.toToken, side: "buy", ts, usd: vol ?? (p && amt ? p * amt : null), amount: amt, priceUsd: p, tx: t.txHash, dex: t.poolDex });
    }
    if (!fromQuote) {
      const amt = t.fromAmount;
      const p = t.priceFromUsd ?? (vol && amt ? vol / amt : null);
      legs.push({ token: t.fromToken, side: "sell", ts, usd: vol ?? (p && amt ? p * amt : null), amount: amt, priceUsd: p, tx: t.txHash, dex: t.poolDex });
    }
  }
  return legs.sort((a, b) => a.ts - b.ts);
}

export function launchTime(t: TokenData | undefined): number | null {
  if (!t) return null;
  const times = t.topPools.map((p) => (p.createdAt ? Date.parse(p.createdAt) : NaN)).filter(Number.isFinite);
  return times.length ? Math.min(...times) : null;
}

export function isMemeToken(address: string, t: TokenData | undefined): boolean {
  if (MAJOR_TOKENS.has(address)) return false;
  if (launchpadFromAddress(address)) return true;
  if (!t) return false; // unknown to CoinGecko and not a launchpad mint: do not guess
  const cap = t?.marketCapUsd ?? t?.fdvUsd ?? null;
  return cap === null || cap < 1_000_000_000;
}

const memo = globalThis as unknown as { __walletMemo?: Map<string, { at: number; p: Promise<WalletAnalysis> }> };
const walletMemo = (memo.__walletMemo ??= new Map());

/** Cached entry point (5 minutes). */
export function analyzeWallet(address: string): Promise<WalletAnalysis> {
  const hit = walletMemo.get(address);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.p;
  const p = runWalletAnalysis(address);
  walletMemo.set(address, { at: Date.now(), p });
  p.catch(() => walletMemo.delete(address));
  return p;
}

async function runWalletAnalysis(address: string): Promise<WalletAnalysis> {
  const [tradeRes, balances, pnl] = await Promise.all([
    getWalletTrades(address, { days: WINDOW_DAYS, maxPages: 9 }),
    getWalletBalances(address),
    getWalletPnl(address),
  ]);
  if (!tradeRes.trades.length && !balances && !pnl && !tradeRes.complete) {
    throw new CoinGeckoError(
      "CoinGecko returned no wallet data. The wallet endpoints need an Analyst plan key or above.",
      502,
      "upstream",
    );
  }

  const notes: string[] = [];
  const trades = tradeRes.trades;
  if (!tradeRes.complete) notes.push(`Very active wallet: up to 900 swaps per 30-day period were analysed, so some older swaps in each month are not included.`);

  const legs = tradesToLegs(trades);
  const byToken = new Map<string, Leg[]>();
  for (const l of legs) {
    if (!byToken.has(l.token)) byToken.set(l.token, []);
    byToken.get(l.token)!.push(l);
  }

  // Metadata for traded tokens (most-traded first, capped).
  const ranked = [...byToken.entries()]
    .map(([tok, ls]) => [tok, ls.reduce((s, l) => s + (l.usd ?? 0), 0)] as const)
    .sort((a, b) => b[1] - a[1])
    .map(([tok]) => tok);
  const meta = await getTokensMulti(ranked.slice(0, 150));

  const balanceMap = new Map((balances?.balances ?? []).map((b) => [b.address, b]));
  const pnlMap = new Map((pnl?.tokens ?? []).map((t) => [t.address, t]));
  const symbolOf = (a: string) => meta.get(a)?.symbol ?? pnlMap.get(a)?.symbol ?? balanceMap.get(a)?.symbol ?? null;

  // Build per-token buy records.
  const buys: BuyRecord[] = [];
  for (const [tok, ls] of byToken) {
    const b = ls.filter((l) => l.side === "buy");
    const s = ls.filter((l) => l.side === "sell");
    if (!b.length) continue;
    const first = b[0];
    const m = meta.get(tok);
    const launch = launchTime(m);
    let entryAgeHours: number | null = null;
    let preGraduation = false;
    if (launch !== null) {
      const diff = (first.ts - launch) / 3_600_000;
      if (diff >= 0) entryAgeHours = diff;
      else if (launchpadFromAddress(tok) || m?.launchpad) preGraduation = true; // bought on bonding curve before main pool existed
    }
    const supply = m?.normalizedSupply ?? null;
    const entryMcap = first.priceUsd && supply ? first.priceUsd * supply : null;
    const firstSell = s.find((x) => x.ts >= first.ts);
    const bal = balanceMap.get(tok);
    buys.push({
      token: tok,
      symbol: symbolOf(tok),
      firstBuyAt: new Date(first.ts).toISOString(),
      buyCount: b.length,
      sellCount: s.length,
      buyUsd: b.reduce((x, l) => x + (l.usd ?? 0), 0),
      sellUsd: s.reduce((x, l) => x + (l.usd ?? 0), 0),
      entryMcapUsd: entryMcap,
      entryAgeHours,
      preGraduation,
      liquidityUsd: m?.totalReserveUsd ?? null,
      launchpad: launchpadFromAddress(tok) ?? (m?.launchpad ? "launchpad" : null),
      isMeme: isMemeToken(tok, m),
      holdHours: firstSell ? (firstSell.ts - first.ts) / 3_600_000 : null,
      stillHolding: balances ? Boolean(bal && (bal.balance ?? 0) > 0 && (bal.valueUsd ?? 1) > 0.5) : null,
      dex: first.dex,
      known: !!m,
    });
  }

  // ---------- Overview ----------
  const buyLegs = legs.filter((l) => l.side === "buy");
  const sellLegs = legs.filter((l) => l.side === "sell");
  const days = new Set(trades.map((t) => t.timestamp.slice(0, 10)));
  const perDayCount = new Map<string, number>();
  for (const t of trades) perDayCount.set(t.timestamp.slice(0, 10), (perDayCount.get(t.timestamp.slice(0, 10)) ?? 0) + 1);
  const lastTradeAt = trades.length ? trades[trades.length - 1].timestamp : null;
  const earliest = trades.length ? trades[0].timestamp : null;

  // ---------- Metrics ----------
  const closed = (pnl?.tokens ?? []).filter((t) => t.sellCount > 0 && t.realizedPnlUsd !== null && !QUOTE_TOKENS.has(t.address));
  const wins = closed.filter((t) => (t.realizedPnlUsd ?? 0) > 0).length;
  const losses = closed.filter((t) => (t.realizedPnlUsd ?? 0) < 0).length;
  const winRate = closed.length >= 3 ? wins / closed.length : null;

  const sold = buys.filter((b) => b.holdHours !== null);
  const holdHours = sold.map((b) => b.holdHours as number);
  const medianHoldHours = sold.length >= 3 ? median(holdHours) : null;
  const quickExitShare = sold.length >= 3 ? share(sold.filter((b) => (b.holdHours as number) <= 1).length, sold.length) : null;

  const measured = buys.filter((b) => b.isMeme && (b.entryAgeHours !== null || b.preGraduation));
  const early = measured.filter((b) => b.preGraduation || (b.entryAgeHours as number) <= 24).length;
  const earlyEntryShare = measured.length >= 3 ? early / measured.length : null;

  const knownBuys = buys.filter((b) => b.known || b.launchpad);
  const memeShare = knownBuys.length >= 3 ? share(knownBuys.filter((b) => b.isMeme).length, knownBuys.length) : null;
  const withLiq = buys.filter((b) => b.liquidityUsd !== null);
  const lowLiquidityShare = withLiq.length >= 3 ? share(withLiq.filter((b) => (b.liquidityUsd as number) < LOW_LIQ).length, withLiq.length) : null;
  const accumulationShare = buys.length >= 3 ? share(buys.filter((b) => b.buyCount >= 3 && b.sellCount <= 1).length, buys.length) : null;
  const launchpadShare = buys.length >= 3 ? share(buys.filter((b) => b.launchpad).length, buys.length) : null;

  const dexCount = new Map<string, number>();
  for (const l of buyLegs) if (l.dex) dexCount.set(l.dex, (dexCount.get(l.dex) ?? 0) + 1);
  const topDex = [...dexCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const buySizes = buyLegs.map((l) => l.usd).filter((v): v is number => v !== null && v > 0);
  const medianBuyUsd = buySizes.length >= 3 ? median(buySizes) : null;
  const entryCaps = buys.map((b) => b.entryMcapUsd).filter((v): v is number => v !== null && v > 0);
  const medianEntryMcapUsd = entryCaps.length >= 3 ? median(entryCaps) : null;

  // Holdings
  const holdings: HeldToken[] = [];
  let concentrationPct: number | null = null;
  if (balances) {
    const total = balances.totalValueUsd ?? balances.balances.reduce((s, b) => s + (b.valueUsd ?? 0), 0);
    for (const b of balances.balances.filter((x) => (x.valueUsd ?? 0) >= 1).slice(0, 12)) {
      holdings.push({
        address: b.address,
        symbol: b.symbol,
        name: b.name,
        valueUsd: b.valueUsd,
        change24h: b.change24h,
        sharePct: total ? ((b.valueUsd ?? 0) / total) * 100 : null,
      });
    }
    const risky = balances.balances.filter((b) => !QUOTE_TOKENS.has(b.address) && b.tokenType !== "native" && (b.valueUsd ?? 0) > 0);
    if (total && total > 0 && risky.length) concentrationPct = (Math.max(...risky.map((b) => b.valueUsd ?? 0)) / total) * 100;
  }

  // Recent vs historical behaviour
  let recentChange: string | null = null;
  const nowMs = Date.now();
  const recent = trades.filter((t) => nowMs - Date.parse(t.timestamp) <= 7 * 86400_000);
  const older = trades.filter((t) => nowMs - Date.parse(t.timestamp) > 7 * 86400_000);
  if (older.length >= 10) {
    const olderDays = Math.max(7, (nowMs - 7 * 86400_000 - Date.parse(older[0].timestamp)) / 86400_000);
    const rRate = recent.length / 7;
    const oRate = older.length / olderDays;
    if (recent.length === 0) recentChange = "Has gone quiet: no swaps in the last 7 days after earlier activity.";
    else if (rRate > oRate * 2.5) recentChange = `Much more active lately: ${rRate.toFixed(1)} swaps a day this week versus ${oRate.toFixed(1)} before.`;
    else if (rRate < oRate / 2.5) recentChange = `Slowing down: ${rRate.toFixed(1)} swaps a day this week versus ${oRate.toFixed(1)} before.`;
    else recentChange = "Recent activity is consistent with its usual pace.";
  }

  const dormantDays = lastTradeAt ? (nowMs - Date.parse(lastTradeAt)) / 86400_000 : null;

  const metrics: WalletAnalysis["metrics"] = {
    winRate,
    closedPositions: closed.length,
    wins,
    losses,
    medianBuyUsd,
    medianHoldHours,
    quickExitShare,
    earlyEntryShare,
    earlyMeasured: measured.length,
    memeShare,
    lowLiquidityShare,
    accumulationShare,
    launchpadShare,
    topDex,
    medianEntryMcapUsd,
    concentrationPct,
    recentChange,
  };

  const overview: WalletAnalysis["overview"] = {
    portfolioValueUsd: balances?.totalValueUsd ?? null,
    tokensHeld: balances?.totalHoldings ?? null,
    observedTrades: trades.length,
    buys: buyLegs.length,
    sells: sellLegs.length,
    uniqueTokensTraded: byToken.size,
    activeDays: days.size,
    tradesPerActiveDay: days.size ? trades.length / days.size : null,
    realizedPnlUsd: pnl?.totalRealizedUsd ?? null,
    unrealizedPnlUsd: pnl?.totalUnrealizedUsd ?? null,
    earliestObserved: earliest,
    lastTradeAt,
  };

  // ---------- Daily activity (last 30 days) and favourite categories ----------
  const daily: { day: string; swaps: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const day = new Date(nowMs - i * 86400_000).toISOString().slice(0, 10);
    daily.push({ day, swaps: perDayCount.get(day) ?? 0 });
  }
  const catCount = new Map<string, number>();
  for (const b of buys) {
    const label = MAJOR_TOKENS.has(b.token) ? "Established assets" : b.launchpad === "pump.fun" ? "pump.fun memecoins" : b.launchpad ? "Other launchpad memecoins" : b.isMeme ? "Long-tail tokens" : b.known ? "Established assets" : "Unclassified";
    catCount.set(label, (catCount.get(label) ?? 0) + 1);
  }
  const categories = [...catCount.entries()]
    .filter(([l]) => l !== "Unclassified")
    .map(([label, c]) => ({ label, share: c / Math.max(1, buys.length) }))
    .sort((a, b) => b.share - a.share);

  // ---------- Personality ----------
  const enough = trades.length >= 8 && buys.length >= 3;
  const traits = enough
    ? walletTraits({ ...metrics, tradesPerActiveDay: overview.tradesPerActiveDay, uniqueTokens: buys.length, buys: buyLegs.length, sells: sellLegs.length })
    : [];
  // Automated trading (MEV / arbitrage / market-making bots): superhuman frequency or instant round trips.
  const instant = sold.length >= 20 && medianHoldHours !== null && medianHoldHours < 0.01 && (quickExitShare ?? 0) >= 0.95;
  const botLike = enough && ((overview.tradesPerActiveDay ?? 0) >= 150 || instant);
  if (botLike) {
    traits.unshift({
      id: "bot",
      name: "THE BOT",
      short: "Trades like an automated program.",
      score: 95,
      evidence: `${(overview.tradesPerActiveDay ?? 0).toFixed(0)} swaps per active day${medianHoldHours !== null ? ` and a typical hold of ${duration(medianHoldHours)}` : ""}. That pace and timing point to an automated strategy (arbitrage, MEV or market making), not a person.`,
    });
    notes.push("This wallet looks automated. Its results are not something a person can realistically copy by hand.");
  }
  const personality = traits[0] && traits[0].score >= 50 ? traits[0] : null;
  const extra = traits.filter((t) => t !== personality && t.score >= 40).slice(0, 3);

  const confidence: Confidence = trades.length >= 60 && buys.length >= 15 ? "high" : trades.length >= 20 ? "medium" : "low";
  const sampleFactor = confidence === "high" ? 1 : confidence === "medium" ? 0.85 : 0.65;
  const personalityScore = personality ? Math.round(personality.score * sampleFactor) : 0;

  if (!enough) notes.push("Limited trading history in the window, so personality traits are not assigned.");
  if (!pnl) notes.push("Profit and loss data was not available from CoinGecko for this wallet.");
  if (!balances) notes.push("Current balances were not available from CoinGecko for this wallet.");
  notes.push("Liquidity figures for past buys use each token's current liquidity as a proxy.");

  const verdict = walletVerdict(metrics, overview, buys.length, botLike);
  const timeline = buildTimeline(legs, trades, buys, pnl?.tokens ?? [], symbolOf);

  const result: WalletAnalysis = {
    address,
    generatedAt: new Date().toISOString(),
    window: { days: WINDOW_DAYS, complete: tradeRes.complete, from: new Date(tradeRes.windowStart * 1000).toISOString() },
    overview,
    metrics,
    personality,
    traits: extra,
    personalityScore,
    summary: "",
    verdict,
    confidence,
    holdings,
    timeline,
    profile: { buys, lastTradeAt, dormantDays },
    tokenSet: [...byToken.keys()],
    recent: legs
      .slice(-24)
      .reverse()
      .map((l) => ({
        side: l.side,
        token: l.token,
        symbol: symbolOf(l.token),
        usd: l.usd,
        timestamp: new Date(l.ts).toISOString(),
        txHash: l.tx,
        added: l.side === "buy" && legs.some((x) => x.token === l.token && x.side === "buy" && x.ts < l.ts),
      })),
    daily,
    categories,
    notes,
  };
  result.summary = walletSummary(result);
  return result;
}

function walletVerdict(m: WalletAnalysis["metrics"], o: WalletAnalysis["overview"], positions: number, botLike = false): WalletAnalysis["verdict"] {
  const points: WalletAnalysis["verdict"]["points"] = [];
  if (m.winRate !== null)
    points.push({ label: "Profitable closed trades", value: `${pct(m.winRate * 100)} of ${m.closedPositions}`, tone: m.winRate >= 0.5 ? "good" : "bad" });
  if (o.realizedPnlUsd !== null)
    points.push({ label: "Realised profit / loss", value: usd(o.realizedPnlUsd, { sign: true }), tone: o.realizedPnlUsd > 0 ? "good" : o.realizedPnlUsd < 0 ? "bad" : "neutral" });
  if (m.earlyEntryShare !== null)
    points.push({ label: "Enters early", value: `${pct(m.earlyEntryShare * 100)} of entries`, tone: m.earlyEntryShare >= 0.35 ? "good" : "neutral" });
  if (m.medianHoldHours !== null) points.push({ label: "Typical hold before selling", value: duration(m.medianHoldHours), tone: "neutral" });
  if (m.lowLiquidityShare !== null)
    points.push({ label: "Buys in low-liquidity tokens", value: pct(m.lowLiquidityShare * 100), tone: m.lowLiquidityShare >= 0.5 ? "bad" : "good" });
  if (m.recentChange) points.push({ label: "Recent behaviour", value: m.recentChange, tone: "neutral" });

  let label: WalletVerdict;
  let reason: string;
  const pnlKnown = o.realizedPnlUsd !== null;
  if (botLike) {
    label = "PROCEED WITH CAUTION";
    reason = `This wallet behaves like an automated trading bot (realised result ${usd(o.realizedPnlUsd, { sign: true })}). Bots profit from speed and execution that a person copying its trades cannot match, so following it by hand is unlikely to reproduce its results.`;
  } else if ((m.closedPositions < 5 && positions < 5) || (!pnlKnown && m.winRate === null)) {
    label = "INSUFFICIENT DATA";
    reason = "There is not enough closed trading history to judge whether this wallet trades well. Check back after it has made more trades.";
  } else if ((o.realizedPnlUsd ?? 0) <= 0 || (m.winRate !== null && m.winRate < 0.35)) {
    label = "PROCEED WITH CAUTION";
    reason =
      (o.realizedPnlUsd ?? 0) <= 0
        ? `Its recorded realised result is ${usd(o.realizedPnlUsd, { sign: true })}. Copying a wallet that has been losing money is a weak strategy.`
        : `Only ${pct((m.winRate ?? 0) * 100)} of its closed positions were profitable.`;
  } else if ((m.lowLiquidityShare ?? 0) >= 0.5 || (m.winRate !== null && m.winRate < 0.5) || m.closedPositions < 8) {
    label = "INTERESTING BUT RISKY";
    const why: string[] = [];
    if ((m.lowLiquidityShare ?? 0) >= 0.5) why.push("much of its activity is in thin, low-liquidity tokens");
    if (m.winRate !== null && m.winRate < 0.5) why.push("it relies on a few big winners rather than a high hit rate");
    if (m.closedPositions < 8) why.push("the track record is still short");
    reason = `It shows a positive realised result (${usd(o.realizedPnlUsd, { sign: true })}), but ${why.join(" and ")}.`;
  } else {
    label = "WORTH WATCHING";
    reason = `Positive realised result (${usd(o.realizedPnlUsd, { sign: true })}) with ${pct((m.winRate ?? 0) * 100)} of ${m.closedPositions} closed positions in profit, and it is not overly reliant on very thin tokens. Past results do not guarantee future profits.`;
  }
  return { label, reason, points };
}

function buildTimeline(
  legs: Leg[],
  trades: Trade[],
  buys: BuyRecord[],
  pnlTokens: { address: string; symbol: string | null; realizedPnlUsd: number | null }[],
  symbolOf: (a: string) => string | null,
): TimelineEvent[] {
  const ev: TimelineEvent[] = [];
  if (trades.length) {
    const t = trades[0];
    ev.push({ type: "first", title: "Earliest observed swap", detail: "First swap in the analysis window.", timestamp: t.timestamp, txHash: t.txHash });
  }
  const bigBuy = legs.filter((l) => l.side === "buy" && l.usd).sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0))[0];
  if (bigBuy)
    ev.push({
      type: "biggest_buy",
      title: `Biggest buy: ${symbolOf(bigBuy.token) ?? "token"}`,
      detail: `Bought about ${usd(bigBuy.usd)} in one swap.`,
      timestamp: new Date(bigBuy.ts).toISOString(),
      token: { address: bigBuy.token, symbol: symbolOf(bigBuy.token) },
      usd: bigBuy.usd,
      txHash: bigBuy.tx,
    });
  const bigSell = legs.filter((l) => l.side === "sell" && l.usd).sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0))[0];
  if (bigSell)
    ev.push({
      type: "biggest_sell",
      title: `Biggest sell: ${symbolOf(bigSell.token) ?? "token"}`,
      detail: `Sold about ${usd(bigSell.usd)} in one swap.`,
      timestamp: new Date(bigSell.ts).toISOString(),
      token: { address: bigSell.token, symbol: symbolOf(bigSell.token) },
      usd: bigSell.usd,
      txHash: bigSell.tx,
    });

  // Wins and losses: realised PnL from CoinGecko, dated by the last observed sell of that token.
  const lastSell = new Map<string, Leg>();
  for (const l of legs) if (l.side === "sell") lastSell.set(l.token, l);
  const dated = pnlTokens.filter((t) => t.realizedPnlUsd !== null && lastSell.has(t.address));
  const best = [...dated].sort((a, b) => (b.realizedPnlUsd ?? 0) - (a.realizedPnlUsd ?? 0))[0];
  const worst = [...dated].sort((a, b) => (a.realizedPnlUsd ?? 0) - (b.realizedPnlUsd ?? 0))[0];
  if (best && (best.realizedPnlUsd ?? 0) > 0) {
    const l = lastSell.get(best.address)!;
    ev.push({
      type: "win",
      title: `Best trade: ${best.symbol ?? symbolOf(best.address) ?? "token"}`,
      detail: `Realised ${usd(best.realizedPnlUsd, { sign: true })} (CoinGecko PnL). Dated by its last observed sell.`,
      timestamp: new Date(l.ts).toISOString(),
      token: { address: best.address, symbol: best.symbol },
      usd: best.realizedPnlUsd,
      txHash: l.tx,
    });
  }
  if (worst && (worst.realizedPnlUsd ?? 0) < 0) {
    const l = lastSell.get(worst.address)!;
    ev.push({
      type: "loss",
      title: `Worst trade: ${worst.symbol ?? symbolOf(worst.address) ?? "token"}`,
      detail: `Realised ${usd(worst.realizedPnlUsd, { sign: true })} (CoinGecko PnL). Dated by its last observed sell.`,
      timestamp: new Date(l.ts).toISOString(),
      token: { address: worst.address, symbol: worst.symbol },
      usd: worst.realizedPnlUsd,
      txHash: l.tx,
    });
  }

  const longest = buys.filter((b) => b.holdHours !== null).sort((a, b) => (b.holdHours ?? 0) - (a.holdHours ?? 0))[0];
  if (longest && (longest.holdHours ?? 0) >= 24)
    ev.push({
      type: "long_hold",
      title: `Longest hold: ${longest.symbol ?? "token"}`,
      detail: `Held ${duration(longest.holdHours)} before its first sell.`,
      timestamp: longest.firstBuyAt,
      token: { address: longest.token, symbol: longest.symbol },
    });

  const perDay = new Map<string, number>();
  for (const t of trades) perDay.set(t.timestamp.slice(0, 10), (perDay.get(t.timestamp.slice(0, 10)) ?? 0) + 1);
  const busiest = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
  if (busiest && busiest[1] >= 10)
    ev.push({ type: "intense", title: "Most intense trading day", detail: `${busiest[1]} swaps in a single day.`, timestamp: `${busiest[0]}T12:00:00.000Z` });

  return ev.sort((a, b) => Date.parse(a.timestamp ?? "") - Date.parse(b.timestamp ?? ""));
}
