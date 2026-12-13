import "server-only";
import * as webpush from "web-push";
import type { AppNotification } from "./types";

export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };

export const pushConfigured = () => Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

let configured = false;
function setup() {
  if (configured || !pushConfigured()) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:alerts@persona.local",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string,
    process.env.VAPID_PRIVATE_KEY as string,
  );
  configured = true;
}

/** Sends web push notifications; returns the subscriptions that are still valid. */
export async function sendPush(subs: PushSub[], notifs: AppNotification[]): Promise<PushSub[]> {
  if (!pushConfigured() || !subs.length) return subs;
  setup();
  const valid: PushSub[] = [];
  const top = notifs.slice(0, 3);
  for (const s of subs) {
    let ok = true;
    for (const n of top) {
      try {
        await webpush.sendNotification(s, JSON.stringify({ title: n.title, body: n.body, url: n.href, tag: n.key }), { TTL: 3600 });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) ok = false;
      }
    }
    if (ok) valid.push(s);
  }
  return valid;
}
