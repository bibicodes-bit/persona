"use client";

import { Moon, Sun } from "lucide-react";
import { setTheme, useTheme } from "@/lib/client/theme";

/** Compact sun/moon button for the top bar. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className={`size-9 grid place-items-center rounded-full bg-surface-2 border border-line hover:bg-surface-3 ${className}`}
    >
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

/** Segmented Dark / Light control for settings. */
export function ThemeSwitch() {
  const theme = useTheme();
  return (
    <div className="flex gap-1 p-1 rounded-full bg-surface-2 border border-line w-fit" role="radiogroup" aria-label="Appearance">
      {(["dark", "light"] as const).map((t) => (
        <button
          key={t}
          role="radio"
          aria-checked={theme === t}
          onClick={() => setTheme(t)}
          className={`h-9 px-4 rounded-full text-sm flex items-center gap-1.5 ${theme === t ? "bg-accent text-on-accent font-semibold" : "text-muted"}`}
        >
          {t === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
          {t === "dark" ? "Dark" : "Light"}
        </button>
      ))}
    </div>
  );
}
