// Shared result types (safe to import in client components).

export type Confidence = "high" | "medium" | "low";

export type Trait = {
  id: string;
  name: string; // e.g. "THE SNIPER"
  short: string; // one-line meaning
  score: number; // 0-100 strength of evidence
  evidence: string; // plain-English reason based on observed data
};

export type WalletVerdict = "WORTH WATCHING" | "INTERESTING BUT RISKY" | "PROCEED WITH CAUTION" | "INSUFFICIENT DATA";

export type TimelineEvent = {
  type: "first" | "biggest_buy" | "biggest_sell" | "win" | "loss" | "long_hold" | "intense";
  title: string;
  detail: string;
  timestamp: string | null;
  token?: { address: string; symbol: string | null };
  usd?: number | null;
  txHash?: string | null;
};

export type HeldToken = {
  address: string;
  symbol: string | null;
  name: string | null;
  valueUsd: number | null;
  change24h: number | null;
  sharePct: number | null;
};

export type BuyRecord = {
  token: string;
  symbol: string | null;
  firstBuyAt: string;
  buyCount: number;
  sellCount: number;
  buyUsd: number;
  sellUsd: number;
  entryMcapUsd: number | null;
  entryAgeHours: number | null; // hours between token launch (first pool) and first buy
  preGraduation: boolean; // bought before the token's current main pool existed (launchpad bonding curve)
  liquidityUsd: number | null; // current liquidity (proxy)
  launchpad: string | null;
  isMeme: boolean;
  holdHours: number | null; // first buy -> first sell
  stillHolding: boolean | null;
  dex: string | null;
  known: boolean; // CoinGecko returned metadata for this token
};

export type RecentTrade = { side: "buy" | "sell"; token: string; symbol: string | null; usd: number | null; timestamp: string; txHash: string; added: boolean };

export type WalletProfile = {
  buys: BuyRecord[];
  lastTradeAt: string | null;
  dormantDays: number | null;
};

export type WalletAnalysis = {
  address: string;
  generatedAt: string;
  window: { days: number; complete: boolean; from: string };
  overview: {
    portfolioValueUsd: number | null;
    tokensHeld: number | null;
    observedTrades: number;
    buys: number;
    sells: number;
    uniqueTokensTraded: number;
    activeDays: number;
    tradesPerActiveDay: number | null;
    realizedPnlUsd: number | null;
    unrealizedPnlUsd: number | null;
    earliestObserved: string | null;
    lastTradeAt: string | null;
  };
  metrics: {
    winRate: number | null; // 0-1, from realised PnL per token
    closedPositions: number;
    wins: number;
    losses: number;
    medianBuyUsd: number | null;
    medianHoldHours: number | null;
    quickExitShare: number | null; // sold within 1h
    earlyEntryShare: number | null; // first 24h after launch (or pre-graduation)
    earlyMeasured: number;
    memeShare: number | null;
    lowLiquidityShare: number | null;
    accumulationShare: number | null;
    launchpadShare: number | null;
    topDex: string | null;
    medianEntryMcapUsd: number | null;
    concentrationPct: number | null; // largest non-SOL/stable holding as % of portfolio
    recentChange: string | null;
  };
  personality: Trait | null;
  traits: Trait[];
  personalityScore: number; // 0-100
  summary: string;
  verdict: { label: WalletVerdict; reason: string; points: { label: string; value: string; tone: "good" | "bad" | "neutral" }[] };
  confidence: Confidence;
  holdings: HeldToken[];
  timeline: TimelineEvent[];
  profile: WalletProfile;
  tokenSet: string[]; // tokens traded in window
  recent: RecentTrade[]; // most recent buy/sell legs
  daily: { day: string; swaps: number }[]; // last 30 days
  categories: { label: string; share: number }[]; // share of buys per category
  notes: string[]; // data caveats
};

export type TokenRisk = "LOWER OBSERVED RISK" | "MODERATE RISK" | "HIGH RISK" | "EXTREME RISK" | "INSUFFICIENT DATA";

export type TokenAnalysis = {
  address: string;
  generatedAt: string;
  name: string | null;
  symbol: string | null;
  imageUrl: string | null;
  coingeckoId: string | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  marketCapIsFdv: boolean;
  fdvUsd: number | null;
  volume24h: number | null;
  liquidityUsd: number | null;
  ageHours: number | null;
  launchedAt: string | null;
  launchpad: string | null;
  launchpadGraduated: boolean | null;
  holders: number | null;
  holdersChange7dPct: number | null;
  top10Pct: number | null;
  topHolders: { address: string; label: string | null; percentage: number | null }[];
  mintAuthority: string | null;
  freezeAuthority: string | null;
  isHoneypot: boolean | "unknown" | null;
  gtScore: number | null;
  developerHoldingPct: number | null;
  categories: string[];
  priceChange: { h1: number | null; h6: number | null; h24: number | null; d7: number | null };
  activity: {
    buys24h: number | null;
    sells24h: number | null;
    buyers24h: number | null;
    sellers24h: number | null;
    buys1h: number | null;
    sells1h: number | null;
    largeBuysUsd: number | null; // recent observed trades >= $1k
    largeSellsUsd: number | null;
    recentTradesObserved: number;
  };
  pools: { address: string; name: string | null; dex: string | null; liquidityUsd: number | null; volume24h: number | null; createdAt: string | null }[];
  chart: { t: number; price: number }[];
  largeTrades: { side: "buy" | "sell"; usd: number | null; wallet: string | null; timestamp: string; txHash: string }[];
  isMeme: boolean;
  personality: Trait | null;
  traits: Trait[];
  risk: { label: TokenRisk; score: number; reasons: string[] };
  good: string[];
  concerns: string[];
  checks: string[];
  summary: string;
  notes: string[];
};

export type BuyVerdict = "LIKELY TO BUY" | "MAY BUY" | "UNLIKELY TO BUY" | "NOT ENOUGH INFORMATION";

export type FactorResult = {
  id: string;
  label: string;
  weight: number;
  similarity: number | null; // 0-1
  walletTypical: string;
  token: string;
};

export type MatchResult = {
  wallet: { address: string; personality: Trait | null; verdict: WalletVerdict; summary: string };
  token: { address: string; name: string | null; symbol: string | null; imageUrl: string | null; personality: Trait | null; risk: TokenRisk };
  verdict: BuyVerdict;
  matchScore: number | null; // 0-100 behavioural similarity
  probability: number | null; // 0-100 calibrated (balanced prior) estimate, only when reliable
  calibration: { positives: number; negatives: number; auc: number | null; reliable: boolean; note: string };
  alreadyTraded: { buys: number; sells: number; firstBuyAt: string | null; buyUsd: number } | null;
  explanation: string;
  whyBuy: string[];
  whyNot: string[];
  expect: { label: string; value: string }[];
  factors: FactorResult[];
  biggestMismatch: string | null;
  mainRisk: string | null;
  headline: string;
  generatedAt: string;
};

export type CompareResult = {
  a: WalletAnalysis;
  b: WalletAnalysis;
  scores: { a: number | null; b: number | null };
  breakdown: { label: string; a: string; b: string; edge: "a" | "b" | "tie" | null }[];
  result: "WALLET A HAS THE EDGE" | "WALLET B HAS THE EDGE" | "BOTH HAVE DIFFERENT STRENGTHS" | "INSUFFICIENT DATA";
  explanation: string;
  styleDiff: string;
  common: { tokens: { address: string; symbol: string | null }[]; habits: string[]; differences: string[] };
  advice: { label: string; value: string }[];
};
