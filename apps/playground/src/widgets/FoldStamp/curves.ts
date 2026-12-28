import { type NumberRule, type NumberRuleSpec, numberChannel } from '@pg/blits/kit';

/** What the stamp sweeps for a rule with no bounds: the fold so far along x, and the voice's value. */
const SPAN: Record<NumberRule, readonly [number, number]> = {
  sum: [-1, 1],
  mul: [0, 2],
  max: [0, 1],
  min: [0, 1],
  norm: [0, 1],
  mean: [0, 1],
  last: [0, 1],
  angle: [0, 360],
};

/** The rules whose output is always one of their inputs or between them, so only an input past a
 *  bound shows it. */
const WITHIN: readonly NumberRule[] = ['max', 'min', 'norm'];

/** What the stamp sweeps for a rule: its span, widened to take in the bounds its channel holds it to. */
function sweepOf(
  rule: NumberRule,
  bounds: readonly [number, number] | undefined,
): readonly [number, number] {
  const [lo, hi] = SPAN[rule];
  if (bounds === undefined) return SPAN[rule];
  const past = WITHIN.includes(rule) ? (bounds[1] - bounds[0]) / 4 : 0;
  return [Math.min(lo, bounds[0] - past), Math.max(hi, bounds[1] + past)];
}

/** One voice value's curve: its place among the voice values (0 to 1), and its points in a unit square. */
export interface StampCurve {
  t: number;
  /** Runs of points, split where an angle wraps; y is up. */
  runs: [number, number][][];
}

/**
 * The output of `rule` against what the fold holds so far, once for each of `count` voice values,
 * folded by the kit's own channel at `weight` and held to its bounds as the mix holds the pose. As in
 * the mix, a voice at weight 0 folds nothing. A `mean` counts what the fold holds at weight 1.
 */
export function stampCurves(
  spec: NumberRuleSpec,
  count: number,
  weight = 1,
  steps = 96,
): StampCurve[] {
  const { rule } = spec;
  const channel = numberChannel(spec);
  const [lo, hi] = sweepOf(rule, channel.bounds);
  const [min, max] = channel.bounds ?? [-Infinity, Infinity];
  const shown =
    rule === 'angle'
      ? (o: number) => ((o % hi) + hi) % hi
      : (o: number) => Math.min(max, Math.max(min, o));
  const share = rule === 'mean' ? weight / (1 + weight) : weight;
  const fold = (a: number, v: number) => {
    if (!(weight > 0)) return a;
    return channel.scale
      ? channel.merge(a, channel.scale(v, weight))
      : channel.lerp(a, channel.merge(a, v), share);
  };
  const raw = Array.from({ length: count }, (_, k) => {
    const v = lo + ((hi - lo) * (k + 0.5)) / count;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const a = lo + ((hi - lo) * i) / steps;
      return [a, shown(fold(a, v))] as [number, number];
    });
  });
  const ys = raw.flat().map(([, o]) => o);
  const [ylo, yhi] = rule === 'angle' ? [lo, hi] : [Math.min(...ys, lo), Math.max(...ys, hi)];
  return raw.map((points, k) => {
    const span = yhi - ylo || 1;
    const runs: [number, number][][] = [[]];
    let prev: [number, number] | null = null;
    for (const [a, o] of points) {
      const x = (a - lo) / (hi - lo);
      const y = (o - ylo) / span;
      if (rule === 'angle' && prev && Math.abs(y - prev[1]) > 0.5) {
        // A wrap: end the run where it crosses the edge, and start the next on the opposite one.
        const up = y < prev[1];
        const edge = up ? 1 : 0;
        const f = (edge - prev[1]) / (y + (up ? 1 : -1) - prev[1]);
        const xc = prev[0] + f * (x - prev[0]);
        runs[runs.length - 1]?.push([xc, edge]);
        runs.push([[xc, 1 - edge]]);
      }
      runs[runs.length - 1]?.push([x, y]);
      prev = [x, y];
    }
    return { t: count > 1 ? k / (count - 1) : 0.5, runs };
  });
}
