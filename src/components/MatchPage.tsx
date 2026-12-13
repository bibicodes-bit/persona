"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleQuestionMark } from "lucide-react";
import MatchForm from "./MatchForm";
import MatchReport from "./reports/MatchReport";
import Avatar from "./Avatar";
import { useRecentPredictions } from "@/lib/client/local";
import { ago } from "@/lib/format";
import { verdictTone, toneText } from "./ui";

const isAddr = (s: string | null) => !!s && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

export default function MatchPage() {
  const sp = useSearchParams();
  const wallet = sp.get("wallet");
  const token = sp.get("token");
  const recent = useRecentPredictions();
  if (isAddr(wallet) && isAddr(token)) return <MatchReport key={`${wallet}-${token}`} wallet={wallet!} token={token!} />;
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <div className="text-center">
        <CircleQuestionMark className="size-8 text-accent mx-auto" />
        <p className="text-xs font-bold tracking-[0.2em] text-accent mt-3">PERSONA PREDICT</p>
        <h1 className="font-display text-3xl sm:text-5xl mt-2">Will this wallet buy this token?</h1>
        <p className="text-muted mt-3">Paste wallet. Paste token. Press check. Get the answer.</p>
      </div>
      <div className="card glow p-4 sm:p-5 mt-8">
        <MatchForm key={`${wallet}-${token}`} initialWallet={wallet ?? ""} initialToken={token ?? ""} compact />
      </div>
      <p className="hidden sm:block text-xs text-faint text-center mt-4">
        PERSONA compares the token with the wallet&apos;s real buys from the last 90 days and back-tests the score on that wallet. It estimates behavioural
        similarity, not intent.
      </p>
      {recent.length > 0 && (
        <section className="mt-10">
          <p className="eyebrow mb-3">Recent predictions</p>
          <div className="card divide-y divide-line/70">
            {recent.map((r) => (
              <Link
                key={r.wallet + r.token}
                href={`/match?wallet=${r.wallet}&token=${r.token}`}
                className="flex items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl"
              >
                <Avatar address={r.wallet} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">
                    {r.walletLabel ? r.walletLabel.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase()) : `${r.wallet.slice(0, 4)}...${r.wallet.slice(-4)}`}
                    <span className="text-muted font-normal"> · {r.tokenLabel ?? `${r.token.slice(0, 4)}...`}</span>
                  </p>
                  <p className="text-xs text-faint">Checked {ago(new Date(r.at).toISOString())}</p>
                </div>
                <span className={`text-xs font-semibold text-right ${toneText[verdictTone(r.verdict)]}`}>
                  {r.verdict.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase())}
                  {r.pct !== null && <span className="block text-[11px] font-normal text-faint">{r.pct}% {r.pctKind === "likelihood" ? "likely" : "match"}</span>}
                </span>
              </Link>
            ))}
          </div>
          <p className="hidden sm:block text-[11px] text-faint mt-2">Saved on this device. Tap one to run it again with fresh data.</p>
        </section>
      )}
    </div>
  );
}
