"use client";

import Link from "next/link";
import { Bell, Star, ArrowRight } from "lucide-react";
import SmartSearch from "../SmartSearch";
import MatchForm from "../MatchForm";
import Recents from "../Recents";
import Attribution from "../Attribution";
import Avatar from "../Avatar";
import { EmptyState, FeedCard, SectionHeader, SkeletonCards, WalletCard } from "../social";
import { useAlerts } from "../AlertsProvider";
import { useAnalysis } from "@/lib/client/useAnalysis";
import type { DiscoverData } from "@/lib/analysis/discover";
import type { FeedItem } from "@/lib/analysis/activity";
import { ago, pct, price, short } from "@/lib/format";

export default function HomePage() {
  const { data: disc, error: discErr } = useAnalysis<DiscoverData>("/api/discover");
  const { state } = useAlerts();
  const watches = state?.watches ?? [];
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
      <section className="pt-12 sm:pt-20 pb-10 fade-up">
        <p className="eyebrow flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-accent pulse-dot" /> Solana wallet intelligence
        </p>
        <h1 className="font-display text-[56px] sm:text-[88px] leading-[0.92] mt-4 tracking-tight">
          The people
          <br />
          behind the <em className="text-accent">trades.</em>
        </h1>
        <p className="mt-5 text-muted text-lg max-w-xl">Discover wallets worth watching and understand the behaviour behind every move.</p>
        <div className="mt-8 max-w-2xl">
          <SmartSearch />
        </div>
      </section>

      {/* PERSONA Predict */}
      <section className="card glow p-5 sm:p-7 grain">
        <div className="flex items-center gap-2">
          <p className="eyebrow !text-accent">PERSONA Predict</p>
        </div>
        <h2 className="font-display text-4xl sm:text-5xl mt-2 leading-none">Will this wallet buy this token?</h2>
        <p className="text-muted text-sm mt-3 max-w-2xl">Paste a wallet. Paste a token. PERSONA compares the token with everything that wallet bought in the last 90 days and tells you how likely it is to buy, and why.</p>
        <div className="mt-5">
          <MatchForm />
        </div>
      </section>

      {/* Watchlist + alerts */}
      <section className="mt-12 grid gap-6 lg:grid-cols-2">
        <div>
          <SectionHeader eyebrow="Yours" title="Your watchlist" href="/watchlist" linkLabel="Manage" />
          {watches.length === 0 ? (
            <EmptyState icon={<Star className="size-5" />} title="Follow your first wallet" body="Open any wallet or token and press Follow. PERSONA keeps an eye on it for you." action={<Link href="/discover" className="h-10 px-4 rounded-full bg-accent text-on-accent text-sm font-semibold inline-flex items-center gap-1.5">Discover wallets <ArrowRight className="size-4" /></Link>} />
          ) : (
            <div className="card divide-y divide-line/70">
              {watches.slice(0, 5).map((w) => (
                <Link key={w.id} href={`/${w.kind}/${w.address}`} className="flex items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl">
                  <Avatar address={w.address} size={36} kind={w.kind} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{w.label ?? (w.kind === "wallet" ? "Wallet" : "Token")}</p>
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
            <EmptyState icon={<Bell className="size-5" />} title="No alerts yet" body="Alerts appear when wallets you follow buy, sell or change behaviour, or tokens you watch move." />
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

      {/* Trending wallets */}
      <section className="mt-14">
        <SectionHeader eyebrow="Discover" title="Trending wallets" href="/discover" sub="Wallets moving the most money through the tokens trending on Solana right now (last 24h)." />
        {discErr ? (
          <p className="text-sm text-faint">Live discovery is unavailable right now: {discErr}</p>
        ) : !disc ? (
          <SkeletonCards n={3} h="h-56" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {disc.trendingWallets.slice(0, 3).map((w, i) => (
              <WalletCard key={w.address} w={w} rank={i + 1} />
            ))}
          </div>
        )}
      </section>

      {/* Notable activity + trending tokens */}
      <section className="mt-14 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <SectionHeader eyebrow="Live" title="Notable moves" href="/activity" sub="The biggest recent trades in trending tokens." />
          {!disc ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 rounded-3xl shimmer" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {notable.map((it) => (
                <FeedCard key={it.id} item={it} />
              ))}
            </div>
          )}
        </div>
        <div>
          <SectionHeader eyebrow="Market" title="Trending tokens" />
          <div className="card divide-y divide-line/70">
            {(disc?.tokens ?? []).slice(0, 7).map((t) => (
              <Link key={t.address} href={`/token/${t.address}`} className="flex items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl">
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
      <div className="mt-8">
        <Attribution />
      </div>
    </div>
  );
}
