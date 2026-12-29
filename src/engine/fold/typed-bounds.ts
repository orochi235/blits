import type { Channel } from '../../types.js';
import { copy, typedArrayKind } from '../mix/debug/clone.js';
import { owned } from './blank.js';
import type { Indexed } from './rest-equality.js';

const bits32 = new Uint32Array(1);
const float32 = new Float32Array(bits32.buffer);
const Float16 = (globalThis as { Float16Array?: new (buffer: ArrayBuffer) => Indexed })
  .Float16Array;
const bits16 = Float16 && new Uint16Array(1);
const float16 = Float16 && bits16 && new Float16(bits16.buffer);

function inward(
  limit: number,
  up: boolean,
  values: Indexed,
  bits: Uint16Array | Uint32Array,
): number {
  values[0] = limit;
  const rounded = values[0] as number;
  if (up ? rounded >= limit : rounded <= limit) return rounded;
  // IEEE encodings are ordered by magnitude, with a different sign bit on either side of zero.
  if (rounded === 0) {
    values[0] = up ? 0 : -0;
    bits[0] = (bits[0] as number) + 1;
  } else bits[0] = (bits[0] as number) + (rounded > 0 === up ? 1 : -1);
  return values[0] as number;
}

function fitting(kind: string | undefined, limit: number, up: boolean): number {
  if (kind === 'Float32Array') return inward(limit, up, float32, bits32);
  if (float16 && bits16 && kind === 'Float16Array') return inward(limit, up, float16, bits16);
  return up ? Math.ceil(limit) : Math.floor(limit);
}

function noFit(kind: string | undefined): never {
  throw new RangeError(
    `blits: channel bounds contain no ${kind === undefined ? 'bigint' : 'value this typed array can store'}`,
  );
}

/** The least and greatest bigint a typed array stores; an array of any other kind stores them all. */
const stored64: Record<string, readonly [bigint, bigint] | undefined> = {
  BigInt64Array: [-(1n << 63n), (1n << 63n) - 1n],
  BigUint64Array: [0n, (1n << 64n) - 1n],
};

/** The bigint a value below the bounds (`up`), or above them, is held to: the nearest inside them. */
function bigEnd(lo: number, hi: number, up: boolean, kind?: string): bigint {
  const limit = up ? lo : hi;
  // The value is past this end, so an infinite one has every bigint on the same side of it.
  if (!Number.isFinite(limit)) noFit(kind);
  const end = BigInt(up ? Math.ceil(lo) : Math.floor(hi));
  const range = kind === undefined ? undefined : stored64[kind];
  if (up ? end > hi || (range && end > range[1]) : end < lo || (range && end < range[0]))
    noFit(kind);
  return end;
}

/** A bigint held to its channel's bounds. */
export function clampBigInt(v: bigint, lo: number, hi: number): bigint {
  return v < lo ? bigEnd(lo, hi, true) : v > hi ? bigEnd(lo, hi, false) : v;
}

/**
 * Clamps to the closest storable endpoint on the inside of the channel's bounds, in place: a frozen
 * array with a value to clamp is left as it is and a clamped copy given back.
 */
export function clampIndexed(
  channel: Channel<unknown>,
  given: Indexed,
  bounds: readonly [number, number],
): unknown {
  const [lo, hi] = bounds;
  let value = given;
  const kind = ArrayBuffer.isView(value) ? typedArrayKind(value) : undefined;
  const exact = kind === undefined || kind === 'Float64Array';
  let min: number | undefined;
  let max: number | undefined;
  let bigMin: bigint | undefined;
  let bigMax: bigint | undefined;
  for (let i = 0; i < value.length; i++) {
    const x = value[i];
    if ((typeof x !== 'number' && typeof x !== 'bigint') || !(x < lo || x > hi)) continue;
    if (channel.clamp !== undefined) return channel.clamp(given, bounds);
    if (value === given && Object.isFrozen(given)) value = copy(given) as Indexed;
    if (typeof x === 'bigint') {
      if (x < lo) bigMin ??= bigEnd(lo, hi, true, kind);
      else bigMax ??= bigEnd(lo, hi, false, kind);
      value[i] = x < lo ? bigMin : bigMax;
      continue;
    }
    if (x < lo) {
      min ??= exact ? lo : fitting(kind, lo, true);
      value[i] = min;
    } else {
      max ??= exact ? hi : fitting(kind, hi, false);
      value[i] = max;
    }
    const stored = value[i] as number;
    if (stored < lo || stored > hi) noFit(kind);
  }
  return value === given ? given : owned(channel, value);
}
