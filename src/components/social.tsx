"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Lightbulb, Zap } from "lucide-react";
import Avatar from "./Avatar";
import WatchButton from "./WatchButton";
import { ago, short, usd } from "@/lib/format";
import type { DiscoverWallet } from "@/lib/analysis/discover";
import type { FeedItem } from "@/lib/analysis/activity";

/** Small lime tag above a section heading. "Live" gets a pulsing dot; everything else a diamond marker. */
export function SectionTag({ label }: { label: string }) {
  const live = label.toLowerCase() === "live";
  return (
    <span className="inline-flex items-center gap-2 mb-3 rounded-full border border-accent/30 bg-accent/10 pl-2.5 pr-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-accent">
      {live ? <span className="size-1.5 rounded-full bg-accent pulse-dot" /> : <span className="size-1.5 rotate-45 bg-accent" />}
      {label}
    </span>
  );
}

export function SectionHeader({ eyebrow, title, href, linkLabel = "See all", sub, linkMobileOnly = false, subOnMobile = false }: { eyebrow?: string; title: string; href?: string; linkLabel?: string; sub?: React.ReactNode; linkMobileOnly?: boolean; subOnMobile?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        {eyebrow && <SectionTag label={eyebrow} />}
        <h2 className="font-display text-3xl sm:text-[34px] leading-none">{title}</h2>
        {sub && <p className={`${subOnMobile ? "" : "hidden sm:block "}text-sm text-muted mt-2`}>{sub}</p>}
      </div>
      {href && (
        <Link href={href} className={`text-sm text-accent shrink-0 hover:underline ${linkMobileOnly ? "sm:hidden" : ""}`}>
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export function WalletCard({ w, rank, reason }: { w: DiscoverWallet; rank?: number; reason?: string }) {
  const net = w.buyUsd - w.sellUsd;
  return (
    <div className="card card-hover p-4 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Link href={`/wallet/${w.address}`} className="flex items-center gap-3 min-w-0 flex-1">
          <Avatar address={w.address} size={44} />
          <div className="min-w-0">
            <p className="font-semibold truncate">
              {rank !== undefined && <span className="text-faint mr-1.5">#{rank}</span>}
              {short(w.address, 5)}
            </p>
            <p className="text-xs text-faint">Active {ago(w.lastAt)}</p>
          </div>
        </Link>
        {w.highFrequency && (
          <span className="text-[10px] font-semibold tracking-wider rounded-full border border-warn/40 text-warn px-2 py-0.5 flex items-center gap-1" title="60+ large trades in 24h on trending tokens. Could be automated.">
            <Zap className="size-3" /> HIGH FREQ
          </span>
        )}
      </div>
      {reason && <p className="text-xs text-muted">{reason}</p>}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-surface-2 py-2">
          <p className="text-[10px] text-faint uppercase tracking-wider">Volume 24h</p>
          <p className="text-sm font-semibold">{usd(w.volumeUsd)}</p>
        </div>
        <div className="rounded-xl bg-surface-2 py-2">
          <p className="text-[10px] text-faint uppercase tracking-wider">Buys / sells</p>
          <p className="text-sm font-semibold">
            <span className="text-good">{w.buys}</span> / <span className="text-bad">{w.sells}</span>
          </p>
        </div>
        <div className="rounded-xl bg-surface-2 py-2">
          <p className="text-[10px] text-faint uppercase tracking-wider">Net flow</p>
          <p className={`text-sm font-semibold ${net >= 0 ? "text-good" : "text-bad"}`}>{usd(net, { sign: true })}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {w.tokens.slice(0, 5).map((t) => (
          <Link key={t.address} href={`/token/${t.address}`} className="text-[11px] rounded-full bg-surface-2 border border-line px-2 py-0.5 hover:border-accent/40">
            {t.symbol ? `$${t.symbol}` : short(t.address)}
          </Link>
        ))}
      </div>
      <div className="flex gap-2 mt-auto">
        <Link href={`/wallet/${w.address}`} className="flex-1 h-9 rounded-full bg-surface-2 border border-line hover:bg-surface-3 text-xs font-semibold grid place-items-center">
          View profile
        </Link>
        <WatchButton kind="wallet" address={w.address} compact />
      </div>
    </div>
  );
}

const KIND_STYLE: Record<FeedItem["kind"], { icon: typeof ArrowDownLeft; cls: string }> = {
  wallet_buy: { icon: ArrowDownLeft, cls: "text-good bg-good/10" },
  wallet_add: { icon: ArrowDownLeft, cls: "text-good bg-good/10" },
  wallet_sell: { icon: ArrowUpRight, cls: "text-bad bg-bad/10" },
  token_large_buy: { icon: ArrowDownLeft, cls: "text-good bg-good/10" },
  token_large_sell: { icon: ArrowUpRight, cls: "text-bad bg-bad/10" },
  insight: { icon: Lightbulb, cls: "text-accent bg-accent/10" },
};

export function FeedCard({ item }: { item: FeedItem }) {
  const { icon: Icon, cls } = KIND_STYLE[item.kind];
  const actor = item.walletLabel ?? (item.wallet ? short(item.wallet, 4) : item.symbol ? `$${item.symbol}` : "PERSONA");
  return (
    <article className="card p-4 flex gap-3 fade-up">
      <div className="relative shrink-0">
        {item.wallet ? <Avatar address={item.wallet} size={42} /> : <Avatar address={item.token ?? item.id} size={42} kind="token" />}
        <span className={`absolute -bottom-1 -right-1 size-5 rounded-full grid place-items-center ring-2 ring-surface ${cls}`}>
          <Icon className="size-3" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug">
          {item.kind === "insight" ? (
            <span className="font-semibold">{item.title}</span>
          ) : (
            <>
              <span className="font-semibold">{actor}</span> <span className="text-ink/90">{item.title}</span>
              {item.usd !== null && <span className="font-semibold"> · {usd(item.usd)}</span>}
            </>
          )}
        </p>
        {item.detail && <p className="text-sm text-muted mt-0.5 line-clamp-2">{item.detail}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs">
          <span className="text-faint">{ago(item.timestamp)}</span>
          <Link href={item.href} className="text-accent font-semibold hover:underline">
            Investigate
          </Link>
          {item.token && item.href !== `/token/${item.token}` && (
            <Link href={`/token/${item.token}`} className="text-muted hover:text-ink">
              Token
            </Link>
          )}
          {item.wallet && item.token && (
            <Link href={`/match?wallet=${item.wallet}&token=${item.token}`} className="text-muted hover:text-ink">
              Will it buy more?
            </Link>
          )}
          {item.txHash && (
            <a href={`https://solscan.io/tx/${item.txHash}`} target="_blank" rel="noreferrer" className="text-muted hover:text-ink inline-flex items-center gap-0.5">
              Tx <ExternalLink className="size-3" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="card p-8 text-center flex flex-col items-center">
      <div className="size-12 rounded-2xl bg-surface-2 grid place-items-center text-accent">{icon}</div>
      <p className="font-display text-2xl mt-4">{title}</p>
      <p className="text-sm text-muted mt-1 max-w-sm">{body}</p>
      {action && <div className="mt-4 w-full min-w-0 flex justify-center">{action}</div>}
    </div>
  );
}

export function SkeletonCards({ n = 3, h = "h-40" }: { n?: number; h?: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={`${h} rounded-3xl shimmer`} />
      ))}
    </div>
  );
}
