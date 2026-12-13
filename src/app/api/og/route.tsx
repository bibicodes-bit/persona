import { ImageResponse } from "next/og";
import { analyzeWallet } from "@/lib/analysis/wallet";
import { analyzeToken } from "@/lib/analysis/token";
import { extractAddress } from "@/lib/solana";

export const maxDuration = 60;

function card(kicker: string, title: string, sub: string, badge: string, body: string) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 64, background: "linear-gradient(160deg,#1c2010 0%,#07070b 65%)", color: "#f5f5f7", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg,#e4ff9e,#8fd100)" }} />
            <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 8 }}>PERSONA</div>
          </div>
          <div style={{ fontSize: 22, color: "#d4ff5c", letterSpacing: 4, fontWeight: 700 }}>{kicker}</div>
        </div>
        <div style={{ fontSize: 26, color: "#9b9bab", marginTop: 70 }}>{sub}</div>
        <div style={{ fontSize: 84, fontWeight: 800, marginTop: 8, lineHeight: 1 }}>{title}</div>
        <div style={{ display: "flex", marginTop: 28 }}>
          <div style={{ fontSize: 24, padding: "8px 20px", borderRadius: 999, border: "2px solid #c8ff2e", color: "#e4ff9e", fontWeight: 700 }}>{badge}</div>
        </div>
        <div style={{ fontSize: 26, color: "#d4d4dc", marginTop: 28, lineHeight: 1.4, maxWidth: 1050 }}>{body.slice(0, 180)}</div>
        <div style={{ marginTop: "auto", fontSize: 18, color: "#6b6b7b" }}>Data: CoinGecko API / GeckoTerminal · Not financial advice</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "cache-control": "public, max-age=600" } },
  );
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const address = extractAddress(sp.get("address") ?? "");
  const type = sp.get("type");
  try {
    if (address && type === "wallet") {
      const w = await analyzeWallet(address);
      return card("WALLET PERSONA", w.personality?.name ?? "UNCLASSIFIED", `${address.slice(0, 6)}...${address.slice(-6)}`, w.verdict.label, w.summary);
    }
    if (address && type === "token") {
      const t = await analyzeToken(address);
      return card("TOKEN PERSONA", t.personality?.name ?? "NO CLEAR PATTERN", `${t.name ?? ""} ${t.symbol ? `$${t.symbol}` : ""}`, t.risk.label, t.summary);
    }
  } catch {}
  return card("SOLANA INTELLIGENCE", "Know who's buying.", "Your edge in the memecoin market", "WILL IT BUY?", "Discover how Solana wallets trade, investigate memecoins and find out whether wallets you follow are likely to buy.");
}
