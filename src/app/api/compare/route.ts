import { analyzeWallet } from "@/lib/analysis/wallet";
import { compareWallets } from "@/lib/analysis/compare";
import { jsonError, requireAddress } from "@/lib/api";

export const maxDuration = 60;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const a = requireAddress(sp.get("a"), "wallet address");
  if (a instanceof Response) return a;
  const b = requireAddress(sp.get("b"), "wallet address");
  if (b instanceof Response) return b;
  if (a === b) return Response.json({ error: "Please enter two different wallets.", code: "invalid_address" }, { status: 400 });
  try {
    const [wa, wb] = await Promise.all([analyzeWallet(a), analyzeWallet(b)]);
    return Response.json(compareWallets(wa, wb));
  } catch (e) {
    return jsonError(e);
  }
}
