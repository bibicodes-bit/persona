import { getDiscover } from "@/lib/analysis/discover";
import { jsonError } from "@/lib/api";

export const maxDuration = 60;

export async function GET() {
  try {
    return Response.json(await getDiscover());
  } catch (e) {
    return jsonError(e);
  }
}
