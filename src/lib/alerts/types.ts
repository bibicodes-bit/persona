// Client-safe alert types and defaults.

export const WALLET_ALERT_TYPES = {
  new_token_buy: { label: "Buys a new token", important: true },
  big_buy: { label: "Makes a significant purchase", important: true },
  big_sell: { label: "Makes a significant sale", important: true },
  large_exit: { label: "Sells a large part of a position", important: true },
  burst: { label: "Several buys in a short period", important: true },
  accumulating: { label: "Starts accumulating a token", important: false },
  buy: { label: "Any buy", important: false },
  sell: { label: "Any sell", important: false },
  behaviour_change: { label: "Trading behaviour changes", important: false },
  personality_change: { label: "Trading personality changes", important: true },
  performance_change: { label: "Performance changes significantly", important: false },
} as const;

export const TOKEN_ALERT_TYPES = {
  buy_surge: { label: "Sudden increase in buying", important: true },
  sell_pressure: { label: "Significant selling pressure", important: true },
  volume_spike: { label: "Unusual volume increase", important: false },
  liquidity_drop: { label: "Significant liquidity decrease", important: true },
  concentration_change: { label: "Major change in holder concentration", important: true },
  whale_move: { label: "Large holders accumulating or selling", important: false },
  price_move: { label: "Major price movement", important: true },
  risk_change: { label: "Risk rating changes", important: true },
  personality_change: { label: "Token personality changes", important: false },
  holders_change: { label: "Holder count changes sharply", important: false },
} as const;

export type WalletAlertType = keyof typeof WALLET_ALERT_TYPES;
export type TokenAlertType = keyof typeof TOKEN_ALERT_TYPES;
export type AlertType = WalletAlertType | TokenAlertType;

export type AlertSettings = {
  walletAlerts: boolean;
  tokenAlerts: boolean;
  mode: "important" | "all";
  disabled: string[]; // "wallet:buy", "token:volume_spike", ...
  browserPush: boolean;
};

export const DEFAULT_SETTINGS: AlertSettings = {
  walletAlerts: true,
  tokenAlerts: true,
  mode: "important",
  disabled: [],
  browserPush: false,
};

export type Watch = {
  id: string;
  kind: "wallet" | "token";
  address: string;
  label: string | null;
  nickname?: string | null; // the user's own name for this address
  createdAt: string;
  lastCheckedAt: string | null;
  lastError: string | null;
  state: Record<string, unknown> | null;
};

export type AppNotification = {
  id: string;
  key: string;
  kind: "wallet" | "token";
  type: string;
  important: boolean;
  title: string;
  body: string;
  createdAt: string;
  occurredAt: string | null;
  read: boolean;
  address: string; // watched address
  tokenAddress?: string | null;
  walletAddress?: string | null;
  txHash?: string | null;
  href: string; // in-app link
};

export const MONITOR_INFO = {
  inAppMinutes: 5,
  description:
    "PERSONA checks your watched wallets and tokens every 5 minutes while PERSONA is open in a browser tab, plus whenever the background check job runs on the server. Alerts are periodic, not real-time.",
};
