"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { GitCompare } from "lucide-react";
import CompareReport from "./reports/CompareReport";

const isAddr = (s: string | null) => !!s && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());

export default function ComparePage() {
  const sp = useSearchParams();
  const router = useRouter();
  const qa = sp.get("a");
  const qb = sp.get("b");
  const [a, setA] = useState(qa ?? "");
  const [b, setB] = useState(qb ?? "");
  const [err, setErr] = useState<string | null>(null);
  if (isAddr(qa) && isAddr(qb)) return <CompareReport key={`${qa}-${qb}`} a={qa!} b={qb!} />;
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <div className="text-center">
        <GitCompare className="size-8 text-accent mx-auto" />
        <h1 className="font-display text-3xl sm:text-4xl mt-3">Which wallet is the better trader to follow?</h1>
        <p className="text-muted mt-2">Paste two Solana wallets and compare performance, risk, consistency and style.</p>
      </div>
      <form
        className="card glow p-4 sm:p-5 mt-8 grid gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isAddr(a) || !isAddr(b)) return setErr("Paste two valid Solana wallet addresses.");
          if (a.trim() === b.trim()) return setErr("Please use two different wallets.");
          router.push(`/compare?a=${a.trim()}&b=${b.trim()}`);
        }}
      >
        <input value={a} onChange={(e) => setA(e.target.value)} placeholder="Wallet A" spellCheck={false} className="h-12 rounded-2xl bg-surface-2 border border-line px-4 outline-none focus:border-accent/60 font-mono text-sm placeholder:font-sans placeholder:text-faint" />
        <input value={b} onChange={(e) => setB(e.target.value)} placeholder="Wallet B" spellCheck={false} className="h-12 rounded-2xl bg-surface-2 border border-line px-4 outline-none focus:border-accent/60 font-mono text-sm placeholder:font-sans placeholder:text-faint" />
        <button className="h-12 rounded-2xl bg-accent text-on-accent hover:bg-accent-deep font-bold tracking-wide text-sm">COMPARE</button>
        {err && <p className="text-xs text-bad">{err}</p>}
      </form>
    </div>
  );
}
