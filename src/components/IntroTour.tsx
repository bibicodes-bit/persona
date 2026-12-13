"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bell, CircleQuestionMark, Plus } from "lucide-react";
import Logo from "./Logo";
import Avatar from "./Avatar";
import { ThemeToggle } from "./ThemeToggle";

/* Illustrations are schematic: they show what each feature looks like, not real data. */

const Line = ({ w, className = "" }: { w: string; className?: string }) => <div className={`h-2 rounded-full bg-surface-3 ${className}`} style={{ width: w }} />;

function DiscoverArt() {
  return (
    <div className="relative w-full max-w-sm mx-auto h-72">
      {["7Hk2walletA", "Qm9walletB", "Zp4walletC"].map((a, i) => (
        <div
          key={a}
          className="card absolute inset-x-0 p-4 flex items-center gap-3 shadow-2xl"
          style={{ top: i * 72, transform: `scale(${1 - (2 - i) * 0.05})`, opacity: 0.55 + i * 0.22, zIndex: i }}
        >
          <Avatar address={a} size={44} />
          <div className="flex-1 space-y-2">
            <Line w="55%" className="bg-ink/25" />
            <Line w="35%" />
          </div>
          <span className="h-8 px-3 rounded-full bg-accent text-on-accent text-xs font-semibold flex items-center gap-1">
            <Plus className="size-3.5" /> Follow
          </span>
        </div>
      ))}
    </div>
  );
}

function PersonalityArt() {
  return (
    <div className="card w-full max-w-sm mx-auto overflow-hidden">
      <div className="h-20 profile-cover" />
      <div className="px-5 pb-5 -mt-8">
        <div className="rounded-2xl ring-4 ring-surface w-fit">
          <Avatar address="snipersample" size={64} />
        </div>
        <p className="font-display text-4xl leading-none mt-3">The Sniper</p>
        <p className="text-xs text-muted mt-1">Often enters tokens early.</p>
        <div className="flex flex-wrap gap-1.5 mt-4">
          {["THE SNIPER", "THE FLIPPER", "THE DEGEN"].map((t, i) => (
            <span key={t} className={`text-[10px] font-semibold tracking-wider rounded-full border px-2.5 py-0.5 ${i === 0 ? "border-accent/40 text-accent bg-accent/10" : "border-line text-muted"}`}>
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function TokenArt() {
  const rows = [
    { c: "bg-good", w: "70%" },
    { c: "bg-good", w: "55%" },
    { c: "bg-bad", w: "62%" },
    { c: "bg-warn", w: "48%" },
  ];
  return (
    <div className="card w-full max-w-sm mx-auto p-5">
      <div className="flex items-center gap-3">
        <Avatar address="tokensample" size={48} kind="token" />
        <div className="flex-1 space-y-2">
          <Line w="50%" className="bg-ink/25" />
          <Line w="30%" />
        </div>
      </div>
      <div className="mt-5 rounded-2xl bg-surface-2 border border-line p-4">
        <p className="eyebrow">Risk assessment</p>
        <p className="font-display text-3xl text-warn leading-none mt-1">Moderate Risk</p>
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <span className={`size-2 rounded-full ${r.c}`} />
            <Line w={r.w} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PredictArt() {
  return (
    <div className="w-full max-w-md mx-auto flex items-center justify-between gap-2">
      <div className="card p-4 flex flex-col items-center gap-2 w-28">
        <Avatar address="predictwallet" size={52} />
        <span className="text-[10px] tracking-widest text-faint">WALLET</span>
      </div>
      <div className="relative flex-1 flex items-center justify-center">
        <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
        <div className="relative size-28 rounded-full border-[6px] border-surface-3 grid place-items-center bg-bg">
          <div className="absolute inset-[-6px] rounded-full border-[6px] border-accent border-r-transparent border-b-transparent rotate-45" />
          <CircleQuestionMark className="size-10 text-accent" />
        </div>
      </div>
      <div className="card p-4 flex flex-col items-center gap-2 w-28">
        <Avatar address="predicttoken" size={52} kind="token" />
        <span className="text-[10px] tracking-widest text-faint">TOKEN</span>
      </div>
    </div>
  );
}

function CompareArt() {
  return (
    <div className="w-full max-w-sm mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      {["compareA", "compareB"].map((a, i) => (
        <div key={a} className={`card p-4 flex flex-col items-center gap-3 ${i === 0 ? "glow order-1" : "order-3"}`}>
          <Avatar address={a} size={56} />
          <Line w="70%" className="bg-ink/25" />
          <div className="size-16 rounded-full border-[5px] border-surface-3 relative">
            <div className={`absolute inset-[-5px] rounded-full border-[5px] border-accent border-b-transparent ${i === 0 ? "border-l-transparent" : "border-l-transparent border-t-transparent"} rotate-45`} />
          </div>
        </div>
      ))}
      <span className="order-2 font-display text-3xl text-muted italic">vs</span>
    </div>
  );
}

function AlertsArt() {
  return (
    <div className="w-full max-w-sm mx-auto space-y-2.5">
      {[
        { a: "alertwallet1", t: "A wallet you follow bought a new token", on: true },
        { a: "alerttoken1", t: "A token you watch saw liquidity drop", on: true, token: true },
        { a: "alertwallet2", t: "A wallet you follow changed its style", on: false },
      ].map((n, i) => (
        <div key={i} className={`card p-3.5 flex items-center gap-3 ${n.on ? "border-accent/30" : "opacity-60"}`} style={{ marginLeft: i * 12 }}>
          <Avatar address={n.a} size={36} kind={n.token ? "token" : "wallet"} />
          <p className="text-sm flex-1">{n.t}</p>
          {n.on && <span className="size-2 rounded-full bg-accent pulse-dot" />}
        </div>
      ))}
      <div className="flex justify-end pt-1">
        <span className="h-9 px-3.5 rounded-full bg-surface-2 border border-line text-xs flex items-center gap-1.5 text-muted">
          <Bell className="size-3.5 text-accent" /> Inbox
        </span>
      </div>
    </div>
  );
}

const SLIDES = [
  { eyebrow: "Discover", title: "Find wallets worth watching.", body: "PERSONA surfaces wallets from real trades in the tokens trending on Solana right now. Open any one and follow it in a tap.", Art: DiscoverArt },
  { eyebrow: "Wallet profiles", title: "Every wallet has a personality.", body: "The Sniper, The Flipper, Diamond Hands. PERSONA reads a wallet's real trades and tells you how it trades, in plain English.", Art: PersonalityArt },
  { eyebrow: "Token check", title: "Understand any token.", body: "Paste a token to see its personality, its risk and what to check before buying. No charts to decode.", Art: TokenArt },
  { eyebrow: "PERSONA Predict", title: "Will this wallet buy this token?", body: "Paste a wallet and a token. PERSONA compares the token with what that wallet actually bought and tells you how likely it is to buy, and why.", Art: PredictArt },
  { eyebrow: "Wallet vs wallet", title: "Compare traders side by side.", body: "Results, consistency and risk, not just profit. See which wallet suits the way you trade.", Art: CompareArt },
  { eyebrow: "Follow and alerts", title: "Follow the activity that matters.", body: "Follow wallets and watch tokens. PERSONA lets you know when they buy, sell or change behaviour.", Art: AlertsArt },
];

export default function IntroTour() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const last = i === SLIDES.length - 1;

  const finish = useCallback(() => {
    localStorage.setItem("persona:introSeen", "1");
    router.push("/home");
  }, [router]);
  const next = useCallback(() => (last ? finish() : setI((x) => x + 1)), [last, finish]);
  const prev = useCallback(() => setI((x) => Math.max(0, x - 1)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, finish]);

  const s = SLIDES[i];

  return (
    <div
      className="relative min-h-dvh flex flex-col overflow-hidden"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (dx < -50) next();
        if (dx > 50) prev();
        touch.current = null;
      }}
    >
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-accent/[0.06] blur-3xl" />

      <header className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8 pt-6">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Back to welcome">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/home" onClick={() => localStorage.setItem("persona:introSeen", "1")} className="h-9 px-4 rounded-full border border-line text-sm text-muted hover:text-ink hover:border-accent/40 transition flex items-center">
            Skip intro
          </Link>
          </div>
        </div>
        <div className="flex gap-1.5 mt-6" role="tablist" aria-label="Intro progress">
          {SLIDES.map((sl, k) => (
            <button
              key={sl.eyebrow}
              role="tab"
              aria-selected={k === i}
              aria-label={`${k + 1}. ${sl.eyebrow}`}
              onClick={() => setI(k)}
              className="h-1 flex-1 rounded-full bg-surface-3 overflow-hidden"
            >
              <span className={`block h-full rounded-full bg-accent transition-all duration-500 ${k <= i ? "w-full" : "w-0"}`} />
            </button>
          ))}
        </div>
      </header>

      <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-5 sm:px-8 grid items-center gap-10 py-10 lg:grid-cols-2 lg:gap-16">
        <section key={`t${i}`} className="fade-up order-2 lg:order-1 text-center lg:text-left">
          <p className="eyebrow !text-accent">
            {String(i + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")} · {s.eyebrow}
          </p>
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight mt-4">{s.title}</h1>
          <p className="mt-5 text-lg text-ink/75 leading-relaxed max-w-lg mx-auto lg:mx-0">{s.body}</p>

          <div className="mt-9 flex items-center justify-center lg:justify-start gap-3">
            <button
              onClick={prev}
              disabled={i === 0}
              aria-label="Previous"
              className="size-12 rounded-full border border-line grid place-items-center text-muted hover:text-ink hover:border-accent/40 transition disabled:opacity-30 disabled:hover:border-line"
            >
              <ArrowLeft className="size-5" />
            </button>
            <button
              onClick={next}
              className="group h-12 px-7 rounded-full bg-accent text-on-accent font-semibold tracking-wide text-sm inline-flex items-center gap-2 hover:bg-accent-deep transition shadow-[0_10px_40px_-12px_rgba(200,255,46,0.55)]"
            >
              {last ? "START EXPLORING" : "NEXT"}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </section>

        <section key={`a${i}`} className="fade-up order-1 lg:order-2" aria-hidden>
          <s.Art />
        </section>
      </main>

      <p className="relative z-10 text-center text-xs text-faint pb-6 hidden sm:block">Use arrow keys to move through the intro, or Esc to skip.</p>
    </div>
  );
}
