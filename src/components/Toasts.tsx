"use client";

import Link from "next/link";
import { BellRing, X } from "lucide-react";
import { useEffect } from "react";
import { useAlerts } from "./AlertsProvider";

export default function Toasts() {
  const { toasts, dismissToast } = useAlerts();
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => dismissToast(toasts[toasts.length - 1].id), 12000);
    return () => clearTimeout(t);
  }, [toasts, dismissToast]);
  if (!toasts.length) return null;
  return (
    <div className="fixed z-50 bottom-4 right-4 left-4 sm:left-auto sm:w-96 flex flex-col gap-2">
      {toasts.map((n) => (
        <div key={n.id} className="card glow p-4 fade-up flex gap-3">
          <BellRing className="size-5 text-accent shrink-0 mt-0.5" />
          <Link href={n.href} onClick={() => dismissToast(n.id)} className="flex-1 min-w-0">
            <p className="text-sm font-semibold leading-snug">{n.title}</p>
            <p className="text-xs text-muted mt-1 line-clamp-2">{n.body}</p>
          </Link>
          <button aria-label="Dismiss" onClick={() => dismissToast(n.id)} className="text-faint hover:text-ink">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
