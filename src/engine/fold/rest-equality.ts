import { shortWay } from '../../values/geometry/turns.js';
import { same } from '../history/host-equal.js';
import { dataViewBytes, hasArrayFields, typedArrayKind } from '../mix/debug/clone.js';

/** An array of numbers a fold can read and write by index: a plain array or a typed one. */
export type Indexed = ArrayLike<unknown> & { [i: number]: unknown };

export function indexed(v: unknown): v is Indexed {
  return Array.isArray(v) || (ArrayBuffer.isView(v) && typedArrayKind(v) !== undefined);
}

function plain(value: object): boolean {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

type Seen = Map<object, Set<object>>;
const enumerable = Object.prototype.propertyIsEnumerable;
const tag = Object.prototype.toString;
const bufferLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength')?.get;
const sharedLength =
  typeof SharedArrayBuffer === 'undefined'
    ? undefined
    : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength')?.get;

/** Rest values can be copied, so compare their fields and stop at object pairs already visited. */
export function near(a: unknown, b: unknown, seen?: Seen): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const pairs = seen ?? new Map<object, Set<object>>();
  if (visited(pairs, a, b)) return true;
  if (indexed(a) && indexed(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!near(a[i], b[i], pairs)) return false;
    const aNamed = Array.isArray(a) && hasArrayFields(a);
    const bNamed = Array.isArray(b) && hasArrayFields(b);
    return !(aNamed || bNamed) || fieldsNear(a, b, pairs);
  }
  if (plain(a) || plain(b)) return plain(a) && plain(b) && fieldsNear(a, b, pairs);
  return nativeNear(a, b, pairs);
}

function fieldsNear(a: object, b: object, pairs: Seen): boolean {
  const keys = Reflect.ownKeys(a).filter((key) => enumerable.call(a, key));
  const count = Reflect.ownKeys(b).filter((key) => enumerable.call(b, key)).length;
  if (keys.length !== count) return false;
  const x = a as Record<PropertyKey, unknown>;
  const y = b as Record<PropertyKey, unknown>;
  return keys.every((key) => enumerable.call(b, key) && near(x[key], y[key], pairs));
}

function nativeNear(a: object, b: object, pairs: Seen): boolean {
  const kind = tag.call(a);
  if (kind !== tag.call(b)) return false;
  try {
    switch (kind) {
      case '[object Date]':
        return Object.is(Date.prototype.getTime.call(a), Date.prototype.getTime.call(b));
      case '[object RegExp]':
      case '[object Error]':
      case '[object Number]':
      case '[object String]':
      case '[object Boolean]':
      case '[object BigInt]':
        return same(a, b);
      case '[object Map]':
        return inOrder(Map.prototype.entries.call(a), Map.prototype.entries.call(b), pairs);
      case '[object Set]':
        return inOrder(Set.prototype.values.call(a), Set.prototype.values.call(b), pairs);
      case '[object DataView]':
        return sameBytes(dataViewBytes(a), dataViewBytes(b));
      case '[object ArrayBuffer]':
      case '[object SharedArrayBuffer]': {
        const byteLength = kind === '[object ArrayBuffer]' ? bufferLength : sharedLength;
        if (byteLength === undefined || byteLength.call(a) !== byteLength.call(b)) return false;
        return sameBytes(
          new Uint8Array(a as ArrayBufferLike),
          new Uint8Array(b as ArrayBufferLike),
        );
      }
      default:
        return false;
    }
  } catch {
    // A spoofed tag or detached view has no native contents to compare.
    return false;
  }
}

function inOrder(a: Iterator<unknown>, b: Iterator<unknown>, pairs: Seen): boolean {
  // Copying keeps collection order, which the channel can observe when it iterates.
  for (let x = a.next(), y = b.next(); ; x = a.next(), y = b.next()) {
    if (x.done || y.done) return x.done === y.done;
    if (!near(x.value, y.value, pairs)) return false;
  }
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function visited(pairs: Seen, a: object, b: object): boolean {
  const others = pairs.get(a);
  if (others === undefined) pairs.set(a, new Set([b]));
  else if (others.has(b)) return true;
  else others.add(b);
  return false;
}

/** Whether a number is its channel's rest number: within 1e-9, or for an angle, of whole turns from it. */
export function nearRest(v: number, rest: number, turn: number): boolean {
  if (v === rest) return true;
  const d = v - rest;
  return Math.abs(turn > 0 ? shortWay(d, turn) : d) < 1e-9;
}

/** Whether `axes` numbers of `values` from `base` are each within 1e-9 of `rest`'s times `sign`. */
export function axesRest(
  values: ArrayLike<number>,
  base: number,
  rest: ArrayLike<number>,
  axes: number,
  sign: 1 | -1,
  offset = 0,
): boolean {
  for (let a = 0; a < axes; a++)
    if (!nearRest(values[base + a] as number, sign * (rest[offset + a] as number), 0)) return false;
  return true;
}
