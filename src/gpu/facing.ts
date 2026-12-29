import type { Patch } from '../types.js';
import { GRAY, lchPair } from '../values/color/lch.js';
import { meanTurn, shortWay } from '../values/geometry/turns.js';
import { builtOf } from '../values/motion/patch.js';
import { widthOf } from './runners/keys.js';
import { hueStop, stopOf } from './runners/keys-pack.js';
import { angleStop, shortWay32 } from './turns.js';
import { differs, RELATIVE } from './twins.js';
import type { ChannelCode } from './wgsl/channels.js';

/** Weights a pair may stand at: the kernel's rule turns only on which is the larger, or neither. */
const WEIGHTS = [
  [1, 1],
  [1, 2],
  [2, 1],
] as const;

const f32 = Math.fround;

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

/** Whether two angles are exactly half a turn apart once packed, where the kernel goes by weight order. */
function anglesTie(a: number, b: number, turn: number): boolean {
  const packed = f32(turn);
  const x = shortWay32(f32(angleStop(a, turn)), packed);
  const y = shortWay32(f32(angleStop(b, turn)), packed);
  return Math.abs(shortWay32(f32(y - x), packed)) === packed / 2;
}

/** Room for the kernel's own products of weights to round apart, relative to the weights. */
const PRODUCTS = 2 ** -21;

/**
 * Whether f32 orders two role members' weights otherwise than `meanTurn` does, which takes two within
 * 1e-9 of their sum as equal: what decides the way round between opposite angles. `multiplied` where
 * the kernel works either weight out, and not only packs it.
 */
export function misordered(a: number, b: number, multiplied: boolean): boolean {
  if (multiplied) return Math.abs(a - b) <= PRODUCTS * (a + b);
  const exact = Math.abs(a - b) < 1e-9 * (a + b) ? 0 : Math.sign(a - b);
  return Math.sign(f32(a) - f32(b)) !== exact;
}

const pair = new Float64Array(8);

/** A held stop can change hue if coverage or the kernel's gray decision changes on packing. */
function grayParts(
  stop: ArrayLike<number>,
  color: ArrayLike<number>,
  chroma: number,
  code: ChannelCode,
): boolean {
  const packed = hueStop(Array.from(stop, f32), code);
  const coverage = f32(packed[3] ?? 0);
  const owns = (color[3] ?? 0) > 0;
  if (owns !== coverage > 0) return true;
  if (!owns) return false;
  const scale = f32(1 / coverage);
  const a = f32(f32(packed[1] ?? 0) * scale);
  const b = f32(f32(packed[2] ?? 0) * scale);
  const c = f32(Math.sqrt(f32(f32(a * a) + f32(b * b))));
  // Folded free colors also go through the shader's linear RGB to OKLab conversion.
  const margin = (stop[3] ?? 0) < 0 && code.keyHue === 'free' ? 2e-6 : GRAY * PRODUCTS;
  return chroma < GRAY !== c < f32(GRAY) || Math.abs(c - GRAY) <= margin;
}

/**
 * Whether two held colors can travel another hue arc in f32, at the gray cutoff or opposite hue.
 */
function huesPart(x: ArrayLike<number>, y: ArrayLike<number>, code: ChannelCode): boolean {
  const a = hueStop(x, code);
  const b = hueStop(y, code);
  lchPair(a, 0, b, 0, pair);
  const turn = Math.abs((pair[6] as number) - (pair[2] as number));
  return (
    Math.PI - turn <= RELATIVE * Math.PI ||
    grayParts(x, a, pair[1] as number, code) ||
    grayParts(y, b, pair[5] as number, code)
  );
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

/** How two patches' held values face each other: `apart` turns the other way in f32, `tied` by weight. */
export type Facing = 'apart' | 'tied' | null;

const pairs = new WeakMap<object, WeakMap<object, Map<string, Facing>>>();

function facingOf(
  xs: readonly ArrayLike<number>[],
  ys: readonly ArrayLike<number>[],
  code: ChannelCode,
): Facing {
  const turn = code.keyTurn;
  if (turn === undefined)
    return xs.some((x) => ys.some((y) => huesPart(x, y, code))) ? 'apart' : null;
  const any = (meets: (a: number, b: number, turn: number) => boolean) =>
    xs.some((x) => ys.some((y) => Array.from(x).some((a, i) => meets(a, y[i] as number, turn))));
  return any(anglesPart) ? 'apart' : any(anglesTie) ? 'tied' : null;
}

/**
 * How two `keys` patches in one role, `a` before `b`, hold `name` at values facing each other across
 * the wheel where f32 rounding can pick another way round than the CPU's f64. Worked out once per
 * pair of patches. A value still moving, or one a shader or a motion makes, is not asked about.
 */
export function facing(a: object, b: object, name: string, code: ChannelCode): Facing {
  if (code.keyTurn === undefined && code.keyHue === undefined) return null;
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
  const key = `${code.keyTurn ?? code.keyHue}:${name}`;
  let found = by.get(key);
  if (found === undefined) {
    const ys = stopsOf(b, name, code);
    found = ys.length > 0 ? facingOf(stopsOf(a, name, code), ys, code) : null;
    by.set(key, found);
  }
  return found;
}
