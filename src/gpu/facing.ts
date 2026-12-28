import type { Patch } from '../types.js';
import { lchPair } from '../values/color/lch.js';
import { meanTurn, shortWay } from '../values/geometry/turns.js';
import { builtOf } from '../values/motion/patch.js';
import { widthOf } from './runners/keys.js';
import { angleStop, hueStop, stopOf } from './runners/keys-pack.js';
import { differs, RELATIVE } from './twins.js';
import type { ChannelCode } from './wgsl/channels.js';

/** Weights a pair may stand at: the kernel's rule turns only on which is the larger, or neither. */
const WEIGHTS = [
  [1, 1],
  [1, 2],
  [2, 1],
] as const;

const f32 = Math.fround;

/** `blits_short_way` in `channels.ts`, in f32 as the kernel runs it. */
function shortWay32(d: number, turn: number): number {
  let s = f32(d - f32(turn * Math.floor(f32(f32(d / turn) + 0.5))));
  if (s >= turn / 2) s = f32(s - turn);
  if (s < -turn / 2) s = f32(s + turn);
  return s;
}

/** `blits_role_turn` in `channels.ts`, in f32 as the kernel runs it. */
function roleTurn32(x: number, y: number, wx: number, wy: number, turn: number): number {
  const x0 = shortWay32(x, turn);
  const y0 = shortWay32(y, turn);
  const delta = shortWay32(f32(y0 - x0), turn);
  const total = wx + wy;
  if (Math.abs(delta) === turn / 2) {
    if (wx === wy) return f32(f32(x0 + y0) * 0.5);
    if (wy > wx) return f32(y0 + f32(shortWay32(f32(x0 - y0), turn) * f32(wx / total)));
  }
  return f32(x0 + f32(delta * f32(wy / total)));
}

/** Whether two angles meet elsewhere in the kernel than on the CPU, once packed. */
function anglesPart(a: number, b: number, turn: number): boolean {
  const packed = f32(turn);
  return WEIGHTS.some((ws) => {
    const cpu = shortWay(meanTurn([a, b], ws, 0, 2, turn), turn);
    const gpu = roleTurn32(f32(angleStop(a, turn)), f32(angleStop(b, turn)), ws[0], ws[1], packed);
    return differs(shortWay32(gpu, packed), cpu);
  });
}

const pair = new Float64Array(8);

/**
 * Whether two colors' hues are so nearly opposite that the kernel may go round the other way: its
 * `atan2` is only good to a few f32 steps, which is more than packing the colors can turn them.
 */
function huesPart(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  lchPair(a, 0, b, 0, pair);
  const turn = Math.abs((pair[6] as number) - (pair[2] as number));
  return Math.PI - turn <= RELATIVE * Math.PI;
}

/** Each distinct value a `keys` patch holds `name` at, or none for a patch with no stops of it. */
function stopsOf(patch: object, name: string, code: ChannelCode): ArrayLike<number>[] {
  const p = patch as Patch<unknown, Record<string, unknown>, unknown>;
  if (p.form !== 'keys' || p.keys === undefined) return [];
  const track = builtOf(p).tracks.find((t) => t.channel === name && t.path === null);
  if (track === undefined) return [];
  const stops = new Map<string, ArrayLike<number>>();
  for (const { value } of track.all) {
    const stop = stopOf(value, code, widthOf(code));
    if (stop !== undefined) stops.set(Array.from(stop).join(), stop);
  }
  return [...stops.values()];
}

const pairs = new WeakMap<object, WeakMap<object, Map<string, boolean>>>();

/**
 * Whether two `keys` patches in one role, `a` before `b`, hold `name` at values facing each other
 * across the wheel where f32 rounding picks another way round than the CPU's f64. Worked out once
 * per pair of patches. A value still moving, or one a shader or a motion makes, is not asked about.
 */
export function facing(a: object, b: object, name: string, code: ChannelCode): boolean {
  const turn = code.keyTurn;
  if (turn === undefined && code.keyHue === undefined) return false;
  let of = pairs.get(a);
  if (of === undefined) {
    of = new WeakMap();
    pairs.set(a, of);
  }
  let by = of.get(b);
  if (by === undefined) {
    by = new Map();
    of.set(b, by);
  }
  // Two kits may give one name different rules.
  const key = `${turn ?? code.keyHue}:${name}`;
  let found = by.get(key);
  if (found === undefined) {
    const ys = stopsOf(b, name, code);
    found =
      ys.length > 0 &&
      stopsOf(a, name, code).some((x) =>
        ys.some((y) =>
          turn === undefined
            ? huesPart(hueStop(x, code), hueStop(y, code))
            : Array.from(x).some((from, i) => anglesPart(from, y[i] as number, turn)),
        ),
      );
    by.set(key, found);
  }
  return found;
}
