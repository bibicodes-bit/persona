"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import { pct, price } from "@/lib/format";
import Attribution from "./Attribution";

type T = { address: string; name: string | null; priceUsd: number | null; change24h: number | null };

export default function Trending() {
  const [tokens, setTokens] = useState<T[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    fetch("/api/trending")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setTokens(j.tokens))
      .catch(() => setErr(true));
  }, []);
  if (err) return null;
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-muted uppercase tracking-wide">
        <Flame className="size-4 text-warn" /> Trending on Solana right now
      </div>
      {!tokens ? (
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 w-36 rounded-2xl shimmer shrink-0" />
          ))}
        </div>
      ) : (
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
          {tokens.map((t) => (
            <Link key={t.address} href={`/token/${t.address}`} className="shrink-0 rounded-2xl bg-surface-2 border border-line hover:border-accent/50 px-3.5 py-2.5 min-w-36">
              <p className="text-sm font-semibold truncate max-w-32">{t.name ?? "Token"}</p>
              <p className="text-xs text-muted">
                {price(t.priceUsd)} <span className={(t.change24h ?? 0) >= 0 ? "text-good" : "text-bad"}>{pct(t.change24h, { sign: true })}</span>
              </p>
            </Link>
          ))}
        </div>
      )}
      <div className="mt-3">
        <Attribution compact />
      </div>
    </div>
  );
}
