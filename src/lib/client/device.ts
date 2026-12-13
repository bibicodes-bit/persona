"use client";

export function deviceId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("persona:device");
  if (!id || !/^[a-zA-Z0-9-]{16,64}$/.test(id)) {
    id = crypto.randomUUID();
    localStorage.setItem("persona:device", id);
  }
  return id;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", "x-persona-device": deviceId(), ...(init.headers || {}) },
  });
  const json = await res.json().catch(() => ({ error: "Unexpected response from server" }));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json as T;
}

export type Recent = { kind: "wallet" | "token"; address: string; label: string | null; sub?: string | null; at: number };

export function getRecents(): Recent[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("persona:recents") || "[]");
  } catch {
    return [];
  }
}

export function addRecent(r: Omit<Recent, "at">) {
  const list = getRecents().filter((x) => !(x.kind === r.kind && x.address === r.address));
  list.unshift({ ...r, at: Date.now() });
  localStorage.setItem("persona:recents", JSON.stringify(list.slice(0, 20)));
  window.dispatchEvent(new Event("persona:recents"));
}
