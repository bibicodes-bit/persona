import { deviceFrom, publicDevice } from "@/lib/alerts/http";
import { saveDevice } from "@/lib/alerts/engine";

export async function POST(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  const b = await req.json().catch(() => ({}));
  const sub = b.subscription;
  if (!sub || typeof sub.endpoint !== "string" || !sub.keys?.p256dh || !sub.keys?.auth) return Response.json({ error: "Invalid subscription" }, { status: 400 });
  d.push = [...d.push.filter((s) => s.endpoint !== sub.endpoint), { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }].slice(-5);
  d.settings.browserPush = true;
  await saveDevice(d);
  return Response.json(publicDevice(d));
}

export async function DELETE(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  d.push = [];
  d.settings.browserPush = false;
  await saveDevice(d);
  return Response.json(publicDevice(d));
}
