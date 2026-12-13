import { analyzeWallet } from "@/lib/analysis/wallet";
import { analyzeToken } from "@/lib/analysis/token";
import { predictBuy } from "@/lib/analysis/likelihood";
import { jsonError, requireAddress } from "@/lib/api";

export const maxDuration = 60;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const w = requireAddress(sp.get("wallet"), "wallet address");
  if (w instanceof Response) return w;
  const t = requireAddress(sp.get("token"), "token address");
  if (t instanceof Response) return t;
  if (w === t) return Response.json({ error: "The wallet and token addresses are the same.", code: "invalid_address" }, { status: 400 });
  try {
    const [wallet, token] = await Promise.all([analyzeWallet(w), analyzeToken(t)]);
    return Response.json({ match: await predictBuy(wallet, token), wallet, token });
  } catch (e) {
    return jsonError(e);
  }
}
