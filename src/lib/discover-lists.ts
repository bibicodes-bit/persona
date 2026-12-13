/** The "See all" lists under /discover/[list]. Shared by the server route and the client page. */
export const LISTS = {
  wallets: { title: "Trending wallets", eyebrow: "Ranked by 24h volume", sub: "Wallets moving the most money through the tokens trending on Solana right now." },
  interesting: { title: "Interesting wallets", eyebrow: "Cross-token activity", sub: "Wallets making large trades in several different trending tokens at once." },
  tokens: { title: "Trending tokens", eyebrow: "Right now", sub: "The tokens trending on Solana right now, from CoinGecko trending pools." },
} as const;

export type ListKind = keyof typeof LISTS;

export const isListKind = (v: string): v is ListKind => Object.prototype.hasOwnProperty.call(LISTS, v);
