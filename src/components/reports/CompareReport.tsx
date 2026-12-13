"use client";

import Link from "next/link";
import { Trophy, Scale, Users2, Lightbulb, Share2 } from "lucide-react";
import type { CompareResult, WalletAnalysis } from "@/lib/types";
import { useAnalysis } from "@/lib/client/useAnalysis";
import { short } from "@/lib/format";
import { Card, ErrorBox, List, Loading, Pill, ScoreRing, verdictTone, toneText } from "../ui";
import { CompareCard, ShareBox } from "../ShareCards";
import Attribution from "../Attribution";
import Avatar from "../Avatar";

function Side({ w, score, label, winner }: { w: WalletAnalysis; score: number | null; label: string; winner: boolean }) {
  return (
    <Link href={`/wallet/${w.address}`} className={`card p-5 flex flex-col items-center text-center hover:border-accent/50 transition ${winner ? "glow" : ""}`}>
      <div className="flex items-center gap-2">
        <Pill tone="accent">{label}</Pill>
        {winner && (
          <Pill tone="good">
            <Trophy className="size-3" /> EDGE
          </Pill>
        )}
      </div>
      <div className="mt-3"><Avatar address={w.address} size={64} /></div>
      <p className="font-display text-2xl sm:text-3xl leading-none mt-3">{w.personality?.name ?? "UNCLASSIFIED"}</p>
      <p className="text-xs text-muted font-mono">{short(w.address, 6)}</p>
      <div className="mt-4">
        <ScoreRing value={score} size={110} label="follow score" suffix="" />
      </div>
      <Pill tone={verdictTone(w.verdict.label)} className="mt-3">
        {w.verdict.label}
      </Pill>
    </Link>
  );
}

export default function CompareReport({ a, b }: { a: string; b: string }) {
  const { data: c, error, retry } = useAnalysis<CompareResult>(`/api/compare?a=${a}&b=${b}`);
  if (error) return <ErrorBox message={error} retry={retry} />;
  if (!c) return <Loading steps={["Analysing wallet A...", "Analysing wallet B...", "Comparing performance, risk and consistency..."]} />;
  const tone = verdictTone(c.result === "INSUFFICIENT DATA" ? c.result : c.result.includes("EDGE") ? "WORTH WATCHING" : "MAY BUY");
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-5 fade-up">
      <p className="text-center eyebrow !text-accent">Which wallet is the better trader to follow?</p>
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <Side w={c.a} score={c.scores.a} label="WALLET A" winner={c.result === "WALLET A HAS THE EDGE"} />
        <Side w={c.b} score={c.scores.b} label="WALLET B" winner={c.result === "WALLET B HAS THE EDGE"} />
      </div>
      <section className="card p-5 sm:p-6 text-center">
        <p className={`font-display text-4xl sm:text-5xl leading-none ${toneText[tone]}`}>{c.result.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase())}</p>
        <p className="text-sm text-muted mt-2 max-w-2xl mx-auto leading-relaxed">{c.explanation}</p>
        <p className="text-sm mt-3 max-w-2xl mx-auto">{c.styleDiff}</p>
      </section>

      <Card title="Side by side" icon={<Scale className="size-4" />}>
        <div className="divide-y divide-line/60">
          <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-2 pb-2 text-[11px] uppercase tracking-wider text-faint">
            <span />
            <span className="text-center">Wallet A</span>
            <span className="text-center">Wallet B</span>
          </div>
          {c.breakdown.map((r) => (
            <div key={r.label} className="grid grid-cols-[1.2fr_1fr_1fr] gap-2 py-2.5 text-sm items-center">
              <span className="text-muted text-xs sm:text-sm">{r.label}</span>
              <span className={`text-center font-semibold ${r.edge === "a" ? "text-good" : ""}`}>{r.a}</span>
              <span className={`text-center font-semibold ${r.edge === "b" ? "text-good" : ""}`}>{r.b}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-faint mt-3">
          Follow score = 35% performance, 25% consistency (sample-size adjusted win rate), 20% risk control, 20% track-record depth. Not based on total PnL alone.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card title="What they have in common" icon={<Users2 className="size-4" />}>
          <List items={[...c.common.habits]} tone="accent" empty="No clear shared habits." />
          {c.common.tokens.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {c.common.tokens.map((t) => (
                <Link key={t.address} href={`/token/${t.address}`} className="text-xs rounded-full bg-surface-2 border border-line px-2.5 py-1 hover:border-accent/50">
                  {t.symbol ? `$${t.symbol}` : short(t.address)}
                </Link>
              ))}
            </div>
          )}
          {c.common.differences.length > 0 && (
            <>
              <p className="text-[11px] uppercase tracking-wider text-faint mt-5 mb-2">Differences</p>
              <List items={c.common.differences} tone="warn" empty="" />
            </>
          )}
        </Card>
        <Card title="Which wallet should I follow?" icon={<Lightbulb className="size-4" />}>
          {c.advice.length ? (
            <dl className="space-y-3">
              {c.advice.map((x) => (
                <div key={x.label} className="flex items-center justify-between gap-3">
                  <dt className="text-sm text-muted">{x.label}</dt>
                  <dd className="text-sm font-semibold">{x.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-faint">Not enough data to give guidance.</p>
          )}
          <p className="text-xs text-faint mt-4">Neither wallet is guaranteed to make money in the future.</p>
        </Card>
      </div>

      <Card title="Share this comparison" icon={<Share2 className="size-4" />}>
        <ShareBox filename="persona-compare" shareText={`PERSONA wallet face-off: ${c.result}.`}>
          <CompareCard c={c} />
        </ShareBox>
      </Card>
      <Attribution />
    </div>
  );
}
