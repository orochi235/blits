import { shortWay } from '../values/geometry/turns.js';
import { CURVE_WIDTH, CURVES } from '../values/motion/easing/easing.js';
import { differs } from './twins.js';

const f32 = Math.fround;

/** Keeps a stop rounded to the same side of the half-turn cut as the authored angle. */
export function angleStop(value: number, turn: number): number {
  const wrapped = shortWay(value, turn);
  const half = Math.fround(turn) / 2;
  const rounded = Math.fround(wrapped);
  return rounded >= half ? Math.fround(half - Math.max(half * 2 ** -24, 2 ** -149)) : rounded;
}

/** `blits_short_way` in `channels.ts`, in f32 as the kernel runs it. */
export function shortWay32(d: number, turn: number): number {
  let s = f32(d - f32(turn * Math.floor(f32(f32(d / turn) + 0.5))));
  if (s >= turn / 2) s = f32(s - turn);
  if (s < -turn / 2) s = f32(s + turn);
  return s;
}

/** Checks held levels at packing time. A short arc has at most one cut in either precision. */
export function heldAngleStrays(
  from: number,
  to: number,
  turn: number,
  endpoint: number,
  curve: readonly number[],
): boolean {
  const kind = curve[0];
  if (kind !== CURVES.steps && kind !== CURVES.points) return false;
  const a = angleStop(from, turn);
  const b = f32(endpoint);
  const packedTurn = f32(turn);
  const travel = shortWay(to - from, turn);
  const apart = (u: number) => {
    const q = f32(u);
    const cpu = shortWay(u === 1 ? to : from + travel * u, turn);
    const gpu = q === 1 ? angleStop(to, turn) : f32(f32(a * f32(1 - q)) + f32(b * q));
    return differs(shortWay32(gpu, packedTurn), cpu);
  };
  if (kind === CURVES.points) {
    for (let i = CURVE_WIDTH; i + 3 < curve.length; i += 2) {
      const u = curve[i + 1] as number;
      if (curve[i] !== curve[i + 2] && u === curve[i + 3] && apart(u)) return true;
    }
    return false;
  }
  const n = curve[1] as number;
  const add = curve[2] as number;
  const jumps = n + (curve[3] as number);
  const first = add;
  const last = Math.min(jumps, n - 1 + add);
  const wrapped = shortWay(from, turn);
  const exactCut = travel === 0 ? 0 : ((Math.sign(travel) * turn) / 2 - wrapped) / travel;
  const roundedCut = a === b ? 0 : ((Math.sign(b - a) * packedTurn) / 2 - a) / (b - a);
  for (const near of [first, last, exactCut * jumps, roundedCut * jumps]) {
    const k = Math.floor(Math.min(last, Math.max(first, near)));
    for (let level = Math.max(first, k - 1); level <= Math.min(last, k + 2); level++) {
      if (apart(level / jumps)) return true;
    }
  }
  return false;
}
