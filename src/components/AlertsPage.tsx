"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Avatar from "./Avatar";
import NicknameEditor from "./NicknameEditor";
import { Bell, BellOff, CheckCheck, Eye, Loader2, RefreshCw, Settings2, Trash2, Wallet, Coins, ExternalLink, Info } from "lucide-react";
import { useAlerts } from "./AlertsProvider";
import { TOKEN_ALERT_TYPES, WALLET_ALERT_TYPES } from "@/lib/alerts/types";
import { ago, short } from "@/lib/format";
import { Card, Pill } from "./ui";

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-6 w-11 rounded-full transition shrink-0 ${on ? "bg-accent text-on-accent" : "bg-surface-3"}`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export default function AlertsPage() {
  const { state, markRead, clearAll, updateSettings, unwatch, checkNow, enablePush, disablePush, checking } = useAlerts();
  const sp = useSearchParams();
  const router = useRouter();
  const t0 = sp.get("tab");
  const tab: "inbox" | "watching" | "settings" = t0 === "inbox" || t0 === "settings" ? t0 : "watching";
  const setTab = (t: string) => router.replace(`/watchlist?tab=${t === "watching" ? "following" : t}`, { scroll: false });
  const [msg, setMsg] = useState<string | null>(null);

  if (!state)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 flex justify-center">
        <Loader2 className="size-6 animate-spin text-accent" />
      </div>
    );
  const s = state.settings;
  const toggleType = (key: string, on: boolean) => updateSettings({ disabled: on ? s.disabled.filter((x) => x !== key) : [...s.disabled, key] });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-5xl leading-none">Watchlist</h1>
        {state.unread > 0 && <Pill tone="accent" className="hidden sm:inline-flex">{state.unread} unread</Pill>}
        <button onClick={async () => setMsg(`${await checkNow()} new alert(s).`)} className="ml-auto h-9 px-3 rounded-full bg-surface-2 border border-line hover:bg-surface-3 text-sm flex items-center gap-1.5 whitespace-nowrap" disabled={checking}>
          <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} /> Check now
        </button>
      </div>
      <details className="group/how mt-2 text-sm text-muted">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 hover:text-ink [&::-webkit-details-marker]:hidden">
          <Info className="size-4" /> Checked every {state.monitor.inAppMinutes} min while PERSONA is open
          <span className="text-faint transition group-open/how:rotate-180">⌄</span>
        </summary>
        <p className="mt-2">
          {state.monitor.description}
          {state.monitor.backgroundJob ? " A background check job is configured on this server." : " No background job is configured on this server, so alerts arrive while PERSONA is open."}
        </p>
      </details>
      {msg && <p className="text-xs text-faint mt-2">{msg}</p>}

      <div className="flex gap-1 mt-6 p-1 rounded-full bg-surface-2 border border-line w-fit">
        {(["watching", "inbox", "settings"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3.5 sm:px-4 h-9 rounded-full text-sm ${tab === t ? "bg-accent text-on-accent font-semibold" : "text-muted"}`}>
            {t === "watching" ? `Following (${state.watches.length})` : t === "inbox" ? `Inbox${state.unread ? ` (${state.unread})` : ""}` : "Settings"}
          </button>
        ))}
      </div>

      {tab === "inbox" && (
        <div className="mt-5 space-y-2">
          {state.notifications.length > 0 && (
            <div className="flex gap-2 justify-end">
              <button onClick={() => markRead()} className="text-xs text-muted hover:text-ink flex items-center gap-1">
                <CheckCheck className="size-3.5" /> Mark all read
              </button>
              <button onClick={() => clearAll()} className="text-xs text-muted hover:text-ink flex items-center gap-1">
                <Trash2 className="size-3.5" /> Clear
              </button>
            </div>
          )}
          {state.notifications.length === 0 ? (
            <div className="card p-8 text-center">
              <Bell className="size-8 text-faint mx-auto" />
              <p className="font-display text-2xl mt-3">No alerts yet</p>
              <p className="text-sm text-muted mt-1">Open any wallet or token report and press Follow or Watch. PERSONA will tell you when something important happens.</p>
            </div>
          ) : (
            [...state.notifications]
              .sort((x, y) => Date.parse(y.occurredAt ?? y.createdAt) - Date.parse(x.occurredAt ?? x.createdAt))
              .map((n) => (
              <div key={n.id} className={`card p-4 flex gap-3 ${n.read ? "opacity-70" : "border-accent/40"}`}>
                <span className={`mt-1.5 size-2 rounded-full shrink-0 ${n.read ? "bg-transparent" : "bg-accent text-on-accent"}`} />
                <div className="flex-1 min-w-0">
                  <Link href={n.href} onClick={() => markRead([n.id])} className="block">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Pill tone={n.important ? "accent" : "neutral"}>{n.kind === "wallet" ? "WALLET" : "TOKEN"}</Pill>
                      <span className="text-xs text-faint">{ago(n.occurredAt ?? n.createdAt)}</span>
                    </div>
                    <p className="text-sm font-semibold mt-1.5">{n.title}</p>
                    <p className="text-sm text-muted mt-0.5">{n.body}</p>
                  </Link>
                  <div className="flex flex-wrap gap-3 mt-2 text-xs">
                    {n.tokenAddress && (
                      <Link href={`/token/${n.tokenAddress}`} className="text-accent hover:underline">
                        Analyze token
                      </Link>
                    )}
                    {n.walletAddress && (
                      <Link href={`/wallet/${n.walletAddress}`} className="text-accent hover:underline">
                        Wallet profile
                      </Link>
                    )}
                    {n.tokenAddress && n.walletAddress && (
                      <Link href={`/match?wallet=${n.walletAddress}&token=${n.tokenAddress}`} className="text-accent hover:underline">
                        Match check
                      </Link>
                    )}
                    {n.txHash && (
                      <a href={`https://solscan.io/tx/${n.txHash}`} target="_blank" rel="noreferrer" className="text-muted hover:text-ink inline-flex items-center gap-0.5">
                        Transaction <ExternalLink className="size-3" />
                      </a>
                    )}
                    {n.tokenAddress && <span className="font-mono text-faint">{short(n.tokenAddress)}</span>}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "watching" && (
        <div className="mt-5 space-y-2">
          {state.watches.length === 0 ? (
            <div className="card p-8 text-center">
              <Eye className="size-8 text-faint mx-auto" />
              <p className="font-display text-2xl mt-3">Nothing followed yet</p>
              <p className="text-sm text-muted mt-1">Open a wallet and press Follow, or a token and press Watch. <Link href="/discover" className="text-accent underline">Discover wallets</Link></p>
            </div>
          ) : (
            state.watches.map((w) => (
              <div key={w.id} className="card p-4 flex items-center gap-3">
                <Avatar address={w.address} size={40} kind={w.kind} />
                <Link href={`/${w.kind}/${w.address}`} className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate flex items-center gap-1.5">{w.kind === "wallet" ? <Wallet className="size-3.5 text-faint" /> : <Coins className="size-3.5 text-faint" />}<span className="truncate">{w.nickname ?? w.label ?? (w.kind === "wallet" ? "Wallet" : "Token")}</span>
                    {w.nickname && w.label && <span className="text-xs font-normal text-faint truncate">· {w.label}</span>}</p>
                  <p className="text-xs text-faint font-mono truncate">{short(w.address, 6)}</p>
                  <p className="text-[11px] text-faint">
                    {w.lastError ? <span className="text-warn">Last check failed: {w.lastError}</span> : `Last checked ${ago(w.lastCheckedAt)}`}
                  </p>
                </Link>
                {w.kind === "wallet" && <NicknameEditor address={w.address} variant="inline" />}
                <button onClick={() => unwatch(w.address)} className="h-9 px-3 rounded-full bg-surface-2 border border-line hover:bg-surface-3 text-xs flex items-center gap-1.5">
                  <BellOff className="size-3.5" /> Stop
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "settings" && (
        <div className="mt-5 space-y-4">
          <Card title="Notification settings" icon={<Settings2 className="size-4" />}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Wallet alerts</p>
                  <p className="text-xs text-muted">Buys, sells and behaviour changes of wallets you watch.</p>
                </div>
                <Toggle label="Wallet alerts" on={s.walletAlerts} onChange={(v) => updateSettings({ walletAlerts: v })} />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Token alerts</p>
                  <p className="text-xs text-muted">Price, liquidity, volume and holder changes.</p>
                </div>
                <Toggle label="Token alerts" on={s.tokenAlerts} onChange={(v) => updateSettings({ tokenAlerts: v })} />
              </div>
              <div>
                <p className="text-sm font-semibold">How many alerts?</p>
                <div className="flex gap-1 mt-2 p-1 rounded-full bg-surface-2 border border-line w-fit">
                  {(["important", "all"] as const).map((m) => (
                    <button key={m} onClick={() => updateSettings({ mode: m })} className={`px-4 h-8 rounded-full text-xs ${s.mode === m ? "bg-accent text-on-accent font-semibold" : "text-muted"}`}>
                      {m === "important" ? "Important only" : "All supported activity"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Browser notifications</p>
                  <p className="text-xs text-muted">
                    {state.pushAvailable ? "Pop-up notifications, including on background checks when push is supported." : "Pop-up notifications while PERSONA is open in a tab."}
                  </p>
                </div>
                <Toggle
                  label="Browser notifications"
                  on={s.browserPush}
                  onChange={async (v) => {
                    if (v) setMsg(await enablePush());
                    else {
                      await disablePush();
                      setMsg("Browser notifications are off.");
                    }
                  }}
                />
              </div>
            </div>
          </Card>
          {(["wallet", "token"] as const).map((kind) => (
            <Card key={kind} title={`${kind === "wallet" ? "Wallet" : "Token"} alert types`}>
              <div className="space-y-3">
                {Object.entries(kind === "wallet" ? WALLET_ALERT_TYPES : TOKEN_ALERT_TYPES).map(([k, v]) => {
                  const key = `${kind}:${k}`;
                  const hiddenByMode = s.mode === "important" && !v.important;
                  return (
                    <div key={k} className="flex items-center justify-between gap-4">
                      <p className={`text-sm ${hiddenByMode ? "text-faint" : ""}`}>
                        {v.label} {v.important && <span className="text-[10px] text-accent ml-1">IMPORTANT</span>}
                        {hiddenByMode && <span className="text-[10px] ml-1">(needs &quot;All&quot; mode)</span>}
                      </p>
                      <Toggle label={v.label} on={!s.disabled.includes(key)} onChange={(on) => toggleType(key, on)} />
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
