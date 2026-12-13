import { buildFeed } from "@/lib/analysis/activity";
import { deviceFrom } from "@/lib/alerts/http";
import { jsonError } from "@/lib/api";

export const maxDuration = 60;

export async function GET(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  try {
    return Response.json(await buildFeed(d));
  } catch (e) {
    return jsonError(e);
  }
}
