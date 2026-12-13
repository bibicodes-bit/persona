"use client";

import { useSyncExternalStore } from "react";
import { useWallet } from "@solana/wallet-adapter-react";

/** Tiny localStorage-backed stores shared across components (same-tab updates via a custom event). */
const EVT = "persona:local";

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

function useLocal(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    () => null,
  );
}

function write(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new Event(EVT));
}

// ---------- "Me": the user's own wallet (connected, or pasted on Profile) ----------
export const setSavedMe = (address: string | null) => write("persona:me", address);
export const useSavedMe = () => useLocal("persona:me");
export function useMe(): string | null {
  const { publicKey } = useWallet();
  const saved = useSavedMe();
  return publicKey?.toBase58() ?? saved;
}

// ---------- Recent PERSONA Predict checks on this device ----------
export type RecentPrediction = {
  wallet: string;
  token: string;
  walletLabel: string | null;
  tokenLabel: string | null;
  verdict: string;
  pct: number | null;
  pctKind: "likelihood" | "match" | null;
  at: number;
};

export function addRecentPrediction(p: Omit<RecentPrediction, "at">) {
  const list = readRecentPredictions().filter((x) => !(x.wallet === p.wallet && x.token === p.token));
  list.unshift({ ...p, at: Date.now() });
  write("persona:predictions", JSON.stringify(list.slice(0, 8)));
}

function readRecentPredictions(): RecentPrediction[] {
  try {
    return JSON.parse(localStorage.getItem("persona:predictions") || "[]");
  } catch {
    return [];
  }
}

export function useRecentPredictions(): RecentPrediction[] {
  const raw = useLocal("persona:predictions");
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

// ---------- One-time "New" badge for the Predict tab ----------
export const usePredictSeen = () => useLocal("persona:predictSeen") === "1";
export const markPredictSeen = () => {
  if (localStorage.getItem("persona:predictSeen") !== "1") write("persona:predictSeen", "1");
};
