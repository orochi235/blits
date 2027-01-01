import { shortWay } from '../values/geometry/turns.js';
import { CURVE_WIDTH, CURVES } from '../values/motion/easing/easing.js';
import { pointPieces } from './point-pieces.js';
import { differs } from './twins.js';

const f32 = Math.fround;

// Keep enough room for the fold's division and addition before it takes the short way.
const belowCut = (half: number) => f32(half - Math.max(half * 2 ** -22, 2 ** -149));

/** Keeps a stop rounded to the same side of the half-turn cut as the authored angle. */
export function angleStop(value: number, turn: number): number {
  const wrapped = shortWay(value, turn);
  const half = Math.fround(turn) / 2;
  const rounded = Math.fround(wrapped);
  return rounded >= half ? belowCut(half) : Math.max(-half, rounded);
}

/** `blits_short_way` in `channels.ts`, in f32 as the kernel runs it. */
export function shortWay32(d: number, turn: number): number {
  let s = f32(d - f32(turn * Math.floor(f32(f32(d / turn) + 0.5))));
  if (s >= turn / 2) s = f32(s - turn);
  if (s < -turn / 2) s = f32(s + turn);
  return s;
}

/** Final contribution wrap, including values whose f32 rounding interval contains the cut. */
export function foldAngle32(d: number, turn: number): number {
  const high = f32(turn);
  const low = f32(turn - high);
  const whole = Math.floor(f32(f32(d / high) + 0.5));
  const local = f32(f32(d - whole * high) - f32(whole * low));
  const side = local >= 0 ? 0.5 : -0.5;
  const odd = f32(whole + side);
  const edge = f32(f32(d - odd * high) - f32(odd * low));
  const band = f32(2 ** (Math.floor(Math.log2(Math.abs(d))) - 24));
  if (Math.abs(edge) <= band) return -high / 2;
  if (side > 0 && edge > 0) return f32(local - high);
  if (side < 0 && edge < 0) return f32(local + high);
  return local;
}

/** A short arc's ends relative to the nearest half-turn cut, before either angle is packed. */
export function keyArc(from: number, to: number, turn: number): readonly [number, number] {
  const travel = shortWay(to - from, turn);
  const offset = cutOffset(from, travel, turn);
  return [offset, offset + travel];
}

/** A run’s release offset from a cut near its midpoint, keeping its whole turns. */
export function cutOffset(from: number, travel: number, turn: number): number {
  const start = shortWay(from, turn);
  const middle = start + travel * 0.5;
  return start - turn / 2 - Math.round(middle / turn - 0.5) * turn;
}

/** The WGSL reconstruction keeps negative offsets strictly below the positive half turn. */
function keyAngle32(offset: number, turn: number): number {
  const half = turn / 2;
  const local = Math.abs(offset) >= turn ? f32(offset % turn) : offset;
  return local < 0 ? Math.min(belowCut(half), f32(half + local)) : f32(local - half);
}

/** Checks held levels at packing time. A short arc has at most one cut in either precision. */
export function heldAngleStrays(
  from: number,
  to: number,
  turn: number,
  arc: readonly [number, number],
  curve: readonly number[],
): boolean {
  const kind = curve[0];
  if (kind !== CURVES.steps && kind !== CURVES.points) return false;
  const [a, b] = arc.map(f32) as [number, number];
  const packedTurn = f32(turn);
  const travel = shortWay(to - from, turn);
  const apart = (u: number) => {
    const q = f32(u);
    const cpu = shortWay(u === 1 ? to : from + travel * u, turn);
    const gpu =
      q === 1 ? angleStop(to, turn) : keyAngle32(f32(f32(a * f32(1 - q)) + f32(b * q)), packedTurn);
    return differs(foldAngle32(gpu, turn), cpu);
  };
  if (kind === CURVES.points) {
    for (const { ya, yb } of pointPieces(curve.slice(CURVE_WIDTH), 0, 1))
      if (ya === yb && apart(ya)) return true;
    return false;
  }
  const n = curve[1] as number;
  const add = curve[2] as number;
  const jumps = n + (curve[3] as number);
  const first = add;
  const last = Math.min(jumps, n - 1 + add);
  const wrapped = shortWay(from, turn);
  const exactCut = travel === 0 ? 0 : ((Math.sign(travel) * turn) / 2 - wrapped) / travel;
  const roundedCut = a === b ? 0 : -a / (b - a);
  for (const near of [first, last, exactCut * jumps, roundedCut * jumps]) {
    const k = Math.floor(Math.min(last, Math.max(first, near)));
    for (let level = Math.max(first, k - 1); level <= Math.min(last, k + 2); level++) {
      if (apart(level / jumps)) return true;
    }
  }
  return false;
}
