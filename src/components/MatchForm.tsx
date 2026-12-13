"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Wallet, Coins, Loader2 } from "lucide-react";

const isAddr = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());

export default function MatchForm({ initialWallet = "", initialToken = "", compact = false }: { initialWallet?: string; initialToken?: string; compact?: boolean }) {
  const router = useRouter();
  const { publicKey } = useWallet();
  const [w, setW] = useState(initialWallet);
  const [t, setT] = useState(initialToken);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!isAddr(w)) return setErr("Paste a valid Solana wallet address.");
        if (!isAddr(t)) return setErr("Paste a valid Solana token address.");
        if (w.trim() === t.trim()) return setErr("Wallet and token must be different addresses.");
        setErr(null);
        setBusy(true);
        router.push(`/match?wallet=${w.trim()}&token=${t.trim()}`);
        setTimeout(() => setBusy(false), 1500);
      }}
      className={`grid gap-2.5 ${compact ? "" : "sm:grid-cols-[1fr_1fr_auto]"}`}
    >
      <label className="flex items-center gap-2 rounded-2xl bg-surface-2 border border-line px-3.5 h-12 focus-within:border-accent/60">
        <Wallet className="size-4 text-accent shrink-0" />
        <input value={w} onChange={(e) => setW(e.target.value)} placeholder="1. Paste wallet" spellCheck={false} className="flex-1 min-w-0 bg-transparent outline-none text-sm font-mono placeholder:font-sans placeholder:text-faint" aria-label="Wallet address" />
        {publicKey && !w && (
          <button type="button" onClick={() => setW(publicKey.toBase58())} className="text-[11px] text-accent shrink-0 hover:underline">
            Use mine
          </button>
        )}
      </label>
      <label className="flex items-center gap-2 rounded-2xl bg-surface-2 border border-line px-3.5 h-12 focus-within:border-accent/60">
        <Coins className="size-4 text-accent shrink-0" />
        <input value={t} onChange={(e) => setT(e.target.value)} placeholder="2. Paste token" spellCheck={false} className="flex-1 min-w-0 bg-transparent outline-none text-sm font-mono placeholder:font-sans placeholder:text-faint" aria-label="Token address" />
      </label>
      <button type="submit" className="h-12 px-6 rounded-2xl bg-accent text-on-accent hover:bg-accent-deep font-bold tracking-wide text-sm flex items-center justify-center gap-2">
        {busy ? <Loader2 className="size-4 animate-spin" /> : null} CHECK
      </button>
      {err && <p className="text-xs text-bad sm:col-span-3">{err}</p>}
    </form>
  );
}
