import { deviceFrom, publicDevice } from "@/lib/alerts/http";
import { runChecks, saveDevice } from "@/lib/alerts/engine";
import { jsonError } from "@/lib/api";

export const maxDuration = 60;

export async function POST(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  try {
    const force = new URL(req.url).searchParams.get("force") === "1";
    const fresh = await runChecks(d, { force });
    await saveDevice(d);
    return Response.json({ fresh, ...publicDevice(d) });
  } catch (e) {
    return jsonError(e);
  }
}
