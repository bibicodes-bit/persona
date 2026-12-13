import { detectAddressKind } from "@/lib/detect";
import { jsonError, requireAddress } from "@/lib/api";

export async function GET(req: Request) {
  const a = requireAddress(new URL(req.url).searchParams.get("q"));
  if (a instanceof Response) return a;
  try {
    const r = await detectAddressKind(a);
    return Response.json({ address: a, ...r });
  } catch (e) {
    return jsonError(e);
  }
}
