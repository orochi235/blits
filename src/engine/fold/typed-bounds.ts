import { copy, typedArrayKind } from '../mix/debug/clone.js';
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

function noFit(): never {
  throw new RangeError('blits: channel bounds contain no value this typed array can store');
}

function clampBigInt(value: Indexed, lo: number, hi: number, unsigned: boolean): void {
  const first = unsigned ? 0n : -(1n << 63n);
  const last = unsigned ? (1n << 64n) - 1n : (1n << 63n) - 1n;
  const min = Number.isFinite(lo) ? BigInt(Math.ceil(lo)) : first;
  const max = Number.isFinite(hi) ? BigInt(Math.floor(hi)) : last;
  if (min > max || min > last || max < first) noFit();
  for (let i = 0; i < value.length; i++) {
    const x = value[i] as bigint;
    if (x < min) value[i] = min;
    else if (x > max) value[i] = max;
  }
}

/**
 * Clamps to the closest storable endpoint on the inside of the channel's bounds, in place: a frozen
 * array with a value to clamp is left as it is and a clamped copy given back.
 */
export function clampIndexed(given: Indexed, lo: number, hi: number): Indexed {
  let value = given;
  const kind = ArrayBuffer.isView(value) ? typedArrayKind(value) : undefined;
  if (kind === 'BigInt64Array' || kind === 'BigUint64Array') {
    clampBigInt(value, lo, hi, kind === 'BigUint64Array');
    return value;
  }
  const exact = kind === undefined || kind === 'Float64Array';
  let min: number | undefined;
  let max: number | undefined;
  for (let i = 0; i < value.length; i++) {
    const x = value[i] as number;
    if (!(x < lo || x > hi)) continue;
    if (value === given && Object.isFrozen(given)) value = copy(given) as Indexed;
    if (x < lo) {
      min ??= exact ? lo : fitting(kind, lo, true);
      value[i] = min;
    } else {
      max ??= exact ? hi : fitting(kind, hi, false);
      value[i] = max;
    }
    const stored = value[i] as number;
    if (stored < lo || stored > hi) noFit();
  }
  return value;
}
