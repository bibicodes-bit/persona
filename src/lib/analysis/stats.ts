export function quantile(values: number[], q: number): number | null {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const pos = (v.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return v[lo] + (v[hi] - v[lo]) * (pos - lo);
}

export const median = (v: number[]) => quantile(v, 0.5);

export const share = (part: number, total: number) => (total > 0 ? part / total : null);

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

/** Area under the ROC curve (Mann-Whitney U). 1 = perfect separation, 0.5 = random. */
export function auc(pos: number[], neg: number[]): number | null {
  if (pos.length < 2 || neg.length < 2) return null;
  let wins = 0;
  for (const p of pos) for (const n of neg) wins += p > n ? 1 : p === n ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}

/**
 * Platt scaling: fit p(y=1 | s) = 1 / (1 + exp(-(a*s + b))) by class-balanced logistic regression
 * (each class carries half the total weight), with a small L2 penalty on `a` so perfectly separable
 * data still gives a finite slope. Newton's method, 1 feature. Monotonic in s when a > 0.
 */
export function plattFit(pos: number[], neg: number[], l2 = 0.01): { a: number; b: number } | null {
  if (pos.length < 2 || neg.length < 2) return null;
  const data: [number, number, number][] = [
    ...pos.map((s) => [s, 1, 0.5 / pos.length] as [number, number, number]),
    ...neg.map((s) => [s, 0, 0.5 / neg.length] as [number, number, number]),
  ];
  let a = 0;
  let b = 0;
  for (let it = 0; it < 100; it++) {
    let ga = l2 * a;
    let gb = 0;
    let haa = l2;
    let hab = 0;
    let hbb = 0;
    for (const [s, y, w] of data) {
      const p = 1 / (1 + Math.exp(-(a * s + b)));
      const r = w * (p - y);
      const q = w * p * (1 - p);
      ga += r * s;
      gb += r;
      haa += q * s * s;
      hab += q * s;
      hbb += q;
    }
    const det = haa * hbb - hab * hab;
    if (Math.abs(det) < 1e-12) break;
    const da = (hbb * ga - hab * gb) / det;
    const db = (haa * gb - hab * ga) / det;
    a -= da;
    b -= db;
    if (Math.abs(da) + Math.abs(db) < 1e-9) break;
  }
  return Number.isFinite(a) && Number.isFinite(b) ? { a, b } : null;
}

export const plattPredict = (m: { a: number; b: number }, s: number) => 1 / (1 + Math.exp(-(m.a * s + m.b)));

/** Gaussian kernel density estimate at x. */
export function kde(samples: number[], x: number, bandwidth: number): number {
  if (!samples.length) return 0;
  let s = 0;
  for (const v of samples) {
    const z = (x - v) / bandwidth;
    s += Math.exp(-0.5 * z * z);
  }
  return s / (samples.length * bandwidth * Math.sqrt(2 * Math.PI));
}

/** Silverman's rule of thumb bandwidth, with a floor. */
export function silverman(samples: number[], floor = 0.05): number {
  const n = samples.length;
  if (n < 2) return 0.15;
  const mean = samples.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  const iqr = (quantile(samples, 0.75) ?? 0) - (quantile(samples, 0.25) ?? 0);
  const spread = Math.min(sd, iqr / 1.34 || sd);
  return Math.max(floor, 0.9 * spread * Math.pow(n, -0.2));
}
