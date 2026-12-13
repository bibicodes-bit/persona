import { getTrendingPools } from "@/lib/coingecko/onchain";
import { jsonError } from "@/lib/api";

export async function GET() {
  try {
    const pools = await getTrendingPools();
    const seen = new Set<string>();
    const tokens = pools
      .filter((p) => p.baseTokenAddress && !seen.has(p.baseTokenAddress) && seen.add(p.baseTokenAddress))
      .slice(0, 8)
      .map((p) => ({
        address: p.baseTokenAddress,
        name: p.name?.split(" / ")[0] ?? null,
        priceUsd: p.priceUsd,
        change24h: p.priceChange.h24,
        volume24h: p.volume24h,
      }));
    return Response.json({ tokens });
  } catch (e) {
    return jsonError(e);
  }
}
