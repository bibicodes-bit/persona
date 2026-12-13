"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2, Search, Wallet, Coins, CircleQuestionMark } from "lucide-react";
import { api } from "@/lib/client/device";

const isAddr = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
const pick = (s: string) => {
  const t = s.trim();
  if (isAddr(t)) return t;
  return (t.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) ?? []).find(isAddr) ?? null;
};

export default function SmartSearch({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [kind, setKind] = useState<"wallet" | "token" | null>(null);

  async function detect(addr: string) {
    const r = await api<{ kind: "wallet" | "token" }>(`/api/detect?q=${addr}`);
    setKind(r.kind);
    return r.kind;
  }

  async function go(action: "auto" | "wallet" | "token" | "match") {
    setErr(null);
    const addr = pick(q);
    if (!addr) {
      setErr("Paste a Solana wallet or token address (32 to 44 characters).");
      return;
    }
    setBusy(action);
    try {
      if (action === "wallet") return router.push(`/wallet/${addr}`);
      if (action === "token") return router.push(`/token/${addr}`);
      const k = await detect(addr);
      if (action === "match") return router.push(k === "token" ? `/match?token=${addr}` : `/match?wallet=${addr}`);
      router.push(k === "token" ? `/token/${addr}` : `/wallet/${addr}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <div className="w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go("auto");
        }}
        className="card glow flex items-center gap-2 p-2 pl-4"
      >
        <Search className="size-5 text-faint shrink-0" />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setKind(null);
            setErr(null);
          }}
          placeholder="Paste a wallet address or token address..."
          spellCheck={false}
          autoComplete="off"
          className="flex-1 min-w-0 bg-transparent outline-none text-[15px] placeholder:text-faint py-2.5 font-mono"
          aria-label="Wallet or token address"
        />
        <button type="submit" disabled={!!busy} className="shrink-0 h-11 px-4 sm:px-5 rounded-2xl bg-accent text-on-accent hover:bg-accent-deep font-semibold text-sm flex items-center gap-2 disabled:opacity-70">
          {busy === "auto" ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
          <span className="hidden sm:inline">Analyze</span>
        </button>
      </form>
      {kind && !busy && <p className="text-xs text-muted mt-2 pl-2">Detected: {kind}</p>}
      {err && <p className="text-xs text-bad mt-2 pl-2">{err}</p>}
      <div className="grid grid-cols-3 gap-2 mt-3">
        <button onClick={() => go("wallet")} className="h-11 rounded-2xl bg-surface-2 border border-line hover:bg-surface-3 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5">
          {busy === "wallet" ? <Loader2 className="size-4 animate-spin" /> : <Wallet className="size-4 text-accent" />} Check Wallet
        </button>
        <button onClick={() => go("token")} className="h-11 rounded-2xl bg-surface-2 border border-line hover:bg-surface-3 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5">
          {busy === "token" ? <Loader2 className="size-4 animate-spin" /> : <Coins className="size-4 text-accent" />} Check Token
        </button>
        <button onClick={() => go("match")} className="h-11 rounded-2xl bg-accent/15 border border-accent/40 hover:bg-accent/25 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5">
          {busy === "match" ? <Loader2 className="size-4 animate-spin" /> : <CircleQuestionMark className="size-4 text-accent" />} Will It Buy?
        </button>
      </div>
    </div>
  );
}
