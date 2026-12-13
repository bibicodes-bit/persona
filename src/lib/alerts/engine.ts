import "server-only";
import { kv } from "../store";
import { getTokensMulti, getWalletBalances, getWalletTrades } from "../coingecko/onchain";
import { analyzeWallet, isMemeToken, tradesToLegs } from "../analysis/wallet";
import { analyzeToken } from "../analysis/token";
import { short, usd, pct } from "../format";
import {
  DEFAULT_SETTINGS,
  TOKEN_ALERT_TYPES,
  WALLET_ALERT_TYPES,
  type AlertSettings,
  type AppNotification,
  type Watch,
} from "./types";
import { sendPush, type PushSub } from "./push";

export type Device = {
  id: string;
  watches: Watch[];
  settings: AlertSettings;
  notifications: AppNotification[];
  seen: string[];
  push: PushSub[];
  createdAt: string;
};

const MAX_NOTIFS = 200;
const MAX_SEEN = 2000;
const MAX_WATCHES = 25;

export function validDeviceId(id: string | null): id is string {
  return !!id && /^[a-zA-Z0-9-]{16,64}$/.test(id);
}

export async function getDevice(id: string): Promise<Device> {
  const d = await kv.get<Device>(`device:${id}`);
  if (d) return { ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings } };
  return { id, watches: [], settings: { ...DEFAULT_SETTINGS }, notifications: [], seen: [], push: [], createdAt: new Date().toISOString() };
}

export async function saveDevice(d: Device) {
  d.notifications = d.notifications.slice(0, MAX_NOTIFS);
  d.seen = d.seen.slice(-MAX_SEEN);
  await kv.set(`device:${d.id}`, d);
  const index = (await kv.get<string[]>("devices")) ?? [];
  if (!index.includes(d.id)) await kv.set("devices", [...index, d.id]);
}

export async function listDeviceIds(): Promise<string[]> {
  return (await kv.get<string[]>("devices")) ?? [];
}

const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// ---------------- Watch creation (baseline, no alerts) ----------------

export async function addWatch(d: Device, kind: "wallet" | "token", address: string): Promise<Watch> {
  const existing = d.watches.find((w) => w.kind === kind && w.address === address);
  if (existing) return existing;
  if (d.watches.length >= MAX_WATCHES) throw new Error(`You can watch up to ${MAX_WATCHES} addresses.`);
  const w: Watch = { id: rid(), kind, address, label: null, createdAt: new Date().toISOString(), lastCheckedAt: null, lastError: null, state: null };
  try {
    if (kind === "wallet") await baselineWallet(w);
    else await baselineToken(w);
    w.lastCheckedAt = new Date().toISOString();
  } catch (e) {
    w.lastError = (e as Error).message;
  }
  d.watches.push(w);
  return w;
}

type WalletState = {
  lastTradeTs: number;
  knownTokens: string[];
  balances: Record<string, { amount: number; valueUsd: number }>;
  medianBuyUsd: number | null;
  personalityId: string | null;
  personalityName: string | null;
  winRate: number | null;
  recentChange: string | null;
  lastFullAt: number;
};

async function baselineWallet(w: Watch) {
  const a = await analyzeWallet(w.address);
  const bal = await getWalletBalances(w.address);
  const st: WalletState = {
    lastTradeTs: a.overview.lastTradeAt ? Date.parse(a.overview.lastTradeAt) : Date.now(),
    knownTokens: a.tokenSet.slice(-500),
    balances: Object.fromEntries((bal?.balances ?? []).map((b) => [b.address, { amount: b.balance ?? 0, valueUsd: b.valueUsd ?? 0 }])),
    medianBuyUsd: a.metrics.medianBuyUsd,
    personalityId: a.personality?.id ?? null,
    personalityName: a.personality?.name ?? null,
    winRate: a.metrics.winRate,
    recentChange: a.metrics.recentChange,
    lastFullAt: Date.now(),
  };
  w.label = a.personality?.name ?? null;
  w.state = st as unknown as Record<string, unknown>;
}

type Baseline = { v: number; at: number };
type TokenState = {
  price: Baseline | null;
  liquidity: Baseline | null;
  volume: Baseline | null;
  top10: Baseline | null;
  holders: Baseline | null;
  buys1h: number | null;
  risk: string;
  personalityId: string | null;
  personalityName: string | null;
  topHolders: Record<string, number>;
  symbol: string | null;
};

const bl = (v: number | null): Baseline | null => (v === null ? null : { v, at: Date.now() });

async function baselineToken(w: Watch) {
  const t = await analyzeToken(w.address, 60_000);
  const st: TokenState = {
    price: bl(t.priceUsd),
    liquidity: bl(t.liquidityUsd),
    volume: bl(t.volume24h),
    top10: bl(t.top10Pct),
    holders: bl(t.holders),
    buys1h: t.activity.buys1h,
    risk: t.risk.label,
    personalityId: t.personality?.id ?? null,
    personalityName: t.personality?.name ?? null,
    topHolders: Object.fromEntries(t.topHolders.map((h) => [h.address, h.percentage ?? 0])),
    symbol: t.symbol,
  };
  w.label = t.symbol ? `$${t.symbol}` : t.name;
  w.state = st as unknown as Record<string, unknown>;
}

// ---------------- Checks ----------------

type Draft = Omit<AppNotification, "id" | "createdAt" | "read">;

function allowed(s: AlertSettings, kind: "wallet" | "token", type: string, important: boolean) {
  if (kind === "wallet" && !s.walletAlerts) return false;
  if (kind === "token" && !s.tokenAlerts) return false;
  if (s.disabled.includes(`${kind}:${type}`)) return false;
  if (s.mode === "important" && !important) return false;
  return true;
}

async function checkWallet(w: Watch): Promise<Draft[]> {
  if (!w.state) {
    await baselineWallet(w);
    return [];
  }
  const st = w.state as unknown as WalletState;
  const name = st.personalityName ? st.personalityName : `Wallet ${short(w.address)}`;
  const out: Draft[] = [];
  const base = { kind: "wallet" as const, address: w.address, walletAddress: w.address };

  const { trades } = await getWalletTrades(w.address, { days: 7, maxPages: 2 });
  const fresh = trades.filter((t) => Date.parse(t.timestamp) > st.lastTradeTs);
  if (fresh.length) {
    const legs = tradesToLegs(fresh);
    const tokens = [...new Set(legs.map((l) => l.token))];
    const meta = await getTokensMulti(tokens);
    const sym = (a: string) => (meta.get(a)?.symbol ? `$${meta.get(a)!.symbol}` : short(a));
    const known = new Set(st.knownTokens);
    const bigThreshold = Math.max(1000, (st.medianBuyUsd ?? 0) * 3);

    for (const l of legs) {
      const when = new Date(l.ts).toISOString();
      const tokenHref = `/token/${l.token}`;
      if (l.side === "buy") {
        if (!known.has(l.token)) {
          const meme = isMemeToken(l.token, meta.get(l.token));
          out.push({
            ...base,
            type: "new_token_buy",
            important: true,
            key: `${w.address}:new:${l.token}`,
            title: `WALLET ALERT: ${name} just bought a new token`,
            body: `An address you're watching bought ${sym(l.token)}${l.usd ? ` for about ${usd(l.usd)}` : ""}.${meme ? " It is a long-tail token this wallet had not traded in the last 90 days." : ""}`,
            occurredAt: when,
            tokenAddress: l.token,
            txHash: l.tx,
            href: tokenHref,
          });
          known.add(l.token);
        } else {
          out.push({ ...base, type: "buy", important: false, key: `${w.address}:buy:${l.tx}:${l.token}`, title: `${name} bought ${sym(l.token)}`, body: `Bought ${sym(l.token)}${l.usd ? ` for about ${usd(l.usd)}` : ""}.`, occurredAt: when, tokenAddress: l.token, txHash: l.tx, href: tokenHref });
        }
        if ((l.usd ?? 0) >= bigThreshold)
          out.push({ ...base, type: "big_buy", important: true, key: `${w.address}:bigbuy:${l.tx}:${l.token}`, title: `Big buy: ${name} put ${usd(l.usd)} into ${sym(l.token)}`, body: `That is well above this wallet's usual buy size${st.medianBuyUsd ? ` (around ${usd(st.medianBuyUsd)})` : ""}.`, occurredAt: when, tokenAddress: l.token, txHash: l.tx, href: tokenHref });
      } else {
        out.push({ ...base, type: "sell", important: false, key: `${w.address}:sell:${l.tx}:${l.token}`, title: `${name} sold ${sym(l.token)}`, body: `Sold ${sym(l.token)}${l.usd ? ` for about ${usd(l.usd)}` : ""}.`, occurredAt: when, tokenAddress: l.token, txHash: l.tx, href: tokenHref });
        if ((l.usd ?? 0) >= bigThreshold)
          out.push({ ...base, type: "big_sell", important: true, key: `${w.address}:bigsell:${l.tx}:${l.token}`, title: `Big sale: ${name} sold ${usd(l.usd)} of ${sym(l.token)}`, body: "A significant sale compared with this wallet's usual trade size.", occurredAt: when, tokenAddress: l.token, txHash: l.tx, href: tokenHref });
      }
    }

    // Burst: 3+ buys within 60 minutes
    const buys = legs.filter((l) => l.side === "buy");
    for (let i = 0; i + 2 < buys.length; i++) {
      if (buys[i + 2].ts - buys[i].ts <= 3_600_000) {
        out.push({ ...base, type: "burst", important: true, key: `${w.address}:burst:${Math.floor(buys[i].ts / 3_600_000)}`, title: `${name} is on a buying spree`, body: `Made ${buys.length} buys in a short period, starting with ${sym(buys[i].token)}.`, occurredAt: new Date(buys[i].ts).toISOString(), href: `/wallet/${w.address}` });
        break;
      }
    }
    // Accumulation: 3+ buys of one token in the last 24h
    const dayAgo = Date.now() - 86400_000;
    const counts = new Map<string, number>();
    for (const l of tradesToLegs(trades)) if (l.side === "buy" && l.ts > dayAgo) counts.set(l.token, (counts.get(l.token) ?? 0) + 1);
    for (const [tok, c] of counts)
      if (c >= 3)
        out.push({ ...base, type: "accumulating", important: false, key: `${w.address}:accum:${tok}:${new Date().toISOString().slice(0, 10)}`, title: `${name} is accumulating ${sym(tok)}`, body: `${c} separate buys of ${sym(tok)} in the last 24 hours.`, occurredAt: new Date().toISOString(), tokenAddress: tok, href: `/token/${tok}` });

    st.knownTokens = [...known].slice(-500);
    st.lastTradeTs = Math.max(...fresh.map((t) => Date.parse(t.timestamp)));
  }

  // Large exits from balance changes
  const bal = await getWalletBalances(w.address);
  if (bal) {
    const now: WalletState["balances"] = Object.fromEntries(bal.balances.map((b) => [b.address, { amount: b.balance ?? 0, valueUsd: b.valueUsd ?? 0 }]));
    for (const [tok, prev] of Object.entries(st.balances)) {
      const cur = now[tok]?.amount ?? 0;
      if (prev.valueUsd >= 100 && prev.amount > 0 && cur <= prev.amount * 0.5) {
        const soldPct = ((prev.amount - cur) / prev.amount) * 100;
        const s = bal.balances.find((b) => b.address === tok)?.symbol;
        out.push({ ...base, type: "large_exit", important: true, key: `${w.address}:exit:${tok}:${Math.round(prev.amount)}`, title: `${name} sold ${pct(soldPct)} of its ${s ? `$${s}` : short(tok)} position`, body: `The position was worth about ${usd(prev.valueUsd)} at the last check.`, occurredAt: new Date().toISOString(), tokenAddress: tok, href: `/token/${tok}` });
      }
    }
    st.balances = now;
  }

  // Personality / performance / behaviour: full re-analysis at most every 6 hours
  if (Date.now() - st.lastFullAt > 6 * 3_600_000) {
    const a = await analyzeWallet(w.address);
    if (a.personality && st.personalityId && a.personality.id !== st.personalityId)
      out.push({ ...base, type: "personality_change", important: true, key: `${w.address}:pers:${a.personality.id}:${Date.now()}`, title: `Personality shift: ${st.personalityName} is now ${a.personality.name}`, body: a.personality.evidence, occurredAt: new Date().toISOString(), href: `/wallet/${w.address}` });
    if (a.metrics.winRate !== null && st.winRate !== null && Math.abs(a.metrics.winRate - st.winRate) >= 0.15)
      out.push({ ...base, type: "performance_change", important: false, key: `${w.address}:perf:${Math.round(a.metrics.winRate * 100)}`, title: `${name}'s win rate moved to ${pct(a.metrics.winRate * 100)}`, body: `It was ${pct(st.winRate * 100)} when you started watching or at the last major change.`, occurredAt: new Date().toISOString(), href: `/wallet/${w.address}` });
    if (a.metrics.recentChange && a.metrics.recentChange !== st.recentChange && !a.metrics.recentChange.startsWith("Recent activity is consistent"))
      out.push({ ...base, type: "behaviour_change", important: false, key: `${w.address}:beh:${a.metrics.recentChange}`, title: `${name} changed its trading pace`, body: a.metrics.recentChange, occurredAt: new Date().toISOString(), href: `/wallet/${w.address}` });
    st.personalityId = a.personality?.id ?? st.personalityId;
    st.personalityName = a.personality?.name ?? st.personalityName;
    st.winRate = a.metrics.winRate ?? st.winRate;
    st.recentChange = a.metrics.recentChange;
    st.medianBuyUsd = a.metrics.medianBuyUsd ?? st.medianBuyUsd;
    st.lastFullAt = Date.now();
    w.label = a.personality?.name ?? w.label;
  }

  w.state = st as unknown as Record<string, unknown>;
  return out;
}

function moved(b: Baseline | null, cur: number | null, rel: number): { change: number } | null {
  if (!b || cur === null || b.v === 0) return null;
  const change = (cur - b.v) / Math.abs(b.v);
  return Math.abs(change) >= rel ? { change } : null;
}

async function checkToken(w: Watch): Promise<Draft[]> {
  if (!w.state) {
    await baselineToken(w);
    return [];
  }
  const st = w.state as unknown as TokenState;
  const t = await analyzeToken(w.address, 60_000);
  const name = t.symbol ? `$${t.symbol}` : short(w.address);
  const out: Draft[] = [];
  const nowIso = new Date().toISOString();
  const hour = Math.floor(Date.now() / 3_600_000);
  const base = { kind: "token" as const, address: w.address, tokenAddress: w.address, href: `/token/${w.address}`, occurredAt: nowIso };
  const reset = (k: "price" | "liquidity" | "volume" | "top10" | "holders", v: number | null) => {
    st[k] = bl(v);
  };
  const stale = (b: Baseline | null) => !b || Date.now() - b.at > 24 * 3_600_000;

  const pm = moved(st.price, t.priceUsd, 0.12);
  if (pm) {
    const big = Math.abs(pm.change) >= 0.25;
    out.push({ ...base, type: "price_move", important: big, key: `${w.address}:price:${hour}:${Math.sign(pm.change)}`, title: `TOKEN ALERT: ${name} ${pm.change > 0 ? "jumped" : "dropped"} ${pct(Math.abs(pm.change) * 100)}`, body: `Price moved from ${usd(st.price!.v)} to ${usd(t.priceUsd)} since the last baseline.${pm.change < 0 && t.activity.sells1h && t.activity.buys1h && t.activity.sells1h > t.activity.buys1h ? " Sellers outnumber buyers in the last hour." : ""}`, });
    reset("price", t.priceUsd);
  } else if (stale(st.price)) reset("price", t.priceUsd);

  const lm = moved(st.liquidity, t.liquidityUsd, 0.25);
  if (lm && lm.change < 0 && (st.liquidity?.v ?? 0) >= 5000) {
    out.push({ ...base, type: "liquidity_drop", important: true, key: `${w.address}:liq:${hour}`, title: `TOKEN ALERT: ${name} liquidity fell ${pct(Math.abs(lm.change) * 100)}`, body: `Liquidity went from ${usd(st.liquidity!.v)} to ${usd(t.liquidityUsd)}. Lower liquidity means bigger price swings and harder exits.` });
    reset("liquidity", t.liquidityUsd);
  } else if (stale(st.liquidity) || (lm && lm.change > 0)) reset("liquidity", t.liquidityUsd);

  const vm = moved(st.volume, t.volume24h, 1.0);
  if (vm && vm.change > 0 && (t.volume24h ?? 0) >= 50_000) {
    out.push({ ...base, type: "volume_spike", important: false, key: `${w.address}:vol:${hour}`, title: `${name} volume is surging`, body: `24h volume rose from ${usd(st.volume!.v)} to ${usd(t.volume24h)}.` });
    reset("volume", t.volume24h);
  } else if (stale(st.volume)) reset("volume", t.volume24h);

  const b1 = t.activity.buys1h ?? 0;
  const s1 = t.activity.sells1h ?? 0;
  if (s1 >= 30 && s1 >= 2 * b1)
    out.push({ ...base, type: "sell_pressure", important: true, key: `${w.address}:sellp:${hour}`, title: `TOKEN ALERT: Something is changing with ${name}`, body: `${s1} sells versus ${b1} buys in the last hour. Significant selling pressure${lm && lm.change < 0 ? ", while liquidity has decreased" : ""}.` });
  if (b1 >= 30 && b1 >= 2 * s1 && b1 >= 2 * (st.buys1h ?? 0))
    out.push({ ...base, type: "buy_surge", important: true, key: `${w.address}:buys:${hour}`, title: `${name} buying activity spiked`, body: `${b1} buys in the last hour (versus ${s1} sells), up from ${st.buys1h ?? 0} at the last check.` });
  st.buys1h = t.activity.buys1h;

  if (st.top10 && t.top10Pct !== null && Math.abs(t.top10Pct - st.top10.v) >= 10) {
    out.push({ ...base, type: "concentration_change", important: true, key: `${w.address}:conc:${Math.round(t.top10Pct)}`, title: `${name} holder concentration ${t.top10Pct > st.top10.v ? "increased" : "decreased"}`, body: `Top 10 holders now own ${pct(t.top10Pct)} of supply, from ${pct(st.top10.v)}.` });
    reset("top10", t.top10Pct);
  } else if (stale(st.top10)) reset("top10", t.top10Pct);

  const hm = moved(st.holders, t.holders, 0.1);
  if (hm) {
    out.push({ ...base, type: "holders_change", important: false, key: `${w.address}:holders:${t.holders}`, title: `${name} holders ${hm.change > 0 ? "up" : "down"} ${pct(Math.abs(hm.change) * 100)}`, body: `Holder count moved from ${st.holders!.v.toLocaleString()} to ${(t.holders ?? 0).toLocaleString()}.` });
    reset("holders", t.holders);
  } else if (stale(st.holders)) reset("holders", t.holders);

  for (const h of t.topHolders) {
    const prev = st.topHolders[h.address];
    if (prev !== undefined && h.percentage !== null && Math.abs(h.percentage - prev) >= 2 && !h.label)
      out.push({ ...base, type: "whale_move", important: false, key: `${w.address}:whale:${h.address}:${Math.round(h.percentage)}`, title: `A large ${name} holder is ${h.percentage > prev ? "accumulating" : "selling"}`, body: `Holder ${short(h.address)} went from ${pct(prev)} to ${pct(h.percentage)} of supply.`, walletAddress: h.address });
  }
  st.topHolders = Object.fromEntries(t.topHolders.map((h) => [h.address, h.percentage ?? 0]));

  if (t.risk.label !== st.risk && t.risk.label !== "INSUFFICIENT DATA")
    out.push({ ...base, type: "risk_change", important: true, key: `${w.address}:risk:${t.risk.label}:${hour}`, title: `${name} risk changed to ${t.risk.label}`, body: `Previously ${st.risk}. Main reason: ${t.risk.reasons[0] ?? "see report"}.` });
  st.risk = t.risk.label;
  if (t.personality && st.personalityId && t.personality.id !== st.personalityId)
    out.push({ ...base, type: "personality_change", important: false, key: `${w.address}:tpers:${t.personality.id}:${hour}`, title: `${name} now looks like ${t.personality.name}`, body: `It was ${st.personalityName}. ${t.personality.evidence}` });
  st.personalityId = t.personality?.id ?? st.personalityId;
  st.personalityName = t.personality?.name ?? st.personalityName;
  w.label = t.symbol ? `$${t.symbol}` : w.label;
  w.state = st as unknown as Record<string, unknown>;
  return out;
}

/** Check all due watches of a device. Returns the new notifications that passed the user's settings. */
export async function runChecks(d: Device, opts: { minIntervalMs?: number; force?: boolean } = {}): Promise<AppNotification[]> {
  const min = opts.minIntervalMs ?? 4 * 60_000;
  const created: AppNotification[] = [];
  const seen = new Set(d.seen);
  for (const w of d.watches) {
    if (!opts.force && w.lastCheckedAt && Date.now() - Date.parse(w.lastCheckedAt) < min) continue;
    try {
      const drafts = w.kind === "wallet" ? await checkWallet(w) : await checkToken(w);
      for (const dr of drafts) {
        if (seen.has(dr.key)) continue;
        seen.add(dr.key);
        d.seen.push(dr.key);
        const meta = (w.kind === "wallet" ? WALLET_ALERT_TYPES : TOKEN_ALERT_TYPES) as Record<string, { important: boolean }>;
        const important = dr.important ?? meta[dr.type]?.important ?? false;
        if (!allowed(d.settings, w.kind, dr.type, important)) continue;
        const n: AppNotification = { ...dr, important, id: rid(), createdAt: new Date().toISOString(), read: false };
        created.push(n);
      }
      w.lastError = null;
    } catch (e) {
      w.lastError = (e as Error).message;
    }
    w.lastCheckedAt = new Date().toISOString();
  }
  // collapse floods: keep at most 8 per check per watch
  const perWatch = new Map<string, number>();
  const kept = created.filter((n) => {
    const c = (perWatch.get(n.address) ?? 0) + 1;
    perWatch.set(n.address, c);
    return c <= 8;
  });
  d.notifications = [...kept.reverse(), ...d.notifications];
  if (kept.length && d.settings.browserPush && d.push.length) {
    d.push = await sendPush(d.push, kept);
  }
  return kept;
}
