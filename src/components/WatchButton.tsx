"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Plus, Star } from "lucide-react";
import { useAlerts } from "./AlertsProvider";

export default function WatchButton({ kind, address, compact = false }: { kind: "wallet" | "token"; address: string; compact?: boolean }) {
  const { isWatched, watch, unwatch, state } = useAlerts();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const on = isWatched(kind, address);
  const label = on ? (kind === "wallet" ? "Following" : "Watching") : kind === "wallet" ? "Follow wallet" : "Watch token";
  const btn = (
    <button
      onClick={async () => {
        setBusy(true);
        setMsg(null);
        try {
          if (on) await unwatch(address);
          else {
            await watch(kind, address);
            if (!compact) setMsg(`Checked every ${state?.monitor.inAppMinutes ?? 5} min while PERSONA is open.`);
          }
        } catch (e) {
          setMsg((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className={`${compact ? "h-9 px-3.5 text-xs" : "h-11 px-5 text-sm"} rounded-full font-semibold flex items-center justify-center gap-1.5 border transition whitespace-nowrap ${
        on ? "bg-transparent border-accent/50 text-accent" : "bg-accent text-on-accent border-accent hover:bg-accent-deep"
      }`}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : on ? <Check className="size-4" /> : kind === "wallet" ? <Plus className="size-4" /> : <Star className="size-4" />}
      {compact ? (on ? (kind === "wallet" ? "Following" : "Watching") : kind === "wallet" ? "Follow" : "Watch") : label.toUpperCase()}
    </button>
  );
  if (compact) return btn;
  return (
    <div className="flex flex-col items-start gap-1">
      {btn}
      {msg && (
        <p className="text-[11px] text-faint">
          {msg}{" "}
          <Link href="/watchlist?tab=settings" className="text-accent underline">
            Alert settings
          </Link>
        </p>
      )}
    </div>
  );
}
