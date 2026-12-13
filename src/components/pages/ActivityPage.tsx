"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, RefreshCw, Star } from "lucide-react";
import { api } from "@/lib/client/device";
import type { FeedItem } from "@/lib/analysis/activity";
import { EmptyState, FeedCard } from "../social";
import Attribution from "../Attribution";
import { useAlerts } from "../AlertsProvider";
import { ago } from "@/lib/format";

type Feed = { following: FeedItem[]; market: FeedItem[]; generatedAt: string };
const TABS = [
  { id: "all", label: "All" },
  { id: "following", label: "Following" },
  { id: "market", label: "Market" },
] as const;

export default function ActivityPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = (TABS.find((t) => t.id === sp.get("tab"))?.id ?? "all") as (typeof TABS)[number]["id"];
  const { state } = useAlerts();
  const [feed, setFeed] = useState<Feed | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const watchKey = (state?.watches ?? []).map((w) => w.address).join(",");

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      setFeed(await api<Feed>("/api/activity"));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch the feed whenever the watchlist changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, watchKey]);

  const items = !feed
    ? []
    : tab === "following"
      ? feed.following
      : tab === "market"
        ? feed.market
        : [...feed.following, ...feed.market].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Activity</p>
          <h1 className="font-display text-5xl leading-none mt-2">What&apos;s moving.</h1>
        </div>
        <button onClick={load} className="h-9 px-3 rounded-full bg-surface-2 border border-line text-xs flex items-center gap-1.5" disabled={loading}>
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>
      <p className="hidden sm:block text-sm text-muted mt-3">Real swaps from wallets you follow, large trades in tokens you watch, PERSONA insights, and the biggest moves in trending Solana tokens.</p>

      <div className="sticky top-14 z-20 -mx-4 px-4 py-3 bg-bg/85 backdrop-blur-xl mt-4">
        <div className="flex gap-1 p-1 rounded-full bg-surface border border-line w-fit">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => router.replace(`/activity?tab=${t.id}`, { scroll: false })} className={`px-4 h-9 rounded-full text-sm ${tab === t.id ? "bg-accent text-on-accent font-semibold" : "text-muted"}`}>
              {t.label}
              {t.id === "following" && feed ? ` (${feed.following.length})` : ""}
            </button>
          ))}
        </div>
      </div>

      {err ? (
        <EmptyState icon={<Activity className="size-5" />} title="Feed unavailable" body={err} action={<button onClick={load} className="h-10 px-4 rounded-full bg-accent text-on-accent text-sm font-semibold">Try again</button>} />
      ) : !feed ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-3xl shimmer" />
          ))}
        </div>
      ) : items.length === 0 ? (
        tab === "following" ? (
          <EmptyState
            icon={<Star className="size-5" />}
            title="Your feed is quiet"
            body={(state?.watches.length ?? 0) === 0 ? "Follow wallets and watch tokens to see their real activity here." : "The wallets and tokens you follow have no activity in the last 7 days."}
            action={<Link href="/discover" className="h-10 px-4 rounded-full bg-accent text-on-accent text-sm font-semibold inline-flex items-center">Discover wallets</Link>}
          />
        ) : (
          <EmptyState icon={<Activity className="size-5" />} title="Nothing yet" body="No qualifying activity right now. Try again in a few minutes." />
        )
      ) : (
        <div className="space-y-2">
          {items.map((it) => (
            <FeedCard key={it.id} item={it} />
          ))}
        </div>
      )}
      {feed && (
        <p className="text-xs text-faint mt-6">
          Updated {ago(feed.generatedAt)}.
          <span className="hidden sm:inline"> Following: last 7 days of swaps (10 per wallet) and 24h trades of $2K+ per token. Market: trades of $500+ on trending tokens.</span>
        </p>
      )}
      <div className="mt-4">
        <Attribution />
      </div>
    </div>
  );
}
