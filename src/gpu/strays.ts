import { type Curve, curve } from '../values/motion/easing/easing.js';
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

function measure(exact: Curve, points: readonly [number, number, number, number]): boolean {
  const rounded = points.map(Math.fround) as [number, number, number, number];
  if (rounded.every((p, i) => p === points[i])) return false;
  if (!rounded.every(Number.isFinite)) return true;
  const packed = curve({ bezier: rounded });
  const [x1, , x2] = points;
  const apart = (t: number) => {
    const u = ((1 + 3 * x1 - 3 * x2) * t + 3 * (x2 - 2 * x1)) * t * t + 3 * x1 * t;
    return differs(packed(u), exact(u));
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

const measured = new WeakMap<Curve, boolean>();

/**
 * Whether the bezier `c`, packed as `data`, is another curve once its control points round to f32:
 * past the twin check's tolerances from `c` somewhere along it. Measured once per curve.
 */
export function straysInF32(c: Curve, data: readonly number[]): boolean {
  let strays = measured.get(c);
  if (strays === undefined) {
    strays = measure(c, data.slice(1, 5) as [number, number, number, number]);
    measured.set(c, strays);
  }
  return strays;
}
