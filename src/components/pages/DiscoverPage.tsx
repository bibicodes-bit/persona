"use client";

import Link from "next/link";
import { Crosshair, Repeat, Gem, Flame, Newspaper, Layers, Hand, Bot, GitCompare, Coins, RefreshCw, CircleQuestionMark } from "lucide-react";
import SmartSearch from "../SmartSearch";
import Attribution from "../Attribution";
import Avatar from "../Avatar";
import { SectionHeader, SkeletonCards, WalletCard } from "../social";
import { ErrorBox } from "../ui";
import { useAnalysis } from "@/lib/client/useAnalysis";
import type { DiscoverData } from "@/lib/analysis/discover";
import { ago, pct, price, short, usd } from "@/lib/format";

const ARCHETYPES = [
  { name: "THE SNIPER", desc: "Gets in within hours of launch.", icon: Crosshair },
  { name: "THE FLIPPER", desc: "In and out, many times a day.", icon: Repeat },
  { name: "DIAMOND HANDS", desc: "Holds for days or weeks.", icon: Gem },
  { name: "THE DEGEN", desc: "Lives in thin, high-risk tokens.", icon: Flame },
  { name: "THE NARRATIVE CHASER", desc: "Hops between trending coins.", icon: Newspaper },
  { name: "THE ACCUMULATOR", desc: "Builds positions buy by buy.", icon: Layers },
  { name: "THE PAPER HANDS", desc: "Exits quickly.", icon: Hand },
  { name: "THE BOT", desc: "Trades at machine speed.", icon: Bot },
];

export default function DiscoverPage() {
  const { data: d, error, retry } = useAnalysis<DiscoverData>("/api/discover");
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow">Discover</p>
      <h1 className="font-display text-5xl sm:text-6xl leading-none mt-2">Find wallets worth watching.</h1>
      <p className="text-muted mt-3 max-w-2xl">
        Every wallet here was found in real trades of $500 or more on the tokens trending on Solana in the last 24 hours. Open any profile to see its full personality and track record.
      </p>
      <div className="mt-6 max-w-2xl">
        <SmartSearch />
      </div>

      <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { href: "/match", icon: CircleQuestionMark, t: "Will it buy?", d: "Wallet vs token" },
          { href: "/compare", icon: GitCompare, t: "Compare", d: "Wallet vs wallet" },
          { href: "/token", icon: Coins, t: "Check token", d: "Risk and personality" },
        ].map((x) => (
          <Link key={x.href} href={x.href} className="card card-hover p-3 sm:p-4">
            <x.icon className="size-5 text-accent" />
            <p className="text-sm font-semibold mt-2">{x.t}</p>
            <p className="text-xs text-muted hidden sm:block">{x.d}</p>
          </Link>
        ))}
      </div>

      {error ? (
        <ErrorBox message={error} retry={retry} />
      ) : (
        <>
          <section className="mt-12">
            <SectionHeader eyebrow="Ranked by 24h volume" title="Trending wallets" sub={d ? `From ${d.scannedTrades} large trades across ${d.tokens.slice(0, 8).length} trending tokens · updated ${ago(d.generatedAt)}` : undefined} />
            {!d ? (
              <SkeletonCards n={6} h="h-56" />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {d.trendingWallets.map((w, i) => (
                  <WalletCard key={w.address} w={w} rank={i + 1} />
                ))}
              </div>
            )}
          </section>

          <section className="mt-12">
            <SectionHeader eyebrow="Cross-token activity" title="Interesting wallets" sub="Wallets making large trades in several different trending tokens at once." />
            {!d ? (
              <SkeletonCards n={3} h="h-56" />
            ) : d.interestingWallets.length === 0 ? (
              <p className="text-sm text-faint">No wallet traded more than one trending token in size in the last 24 hours.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {d.interestingWallets.map((w) => (
                  <WalletCard key={w.address} w={w} reason={`Large trades in ${w.tokens.length} trending tokens.`} />
                ))}
              </div>
            )}
          </section>

          <section className="mt-12 grid gap-6 lg:grid-cols-2">
            <div>
              <SectionHeader eyebrow="Biggest recent trades" title="Notable moves" href="/activity?tab=market" />
              <div className="card divide-y divide-line/70">
                {(d?.notable ?? []).slice(0, 8).map((t, i) => (
                  <Link key={`${t.txHash}-${t.token}-${i}`} href={t.wallet ? `/wallet/${t.wallet}` : `/token/${t.token}`} className="flex items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl">
                    {t.wallet && <Avatar address={t.wallet} size={34} />}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate">
                        <span className="font-semibold">{t.wallet ? short(t.wallet, 4) : "Wallet"}</span> {t.side === "sell" ? "sold" : "bought"} {t.symbol ? `$${t.symbol}` : "token"}
                      </p>
                      <p className="text-xs text-faint">{ago(t.timestamp)}</p>
                    </div>
                    <span className={`text-sm font-semibold ${t.side === "sell" ? "text-bad" : "text-good"}`}>{usd(t.usd)}</span>
                  </Link>
                ))}
                {!d && <div className="h-72 shimmer rounded-3xl" />}
              </div>
            </div>
            <div>
              <SectionHeader eyebrow="Right now" title="Trending tokens" />
              <div className="card divide-y divide-line/70">
                {(d?.tokens ?? []).map((t) => (
                  <Link key={t.address} href={`/token/${t.address}`} className="flex items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl">
                    <Avatar address={t.address} size={32} kind="token" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{t.symbol ? `$${t.symbol}` : short(t.address)}</p>
                      <p className="text-xs text-faint">MC {usd(t.marketCapUsd)} · Liq {usd(t.liquidityUsd)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">{price(t.priceUsd)}</p>
                      <p className={`text-xs ${(t.change24h ?? 0) >= 0 ? "text-good" : "text-bad"}`}>{pct(t.change24h, { sign: true })}</p>
                    </div>
                  </Link>
                ))}
                {!d && <div className="h-72 shimmer rounded-3xl" />}
              </div>
            </div>
          </section>
        </>
      )}

      <section className="mt-12">
        <SectionHeader eyebrow="Archetypes" title="Wallet personalities" sub="PERSONA assigns a personality only when a wallet's real trades support it." />
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-4">
          {ARCHETYPES.map((p) => (
            <div key={p.name} className="card p-4 shrink-0 w-44 sm:w-auto">
              <p.icon className="size-5 text-accent" />
              <p className="font-display text-xl mt-3 leading-tight">{p.name.replace("THE ", "The ").toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase())}</p>
              <p className="text-xs text-muted mt-1">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 flex items-center justify-between gap-4">
        <Attribution />
        <button onClick={retry} className="text-xs text-muted hover:text-ink inline-flex items-center gap-1">
          <RefreshCw className="size-3.5" /> Refresh
        </button>
      </div>
    </div>
  );
}
