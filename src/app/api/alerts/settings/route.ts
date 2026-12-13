import { deviceFrom, publicDevice } from "@/lib/alerts/http";
import { saveDevice } from "@/lib/alerts/engine";

export async function PATCH(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  const b = await req.json().catch(() => ({}));
  const s = d.settings;
  if (typeof b.walletAlerts === "boolean") s.walletAlerts = b.walletAlerts;
  if (typeof b.tokenAlerts === "boolean") s.tokenAlerts = b.tokenAlerts;
  if (b.mode === "important" || b.mode === "all") s.mode = b.mode;
  if (typeof b.browserPush === "boolean") s.browserPush = b.browserPush;
  if (Array.isArray(b.disabled)) s.disabled = b.disabled.filter((x: unknown) => typeof x === "string" && /^(wallet|token):[a-z_]+$/.test(x as string)).slice(0, 50);
  await saveDevice(d);
  return Response.json(publicDevice(d));
}
