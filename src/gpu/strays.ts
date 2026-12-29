import { CURVE_WIDTH, CURVES, type Curve, curve } from '../values/motion/easing/easing.js';
import { differs } from './twins.js';

/** Even steps along a curve to compare it at. */
const EVEN = 16;
/** Halvings of the distance from a curve's flattest point to compare it at, down to f32's own step. */
const NEAR = 24;

/** The parameter in 0..1 where a bezier's x moves least: there an offset in x moves y the most. */
function flattest(x1: number, x2: number): number {
  const bend = 1 + 3 * x1 - 3 * x2;
  if (bend > 0) return Math.min(1, Math.max(0, (2 * x1 - x2) / bend));
  // The slope of x has no low point between the ends, and is 3 * x1 at one and 3 * (1 - x2) at the other.
  return x1 <= 1 - x2 ? 0 : 1;
}

/** Half the step from an f32 in 0..1 to the next one down (`way` -1) or up (1): what rounds to it. */
function halfStep(x: number, way: -1 | 1): number {
  if (x === 0) return 2 ** -150;
  const e = Math.floor(Math.log2(x));
  return 2 ** (Math.max(e, -126) - (way < 0 && x === 2 ** e ? 25 : 24));
}

/**
 * The kernel is given its input in f32 too, so the packed curve at each one is held to the exact
 * curve over all the inputs that round to it: where x stands still, those are far apart in y.
 */
function bezierStrays(exact: Curve, points: readonly [number, number, number, number]): boolean {
  const rounded = points.map(Math.fround) as [number, number, number, number];
  if (!rounded.every(Number.isFinite)) return true;
  const packed = curve({ bezier: rounded });
  const [x1, , x2] = points;
  const apart = (t: number) => {
    const u = ((1 + 3 * x1 - 3 * x2) * t + 3 * (x2 - 2 * x1)) * t * t + 3 * x1 * t;
    const given = Math.fround(u);
    const y = packed(given);
    return (
      differs(y, exact(Math.max(0, given - halfStep(given, -1)))) ||
      differs(y, exact(Math.min(1, given + halfStep(given, 1))))
    );
  };
  for (let i = 1; i < EVEN; i++) if (apart(i / EVEN)) return true;
  const flat = flattest(x1, x2);
  if (apart(flat)) return true;
  for (let k = 1; k <= NEAR; k++) {
    const d = 2 ** -k;
    if (apart(Math.max(0, flat - d)) || apart(Math.min(1, flat + d))) return true;
  }
  return false;
}

/**
 * Whether the segment from point `i`, whose ends pack to one input, gives other outputs than its line
 * from `from` to `to`. The kernel gives the first output packed there below that input, and the
 * last at it and above.
 */
function mergedStrays(points: readonly number[], i: number, from: number, to: number): boolean {
  const [a, ya, b, yb] = points.slice(i, i + 4) as [number, number, number, number];
  const at = Math.fround(a);
  let first = i;
  let last = i + 2;
  while (first > 0 && Math.fround(points[first - 2] as number) === at) first -= 2;
  while (last + 2 < points.length && Math.fround(points[last + 2] as number) === at) last += 2;
  const below = Math.fround(points[first + 1] as number);
  const above = Math.fround(points[last + 1] as number);
  return [from, a, b, to].some((u) =>
    differs(Math.fround(u) < at ? below : above, ya + (yb - ya) * ((u - a) / (b - a))),
  );
}

/** Compare at the ends and where the exact value crosses zero, since tolerance shrinks there. */
export function lineStrays(
  a: number,
  ya: number,
  b: number,
  yb: number,
  from: number,
  to: number,
  roundedInput = false,
  extrapolate = false,
): boolean {
  const pa = Math.fround(a);
  const pb = Math.fround(b);
  const pya = Math.fround(ya);
  const pyb = Math.fround(yb);
  if (pa === pb) return false;
  const exact = (u: number) => ya + (yb - ya) * ((u - a) / (b - a));
  const packed = (u: number) => pya + (pyb - pya) * ((u - pa) / (pb - pa));
  const crossing = a - (ya * (b - a)) / (yb - ya);
  const checkCrossing = crossing > from && crossing < to;
  if (!roundedInput) {
    return (
      differs(packed(from), exact(from)) ||
      differs(packed(to), exact(to)) ||
      (checkCrossing && differs(packed(crossing), 0))
    );
  }
  const neighbor = (q: number, way: -1 | 1) =>
    Math.fround(q + way * 2 * halfStep(Math.abs(q), q < 0 ? (way === 1 ? -1 : 1) : way));
  const first = Math.fround(from);
  const last = Math.fround(to);
  const bins = [first, neighbor(first, 1), last, neighbor(last, -1)];
  if (checkCrossing) {
    const q = Math.fround(crossing);
    bins.push(neighbor(q, -1), q, neighbor(q, 1));
  }
  for (const sample of bins) {
    const at = extrapolate ? sample : Math.min(pb, Math.max(pa, sample));
    const low = Math.max(from, sample - halfStep(Math.abs(sample), sample < 0 ? 1 : -1));
    const high = Math.min(to, sample + halfStep(Math.abs(sample), sample < 0 ? -1 : 1));
    if (low <= high && (differs(packed(at), exact(low)) || differs(packed(at), exact(high))))
      return true;
  }
  return false;
}

/**
 * Whether a `linear` easing's `points`, input then output, give a segment another line in f32. Two
 * lines are furthest apart at an end, and the first and last segments run on to 0 and 1. A doubled
 * input is a jump, which stays one, so it is no segment. One whose ends round together is held to
 * what the kernel gives there, so a plateau stays and a steep ramp made a jump does not.
 */
function pointsStray(points: readonly number[]): boolean {
  const last = points.length - 4;
  for (let i = 0; i <= last; i += 2) {
    const [a, ya, b, yb] = points.slice(i, i + 4) as [number, number, number, number];
    if (a === b) continue;
    const pa = Math.fround(a);
    const pb = Math.fround(b);
    const from = i === 0 ? Math.min(a, 0) : a;
    const to = i === last ? Math.max(b, 1) : b;
    if (pa === pb) {
      if (mergedStrays(points, i, from, to)) return true;
      continue;
    }
    if (lineStrays(a, ya, b, yb, from, to, true, true)) return true;
  }
  return false;
}

const measured = new WeakMap<Curve, boolean>();

/**
 * Whether `c`, packed as `data`, is another curve once its numbers round to f32: past the twin
 * check's tolerances from `c` somewhere along it. Only a bezier or a `linear` easing with points
 * can be. Measured once per curve.
 */
export function straysInF32(c: Curve, data: readonly number[]): boolean {
  let strays = measured.get(c);
  if (strays === undefined) {
    strays =
      data[0] === CURVES.bezier
        ? bezierStrays(c, data.slice(1, 5) as [number, number, number, number])
        : data[0] === CURVES.points && pointsStray(data.slice(CURVE_WIDTH));
    measured.set(c, strays);
  }
  return strays;
}
