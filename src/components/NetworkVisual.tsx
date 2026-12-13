/**
 * Decorative network: wallets (pixel squares) and tokens (circles) linked through PERSONA.
 * Purely illustrative. It shows no data, so it makes no claims.
 */

type N = { id: string; x: number; y: number; kind: "wallet" | "token"; r: number; delay: number; pattern?: number; label?: string };

const NODES: N[] = [
  { id: "w1", x: 92, y: 120, kind: "wallet", r: 30, delay: 0, pattern: 0b101011110101011 },
  { id: "w2", x: 420, y: 96, kind: "wallet", r: 26, delay: 1.2, pattern: 0b011101010111010 },
  { id: "w3", x: 448, y: 352, kind: "wallet", r: 30, delay: 2.1, pattern: 0b110010111010011 },
  { id: "w4", x: 70, y: 380, kind: "wallet", r: 24, delay: 0.6, pattern: 0b010111101011101 },
  { id: "t1", x: 262, y: 56, kind: "token", r: 18, delay: 0.9, label: "$" },
  { id: "t2", x: 470, y: 222, kind: "token", r: 15, delay: 1.7, label: "$" },
  { id: "t3", x: 250, y: 464, kind: "token", r: 20, delay: 0.3, label: "$" },
  { id: "t4", x: 46, y: 250, kind: "token", r: 14, delay: 2.4, label: "$" },
];

const HUB = { x: 260, y: 260 };

const EDGES: [string, string, boolean][] = [
  ["w1", "t1", true],
  ["w1", "t4", false],
  ["w2", "t1", false],
  ["w2", "t2", true],
  ["w3", "t2", false],
  ["w3", "t3", true],
  ["w4", "t3", false],
  ["w4", "t4", true],
];

const TAGS = [
  { x: 168, y: 78, text: "bought" },
  { x: 372, y: 300, text: "holding" },
  { x: 128, y: 438, text: "sold" },
  { x: 356, y: 150, text: "follows" },
];

function Identicon({ n }: { n: N }) {
  const size = n.r * 2;
  const cell = size / 7;
  const rects = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++)
      if (((n.pattern ?? 0) >> (y * 3 + x)) & 1) {
        rects.push(<rect key={`${x}${y}`} x={(x + 1) * cell} y={(y + 1) * cell} width={cell} height={cell} />);
        if (x < 2) rects.push(<rect key={`m${x}${y}`} x={(5 - x) * cell} y={(y + 1) * cell} width={cell} height={cell} />);
      }
  return (
    <g transform={`translate(${n.x - n.r} ${n.y - n.r})`}>
      <rect width={size} height={size} rx={size * 0.28} fill="#1d1d1f" stroke="#2a2a2d" />
      <g fill="#c8ff2e" opacity="0.85" shapeRendering="crispEdges">
        {rects}
      </g>
    </g>
  );
}

export default function NetworkVisual() {
  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  return (
    <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[440px] lg:max-w-[520px] aspect-square">
      <svg viewBox="0 0 520 520" className="w-full h-full" role="img" aria-label="Wallets and tokens connected through PERSONA">
        <defs>
          <radialGradient id="hubGlow">
            <stop offset="0" stopColor="#c8ff2e" stopOpacity="0.35" />
            <stop offset="1" stopColor="#c8ff2e" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Orbits */}
        <circle cx={HUB.x} cy={HUB.y} r="120" fill="none" strokeDasharray="2 6" style={{ stroke: "var(--c-line)" }} />
        <circle cx={HUB.x} cy={HUB.y} r="205" fill="none" style={{ stroke: "var(--c-line)" }} opacity="0.6" />

        {/* Wallet to token links */}
        {EDGES.map(([a, b, live]) => {
          const p = byId[a];
          const q = byId[b];
          return (
            <g key={a + b}>
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth="1.2" style={{ stroke: "var(--c-surface-3)" }} />
              {live && <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#c8ff2e" strokeWidth="1.6" strokeLinecap="round" className="net-flow" />}
            </g>
          );
        })}

        {/* Spokes to the PERSONA hub */}
        {NODES.map((n, i) => (
          <g key={`s${n.id}`}>
            <line x1={HUB.x} y1={HUB.y} x2={n.x} y2={n.y} stroke="#c8ff2e" strokeOpacity="0.1" strokeWidth="1" />
            <line x1={HUB.x} y1={HUB.y} x2={n.x} y2={n.y} stroke="#c8ff2e" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" className="net-flow net-flow-slow" style={{ animationDelay: `${i * 0.45}s` }} />
          </g>
        ))}

        {/* Activity tags */}
        {TAGS.map((t, i) => (
          <g key={t.text} className="net-float" style={{ animationDelay: `${i * 0.8}s` }}>
            <rect x={t.x - 30} y={t.y - 12} width="60" height="24" rx="12" style={{ fill: "var(--c-surface)", stroke: "var(--c-line)" }} />
            <text x={t.x} y={t.y + 4} textAnchor="middle" fontSize="11" style={{ fill: "var(--c-muted)" }} fontFamily="var(--font-geist-sans), sans-serif">
              {t.text}
            </text>
          </g>
        ))}

        {/* Nodes */}
        {NODES.map((n) => (
          <g key={n.id} className="net-float" style={{ animationDelay: `${n.delay}s` }}>
            {n.kind === "wallet" ? (
              <Identicon n={n} />
            ) : (
              <g>
                <circle cx={n.x} cy={n.y} r={n.r} strokeOpacity="0.8" style={{ fill: "var(--c-surface)", stroke: "var(--c-accent-text)" }} />
                <text x={n.x} y={n.y + n.r * 0.38} textAnchor="middle" fontSize={n.r * 1.05} style={{ fill: "var(--c-accent-text)" }} fontFamily="var(--font-serif), Georgia, serif">
                  {n.label}
                </text>
              </g>
            )}
          </g>
        ))}

        {/* Hub */}
        <circle cx={HUB.x} cy={HUB.y} r="92" fill="url(#hubGlow)" className="net-breathe" />
        <rect x={HUB.x - 38} y={HUB.y - 38} width="76" height="76" rx="24" fill="#c8ff2e" />
        <circle cx={HUB.x - 10} cy={HUB.y - 6} r="7" fill="#10130a" />
        <circle cx={HUB.x + 12} cy={HUB.y - 6} r="7" fill="#10130a" opacity=".45" />
        <path d={`M${HUB.x - 16} ${HUB.y + 12}c8.5 6.5 23.5 6.5 32 0`} stroke="#10130a" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}
