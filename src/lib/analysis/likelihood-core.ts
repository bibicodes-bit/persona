import { auc, plattFit, plattPredict, quantile } from "./stats";

/** Pure scoring math for the buying-likelihood engine (no I/O, unit tested). */

export type Features = {
  mcap: number | null; // log10 USD
  age: number | null; // log10(1 + hours)
  liq: number | null; // log10 USD
  launchpad: string; // "pump.fun" | ... | "none"
  meme: boolean;
};

export const WEIGHTS = { mcap: 0.3, age: 0.25, liq: 0.2, launchpad: 0.15, meme: 0.1 } as const;
const FLOORS = { mcap: 0.35, age: 0.35, liq: 0.3 } as const;
export const log = (v: number | null) => (v !== null && v > 0 ? Math.log10(v) : null);

export type Profile = {
  n: number;
  num: Record<"mcap" | "age" | "liq", { med: number; lo: number; hi: number; spread: number; n: number } | null>;
  launchpad: Map<string, number>;
  meme: number; // share of meme buys
};

export function buildProfile(fs: Features[]): Profile {
  const num = {} as Profile["num"];
  for (const k of ["mcap", "age", "liq"] as const) {
    const v = fs.map((f) => f[k]).filter((x): x is number => x !== null);
    if (v.length < 3) {
      num[k] = null;
      continue;
    }
    const q1 = quantile(v, 0.25)!;
    const q3 = quantile(v, 0.75)!;
    num[k] = { med: quantile(v, 0.5)!, lo: q1, hi: q3, spread: Math.max((q3 - q1) / 1.349, FLOORS[k]), n: v.length };
  }
  const lp = new Map<string, number>();
  for (const f of fs) lp.set(f.launchpad, (lp.get(f.launchpad) ?? 0) + 1);
  return { n: fs.length, num, launchpad: lp, meme: fs.filter((f) => f.meme).length / Math.max(1, fs.length) };
}

export function similarities(p: Profile, f: Features) {
  const out: Record<keyof typeof WEIGHTS, number | null> = { mcap: null, age: null, liq: null, launchpad: null, meme: null };
  for (const k of ["mcap", "age", "liq"] as const) {
    const s = p.num[k];
    const x = f[k];
    if (!s || x === null) continue;
    const z = (x - s.med) / s.spread;
    out[k] = Math.exp(-0.5 * z * z);
  }
  if (p.n > 0) {
    out.launchpad = ((p.launchpad.get(f.launchpad) ?? 0) + 0.5) / (p.n + 1);
    out.meme = f.meme ? p.meme : 1 - p.meme;
  }
  return out;
}

export function score(sims: ReturnType<typeof similarities>): { score: number | null; coverage: number } {
  let w = 0;
  let s = 0;
  for (const k of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) {
    const v = sims[k];
    if (v === null) continue;
    w += WEIGHTS[k];
    s += WEIGHTS[k] * v;
  }
  return { score: w > 0 ? s / w : null, coverage: w };
}

/** Exposed for tests: computes match score + calibration from plain inputs. */
export function computeLikelihood(positives: Features[], negatives: Features[], target: Features) {
  const profile = buildProfile(positives);
  const sims = similarities(profile, target);
  const { score: s, coverage } = score(sims);
  // Leave-one-out positives
  const posScores: number[] = [];
  for (let i = 0; i < positives.length; i++) {
    const p = buildProfile(positives.filter((_, j) => j !== i));
    const r = score(similarities(p, positives[i])).score;
    if (r !== null) posScores.push(r);
  }
  const negScores = negatives.map((n) => score(similarities(profile, n)).score).filter((x): x is number => x !== null);
  const a = auc(posScores, negScores);
  let probability: number | null = null;
  const fit = plattFit(posScores, negScores);
  if (s !== null && fit && fit.a > 0) probability = Math.min(0.97, Math.max(0.03, plattPredict(fit, s)));
  return { profile, sims, score: s, coverage, posScores, negScores, auc: a, probability, fit };
}
