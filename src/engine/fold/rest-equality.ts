import { typedArrayKind } from '../mix/debug/clone.js';

/** An array of numbers a fold can read and write by index: a plain array or a typed one. */
export type Indexed = ArrayLike<unknown> & { [i: number]: unknown };

export function indexed(v: unknown): v is Indexed {
  return Array.isArray(v) || (ArrayBuffer.isView(v) && typedArrayKind(v) !== undefined);
}

const plain = (value: object): value is Record<PropertyKey, unknown> => {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

type Seen = Map<object, Set<object>>;
const enumerable = Object.prototype.propertyIsEnumerable;

/** Rest values can be copied, so compare their fields and stop at object pairs already visited. */
export function near(a: unknown, b: unknown, seen?: Seen): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (indexed(a) && indexed(b)) {
    if (a.length !== b.length) return false;
    const pairs = seen ?? new Map();
    if (visited(pairs, a, b)) return true;
    for (let i = 0; i < a.length; i++) if (!near(a[i], b[i], pairs)) return false;
    return true;
  }
  if (a instanceof Date || b instanceof Date) {
    try {
      return Object.is(Date.prototype.getTime.call(a), Date.prototype.getTime.call(b));
    } catch {
      return false;
    }
  }
  if (!plain(a) || !plain(b)) return false;
  const keys = Reflect.ownKeys(a).filter((key) => enumerable.call(a, key));
  const count = Reflect.ownKeys(b).filter((key) => enumerable.call(b, key)).length;
  if (keys.length !== count) return false;
  const pairs = seen ?? new Map();
  if (visited(pairs, a, b)) return true;
  return keys.every((key) => enumerable.call(b, key) && near(a[key], b[key], pairs));
}

function visited(pairs: Seen, a: object, b: object): boolean {
  const others = pairs.get(a);
  if (others === undefined) pairs.set(a, new Set([b]));
  else if (others.has(b)) return true;
  else others.add(b);
  return false;
}
