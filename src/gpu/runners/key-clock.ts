import { shortWay } from '../../values/geometry/turns.js';
import { CURVE_WIDTH, CURVES } from '../../values/motion/easing/easing.js';
import { lineStrays } from '../strays.js';
import { differs } from '../twins.js';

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

  const strays = (start: number, end: number, lo: number, hi: number) => {
    for (let i = 0; i < from.length; i++) {
      const value = from[i] as number;
      const x = turn === undefined ? value : shortWay(value, turn);
      const delta = (to[i] as number) - value;
      const travel = turn === undefined ? delta : shortWay(delta, turn);
      const low = x + travel * lo;
      const high = x + travel * hi;
      if (
        Math.fround(start) === Math.fround(end)
          ? differs(low, high) || differs(high, low)
          : lineStrays(start, low, end, high, start, end, true)
      )
        return true;
    }
    return false;
  };

  if (kind === CURVES.points) {
    const packed = [...curve];
    for (let i = CURVE_WIDTH; i < curve.length; i += 2) {
      const x = curve[i] as number;
      const mapped = at(x);
      if (!Number.isFinite(Math.fround(mapped))) return LINE;
      packed[i] = mapped;
      if (i === CURVE_WIDTH) continue;
      const old = curve[i - 2] as number;
      const start = packed[i - 2] as number;
      if (old !== x && Math.fround(start) === Math.fround(mapped)) {
        // A real jump on either side must remain distinct from its neighbor.
        if (curve[i - 4] === old || curve[i + 2] === x) return JUMPS;
      }
      if (old !== x && strays(start, mapped, curve[i - 1] as number, curve[i + 1] as number))
        return LINE;
    }
    return packed;
  }

  return strays(a, b, 0, 1) ? LINE : curve;
}
