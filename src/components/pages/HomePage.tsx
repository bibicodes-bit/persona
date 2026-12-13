"use client";

import Link from "next/link";
import { Bell, Star, ArrowRight } from "lucide-react";
import Recents from "../Recents";
import PersonalityGallery from "../PersonalityGallery";
import HeroPhone from "../HeroPhone";
import Avatar from "../Avatar";
import { FeedCard, SectionHeader, SectionTag, SkeletonCards, WalletCard } from "../social";
import { useAlerts } from "../AlertsProvider";
import { useAnalysis } from "@/lib/client/useAnalysis";
import type { DiscoverData } from "@/lib/analysis/discover";
import type { FeedItem } from "@/lib/analysis/activity";
import { ago, pct, price, short, usd } from "@/lib/format";
import WatchButton from "../WatchButton";

export default function HomePage() {
  const { data: disc, error: discErr } = useAnalysis<DiscoverData>("/api/discover");
  const { state } = useAlerts();
  const watches = state?.watches ?? [];
  // Suggest a first wallet to follow: the busiest trader on trending tokens that does not look automated.
  const suggestion = disc?.trendingWallets.find((w) => !w.highFrequency) ?? null;
  const alerts = (state?.notifications ?? []).slice(0, 3);
  const notable: FeedItem[] = (disc?.notable ?? []).slice(0, 5).map((t, i) => ({
    id: `${t.txHash}-${t.token}-${i}`,
    source: "market",
    kind: t.side === "sell" ? "token_large_sell" : "token_large_buy",
    title: `${t.side === "sell" ? "sold" : "bought"} ${t.symbol ? `$${t.symbol}` : "a trending token"}`,
    detail: null,
    timestamp: t.timestamp,
    usd: t.usd,
    wallet: t.wallet,
    walletLabel: null,
    token: t.token,
    symbol: t.symbol,
    txHash: t.txHash,
    href: t.wallet ? `/wallet/${t.wallet}` : `/token/${t.token}`,
  }));

  return (
    <div className="mx-auto max-w-5xl px-4">
      {/* Hero */}
      <section className="pt-12 sm:pt-16 pb-10 fade-up grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] items-center gap-8 lg:gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-accent pulse-dot" />
            {disc ? `Live · ${disc.scannedTrades.toLocaleString("en-US")} big trades in 24h` : "Live on Solana"}
          </p>
          <h1 className="font-display text-[56px] sm:text-[64px] leading-[0.92] sm:leading-[0.95] mt-4 tracking-tight">
            The people
            <br />
            behind the <em className="text-accent">trades.</em>
          </h1>
          <p className="hidden sm:block mt-5 text-muted text-lg max-w-xl">Discover wallets worth watching and understand the behaviour behind every move.</p>
        </div>
        <HeroPhone disc={disc} />
      </section>

      {/* Wallet personalities */}
      <PersonalityGallery checkLink />


      {/* Watchlist + alerts: one "Start here" card until the user follows something */}
      {watches.length === 0 && alerts.length === 0 ? (
        <section className="mt-12">
          <div className="card glow p-4 sm:p-5">
            <SectionTag label="Start here" />
            <p className="font-display text-2xl sm:text-3xl leading-tight">Follow a wallet to get alerts</p>
            {suggestion ? (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface-2/60 p-3">
                <Link href={`/wallet/${suggestion.address}`} className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar address={suggestion.address} size={38} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{short(suggestion.address, 5)}</p>
                    <p className="text-xs text-muted truncate">Most active today · {usd(suggestion.volumeUsd)}</p>
                  </div>
                </Link>
                <WatchButton kind="wallet" address={suggestion.address} compact />
              </div>
            ) : (
              <div className="mt-4 h-16 rounded-2xl shimmer" />
            )}
            <Link href="/discover" className="mt-3 inline-flex items-center gap-1 text-sm text-accent font-semibold hover:underline underline-offset-4">
              Browse more wallets <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      ) : (
        <section className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <SectionHeader eyebrow="Yours" title="Your watchlist" href="/watchlist" linkLabel="Manage" />
            {watches.length === 0 ? (
              <Link href="/discover" className="card card-hover p-4 flex items-center gap-3 text-sm">
                <Star className="size-4 text-accent" /> Follow a wallet to start your watchlist
                <ArrowRight className="size-4 ml-auto text-faint" />
              </Link>
            ) : (
              <div className="card divide-y divide-line/70">
                {watches.slice(0, 5).map((w) => (
                  <Link key={w.id} href={`/${w.kind}/${w.address}`} className="flex items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl">
                    <Avatar address={w.address} size={36} kind={w.kind} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{w.nickname ?? w.label ?? (w.kind === "wallet" ? "Wallet" : "Token")}</p>
                      <p className="text-xs text-faint font-mono">{short(w.address, 5)}</p>
                    </div>
                    <span className="text-[11px] text-faint">{w.kind === "wallet" ? "Following" : "Watching"}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div>
            <SectionHeader eyebrow="Intelligence" title="Recent alerts" href="/watchlist?tab=inbox" linkLabel="Inbox" />
            {alerts.length === 0 ? (
              <div className="card p-4 flex items-center gap-3 text-sm text-muted">
                <Bell className="size-4 text-accent" /> No alerts yet. We&apos;ll tell you when something moves.
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.map((n) => (
                  <Link key={n.id} href={n.href} className="card card-hover p-4 block">
                    <p className="text-xs text-faint">{ago(n.occurredAt ?? n.createdAt)}</p>
                    <p className="text-sm font-semibold mt-1">{n.title}</p>
                    <p className="text-xs text-muted mt-0.5 line-clamp-1">{n.body}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Trending wallets */}
      <section className="mt-14">
        <SectionHeader eyebrow="Discover" title="Trending wallets" href="/discover/wallets" sub="Top movers on trending Solana tokens, last 24h." />
        {discErr ? (
          <p className="text-sm text-faint">Live discovery is unavailable right now: {discErr}</p>
        ) : !disc ? (
          <SkeletonCards n={3} h="h-56" />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {disc.trendingWallets.slice(0, 3).map((w, i) => (
              <WalletCard key={w.address} w={w} rank={i + 1} />
            ))}
          </div>
        )}
      </section>

      {/* Notable activity + trending tokens */}
      <section className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <SectionHeader eyebrow="Live" title="Notable moves" href="/activity" sub="Biggest recent trades in trending tokens." />
          {!disc ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 rounded-3xl shimmer" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {notable.map((it, i) => (
                <div key={it.id} className={i >= 3 ? "hidden sm:block" : undefined}>
                  <FeedCard item={it} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <SectionHeader eyebrow="Market" title="Trending tokens" href="/discover/tokens" />
          <div className="card divide-y divide-line/70">
            {(disc?.tokens ?? []).slice(0, 7).map((t, i) => (
              <Link
                key={t.address}
                href={`/token/${t.address}`}
                className={`${i >= 5 ? "hidden sm:flex" : "flex"} items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl`}
              >
                <Avatar address={t.address} size={32} kind="token" />
                <span className="text-sm font-semibold flex-1 truncate">{t.symbol ? `$${t.symbol}` : short(t.address)}</span>
                <span className="text-sm">{price(t.priceUsd)}</span>
                <span className={`text-xs w-16 text-right ${(t.change24h ?? 0) >= 0 ? "text-good" : "text-bad"}`}>{pct(t.change24h, { sign: true })}</span>
              </Link>
            ))}
            {!disc && <div className="h-64 shimmer rounded-3xl" />}
          </div>
        </div>
      </section>

      <section className="mt-14">
        <Recents />
      </section>
    </div>
  );
}
