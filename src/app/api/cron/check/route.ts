import { getDevice, listDeviceIds, runChecks, saveDevice } from "@/lib/alerts/engine";

export const maxDuration = 300;

/**
 * Background alert checks for every device. Call on a schedule (Vercel Cron, GitHub Actions, any cron)
 * with "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const ids = await listDeviceIds();
  let checked = 0;
  let created = 0;
  for (const id of ids) {
    const d = await getDevice(id);
    if (!d.watches.length) continue;
    const fresh = await runChecks(d, { minIntervalMs: 60_000 });
    await saveDevice(d);
    checked += d.watches.length;
    created += fresh.length;
  }
  return Response.json({ devices: ids.length, watchesChecked: checked, notificationsCreated: created, at: new Date().toISOString() });
}
