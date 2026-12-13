export function usd(v: number | null | undefined, opts: { compact?: boolean; sign?: boolean } = {}): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  const sign = opts.sign && v > 0 ? "+" : v < 0 ? "-" : "";
  const a = Math.abs(v);
  const compact = opts.compact ?? a >= 10_000;
  if (compact) {
    if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
    if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`;
    if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(1)}K`;
  }
  if (a > 0 && a < 0.01) return `${sign}$${price(a).slice(1)}`;
  return `${sign}$${a.toLocaleString("en-US", { maximumFractionDigits: a >= 100 ? 0 : 2 })}`;
}

export function price(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  if (v >= 1) return `$${v.toLocaleString("en-US", { maximumFractionDigits: 4 })}`;
  if (v === 0) return "$0";
  // show first 4 significant digits for tiny prices
  const digits = Math.max(2, Math.ceil(-Math.log10(v)) + 3);
  return `$${v.toFixed(Math.min(digits, 14))}`;
}

export function pct(v: number | null | undefined, opts: { sign?: boolean; digits?: number } = {}): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  const d = opts.digits ?? (Math.abs(v) >= 10 ? 0 : 1);
  return `${opts.sign && v > 0 ? "+" : ""}${v.toFixed(d)}%`;
}

export function num(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (Math.abs(v) >= 1e4) return `${(v / 1e3).toFixed(1)}K`;
  return v.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

export function duration(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) return "n/a";
  if (hours < 1 / 60) return "under a minute";
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 48) return `${hours < 10 ? hours.toFixed(1) : Math.round(hours)} hours`;
  const d = hours / 24;
  if (d < 60) return `${Math.round(d)} days`;
  if (d < 730) return `${(d / 30.4).toFixed(1)} months`;
  return `${(d / 365).toFixed(1)} years`;
}

export function ago(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  const h = (Date.now() - Date.parse(iso)) / 3_600_000;
  if (!Number.isFinite(h)) return "n/a";
  if (h < 0) return "just now";
  return `${duration(h)} ago`;
}

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "n/a";
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function dateOnly(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "n/a";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export const short = (a: string, n = 4) => (a && a.length > 2 * n + 3 ? `${a.slice(0, n)}...${a.slice(-n)}` : a);
