"use client";

import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";
const KEY = "persona:theme";
const EVT = "persona:theme";

function read(): Theme {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

export function setTheme(t: Theme) {
  document.documentElement.setAttribute("data-theme", t);
  try {
    localStorage.setItem(KEY, t);
  } catch {}
  window.dispatchEvent(new Event(EVT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  return () => window.removeEventListener(EVT, cb);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "light");
}
