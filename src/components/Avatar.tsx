/** Deterministic identicon for an address: a symmetric 5x5 pattern on a tinted tile. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PALETTE = ["#c8ff2e", "#7ef0c9", "#ffd166", "#ff9f7a", "#b8a6ff", "#7cc8ff", "#f3f1ea"];

export default function Avatar({ address, size = 40, kind = "wallet", image }: { address: string; size?: number; kind?: "wallet" | "token"; image?: string | null }) {
  if (image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={size} height={size} className={`shrink-0 bg-surface-2 object-cover ${kind === "token" ? "rounded-full" : "rounded-2xl"}`} style={{ width: size, height: size }} />;
  let h = hash(address || "x");
  const color = PALETTE[h % PALETTE.length];
  h = hash(address + "!");
  const cells: boolean[] = [];
  for (let i = 0; i < 15; i++) cells.push(((h >>> i) & 1) === 1);
  const rects = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++)
      if (cells[y * 3 + x]) {
        rects.push(<rect key={`${x}-${y}`} x={x + 1} y={y + 1} width="1" height="1" fill={color} />);
        if (x < 2) rects.push(<rect key={`m${x}-${y}`} x={5 - x} y={y + 1} width="1" height="1" fill={color} />);
      }
  return (
    <svg viewBox="0 0 7 7" width={size} height={size} className={`shrink-0 ${kind === "token" ? "rounded-full" : "rounded-2xl"}`} aria-hidden shapeRendering="crispEdges">
      <rect width="7" height="7" fill="#1d1d1f" />
      <rect width="7" height="7" fill={color} opacity="0.08" />
      {rects}
    </svg>
  );
}
