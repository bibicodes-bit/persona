import { analyzeWallet } from "@/lib/analysis/wallet";
import { jsonError, requireAddress } from "@/lib/api";

export const maxDuration = 60;

export async function GET(_req: Request, ctx: RouteContext<"/api/wallet/[address]">) {
  const { address } = await ctx.params;
  const a = requireAddress(address, "wallet address");
  if (a instanceof Response) return a;
  try {
    return Response.json(await analyzeWallet(a));
  } catch (e) {
    return jsonError(e);
  }
}
