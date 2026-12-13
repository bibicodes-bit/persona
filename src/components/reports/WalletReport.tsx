"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowDownLeft, ArrowUpRight, BadgeCheck, Clock3, ExternalLink, GitCompare, History, PieChart, Share2, Shapes, BarChart3, Fingerprint, CircleQuestionMark } from "lucide-react";
import type { WalletAnalysis } from "@/lib/types";
import { useAnalysis } from "@/lib/client/useAnalysis";
import { addRecent } from "@/lib/client/device";
import { ago, dateOnly, duration, pct, usd } from "@/lib/format";
import { Card, CopyAddress, ErrorBox, Loading, Note, Pill, Stat, TraitChip, verdictTone, toneText } from "../ui";
import WatchButton from "../WatchButton";
import Avatar from "../Avatar";
import Timeline from "./Timeline";
import { ShareBox, WalletCard } from "../ShareCards";
import Attribution from "../Attribution";

const title = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());

function ActivityBars({ daily }: { daily: WalletAnalysis["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.swaps));
  const total = daily.reduce((s, d) => s + d.swaps, 0);
  return (
    <div>
      <div className="flex items-end gap-[3px] h-24">
        {daily.map((d) => (
          <div key={d.day} className="flex-1 h-full flex items-end" title={`${d.day}: ${d.swaps} swaps`}>
            <div className={`w-full rounded-sm ${d.swaps ? "bg-accent" : "bg-surface-3"}`} style={{ height: `${Math.max(4, (d.swaps / max) * 100)}%`, opacity: d.swaps ? 0.35 + 0.65 * (d.swaps / max) : 1 }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-faint mt-2">
        <span>30 days ago</span>
        <span>{total} swaps</span>
        <span>today</span>
      </div>
    </div>
  );
}

export default function WalletReport({ address }: { address: string }) {
  const { data: w, error, retry } = useAnalysis<WalletAnalysis>(`/api/wallet/${address}`);

  useEffect(() => {
    if (w) addRecent({ kind: "wallet", address: w.address, label: w.personality?.name ?? null, sub: w.verdict.label });
  }, [w]);

  if (error) return <ErrorBox message={error} retry={retry} />;
  if (!w) return <Loading steps={["Fetching 90 days of trades from CoinGecko...", "Reading balances and profit & loss...", "Looking up every token it bought...", "Working out its trading personality..."]} />;

  const o = w.overview;
  const m = w.metrics;
  const vt = verdictTone(w.verdict.label);
  const name = w.personality ? title(w.personality.name) : "Unclassified wallet";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-5 fade-up">
      {/* Social profile header */}
      <section className="card overflow-hidden">
        <div className="h-28 sm:h-36 grain relative profile-cover">
          <div className="absolute right-4 top-4 flex items-center gap-2">
            <Pill tone={vt}>{w.verdict.label}</Pill>
          </div>
        </div>
        <div className="relative px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
            <div className="rounded-[22px] ring-4 ring-surface w-fit">
              <Avatar address={w.address} size={96} />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-4xl sm:text-5xl leading-none">{name}</h1>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <CopyAddress address={w.address} />
                <span className="text-xs text-faint">· last swap {ago(o.lastTradeAt)}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <WatchButton kind="wallet" address={w.address} />
            </div>
          </div>

          <p className="mt-5 text-[15px] leading-relaxed text-ink/90 max-w-3xl">{w.summary}</p>
          {(w.personality || w.traits.length > 0) && (
            <div className="flex flex-wrap gap-2 mt-4">
              {w.personality && <Pill tone="accent">{w.personality.name}</Pill>}
              {w.traits.map((t) => (
                <Pill key={t.id}>{t.name}</Pill>
              ))}
              {w.personality && <Pill>PERSONA SCORE {w.personalityScore}</Pill>}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
            <Stat label="Portfolio" value={usd(o.portfolioValueUsd)} sub={o.tokensHeld !== null ? `${o.tokensHeld} tokens` : undefined} />
            <Stat label="Realised PnL" value={usd(o.realizedPnlUsd, { sign: true })} tone={o.realizedPnlUsd === null ? undefined : o.realizedPnlUsd >= 0 ? "good" : "bad"} sub="all time, CoinGecko" />
            <Stat label="Win rate" value={m.winRate !== null ? pct(m.winRate * 100) : "n/a"} sub={`${m.wins}W / ${m.losses}L closed`} />
            <Stat label="Swaps (90d)" value={o.observedTrades} sub={o.tradesPerActiveDay ? `${o.tradesPerActiveDay.toFixed(1)} per active day` : undefined} />
          </div>

          <div className="flex flex-wrap gap-2 mt-5">
            <Link href={`/match?wallet=${w.address}`} className="h-10 px-4 rounded-full bg-surface-2 border border-line hover:border-accent/50 text-sm font-semibold flex items-center gap-2">
              <CircleQuestionMark className="size-4 text-accent" /> Will it buy a token?
            </Link>
            <Link href={`/compare?a=${w.address}`} className="h-10 px-4 rounded-full bg-surface-2 border border-line hover:border-accent/50 text-sm font-semibold flex items-center gap-2">
              <GitCompare className="size-4 text-accent" /> Compare
            </Link>
          </div>
        </div>
      </section>

      {/* Assessment */}
      <Card title="PERSONA's assessment" icon={<BadgeCheck className="size-4" />}>
        <div className="flex flex-col md:flex-row gap-5">
          <div className="md:w-72 shrink-0">
            <p className={`font-display text-3xl leading-none ${toneText[vt]}`}>{title(w.verdict.label)}</p>
            <p className="text-sm text-muted mt-3 leading-relaxed">{w.verdict.reason}</p>
          </div>
          <div className="flex-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {w.verdict.points.map((p) => (
              <div key={p.label} className="rounded-2xl bg-surface-2/70 border border-line/70 px-3.5 py-3">
                <p className="text-[11px] uppercase tracking-wider text-faint">{p.label}</p>
                <p className={`text-sm font-semibold mt-1 ${p.tone === "good" ? "text-good" : p.tone === "bad" ? "text-bad" : ""}`}>{p.value}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-faint mt-4">Following a wallet never guarantees profits. Past behaviour can change at any time.</p>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Trading style" icon={<Fingerprint className="size-4" />}>
          <div className="grid grid-cols-2 gap-2 mb-4">
            <Stat label="Typical hold" value={duration(m.medianHoldHours)} sub="before first sell" />
            <Stat label="Early entries" value={m.earlyEntryShare !== null ? pct(m.earlyEntryShare * 100) : "n/a"} sub="within 24h of launch" />
            <Stat label="Typical buy" value={usd(m.medianBuyUsd)} sub="median" />
            <Stat label="Thin-liquidity buys" value={m.lowLiquidityShare !== null ? pct(m.lowLiquidityShare * 100) : "n/a"} sub="under $50K liquidity" />
          </div>
          {w.personality ? (
            <div className="space-y-2.5">
              <TraitChip t={w.personality} />
              {w.traits.slice(0, 2).map((t) => (
                <TraitChip key={t.id} t={t} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">PERSONA only assigns a personality when the wallet&apos;s real trades clearly support it. This wallet does not have enough observed activity yet.</p>
          )}
          {m.recentChange && (
            <div className="mt-3">
              <Note>{m.recentChange}</Note>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Favourite token categories" icon={<Shapes className="size-4" />}>
            {w.categories.length ? (
              <div className="space-y-3">
                {w.categories.map((c) => (
                  <div key={c.label}>
                    <div className="flex justify-between text-sm">
                      <span>{c.label}</span>
                      <span className="text-muted">{pct(c.share * 100)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-3 mt-1.5 overflow-hidden">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${c.share * 100}%` }} />
                    </div>
                  </div>
                ))}
                {m.topDex && <p className="text-xs text-faint">Most used venue: {m.topDex}</p>}
              </div>
            ) : (
              <p className="text-sm text-faint">No categorised buys in the last 90 days.</p>
            )}
          </Card>
          <Card title="Activity, last 30 days" icon={<BarChart3 className="size-4" />}>
            <ActivityBars daily={w.daily} />
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Recent buys and sells" icon={<History className="size-4" />}>
          {w.recent.length ? (
            <ul className="divide-y divide-line/60 -my-1">
              {w.recent.slice(0, 12).map((r, i) => (
                <li key={`${r.txHash}-${r.token}-${r.side}-${i}`} className="flex items-center gap-3 py-2.5">
                  <span className={`size-8 rounded-full grid place-items-center shrink-0 ${r.side === "buy" ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>
                    {r.side === "buy" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                  </span>
                  <Link href={`/token/${r.token}`} className="min-w-0 flex-1 hover:underline">
                    <p className="text-sm font-semibold truncate">
                      {r.side === "buy" ? (r.added ? "Added to" : "Bought") : "Sold"} {r.symbol ? `$${r.symbol}` : `${r.token.slice(0, 4)}...${r.token.slice(-4)}`}
                    </p>
                    <p className="text-xs text-faint">{ago(r.timestamp)}</p>
                  </Link>
                  <span className="text-sm">{usd(r.usd)}</span>
                  <a href={`https://solscan.io/tx/${r.txHash}`} target="_blank" rel="noreferrer" aria-label="Transaction" className="text-faint hover:text-ink">
                    <ExternalLink className="size-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-faint">No swaps in the last 90 days.</p>
          )}
        </Card>

        <Card title="Current holdings" icon={<PieChart className="size-4" />}>
          {w.holdings.length ? (
            <ul className="divide-y divide-line/60 -my-1">
              {w.holdings.map((h) => (
                <li key={h.address} className="flex items-center gap-3 py-2.5">
                  <Avatar address={h.address} size={30} kind="token" />
                  <Link href={`/token/${h.address}`} className="flex-1 min-w-0 hover:underline">
                    <p className="text-sm font-semibold truncate">{h.symbol ?? h.name ?? h.address.slice(0, 6)}</p>
                    <p className="text-xs text-faint truncate">{h.sharePct !== null ? `${pct(h.sharePct)} of portfolio` : h.name}</p>
                  </Link>
                  <p className="text-sm">{usd(h.valueUsd)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-faint">No priced holdings found.</p>
          )}
        </Card>
      </div>

      <Card title="History" icon={<Clock3 className="size-4" />}>
        <p className="text-xs text-faint -mt-2 mb-4">
          Observed since {dateOnly(o.earliestObserved)} · {o.uniqueTokensTraded} tokens traded · {o.buys} buys / {o.sells} sells
        </p>
        <Timeline events={w.timeline} />
      </Card>

      <Card title="Share this profile" icon={<Share2 className="size-4" />}>
        <ShareBox filename={`persona-wallet-${w.address.slice(0, 6)}`} shareText={`This Solana wallet is ${w.personality?.name ?? "a mystery"} on PERSONA. ${w.verdict.label}.`}>
          <WalletCard w={w} />
        </ShareBox>
      </Card>

      <div className="space-y-1.5">
        {w.notes.map((n) => (
          <Note key={n}>{n}</Note>
        ))}
        <Note>Generated {ago(w.generatedAt)}. Data is cached for a few minutes.</Note>
        <div className="pt-2">
          <Attribution />
        </div>
      </div>
    </div>
  );
}
