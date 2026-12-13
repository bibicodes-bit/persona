import { analyzeToken } from "@/lib/analysis/token";
import { jsonError, requireAddress } from "@/lib/api";

export const maxDuration = 60;

export async function GET(_req: Request, ctx: RouteContext<"/api/token/[address]">) {
  const { address } = await ctx.params;
  const a = requireAddress(address, "token address");
  if (a instanceof Response) return a;
  try {
    return Response.json(await analyzeToken(a));
  } catch (e) {
    return jsonError(e);
  }
}
