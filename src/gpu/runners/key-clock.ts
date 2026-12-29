import { shortWay } from '../../values/geometry/turns.js';
import { CURVE_WIDTH, CURVES } from '../../values/motion/easing/easing.js';
import { pointPieces } from '../point-pieces.js';
import { curveClockStrays } from '../strays.js';

/** A track's stop in the voice clock, before the kernel rounds its phase. */
export function phaseOf(at: number, delay: number, duration: number): number {
  if (delay === 0 || duration === 0 || delay >= duration || at === 1) return at;
  return (delay + at * (duration - delay)) / duration;
}

const LINE = { why: 'a keys segment rounds to a different line in f32' };
const JUMPS = { why: 'its easing jumps cannot be distinguished in the GPU voice clock' };

/** Converts the segment's easing data to the voice clock and checks its continuous lines there. */
export function keyClock(
  curve: readonly number[],
  a: number,
  b: number,
  from: ArrayLike<number>,
  to: ArrayLike<number>,
  turn: number | undefined,
): readonly number[] | { why: string } {
  if (a === b) return curve;
  const kind = curve[0];
  const at = (u: number) => a + (b - a) * u;
  if (kind === CURVES.steps) {
    const n = curve[1] as number;
    const pa = Math.fround(a);
    const pb = Math.fround(b);
    // The GPU corrects its approximate step index by one in either direction.
    const error = Math.max(
      Math.abs(a - pa),
      Math.abs(b - pb),
      Math.max(Math.abs(pa), Math.abs(pb)) * 2 ** -24,
    );
    if (((2 * error) / (pb - pa) + 2 ** -22) * n >= 1) return JUMPS;
    const packed = [...curve];
    let prior = pa;
    for (let k = 1; k < n; k++) {
      const edge = Math.fround(at(k / n));
      if (edge <= prior || edge >= pb) return JUMPS;
      packed.push(edge);
      prior = edge;
    }
    return packed;
  }

  const points = kind === CURVES.points ? curve.slice(CURVE_WIDTH) : undefined;
  if (points !== undefined) {
    const authored = points.slice();
    for (let i = 0; i < points.length; i += 2) {
      const mapped = at(points[i] as number);
      if (!Number.isFinite(Math.fround(mapped))) return LINE;
      points[i] = mapped;
    }
    for (const { i, a: lo, b: hi } of pointPieces(points, a, b)) {
      const left = authored[i];
      const right = authored[i + 2];
      if (
        left !== right &&
        Math.fround(lo) === Math.fround(hi) &&
        ((i > 0 && authored[i - 2] === left) || authored[i + 4] === right)
      )
        return JUMPS;
    }
  }
  for (let i = 0; i < from.length; i++) {
    const value = from[i] as number;
    const x = turn === undefined ? value : shortWay(value, turn);
    const delta = (to[i] as number) - value;
    const travel = turn === undefined ? delta : shortWay(delta, turn);
    if (curveClockStrays(curve, points, a, b, (u) => x + travel * u)) return LINE;
  }
  return points === undefined ? curve : [...curve.slice(0, CURVE_WIDTH), ...points];
}
