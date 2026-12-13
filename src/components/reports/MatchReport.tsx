"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ThumbsUp, ThumbsDown, Compass, Gauge, Share2, Info, AlertTriangle, History, Wallet, Coins } from "lucide-react";
import type { MatchResult, TokenAnalysis, WalletAnalysis } from "@/lib/types";
import { useAnalysis } from "@/lib/client/useAnalysis";
import { addRecent } from "@/lib/client/device";
import { addRecentPrediction } from "@/lib/client/local";
import { dateOnly, short, usd } from "@/lib/format";
import { Card, ErrorBox, List, Loading, Pill, ScoreRing, verdictTone, toneText } from "../ui";
import { MatchCard, ShareBox } from "../ShareCards";
import Attribution from "../Attribution";
import MatchForm from "../MatchForm";
import WatchButton from "../WatchButton";
import Avatar from "../Avatar";

type Resp = { match: MatchResult; wallet: WalletAnalysis; token: TokenAnalysis };

export default function MatchReport({ wallet, token }: { wallet: string; token: string }) {
  const { data, error, retry } = useAnalysis<Resp>(`/api/match?wallet=${wallet}&token=${token}`);

  useEffect(() => {
    if (!data) return;
    addRecent({ kind: "wallet", address: data.wallet.address, label: data.wallet.personality?.name ?? null, sub: data.wallet.verdict.label });
    addRecent({ kind: "token", address: data.token.address, label: data.token.symbol ? `${data.token.symbol}` : data.token.name, sub: data.token.personality?.name ?? data.token.risk.label });
    addRecentPrediction({
      wallet: data.match.wallet.address,
      token: data.match.token.address,
      walletLabel: data.match.wallet.personality?.name ?? null,
      tokenLabel: data.match.token.symbol ? `$${data.match.token.symbol}` : data.match.token.name,
      verdict: data.match.verdict,
      pct: data.match.probability ?? data.match.matchScore,
      pctKind: data.match.probability !== null ? "likelihood" : data.match.matchScore !== null ? "match" : null,
    });
  }, [data]);

  if (error)
    return (
      <div>
        <ErrorBox message={error} retry={retry} />
        <div className="mx-auto max-w-3xl px-4 -mt-8">
          <MatchForm initialWallet={wallet} initialToken={token} />
        </div>
      </div>
    );
  if (!data)
    return <Loading steps={["Reading the wallet's last 90 days of buys...", "Investigating the token...", "Building the wallet's buying profile...", "Back-testing against tokens it skipped...", "Calculating buy likelihood..."]} />;

  const m = data.match;
  const tone = verdictTone(m.verdict);
  const shown = m.probability ?? m.matchScore;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-5 fade-up">
      {/* Comparison hero */}
      <section className="card glow p-5 sm:p-7 relative overflow-hidden">
        <div className="absolute left-1/2 -translate-x-1/2 -top-24 size-72 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
        <p className="relative text-center eyebrow !text-accent">Will this wallet buy this token?</p>
        <div className="relative grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr] items-center mt-5">
          <Link href={`/wallet/${m.wallet.address}`} className="rounded-2xl bg-surface-2/70 border border-line p-4 hover:border-accent/50 transition">
            <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-faint">
              <Wallet className="size-3.5" /> Wallet
            </p>
            <div className="flex items-center gap-3 mt-2">
              <Avatar address={m.wallet.address} size={44} />
              <div className="min-w-0">
                <p className="font-display text-2xl leading-none">{m.wallet.personality?.name ?? "UNCLASSIFIED"}</p>
                <p className="text-xs text-muted font-mono mt-1">{short(m.wallet.address, 6)}</p>
              </div>
            </div>
            <Pill tone={verdictTone(m.wallet.verdict)} className="mt-2">
              {m.wallet.verdict}
            </Pill>
          </Link>
          <div className="flex flex-col items-center text-center px-2">
            <ScoreRing value={shown} size={150} label={m.probability !== null ? "buy likelihood" : "persona match"} tone={tone} />
            <p className={`font-display text-4xl sm:text-5xl leading-none mt-3 ${toneText[tone]}`}>{m.verdict.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase())}</p>
          </div>
          <Link href={`/token/${m.token.address}`} className="rounded-2xl bg-surface-2/70 border border-line p-4 hover:border-accent/50 transition md:text-right">
            <p className="flex items-center gap-1.5 md:justify-end text-[11px] uppercase tracking-widest text-faint">
              <Coins className="size-3.5" /> Token
            </p>
            <div className="flex items-center gap-3 mt-2 md:flex-row-reverse">
              <Avatar address={m.token.address} image={m.token.imageUrl} size={44} kind="token" />
              <div className="min-w-0">
                <p className="font-display text-2xl leading-none">{m.token.personality?.name ?? "NO CLEAR PATTERN"}</p>
                <p className="text-xs text-muted mt-1">{m.token.symbol ? `$${m.token.symbol}` : short(m.token.address, 6)}</p>
              </div>
            </div>
            <Pill tone={verdictTone(m.token.risk)} className="mt-2">
              {m.token.risk}
            </Pill>
          </Link>
        </div>
        <div className="relative max-w-3xl mx-auto text-center mt-6">
          <p className="font-display text-2xl sm:text-3xl leading-tight">{m.headline}</p>
          <p className="text-muted text-sm mt-2 leading-relaxed">{m.explanation}</p>
          {m.probability === null && m.matchScore !== null && (
            <p className="text-xs text-faint mt-2">Showing the behavioural match score, not a probability. {m.calibration.note}</p>
          )}
        </div>
        {m.alreadyTraded && (
          <div className="relative mt-5 rounded-2xl border border-accent/40 bg-accent/10 p-4 flex gap-3">
            <History className="size-5 text-accent shrink-0" />
            <p className="text-sm">
              <span className="font-semibold">Observed:</span>{" "}
              {m.alreadyTraded.buys > 0
                ? `this wallet bought this token ${m.alreadyTraded.buys} time${m.alreadyTraded.buys === 1 ? "" : "s"} (about ${usd(m.alreadyTraded.buyUsd)}) since ${dateOnly(m.alreadyTraded.firstBuyAt)}, and sold ${m.alreadyTraded.sells} time${m.alreadyTraded.sells === 1 ? "" : "s"}.`
                : "this wallet has sold this token in the analysis window."}
            </p>
          </div>
        )}
        <div className="relative flex flex-wrap justify-center gap-2 mt-6">
          <WatchButton kind="wallet" address={m.wallet.address} />
          <WatchButton kind="token" address={m.token.address} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card title="Why it might buy" icon={<ThumbsUp className="size-4" />}>
          <List items={m.whyBuy} tone="good" empty="No strong signals pointing towards a buy." />
        </Card>
        <Card title="Why it might not" icon={<ThumbsDown className="size-4" />}>
          <List items={m.whyNot} tone="bad" empty="No strong signals against a buy." />
        </Card>
        <Card title="What to expect if it buys" icon={<Compass className="size-4" />}>
          {m.expect.length ? (
            <dl className="space-y-3">
              {m.expect.map((e) => (
                <div key={e.label}>
                  <dt className="text-[11px] uppercase tracking-wider text-faint">{e.label}</dt>
                  <dd className="text-sm mt-0.5">{e.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-faint">Not enough closed trades to describe its entries and exits.</p>
          )}
        </Card>
      </div>

      {(m.biggestMismatch || m.mainRisk) && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {m.biggestMismatch && (
            <Card title="Biggest mismatch" icon={<Gauge className="size-4" />}>
              <p className="text-sm">{m.biggestMismatch}</p>
            </Card>
          )}
          {m.mainRisk && (
            <Card title="Main risk" icon={<AlertTriangle className="size-4" />}>
              <p className="text-sm">{m.mainRisk}</p>
            </Card>
          )}
        </div>
      )}

      <Card title="Wallet habits vs this token" icon={<Gauge className="size-4" />}>
        <div className="space-y-3">
          {m.factors.map((f) => (
            <div key={f.id} className="grid grid-cols-[1fr_auto] sm:grid-cols-[140px_1fr_1fr_120px] gap-x-4 gap-y-1 items-center">
              <p className="text-sm font-semibold">{f.label}</p>
              <p className="text-xs text-faint sm:hidden text-right">{f.similarity !== null ? `${Math.round(f.similarity * 100)}% match` : "n/a"}</p>
              <p className="text-xs text-muted col-span-2 sm:col-span-1">
                <span className="text-faint">Wallet usually:</span> {f.walletTypical}
              </p>
              <p className="text-xs text-muted col-span-2 sm:col-span-1">
                <span className="text-faint">This token:</span> {f.token}
              </p>
              <div className="col-span-2 sm:col-span-1 flex items-center gap-2">
                <div className="h-2 flex-1 rounded-full bg-surface-3 overflow-hidden">
                  <div className={`h-full rounded-full ${f.similarity === null ? "" : f.similarity >= 0.6 ? "bg-good" : f.similarity >= 0.3 ? "bg-warn" : "bg-bad"}`} style={{ width: `${(f.similarity ?? 0) * 100}%` }} />
                </div>
                <span className="text-xs text-faint w-8 hidden sm:inline">{f.similarity !== null ? `${Math.round(f.similarity * 100)}%` : "n/a"}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="How this was calculated" icon={<Info className="size-4" />}>
        <div className="text-sm text-muted space-y-2 leading-relaxed">
          <p>
            PERSONA describes every token by market cap, age since launch, liquidity, launch platform and token type. It builds the wallet&apos;s buying profile from its
            real buys in the last 90 days (entry market cap and entry timing are measured at the moment it bought), then scores how closely this token fits that
            profile. The weights are market cap 30%, age 25%, liquidity 20%, launch platform 15%, token type 10%.
          </p>
          <p>{m.calibration.note}</p>
          <p className="text-xs text-faint">
            Based on {m.calibration.positives} measured past buys and {m.calibration.negatives} comparison tokens. This estimates behavioural similarity. It does not know
            what the wallet owner is thinking and it is not a promise that they will buy.
          </p>
        </div>
      </Card>

      <Card title="Share this match" icon={<Share2 className="size-4" />}>
        <ShareBox filename={`persona-match-${m.token.symbol ?? "token"}`} shareText={`PERSONA says this wallet is ${m.verdict}${shown !== null ? ` (${shown}%)` : ""} ${m.token.symbol ? `$${m.token.symbol}` : "this token"}.`}>
          <MatchCard m={m} />
        </ShareBox>
      </Card>

      <Card title="Try another">
        <MatchForm initialWallet={wallet} />
      </Card>

      <Attribution />
    </div>
  );
}
