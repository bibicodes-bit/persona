"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Waves, ExternalLink, ShieldAlert, ThumbsUp, AlertTriangle, ListChecks, Activity, Droplets, Users, Share2, LineChart, Clock3, CircleQuestionMark } from "lucide-react";
import type { TokenAnalysis } from "@/lib/types";
import { useAnalysis } from "@/lib/client/useAnalysis";
import { addRecent } from "@/lib/client/device";
import { ago, duration, pct, price, usd, short, num } from "@/lib/format";
import { Card, CopyAddress, ErrorBox, List, Loading, Note, Pill, Stat, TraitChip, verdictTone, toneText } from "../ui";
import WatchButton from "../WatchButton";
import Avatar from "../Avatar";
import PriceChart from "./PriceChart";
import { ShareBox, TokenCard } from "../ShareCards";
import Attribution from "../Attribution";

const authLabel = (v: string | null) => (v === null ? "Unknown" : v === "no" ? "Renounced" : "Active");

export default function TokenReport({ address }: { address: string }) {
  const { data: t, error, retry } = useAnalysis<TokenAnalysis>(`/api/token/${address}`);

  useEffect(() => {
    if (t) addRecent({ kind: "token", address: t.address, label: t.symbol ? `$${t.symbol}` : t.name, sub: t.personality?.name ?? t.risk.label });
  }, [t]);

  if (error) return <ErrorBox message={error} retry={retry} />;
  if (!t) return <Loading steps={["Loading token data from CoinGecko...", "Checking security and holders...", "Reading pools and recent trades...", "Building the token personality..."]} />;

  const rt = verdictTone(t.risk.label);
  const a = t.activity;
  const buyShare = a.buys24h !== null && a.sells24h !== null && a.buys24h + a.sells24h > 0 ? (a.buys24h / (a.buys24h + a.sells24h)) * 100 : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-5 fade-up">
      <section className="card overflow-hidden">
        <div className="h-24 sm:h-32 grain profile-cover" />
        <div className="relative px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-10">
            <div className="rounded-full ring-4 ring-surface w-fit">
              <Avatar address={t.address} image={t.imageUrl} size={84} kind="token" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-4xl sm:text-5xl leading-none truncate">
                {t.name ?? "Unknown token"} {t.symbol && <span className="text-muted">${t.symbol}</span>}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <CopyAddress address={t.address} />
                {t.launchpad && <Pill>{t.launchpad}</Pill>}
              </div>
            </div>
            <WatchButton kind="token" address={t.address} />
          </div>

          <div className="flex flex-wrap items-baseline gap-3 mt-5">
            <span className="font-display text-5xl leading-none">{price(t.priceUsd)}</span>
            <span className={`text-sm font-semibold ${(t.priceChange.h24 ?? 0) >= 0 ? "text-good" : "text-bad"}`}>{pct(t.priceChange.h24, { sign: true })} 24h</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_260px] mt-5">
            <div>
              <p className="eyebrow">Token personality</p>
              <p className="font-display text-3xl sm:text-4xl leading-none mt-1">{t.personality ? t.personality.name.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase()) : "No clear pattern"}</p>
              {t.personality && <p className="text-muted text-sm mt-1">{t.personality.short}</p>}
              <p className="mt-3 text-[15px] leading-relaxed text-ink/90 max-w-2xl">{t.summary}</p>
            </div>
            <div className="rounded-2xl bg-surface-2/70 border border-line p-4 self-start">
              <p className="eyebrow">Risk assessment</p>
              <p className={`font-display text-3xl leading-none mt-1 ${toneText[rt]}`}>{t.risk.label.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase())}</p>
              <p className="text-xs text-muted mt-2">{t.risk.reasons[0]}</p>
              <p className="text-[11px] text-faint mt-3">An analytical reading, never a guarantee. No token is safe.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
            <Stat label={t.marketCapIsFdv ? "FDV" : "Market cap"} value={usd(t.marketCapUsd)} />
            <Stat label="24h volume" value={usd(t.volume24h)} />
            <Stat label="Liquidity" value={usd(t.liquidityUsd)} />
            <Stat label="Holders" value={num(t.holders)} sub={t.holdersChange7dPct !== null ? `${pct(t.holdersChange7dPct, { sign: true })} 7d` : undefined} />
          </div>
          <div className="flex flex-wrap gap-2 mt-5">
            <Link href={`/match?token=${t.address}`} className="h-10 px-4 rounded-full bg-surface-2 border border-line hover:border-accent/50 text-sm font-semibold flex items-center gap-2">
              <CircleQuestionMark className="size-4 text-accent" /> Will a wallet buy this?
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card title="What looks good" icon={<ThumbsUp className="size-4" />}>
          <List items={t.good} tone="good" empty="Nothing stands out as clearly positive." />
        </Card>
        <Card title="What looks concerning" icon={<AlertTriangle className="size-4" />}>
          <List items={t.concerns} tone="bad" empty="No major concerns in the available data." />
        </Card>
        <Card title="Check before buying" icon={<ListChecks className="size-4" />}>
          <List items={t.checks} tone="warn" empty="" />
        </Card>
      </div>

      <Card title="Key numbers" icon={<Activity className="size-4" />}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          <Stat label={t.marketCapIsFdv ? "FDV (mcap n/a)" : "Market cap"} value={usd(t.marketCapUsd)} />
          <Stat label="Liquidity" value={usd(t.liquidityUsd)} />
          <Stat label="24h volume" value={usd(t.volume24h)} />
          <Stat label="Token age" value={duration(t.ageHours)} sub={t.launchedAt ? "since first pool" : undefined} />
          <Stat label="Holders" value={num(t.holders)} sub={t.holdersChange7dPct !== null ? `${pct(t.holdersChange7dPct, { sign: true })} 7d` : undefined} tone={t.holdersChange7dPct === null ? undefined : t.holdersChange7dPct >= 0 ? "good" : "bad"} />
          <Stat label="Top 10 hold" value={t.top10Pct !== null ? pct(t.top10Pct) : "n/a"} tone={t.top10Pct === null ? undefined : t.top10Pct > 50 ? "bad" : t.top10Pct > 30 ? "warn" : "good"} />
          <Stat label="Mint authority" value={authLabel(t.mintAuthority)} tone={t.mintAuthority === "no" ? "good" : t.mintAuthority ? "bad" : undefined} />
          <Stat label="Freeze authority" value={authLabel(t.freezeAuthority)} tone={t.freezeAuthority === "no" ? "good" : t.freezeAuthority ? "bad" : undefined} />
          <Stat label="Price 1h / 6h" value={`${pct(t.priceChange.h1, { sign: true })} / ${pct(t.priceChange.h6, { sign: true })}`} />
          <Stat label="Price 7d" value={pct(t.priceChange.d7, { sign: true })} tone={t.priceChange.d7 === null ? undefined : t.priceChange.d7 >= 0 ? "good" : "bad"} />
          <Stat label="Trust score" value={t.gtScore !== null ? `${Math.round(t.gtScore)}/100` : "n/a"} sub="GeckoTerminal" />
          <Stat label="Honeypot check" value={t.isHoneypot === true ? "Flagged" : t.isHoneypot === false ? "Not flagged" : "Unknown"} tone={t.isHoneypot === true ? "bad" : undefined} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Price, last 7 days" icon={<LineChart className="size-4" />}>
          <PriceChart data={t.chart} />
        </Card>
        <Card title="Buying vs selling (24h)" icon={<Activity className="size-4" />}>
          {buyShare !== null ? (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-good font-semibold">{num(a.buys24h)} buys</span>
                <span className="text-bad font-semibold">{num(a.sells24h)} sells</span>
              </div>
              <div className="h-3 rounded-full bg-bad/40 overflow-hidden mt-2">
                <div className="h-full bg-good" style={{ width: `${buyShare}%` }} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <Stat label="Unique buyers" value={num(a.buyers24h)} />
                <Stat label="Unique sellers" value={num(a.sellers24h)} />
                <Stat label="Last hour" value={`${num(a.buys1h)} / ${num(a.sells1h)}`} sub="buys / sells" />
                <Stat label="Large trades (≥$1K, 24h)" value={`${usd(a.largeBuysUsd)} / ${usd(a.largeSellsUsd)}`} sub={`buys / sells across ${a.recentTradesObserved} large trades`} />
              </div>
            </>
          ) : (
            <p className="text-sm text-faint">No recent trading activity reported.</p>
          )}
        </Card>
      </div>

      <Card title="Whale activity" icon={<Waves className="size-4" />}>
        {t.largeTrades.length ? (
          <ul className="divide-y divide-line/60 -my-1">
            {t.largeTrades.map((x, i) => (
              <li key={`${x.txHash}-${x.side}-${i}`} className="flex items-center gap-3 py-2.5">
                {x.wallet ? <Avatar address={x.wallet} size={32} /> : <span className="size-8" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate">
                    {x.wallet ? (
                      <Link href={`/wallet/${x.wallet}`} className="font-semibold hover:underline">
                        {short(x.wallet, 4)}
                      </Link>
                    ) : (
                      "A wallet"
                    )}{" "}
                    <span className={x.side === "buy" ? "text-good" : "text-bad"}>{x.side === "buy" ? "bought" : "sold"}</span>
                  </p>
                  <p className="text-xs text-faint">{ago(x.timestamp)}</p>
                </div>
                <span className="text-sm font-semibold">{usd(x.usd)}</span>
                <a href={`https://solscan.io/tx/${x.txHash}`} target="_blank" rel="noreferrer" aria-label="Transaction" className="text-faint hover:text-ink">
                  <ExternalLink className="size-3.5" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-faint">No trades of $1K or more in the last 24 hours.</p>
        )}
        <p className="text-xs text-faint mt-3">Trades of $1,000 or more in the last 24 hours. Tap a wallet to see its persona.</p>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Personality signals" icon={<Users className="size-4" />}>
          {t.personality ? (
            <div className="space-y-2.5">
              <TraitChip t={t.personality} />
              {t.traits.map((x) => (
                <TraitChip key={x.id} t={x} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No single pattern is strong enough to name right now.</p>
          )}
        </Card>
        <Card title="Top holders and pools" icon={<Droplets className="size-4" />}>
          {t.topHolders.length > 0 && (
            <ul className="space-y-1.5 mb-4">
              {t.topHolders.slice(0, 6).map((h, i) => (
                <li key={h.address} className="flex items-center gap-2 text-sm">
                  <span className="text-faint w-5">{i + 1}</span>
                  <Link href={`/wallet/${h.address}`} className="font-mono text-xs text-muted hover:text-ink truncate flex-1">
                    {h.label ?? short(h.address, 6)}
                  </Link>
                  <span className="font-semibold">{pct(h.percentage)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] uppercase tracking-wider text-faint mb-2">Main trading pools</p>
          <ul className="space-y-1.5">
            {t.pools.map((p) => (
              <li key={p.address} className="flex items-center gap-2 text-sm">
                <span className="truncate flex-1">{p.name ?? short(p.address)}</span>
                <span className="text-xs text-faint">{p.dex}</span>
                <span className="font-semibold w-20 text-right">{usd(p.liquidityUsd)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Share this token persona" icon={<Share2 className="size-4" />}>
        <ShareBox filename={`persona-token-${t.symbol ?? t.address.slice(0, 6)}`} shareText={`${t.symbol ? `$${t.symbol}` : "This token"} is ${t.personality?.name ?? "hard to read"} on PERSONA. Risk: ${t.risk.label}.`}>
          <TokenCard t={t} />
        </ShareBox>
      </Card>

      <div className="space-y-1.5">
        {t.notes.map((n) => (
          <Note key={n}>{n}</Note>
        ))}
        <Note>
          <ShieldAlert className="inline size-3 mr-1" />
          Security fields come from CoinGecko token info and may lag the chain.
        </Note>
        <Note>
          <Clock3 className="inline size-3 mr-1" />
          Generated {ago(t.generatedAt)}.
        </Note>
        <div className="pt-2">
          <Attribution />
        </div>
      </div>
    </div>
  );
}
