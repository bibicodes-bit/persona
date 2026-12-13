import { deviceFrom, publicDevice } from "@/lib/alerts/http";
import { addWatch, saveDevice } from "@/lib/alerts/engine";
import { extractAddress } from "@/lib/solana";
import { jsonError } from "@/lib/api";

export const maxDuration = 60;

export async function POST(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  const body = await req.json().catch(() => ({}));
  const kind = body.kind === "wallet" || body.kind === "token" ? body.kind : null;
  const address = typeof body.address === "string" ? extractAddress(body.address) : null;
  if (!kind || !address) return Response.json({ error: "Provide kind (wallet or token) and a valid Solana address." }, { status: 400 });
  try {
    const w = await addWatch(d, kind, address);
    await saveDevice(d);
    return Response.json({ watch: { ...w, state: undefined }, ...publicDevice(d) });
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("You can watch")) return Response.json({ error: e.message }, { status: 400 });
    return jsonError(e);
  }
}

export async function DELETE(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id");
  const address = sp.get("address");
  d.watches = d.watches.filter((w) => w.id !== id && w.address !== address);
  await saveDevice(d);
  return Response.json(publicDevice(d));
}
