"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Attribution from "../Attribution";
import Avatar from "../Avatar";
import { SkeletonCards, WalletCard } from "../social";
import { ErrorBox } from "../ui";
import { useAnalysis } from "@/lib/client/useAnalysis";
import type { DiscoverData } from "@/lib/analysis/discover";
import { ago, pct, price, short, usd } from "@/lib/format";
import { LISTS, type ListKind } from "@/lib/discover-lists";


export default function DiscoverList({ kind }: { kind: ListKind }) {
  const { data: d, error, retry } = useAnalysis<DiscoverData>("/api/discover");
  const meta = LISTS[kind];
  const count = !d ? null : kind === "wallets" ? d.trendingWallets.length : kind === "interesting" ? d.interestingWallets.length : d.tokens.length;
  const wallets = !d ? [] : kind === "wallets" ? d.trendingWallets : d.interestingWallets;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/discover" className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5">
        <ArrowLeft className="size-4" /> Discover
      </Link>
      <p className="eyebrow mt-6">{meta.eyebrow}</p>
      <h1 className="font-display text-5xl leading-none mt-2">{meta.title}</h1>
      <p className="hidden sm:block text-muted mt-3 max-w-2xl">
        {meta.sub}
        {d && count !== null && ` Showing ${count} · updated ${ago(d.generatedAt)}.`}
      </p>

      <div className="mt-8">
        {error ? (
          <ErrorBox message={error} retry={retry} />
        ) : !d ? (
          <SkeletonCards n={9} h="h-56" />
        ) : kind === "tokens" ? (
          <div className="card divide-y divide-line/70">
            {d.tokens.map((t, i) => (
              <Link key={t.address} href={`/token/${t.address}`} className="flex items-center gap-3 p-3.5 hover:bg-surface-2/60 first:rounded-t-3xl last:rounded-b-3xl">
                <span className="text-xs text-faint w-6 text-right">{i + 1}</span>
                <Avatar address={t.address} size={32} kind="token" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{t.symbol ? `$${t.symbol}` : short(t.address)}</p>
                  <p className="text-xs text-faint truncate">
                    MC {usd(t.marketCapUsd)} · Liq {usd(t.liquidityUsd)} · Vol {usd(t.volume24h)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm">{price(t.priceUsd)}</p>
                  <p className={`text-xs ${(t.change24h ?? 0) >= 0 ? "text-good" : "text-bad"}`}>{pct(t.change24h, { sign: true })}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : wallets.length === 0 ? (
          <p className="text-sm text-faint">No wallet traded more than one trending token in size in the last 24 hours.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {wallets.map((w, i) => (
              <WalletCard
                key={w.address}
                w={w}
                rank={kind === "wallets" ? i + 1 : undefined}
                reason={kind === "interesting" ? `Large trades in ${w.tokens.length} trending tokens.` : undefined}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <Attribution />
      </div>
    </div>
  );
}
