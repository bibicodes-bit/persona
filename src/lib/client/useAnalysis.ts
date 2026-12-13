"use client";

import { useCallback, useEffect, useState } from "react";

type Result<T> = { key: string; data: T | null; error: string | null };

/** Fetch an analysis endpoint. Results are keyed by URL + retry count so stale data never shows. */
export function useAnalysis<T>(url: string | null) {
  const [nonce, setNonce] = useState(0);
  const [res, setRes] = useState<Result<T> | null>(null);
  const key = `${url}#${nonce}`;

  useEffect(() => {
    if (!url) return;
    let alive = true;
    fetch(url)
      .then(async (r) => {
        const j = await r.json().catch(() => ({ error: "Unexpected response from the server." }));
        if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
        return j as T;
      })
      .then((data) => alive && setRes({ key, data, error: null }))
      .catch((e: Error) => alive && setRes({ key, data: null, error: e.message || "Network error" }));
    return () => {
      alive = false;
    };
  }, [url, key]);

  const current = res && res.key === key ? res : null;
  const retry = useCallback(() => setNonce((n) => n + 1), []);
  return { data: current?.data ?? null, error: current?.error ?? null, loading: !!url && !current, retry };
}
