"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Bell, CircleQuestionMark, Plus } from "lucide-react";
import Avatar from "./Avatar";
import type { DiscoverData } from "@/lib/analysis/discover";
import { ago, short, usd } from "@/lib/format";

/**
 * Home hero graphic: a phone showing PERSONA with live data (today's top trending wallet and
 * real recent trades from CoinGecko). Placeholders show while the data loads; nothing is invented.
 */
export default function HeroPhone({ disc }: { disc: DiscoverData | null }) {
  const top = disc?.trendingWallets.find((w) => !w.highFrequency) ?? disc?.trendingWallets[0] ?? null;
  const move = disc?.notable[0] ?? null;
  const ping = disc?.notable[1] ?? null;

  return (
    <div className="relative mx-auto w-full max-w-[340px] h-[400px] sm:h-[460px] select-none" aria-hidden>
      {/* Glow */}
      <div className="absolute inset-x-6 top-16 bottom-10 rounded-full bg-accent/20 blur-3xl" />

      {/* Phone */}
      <div className="net-float absolute left-1/2 -translate-x-1/2 top-2 w-[220px] sm:w-[250px] h-[390px] sm:h-[440px] rounded-[38px] border-[7px] border-[#262628] bg-bg shadow-2xl overflow-hidden">
        <div className="mx-auto mt-2 h-4 w-20 rounded-full bg-[#262628]" />
        <div className="px-3.5 pt-3 space-y-3">
          <div className="flex items-center gap-1.5">
            <span className="size-4 rounded-md bg-accent" />
            <span className="font-display text-[15px] leading-none">persona</span>
            <span className="ml-auto inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.16em] text-accent">
              <span className="size-1 rounded-full bg-accent pulse-dot" /> Live
            </span>
          </div>

          {/* Top wallet profile */}
          <div className="rounded-2xl border border-line bg-surface p-3">
            <p className="text-[9px] uppercase tracking-[0.16em] text-faint">Top mover today</p>
            {top ? (
              <>
                <div className="mt-2 flex items-center gap-2.5">
                  <Avatar address={top.address} size={36} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{short(top.address, 4)}</p>
                    <p className="text-[10px] text-muted">{usd(top.volumeUsd)} volume</p>
                  </div>
                  <span className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-accent text-on-accent text-[9px] font-bold px-2 py-1">
                    <Plus className="size-2.5" /> Follow
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-center">
                  <div className="rounded-lg bg-surface-2 py-1.5">
                    <p className="text-[8px] uppercase tracking-wider text-faint">Buys</p>
                    <p className="text-[11px] font-semibold text-good">{top.buys}</p>
                  </div>
                  <div className="rounded-lg bg-surface-2 py-1.5">
                    <p className="text-[8px] uppercase tracking-wider text-faint">Sells</p>
                    <p className="text-[11px] font-semibold text-bad">{top.sells}</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-2 h-20 rounded-xl shimmer" />
            )}
            <svg viewBox="0 0 120 26" preserveAspectRatio="none" className="mt-2 h-7 w-full overflow-visible">
              <path d="M0 20 L10 8 L20 20 L30 8 L40 20 L50 8 L60 20 L70 8 L80 20 L90 8 L100 20 L110 8 L120 20" fill="none" stroke="#c8ff2e" strokeWidth="1.6" vectorEffect="non-scaling-stroke" className="rhythm-draw" />
              <circle r="2.4" fill="#c8ff2e" className="rhythm-dot">
                <animateMotion dur="3s" repeatCount="indefinite" path="M0 20 L10 8 L20 20 L30 8 L40 20 L50 8 L60 20 L70 8 L80 20 L90 8 L100 20 L110 8 L120 20" />
              </circle>
            </svg>
          </div>

          {/* Latest notable move */}
          <div className="rounded-2xl border border-line bg-surface p-3">
            <p className="text-[9px] uppercase tracking-[0.16em] text-faint">Notable move</p>
            {move ? (
              <div className="mt-2 flex items-center gap-2">
                <span className={`size-7 rounded-full grid place-items-center ${move.side === "sell" ? "bg-bad/15 text-bad" : "bg-good/15 text-good"}`}>
                  {move.side === "sell" ? <ArrowUpRight className="size-3.5" /> : <ArrowDownLeft className="size-3.5" />}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] truncate">
                    <span className="font-semibold">{move.wallet ? short(move.wallet, 3) : "A wallet"}</span> {move.side === "sell" ? "sold" : "bought"}{" "}
                    {move.symbol ? `$${move.symbol}` : "a token"}
                  </p>
                  <p className="text-[10px] text-faint">{ago(move.timestamp)}</p>
                </div>
                <span className="ml-auto text-[11px] font-semibold">{usd(move.usd)}</span>
              </div>
            ) : (
              <div className="mt-2 h-8 rounded-xl shimmer" />
            )}
          </div>

          {/* Bottom bar */}
          <div className="flex items-end justify-around pt-1 text-faint">
            <span className="size-1.5 rounded-full bg-faint/60" />
            <span className="size-1.5 rounded-full bg-faint/60" />
            <span className="size-9 -mb-1 rounded-full bg-accent text-on-accent grid place-items-center">
              <CircleQuestionMark className="size-4" />
            </span>
            <span className="size-1.5 rounded-full bg-faint/60" />
            <span className="size-1.5 rounded-full bg-faint/60" />
          </div>
        </div>
      </div>

      {/* Floating notification */}
      {ping && (
        <div className="hero-pop absolute -left-2 sm:-left-12 -top-1 w-[190px] rounded-2xl border border-line bg-surface/95 backdrop-blur px-3 py-2.5 shadow-xl">
          <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.16em] text-accent">
            <Bell className="size-3" /> Wallet alert
          </p>
          <p className="text-[11px] mt-1 leading-snug">
            <span className="font-semibold">{ping.wallet ? short(ping.wallet, 3) : "A wallet"}</span> {ping.side === "sell" ? "sold" : "bought"}{" "}
            {ping.symbol ? `$${ping.symbol}` : "a token"} · {usd(ping.usd)}
          </p>
        </div>
      )}

      {/* Floating Predict chip */}
      <Link
        href="/match"
        tabIndex={-1}
        className="net-float absolute -right-1 sm:-right-6 bottom-0 sm:bottom-16 inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-surface px-3 py-2 text-[11px] font-semibold shadow-xl [animation-delay:1.2s]"
      >
        <CircleQuestionMark className="size-3.5 text-accent" /> Will it buy?
      </Link>
    </div>
  );
}
