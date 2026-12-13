"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/device";
import type { AlertSettings, AppNotification, Watch } from "@/lib/alerts/types";

export type AlertsState = {
  watches: (Omit<Watch, "state"> & { hasBaseline: boolean })[];
  settings: AlertSettings;
  notifications: AppNotification[];
  unread: number;
  monitor: { inAppMinutes: number; description: string; backgroundJob: boolean; storage: string };
  pushAvailable: boolean;
  vapidPublicKey: string | null;
  pushSubscribed: boolean;
};

type Ctx = {
  state: AlertsState | null;
  toasts: AppNotification[];
  dismissToast: (id: string) => void;
  isWatched: (kind: "wallet" | "token", address: string) => boolean;
  watch: (kind: "wallet" | "token", address: string) => Promise<void>;
  unwatch: (address: string) => Promise<void>;
  rename: (address: string, nickname: string) => Promise<void>;
  nicknameFor: (address: string) => string | null;
  markRead: (ids?: string[]) => Promise<void>;
  clearAll: () => Promise<void>;
  updateSettings: (s: Partial<AlertSettings>) => Promise<void>;
  checkNow: () => Promise<number>;
  enablePush: () => Promise<string>;
  disablePush: () => Promise<void>;
  checking: boolean;
};

const AlertsCtx = createContext<Ctx | null>(null);

export function useAlerts() {
  const c = useContext(AlertsCtx);
  if (!c) throw new Error("useAlerts must be inside AlertsProvider");
  return c;
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export default function AlertsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AlertsState | null>(null);
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const [checking, setChecking] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    try {
      setState(await api<AlertsState>("/api/alerts"));
    } catch {}
  }, []);

  const showFresh = useCallback((fresh: AppNotification[]) => {
    if (!fresh.length) return;
    setToasts((t) => [...fresh.slice(0, 3), ...t].slice(0, 4));
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState === "hidden") {
      navigator.serviceWorker?.ready
        .then((reg) => fresh.slice(0, 3).forEach((n) => reg.showNotification(n.title, { body: n.body, tag: n.key, data: { url: n.href }, icon: "/icon.svg" })))
        .catch(() => {});
    }
  }, []);

  const checkNow = useCallback(
    async (force = false) => {
      if (busy.current) return 0;
      busy.current = true;
      setChecking(true);
      try {
        const r = await api<AlertsState & { fresh: AppNotification[] }>(`/api/alerts/check${force ? "?force=1" : ""}`, { method: "POST" });
        setState(r);
        showFresh(r.fresh);
        return r.fresh.length;
      } catch {
        return 0;
      } finally {
        busy.current = false;
        setChecking(false);
      }
    },
    [showFresh],
  );

  useEffect(() => {
    // Initial sync with the server-side alert store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, [load]);

  // Periodic in-app checks (every 5 minutes) while the app is open.
  const hasWatches = (state?.watches.length ?? 0) > 0;
  useEffect(() => {
    if (!hasWatches) return;
    const first = setTimeout(() => checkNow(), 8000);
    const id = setInterval(() => checkNow(), 5 * 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [hasWatches, checkNow]);

  const ctx: Ctx = {
    state,
    toasts,
    checking,
    dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    isWatched: (kind, address) => !!state?.watches.some((w) => w.kind === kind && w.address === address),
    watch: async (kind, address) => {
      const r = await api<AlertsState>("/api/alerts/watch", { method: "POST", body: JSON.stringify({ kind, address }) });
      setState(r);
    },
    rename: async (address, nickname) => {
      setState(await api<AlertsState>("/api/alerts/watch", { method: "PATCH", body: JSON.stringify({ address, nickname }) }));
    },
    nicknameFor: (address) => state?.watches.find((w) => w.address === address)?.nickname ?? null,
    unwatch: async (address) => {
      setState(await api<AlertsState>(`/api/alerts/watch?address=${encodeURIComponent(address)}`, { method: "DELETE" }));
    },
    markRead: async (ids) => {
      setState(await api<AlertsState>("/api/alerts/read", { method: "POST", body: JSON.stringify(ids ? { ids } : {}) }));
    },
    clearAll: async () => {
      setState(await api<AlertsState>("/api/alerts/read", { method: "POST", body: JSON.stringify({ clear: true }) }));
    },
    updateSettings: async (s) => {
      setState(await api<AlertsState>("/api/alerts/settings", { method: "PATCH", body: JSON.stringify(s) }));
    },
    checkNow: () => checkNow(true),
    enablePush: async () => {
      if (typeof Notification === "undefined" || !("serviceWorker" in navigator)) return "Browser notifications are not supported on this device.";
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return "Notification permission was not granted.";
      const reg = await navigator.serviceWorker.ready;
      if (state?.pushAvailable && state.vapidPublicKey) {
        try {
          const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(state.vapidPublicKey) });
          setState(await api<AlertsState>("/api/alerts/push", { method: "POST", body: JSON.stringify({ subscription: sub.toJSON() }) }));
          return "Browser notifications are on, including when PERSONA is closed (on background checks).";
        } catch {
          // fall through to in-tab notifications
        }
      }
      setState(await api<AlertsState>("/api/alerts/settings", { method: "PATCH", body: JSON.stringify({ browserPush: true }) }));
      return "Browser notifications are on while PERSONA is open in a tab.";
    },
    disablePush: async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        await sub?.unsubscribe();
      } catch {}
      setState(await api<AlertsState>("/api/alerts/push", { method: "DELETE" }));
    },
  };

  return <AlertsCtx.Provider value={ctx}>{children}</AlertsCtx.Provider>;
}
