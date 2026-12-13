import { deviceFrom, publicDevice } from "@/lib/alerts/http";

export async function GET(req: Request) {
  const d = await deviceFrom(req);
  if (d instanceof Response) return d;
  return Response.json(publicDevice(d));
}
