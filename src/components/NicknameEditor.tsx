"use client";

import { useState } from "react";
import { Check, Loader2, Pencil, Tag, X } from "lucide-react";
import { useAlerts } from "./AlertsProvider";

/**
 * Lets the user give a followed wallet their own name. Only shown for addresses on their watchlist.
 * Variant "chip" sits on the wallet profile; "inline" sits in a list row.
 */
export default function NicknameEditor({ address, variant = "chip" }: { address: string; variant?: "chip" | "inline" }) {
  const { isWatched, nicknameFor, rename } = useAlerts();
  const current = nicknameFor(address);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!isWatched("wallet", address)) return null;

  const start = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setValue(current ?? "");
    setErr(null);
    setEditing(true);
  };
  const save = async () => {
    setBusy(true);
    try {
      await rename(address, value);
      setEditing(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (editing)
    return (
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="inline-flex items-center gap-1.5"
      >
        <input
          autoFocus
          value={value}
          maxLength={32}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
          placeholder="e.g. Whale #1"
          aria-label="Wallet nickname"
          className="h-8 w-40 rounded-full border border-accent/40 bg-surface-2 px-3 text-xs outline-none focus:border-accent"
        />
        <button type="submit" aria-label="Save name" className="size-8 grid place-items-center rounded-full bg-accent text-on-accent">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
        </button>
        <button type="button" aria-label="Cancel" onClick={() => setEditing(false)} className="size-8 grid place-items-center rounded-full border border-line text-muted hover:text-ink">
          <X className="size-3.5" />
        </button>
        {err && <span className="text-[11px] text-bad">{err}</span>}
      </form>
    );

  if (variant === "inline")
    return (
      <button type="button" onClick={start} aria-label={current ? `Rename ${current}` : "Name this wallet"} className="size-7 grid place-items-center rounded-full text-faint hover:text-accent hover:bg-surface-2">
        <Pencil className="size-3.5" />
      </button>
    );

  return (
    <button
      type="button"
      onClick={start}
      className="inline-flex items-center gap-1.5 h-8 rounded-full border border-line bg-surface-2 px-3 text-xs text-muted hover:text-ink hover:border-accent/40 transition"
    >
      {current ? (
        <>
          <Tag className="size-3.5 text-accent" /> <span className="font-semibold text-ink">{current}</span> <Pencil className="size-3" />
        </>
      ) : (
        <>
          <Pencil className="size-3.5 text-accent" /> Name this wallet
        </>
      )}
    </button>
  );
}
