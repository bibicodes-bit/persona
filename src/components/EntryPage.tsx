"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Wallet, Coins, ArrowRight } from "lucide-react";
import Recents from "./Recents";

const isAddr = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());

export default function EntryPage({ kind }: { kind: "wallet" | "token" }) {
  const router = useRouter();
  const { publicKey } = useWallet();
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const Icon = kind === "wallet" ? Wallet : Coins;
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <div className="text-center">
        <Icon className="size-8 text-accent mx-auto" />
        <h1 className="font-display text-3xl sm:text-4xl mt-3">{kind === "wallet" ? "What kind of trader is this wallet?" : "Is this token worth your attention?"}</h1>
        <p className="text-muted mt-2">
          {kind === "wallet"
            ? "Paste any Solana wallet. PERSONA reads its real trades, balances and profit & loss."
            : "Paste a Solana token address. PERSONA checks liquidity, holders, security and trading activity."}
        </p>
      </div>
      <form
        className="card glow flex items-center gap-2 p-2 pl-4 mt-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isAddr(v)) return setErr(`That does not look like a Solana ${kind} address.`);
          router.push(`/${kind}/${v.trim()}`);
        }}
      >
        <input value={v} onChange={(e) => setV(e.target.value)} autoFocus placeholder={kind === "wallet" ? "Paste a wallet address..." : "Paste a token address..."} spellCheck={false} className="flex-1 min-w-0 bg-transparent outline-none font-mono text-sm py-2.5 placeholder:font-sans placeholder:text-faint" />
        <button className="h-11 px-5 rounded-2xl bg-accent text-on-accent hover:bg-accent-deep font-semibold text-sm flex items-center gap-2">
          Check <ArrowRight className="size-4" />
        </button>
      </form>
      {err && <p className="text-xs text-bad mt-2 pl-2">{err}</p>}
      {kind === "wallet" && publicKey && (
        <button onClick={() => router.push(`/wallet/${publicKey.toBase58()}`)} className="mt-3 text-sm text-accent hover:underline">
          Check my connected wallet ({publicKey.toBase58().slice(0, 4)}...{publicKey.toBase58().slice(-4)})
        </button>
      )}
      <div className="mt-10">
        <Recents />
      </div>
    </div>
  );
}
