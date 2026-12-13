"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Link2, Check, Loader2 } from "lucide-react";
import type { CompareResult, MatchResult, TokenAnalysis, WalletAnalysis } from "@/lib/types";
import { short } from "@/lib/format";

function verdictColor(v: string) {
  if (["WORTH WATCHING", "LIKELY TO BUY", "LOWER OBSERVED RISK", "WALLET A HAS THE EDGE", "WALLET B HAS THE EDGE"].includes(v)) return "#22c55e";
  if (["INTERESTING BUT RISKY", "MAY BUY", "MODERATE RISK", "BOTH HAVE DIFFERENT STRENGTHS"].includes(v)) return "#f59e0b";
  if (["PROCEED WITH CAUTION", "UNLIKELY TO BUY", "HIGH RISK", "EXTREME RISK"].includes(v)) return "#ef4444";
  return "#9b9bab";
}

function Frame({ children, kicker }: { children: React.ReactNode; kicker: string }) {
  return (
    <div
      style={{
        width: 600,
        minHeight: 340,
        padding: 28,
        borderRadius: 28,
        background: "radial-gradient(500px 260px at 85% 0%, rgba(200,255,46,.22), transparent 70%), linear-gradient(160deg,#1b1d16 0%,#0f0f10 70%)",
        border: "1px solid #2e3324",
        color: "#f3f1ea",
        fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 26, height: 26, borderRadius: 8, background: "#c8ff2e" }} />
          <span style={{ fontFamily: "var(--font-serif), Georgia, serif", fontSize: 24, lineHeight: 1 }}>persona</span>
        </div>
        <span style={{ fontSize: 11, letterSpacing: "0.18em", color: "#d4ff5c", fontWeight: 700 }}>{kicker}</span>
      </div>
      {children}
      <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", fontSize: 10, color: "#6b6b7b" }}>
        <span>Observed onchain behaviour. Not financial advice.</span>
        <span>Data: CoinGecko API / GeckoTerminal</span>
      </div>
    </div>
  );
}

const big = (size = 30): React.CSSProperties => ({ fontFamily: "var(--font-serif), Georgia, serif", fontWeight: 400, fontSize: size, lineHeight: 1.05, letterSpacing: "-0.01em" });
const chip: React.CSSProperties = { fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", padding: "5px 10px", borderRadius: 999, background: "rgba(200,255,46,.14)", border: "1px solid rgba(200,255,46,.35)", color: "#e4ff9e" };

export function WalletCard({ w }: { w: WalletAnalysis }) {
  return (
    <Frame kicker="WALLET PERSONA">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <div>
          <div style={{ fontSize: 12, color: "#9b9bab", fontFamily: "var(--font-geist-mono)" }}>{short(w.address, 6)}</div>
          <div style={{ ...big(34), marginTop: 6 }}>{w.personality?.name ?? "UNCLASSIFIED"}</div>
          <div style={{ fontSize: 13, color: "#9b9bab", marginTop: 4 }}>{w.personality?.short ?? "Not enough activity to read a style yet."}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ ...big(40), color: "#d4ff5c" }}>{w.personality ? w.personalityScore : "?"}</div>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", color: "#6b6b7b" }}>PERSONA SCORE</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {w.traits.map((t) => (
          <span key={t.id} style={chip}>
            {t.name}
          </span>
        ))}
        <span style={{ ...chip, background: "transparent", color: verdictColor(w.verdict.label), border: `1px solid ${verdictColor(w.verdict.label)}` }}>{w.verdict.label}</span>
      </div>
      <div style={{ fontSize: 14, lineHeight: 1.5, color: "#d4d4dc" }}>{w.summary}</div>
    </Frame>
  );
}

export function TokenCard({ t }: { t: TokenAnalysis }) {
  return (
    <Frame kicker="TOKEN PERSONA">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <div>
          <div style={{ fontSize: 13, color: "#9b9bab" }}>
            {t.name} {t.symbol ? `($${t.symbol})` : ""}
          </div>
          <div style={{ ...big(34), marginTop: 6 }}>{t.personality?.name ?? "NO CLEAR PATTERN"}</div>
          <div style={{ fontSize: 13, color: "#9b9bab", marginTop: 4 }}>{t.personality?.short ?? ""}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ ...big(18), color: verdictColor(t.risk.label), maxWidth: 160 }}>{t.risk.label}</div>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", color: "#6b6b7b", marginTop: 4 }}>RISK RATING</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {t.traits.map((x) => (
          <span key={x.id} style={chip}>
            {x.name}
          </span>
        ))}
      </div>
      <div style={{ fontSize: 14, lineHeight: 1.5, color: "#d4d4dc" }}>{t.summary}</div>
    </Frame>
  );
}

export function MatchCard({ m }: { m: MatchResult }) {
  const reasons = [...m.whyBuy, ...m.whyNot].slice(0, 3);
  const pctShown = m.probability ?? m.matchScore;
  return (
    <Frame kicker="WILL IT BUY?">
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ flex: 1, padding: 12, borderRadius: 16, background: "rgba(255,255,255,.04)", border: "1px solid #262632" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", color: "#6b6b7b" }}>WALLET</div>
          <div style={{ ...big(17), marginTop: 4 }}>{m.wallet.personality?.name ?? "UNCLASSIFIED"}</div>
          <div style={{ fontSize: 11, color: "#9b9bab", fontFamily: "var(--font-geist-mono)" }}>{short(m.wallet.address, 5)}</div>
        </div>
        <div style={{ textAlign: "center", minWidth: 120 }}>
          <div style={{ ...big(40), color: verdictColor(m.verdict) }}>{pctShown !== null ? `${pctShown}%` : "?"}</div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", color: "#6b6b7b" }}>{m.probability !== null ? "BUY LIKELIHOOD" : "PERSONA MATCH"}</div>
        </div>
        <div style={{ flex: 1, padding: 12, borderRadius: 16, background: "rgba(255,255,255,.04)", border: "1px solid #262632" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", color: "#6b6b7b" }}>TOKEN</div>
          <div style={{ ...big(17), marginTop: 4 }}>{m.token.personality?.name ?? "NO CLEAR PATTERN"}</div>
          <div style={{ fontSize: 11, color: "#9b9bab" }}>{m.token.symbol ? `$${m.token.symbol}` : short(m.token.address, 5)}</div>
        </div>
      </div>
      <div style={{ ...big(22), color: verdictColor(m.verdict) }}>{m.verdict}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {reasons.map((r, i) => (
          <div key={i} style={{ fontSize: 12.5, color: "#d4d4dc", display: "flex", gap: 8 }}>
            <span style={{ color: i < Math.min(3, m.whyBuy.length) ? "#22c55e" : "#ef4444" }}>●</span>
            <span>{r}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function CompareCard({ c }: { c: CompareResult }) {
  const side = (w: WalletAnalysis, s: number | null, label: string) => (
    <div style={{ flex: 1, padding: 14, borderRadius: 16, background: "rgba(255,255,255,.04)", border: "1px solid #262632" }}>
      <div style={{ fontSize: 10, letterSpacing: "0.15em", color: "#6b6b7b" }}>{label}</div>
      <div style={{ ...big(18), marginTop: 4 }}>{w.personality?.name ?? "UNCLASSIFIED"}</div>
      <div style={{ fontSize: 11, color: "#9b9bab", fontFamily: "var(--font-geist-mono)" }}>{short(w.address, 5)}</div>
      <div style={{ ...big(30), color: "#d4ff5c", marginTop: 8 }}>{s ?? "?"}</div>
      <div style={{ fontSize: 9, letterSpacing: "0.12em", color: "#6b6b7b" }}>FOLLOW SCORE</div>
    </div>
  );
  return (
    <Frame kicker="WALLET VS WALLET">
      <div style={{ display: "flex", gap: 12 }}>
        {side(c.a, c.scores.a, "WALLET A")}
        {side(c.b, c.scores.b, "WALLET B")}
      </div>
      <div style={{ ...big(22), color: verdictColor(c.result) }}>{c.result}</div>
      <div style={{ fontSize: 13, lineHeight: 1.5, color: "#d4d4dc" }}>{c.explanation}</div>
    </Frame>
  );
}

export function ShareBox({ children, shareText, filename }: { children: React.ReactNode; shareText: string; filename: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState<number | undefined>(undefined);

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const s = Math.min(1, el.clientWidth / 600);
      setScale(s);
      const inner = ref.current?.firstElementChild as HTMLElement | null;
      if (inner) setH(inner.offsetHeight * s);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  async function download() {
    if (!ref.current) return;
    setBusy(true);
    setErr(null);
    try {
      const { toPng } = await import("html-to-image");
      const node = ref.current.firstElementChild as HTMLElement;
      const url = await toPng(node, { pixelRatio: 2, cacheBust: true, backgroundColor: "#07070b" });
      const a = document.createElement("a");
      a.href = url;
      a.download = `${filename}.png`;
      a.click();
    } catch (e) {
      setErr(`Could not create the image: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const url = typeof window !== "undefined" ? window.location.href : "";
  const xUrl = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`;

  return (
    <div>
      <div ref={outer} className="w-full max-w-[600px]" style={{ height: h }}>
        <div ref={ref} className="w-[600px] origin-top-left" style={{ transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mt-4">
        <button onClick={download} className="h-10 px-4 rounded-full bg-accent text-on-accent hover:bg-accent-deep text-sm font-semibold flex items-center gap-2">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Download image
        </button>
        <a href={xUrl} target="_blank" rel="noreferrer" className="h-10 px-4 rounded-full bg-surface-2 border border-line hover:bg-surface-3 text-sm font-semibold flex items-center gap-2">
          <svg viewBox="0 0 24 24" className="size-3.5 fill-current" aria-hidden>
            <path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3L18.9 2Zm-1.2 18h1.9L7.4 3.9H5.4L17.7 20Z" />
          </svg>
          Share on X
        </a>
        <button
          onClick={() => {
            navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="h-10 px-4 rounded-full bg-surface-2 border border-line hover:bg-surface-3 text-sm font-semibold flex items-center gap-2"
        >
          {copied ? <Check className="size-4 text-good" /> : <Link2 className="size-4" />} {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      {err && <p className="text-xs text-bad mt-2">{err}</p>}
    </div>
  );
}
