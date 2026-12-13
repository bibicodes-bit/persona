"use client";

import Link from "next/link";
import { useState } from "react";
import { Crosshair, Repeat, Gem, Flame, Newspaper, Layers, Hand, Bot, RotateCw, RotateCcw, ArrowRight } from "lucide-react";
import { SectionHeader } from "./social";

const ARCHETYPES = [
  { name: "The Sniper", rhythm: "M0 24 L12 24 L16 4 L24 15 L40 19 L60 21 L84 22 L120 22", desc: "Gets in within hours of launch.", icon: Crosshair, tip: "Hard to copy: their best entries happen before most people even see the token. Follow for alerts, and expect to be a little late." },
  { name: "The Flipper", rhythm: "M0 20 L10 8 L20 20 L30 8 L40 20 L50 8 L60 20 L70 8 L80 20 L90 8 L100 20 L110 8 L120 20", desc: "In and out, many times a day.", icon: Repeat, tip: "Trades in minutes. Copying by hand usually means buying after them and selling later. Better to watch than mirror." },
  { name: "Diamond Hands", rhythm: "M0 25 C30 23 50 19 70 14 S100 6 120 3", desc: "Holds for days or weeks.", icon: Gem, tip: "The easiest to copy. Their slow pace gives you time to follow their entries and exits." },
  { name: "The Degen", rhythm: "M0 18 L8 6 L14 22 L22 2 L30 24 L38 10 L46 20 L54 4 L62 26 L72 8 L82 22 L92 6 L104 24 L120 10", desc: "Lives in thin, high-risk tokens.", icon: Flame, tip: "High risk, high swings. If you copy one, keep your position sizes small." },
  { name: "The Narrative Chaser", rhythm: "M0 22 Q10 6 20 22 Q32 4 44 22 Q58 8 72 22 Q86 2 100 22 Q110 10 120 22", desc: "Hops between trending coins.", icon: Newspaper, tip: "Great for spotting what's hot next. Check the token's risk before you follow them in." },
  { name: "The Accumulator", rhythm: "M0 25 H18 V21 H36 V17 H54 V13 H72 V10 H90 V7 H108 V4 H120", desc: "Builds positions buy by buy.", icon: Layers, tip: "Repeated buys can signal conviction. Follow to get an alert each time they add." },
  { name: "The Paper Hands", rhythm: "M0 22 C16 19 28 10 40 8 L46 25 L120 25", desc: "Exits quickly.", icon: Hand, tip: "Their quick exits make a useful early warning. Copying their entries is risky." },
  { name: "The Bot", rhythm: "M0 20 H3 V8 H6 V20 H11 V8 H14 V20 H19 V8 H22 V20 H27 V8 H30 V20 H35 V8 H38 V20 H43 V8 H46 V20 H51 V8 H54 V20 H59 V8 H62 V20 H67 V8 H70 V20 H75 V8 H78 V20 H83 V8 H86 V20 H91 V8 H94 V20 H99 V8 H102 V20 H107 V8 H110 V20 H115 V8 H118 V20 H120", desc: "Trades at machine speed.", icon: Bot, tip: "Not copyable by hand. Speed is its whole edge, so treat its trades as market noise." },
];

/** A stylised line in the personality's trading rhythm, with a dot running along it. Illustrative, not data. */
function Rhythm({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 120 28" preserveAspectRatio="none" className="relative mt-auto mb-2 h-8 w-full overflow-visible" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1" className="text-line" vectorEffect="non-scaling-stroke" />
      <path d={d} fill="none" stroke="#c8ff2e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="rhythm-draw" />
      <circle r="2.6" fill="#c8ff2e" className="rhythm-dot">
        <animateMotion dur="3.2s" repeatCount="indefinite" path={d} />
      </circle>
    </svg>
  );
}

function FlipCard({ p }: { p: (typeof ARCHETYPES)[number] }) {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((f) => !f);
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={`${p.name}: ${flipped ? "hide" : "show"} copy-trading tip`}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      }}
      className="group shrink-0 w-52 sm:w-auto h-56 [perspective:1000px] cursor-pointer rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
    >
      <div className={`relative h-full transition-transform duration-500 [transform-style:preserve-3d] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
        {/* Front */}
        <div className="card card-hover absolute inset-0 p-4 flex flex-col overflow-hidden [backface-visibility:hidden]">
          <span className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-accent/20 blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          <div className="relative flex items-center justify-between">
            <span className="size-9 rounded-xl grid place-items-center bg-accent/10 border border-accent/25 text-accent transition duration-300 group-hover:bg-accent group-hover:text-on-accent group-hover:scale-105">
              <p.icon className="size-[18px]" />
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-faint">
              <span className="size-1.5 rounded-full bg-accent pulse-dot" /> Rhythm
            </span>
          </div>
          <p className="relative font-display text-xl mt-3 leading-tight">{p.name}</p>
          <p className="relative text-xs text-muted mt-1">{p.desc}</p>
          <Rhythm d={p.rhythm} />
          <span className="relative inline-flex items-center gap-1 text-[11px] text-faint group-hover:text-accent transition">
            <RotateCw className="size-3" /> Copy-trading tip
          </span>
        </div>
        {/* Back */}
        <div className="card absolute inset-0 p-4 flex flex-col border-accent/40 bg-accent/[0.06] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">If you copy {p.name.replace(/^The /, "a ")}</p>
          <p className="text-xs leading-relaxed text-ink/90 mt-2">{p.tip}</p>
          <div className="mt-auto flex items-center justify-between gap-2">
            <Link
              href="/discover/wallets"
              onClick={(e) => e.stopPropagation()}
              tabIndex={flipped ? 0 : -1}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline underline-offset-4"
            >
              Find real wallets <ArrowRight className="size-3.5" />
            </Link>
            <button
              type="button"
              tabIndex={flipped ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                setFlipped(false);
              }}
              aria-label={`Flip ${p.name} back`}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-1 text-[11px] text-muted hover:text-ink hover:border-accent/40 transition"
            >
              <RotateCcw className="size-3" /> Flip back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The wallet personality archetypes, shown on Home and Discover. Cards flip to show a copy-trading tip. */
export default function PersonalityGallery({ className = "", checkLink = false }: { className?: string; checkLink?: boolean }) {
  return (
    <section className={className}>
      <SectionHeader
        eyebrow="Archetypes"
        title="Wallet personalities"
        sub={
          <>
            PERSONA assigns a personality only when a wallet&apos;s real trades support it.
            {checkLink && (
              <>
                {" "}
                <Link href="/wallet" className="text-accent font-semibold hover:underline underline-offset-4">
                  Check wallet personality
                </Link>{" "}
                to know if they are worth copy trading.
              </>
            )}
          </>
        }
      />
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-4">
        {ARCHETYPES.map((p) => (
          <FlipCard key={p.name} p={p} />
        ))}
      </div>
      <p className="text-[11px] text-faint mt-2 flex items-center gap-1.5">
        <RotateCw className="size-3" /> Tap any card to flip it. Tips are general guidance, not financial advice.
      </p>
    </section>
  );
}
