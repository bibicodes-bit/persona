import "server-only";
import { getDevice, validDeviceId, type Device } from "./engine";
import { pushConfigured } from "./push";
import { MONITOR_INFO } from "./types";
import { storageKind } from "../store";

export async function deviceFrom(req: Request): Promise<Device | Response> {
  const id = req.headers.get("x-persona-device");
  if (!validDeviceId(id)) return Response.json({ error: "Missing device id", code: "bad_request" }, { status: 400 });
  return getDevice(id);
}

export function publicDevice(d: Device) {
  return {
    watches: d.watches.map(({ state, ...w }) => ({ ...w, hasBaseline: !!state })),
    settings: d.settings,
    notifications: d.notifications.slice(0, 100),
    unread: d.notifications.filter((n) => !n.read).length,
    monitor: { ...MONITOR_INFO, backgroundJob: Boolean(process.env.CRON_SECRET), storage: storageKind() },
    pushAvailable: pushConfigured(),
    vapidPublicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null,
    pushSubscribed: d.push.length > 0,
  };
}
