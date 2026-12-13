"use client";

import { useSearchParams } from "next/navigation";
import { CircleQuestionMark } from "lucide-react";
import MatchForm from "./MatchForm";
import MatchReport from "./reports/MatchReport";

const isAddr = (s: string | null) => !!s && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

export default function MatchPage() {
  const sp = useSearchParams();
  const wallet = sp.get("wallet");
  const token = sp.get("token");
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
      <p className="text-xs text-faint text-center mt-4">
        PERSONA compares the token with the wallet&apos;s real buys from the last 90 days and back-tests the score on that wallet. It estimates behavioural
        similarity, not intent.
      </p>
    </div>
  );
}
