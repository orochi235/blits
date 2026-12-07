// Every runtime blits targets has it; the package's lib setting names no environment.
declare function structuredClone<T>(value: T): T;

/** `v` through `structuredClone`, as a history store keeps what `pack` gives. */
export const roundTrip = <T>(v: T): T => structuredClone(v);

type Keyed = Record<PropertyKey, unknown>;

/**
 * A copy of `v` to compare against later, made before anything can change it: dates, maps, sets
 * and typed arrays copied with their contents, other objects with their prototype and own keys,
 * shared and cyclic parts kept so, and functions as they are.
 */
export function snapshot<T>(v: T): T {
  const made = new Map<object, unknown>();
  const copy = (x: unknown): unknown => {
    if (typeof x !== 'object' || x === null) return x;
    if (made.has(x)) return made.get(x);
    if (x instanceof Date) return keep(x, new Date(x.getTime()));
    if (x instanceof ArrayBuffer) return keep(x, x.slice(0));
    if (ArrayBuffer.isView(x))
      return keep(
        x,
        x instanceof DataView
          ? new DataView(x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength))
          : (x as unknown as { slice(): unknown }).slice(),
      );
    if (x instanceof Map) {
      const out = keep(x, new Map());
      for (const [k, e] of x) out.set(copy(k), copy(e));
      return out;
    }
    if (x instanceof Set) {
      const out = keep(x, new Set());
      for (const e of x) out.add(copy(e));
      return out;
    }
    const out = keep(
      x,
      (Array.isArray(x) ? new Array(x.length) : Object.create(Object.getPrototypeOf(x))) as Keyed,
    );
    for (const k of Object.keys(x)) out[k] = copy((x as Keyed)[k]);
    return out;
  };
  const keep = <C>(x: object, c: C): C => {
    made.set(x, c);
    return c;
  };
  return copy(v) as T;
}

/**
 * Whether `a` and `b` hold the same data: NaN equals NaN, dates, maps, sets and typed arrays
 * compare by contents in order, other objects by prototype and own keys, and a cycle ends the walk.
 */
export function equal(a: unknown, b: unknown): boolean {
  const met = new Map<object, Set<object>>();
  const eq = (x: unknown, y: unknown): boolean => {
    if (x === y || (Number.isNaN(x) && Number.isNaN(y))) return true;
    if (typeof x !== 'object' || typeof y !== 'object' || x === null || y === null) return false;
    const pairs = met.get(x) ?? new Set<object>();
    if (pairs.has(y)) return true;
    met.set(x, pairs.add(y));
    if (Object.getPrototypeOf(x) !== Object.getPrototypeOf(y)) return false;
    if (x instanceof Date) return eq(x.getTime(), (y as Date).getTime());
    if (x instanceof ArrayBuffer)
      return sameBytes(new Uint8Array(x), new Uint8Array(y as ArrayBuffer));
    if (ArrayBuffer.isView(x)) return sameBytes(bytesOf(x), bytesOf(y as ArrayBufferView));
    if (x instanceof Map || x instanceof Set) {
      const ys = y as Map<unknown, unknown> | Set<unknown>;
      if (x.size !== ys.size) return false;
      const yi = ys.entries();
      for (const [xk, xv] of x.entries()) {
        const [yk, yv] = yi.next().value as [unknown, unknown];
        if (!eq(xk, yk) || !eq(xv, yv)) return false;
      }
      return true;
    }
    const kx = Object.keys(x);
    if (kx.length !== Object.keys(y).length) return false;
    for (const k of kx)
      if (!Object.hasOwn(y, k) || !eq((x as Keyed)[k], (y as Keyed)[k])) return false;
    return true;
  };
  return eq(a, b);
}

const bytesOf = (v: ArrayBufferView) => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/**
 * Where a copy still holds an object of its source rather than its own, as a path from `name`;
 * undefined when it holds none. A frozen object can be shared, as nothing can change it.
 */
export function sharedIn(copy: unknown, source: unknown, name: string): string | undefined {
  const met = new Set<object>();
  const walk = (x: unknown, y: unknown, at: string): string | undefined => {
    if (typeof x !== 'object' || typeof y !== 'object' || x === null || y === null)
      return undefined;
    if (x === y) return Object.isFrozen(x) ? undefined : at;
    if (met.has(x)) return undefined;
    met.add(x);
    if ((x instanceof Map || x instanceof Set) && (y instanceof Map || y instanceof Set)) {
      const yi = y.values();
      let i = 0;
      for (const v of x.values()) {
        const found = walk(v, yi.next().value, `${at} entry ${i++}`);
        if (found !== undefined) return found;
      }
      return undefined;
    }
    for (const k of Object.keys(x)) {
      if (!Object.hasOwn(y, k)) continue;
      const found = walk(
        (x as Keyed)[k],
        (y as Keyed)[k],
        Array.isArray(x) ? `${at}[${k}]` : `${at}.${k}`,
      );
      if (found !== undefined) return found;
    }
    return undefined;
  };
  return walk(copy, source, name);
}
