import { deviceFrom, publicDevice } from "@/lib/alerts/http";
import { saveDevice } from "@/lib/alerts/engine";

export async function POST(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  const b = await req.json().catch(() => ({}));
  const ids: string[] | null = Array.isArray(b.ids) ? b.ids : null;
  for (const n of d.notifications) if (!ids || ids.includes(n.id)) n.read = true;
  if (b.clear === true) d.notifications = [];
  await saveDevice(d);
  return Response.json(publicDevice(d));
}
