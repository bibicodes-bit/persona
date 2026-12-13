"use client";

import Link from "next/link";
import { AlertTriangle, Copy, Check, ExternalLink, Info, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { Trait } from "@/lib/types";
import { explain } from "@/lib/glossary";

export type Tone = "good" | "warn" | "bad" | "accent" | "neutral";

export const toneText: Record<Tone, string> = {
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
  accent: "text-accent",
  neutral: "text-muted",
};
const toneBg: Record<Tone, string> = {
  good: "bg-good/10 border-good/30 text-good",
  warn: "bg-warn/10 border-warn/30 text-warn",
  bad: "bg-bad/10 border-bad/30 text-bad",
  accent: "bg-accent/10 border-accent/35 text-accent",
  neutral: "bg-surface-2 border-line text-muted",
};

export function Pill({ tone = "neutral", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${toneBg[tone]} ${className}`}>{children}</span>;
}

export function Card({ children, className = "", title, icon, action }: { children: React.ReactNode; className?: string; title?: string; icon?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className={`card p-5 ${className}`}>
      {title && (
        <div className="flex items-center gap-2 mb-4">
          {icon && <span className="text-accent">{icon}</span>}
          <h2 className="eyebrow !text-muted">{title}</h2>
          {action && <div className="ml-auto">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** A small "?" that explains a term in plain English on hover, focus or tap. */
export function Hint({ text, label }: { text: string; label: string }) {
  return (
    <span className="relative inline-flex group/hint normal-case tracking-normal">
      <button
        type="button"
        aria-label={`What is ${label}?`}
        className="size-4 rounded-full border border-accent/40 text-accent text-[10px] font-bold leading-none grid place-items-center hover:bg-accent/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        ?
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-ink shadow-xl hidden fade-up group-hover/hint:block group-focus-within/hint:block z-30"
      >
        <span className="block font-semibold text-accent mb-0.5">{label}</span>
        {text}
      </span>
    </span>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: Tone }) {
  const meaning = explain(label);
  return (
    <div className="rounded-2xl bg-surface-2/70 border border-line/70 px-3.5 py-3 min-w-0">
      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-faint">
        <span className="truncate">{label}</span>
        {meaning && <Hint text={meaning} label={label} />}
      </p>
      <p className={`mt-1 text-lg font-semibold truncate ${tone ? toneText[tone] : ""}`}>{value}</p>
      {sub && <p className="text-[11px] text-faint mt-0.5 truncate">{sub}</p>}
    </div>
  );
}

export function TraitChip({ t }: { t: Trait }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wider">{t.name}</p>
        <span className="text-[11px] text-faint">{t.score}/100</span>
      </div>
      <p className="text-xs text-muted mt-1">{t.evidence}</p>
    </div>
  );
}

export function ScoreRing({ value, size = 120, label, tone = "accent", suffix = "%" }: { value: number | null; size?: number; label?: string; tone?: Tone; suffix?: string }) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const v = value === null ? 0 : Math.max(0, Math.min(100, value));
  const color = tone === "good" ? "var(--c-good)" : tone === "warn" ? "var(--c-warn)" : tone === "bad" ? "var(--c-bad)" : "#c8ff2e";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth="8" fill="none" style={{ stroke: "var(--c-surface-3)" }} />
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} style={{ stroke: color, transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-display" style={{ fontSize: size / 4 }}>
            {value === null ? "?" : `${Math.round(v)}${suffix}`}
          </p>
          {label && <p className="text-[10px] uppercase tracking-widest text-faint -mt-0.5">{label}</p>}
        </div>
      </div>
    </div>
  );
}

export function Loading({ steps }: { steps: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => Math.min(x + 1, steps.length - 1)), 2200);
    return () => clearInterval(id);
  }, [steps.length]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <div className="card p-8 flex flex-col items-center text-center gap-4">
        <Loader2 className="size-8 text-accent animate-spin" />
        <p className="text-sm text-muted fade-up" key={i}>
          {steps[i]}
        </p>
        <div className="w-full grid gap-3 mt-4">
          <div className="h-24 rounded-2xl shimmer" />
          <div className="grid grid-cols-3 gap-3">
            <div className="h-16 rounded-2xl shimmer" />
            <div className="h-16 rounded-2xl shimmer" />
            <div className="h-16 rounded-2xl shimmer" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="card p-6 border-bad/40">
        <div className="flex gap-3">
          <AlertTriangle className="size-5 text-bad shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">We could not finish this analysis</p>
            <p className="text-sm text-muted mt-1">{message}</p>
            <div className="flex gap-2 mt-4">
              {retry && (
                <button onClick={retry} className="px-4 py-2 rounded-full bg-accent text-on-accent text-sm font-semibold hover:bg-accent-deep">
                  Try again
                </button>
              )}
              <Link href="/home" className="px-4 py-2 rounded-full bg-surface-2 border border-line text-sm">
                Back home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2 text-xs text-faint">
      <Info className="size-3.5 shrink-0 mt-0.5" />
      <span>{children}</span>
    </p>
  );
}

/** Data caveats folded behind one tap, so reports end with a single quiet line. */
export function DataNotes({ notes, children }: { notes: React.ReactNode[]; children?: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <details className="group/notes rounded-2xl border border-line/70 px-4 py-3">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-xs text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
          <Info className="size-3.5" /> About this data
          <span className="text-faint">({notes.length})</span>
          <span className="ml-auto text-faint transition group-open/notes:rotate-180">⌄</span>
        </summary>
        <div className="mt-3 space-y-1.5">
          {notes.map((n, i) => (
            <Note key={i}>{n}</Note>
          ))}
        </div>
      </details>
      {children}
    </div>
  );
}

export function CopyAddress({ address, short = true }: { address: string; short?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted min-w-0">
      <span className="truncate">{short ? `${address.slice(0, 6)}...${address.slice(-6)}` : address}</span>
      <button
        aria-label="Copy address"
        onClick={() => {
          navigator.clipboard.writeText(address);
          setOk(true);
          setTimeout(() => setOk(false), 1200);
        }}
        className="hover:text-ink"
      >
        {ok ? <Check className="size-3.5 text-good" /> : <Copy className="size-3.5" />}
      </button>
      <a href={`https://solscan.io/account/${address}`} target="_blank" rel="noreferrer" aria-label="View on Solscan" className="hover:text-ink">
        <ExternalLink className="size-3.5" />
      </a>
    </span>
  );
}

export function List({ items, tone, empty }: { items: string[]; tone: Tone; empty: string }) {
  if (!items.length) return <p className="text-sm text-faint">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
          <span className={`mt-2 size-1.5 rounded-full shrink-0 ${tone === "good" ? "bg-good" : tone === "bad" ? "bg-bad" : tone === "warn" ? "bg-warn" : "bg-accent text-on-accent"}`} />
          <span className="text-ink/90">{x}</span>
        </li>
      ))}
    </ul>
  );
}

export function verdictTone(v: string): Tone {
  if (["WORTH WATCHING", "LIKELY TO BUY", "LOWER OBSERVED RISK"].includes(v)) return "good";
  if (["INTERESTING BUT RISKY", "MAY BUY", "MODERATE RISK"].includes(v)) return "warn";
  if (["PROCEED WITH CAUTION", "UNLIKELY TO BUY", "HIGH RISK", "EXTREME RISK"].includes(v)) return "bad";
  return "neutral";
}
