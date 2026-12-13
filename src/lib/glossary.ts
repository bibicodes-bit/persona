/** Plain-English meanings for the jargon in PERSONA's stat labels. Keys are lowercase labels. */
const GLOSSARY: Record<string, string> = {
  liquidity: "How much money sits in the token's trading pools. Low liquidity means even small trades move the price a lot, and selling can be hard.",
  "market cap": "Token price multiplied by the number of tokens in circulation. A rough measure of how big the token is.",
  fdv: "Fully diluted value: price multiplied by every token that will ever exist. Shown when the circulating market cap isn't known.",
  "fdv (mcap n/a)": "Fully diluted value: price multiplied by every token that will ever exist. Shown when the circulating market cap isn't known.",
  "24h volume": "The total dollar value traded in the last 24 hours.",
  holders: "How many wallets hold this token right now.",
  "top 10 hold": "The share of all tokens owned by the 10 biggest wallets. Higher means a few wallets can move the price.",
  "mint authority": "Whether someone can still create new tokens. Active means supply can grow, which can dilute holders.",
  "freeze authority": "Whether someone can freeze wallets so they can't sell. Renounced is safer.",
  "honeypot check": "A honeypot is a token you can buy but not sell. This shows whether CoinGecko flags it.",
  "trust score": "GeckoTerminal's 0 to 100 score based on the token's pools, activity, age, info and holders. Higher is generally better.",
  "token age": "How long ago the token's first trading pool was created.",
  "price 1h / 6h": "How much the price changed over the last 1 hour and 6 hours.",
  "price 7d": "How much the price changed over the last 7 days.",
  "unique buyers": "How many different wallets bought in the last 24 hours.",
  "unique sellers": "How many different wallets sold in the last 24 hours.",
  "last hour": "Number of buys and sells in the last hour.",
  "large trades (≥$1k, 24h)": "Dollar value of single trades worth $1,000 or more in the last 24 hours, split into buys and sells.",
  portfolio: "The current value of the Solana tokens this wallet holds, priced by CoinGecko.",
  "realised pnl": "Profit or loss the wallet has actually locked in by selling. Unsold positions don't count here.",
  "win rate": "Out of the positions the wallet has closed, the share that made a profit.",
  "swaps (90d)": "How many token swaps this wallet made in the last 90 days.",
  "typical hold": "The usual time between this wallet buying a token and first selling it.",
  "early entries": "How often the wallet buys a token within 24 hours of its launch.",
  "typical buy": "The usual dollar size of a single buy (the median).",
  "thin-liquidity buys": "The share of the wallet's buys in tokens with under $50K liquidity. Higher means riskier trading.",
};

export function explain(label: string): string | null {
  return GLOSSARY[label.trim().toLowerCase()] ?? null;
}
