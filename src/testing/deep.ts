// Every runtime blits targets has it; the package's lib setting names no environment.
declare function structuredClone<T>(value: T): T;

/** `v` through `structuredClone`, as a history store keeps what `pack` gives. */
export const roundTrip = <T>(v: T): T => structuredClone(v);

type TypedArrayOf = new (from: ArrayBufferView) => ArrayBufferView;
const typedArrayProto: object = Object.getPrototypeOf(Uint8Array.prototype);
const typedName = Object.getOwnPropertyDescriptor(typedArrayProto, Symbol.toStringTag)?.get;

const bufferOf = (x: object): x is ArrayBuffer | SharedArrayBuffer =>
  x instanceof ArrayBuffer ||
  (typeof SharedArrayBuffer !== 'undefined' && x instanceof SharedArrayBuffer);

/** A same-kind copy of a view, even when its constructor lives in another realm. */
function copyView(v: ArrayBufferView): ArrayBufferView {
  const name = typedName?.call(v) as string | undefined;
  if (name === undefined)
    return new DataView(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength));
  const TypedArray = (globalThis as unknown as Record<string, TypedArrayOf>)[name] as TypedArrayOf;
  return new TypedArray(v);
}

/**
 * The own keys a snapshot copies and `equal` compares: every one, symbols and nonenumerable ones
 * included, less an array's `length` and a buffer's or view's, whose contents are compared whole.
 */
function keysOf(x: object): PropertyKey[] {
  if (bufferOf(x) || ArrayBuffer.isView(x)) return [];
  const keys = Reflect.ownKeys(x);
  return Array.isArray(x) ? keys.filter((k) => k !== 'length') : keys;
}

/** A new object of `x`'s kind and prototype holding its date, pattern or bytes, with no own keys. */
function shellOf(x: object): object {
  const made =
    x instanceof Date
      ? new Date(x.getTime())
      : x instanceof RegExp
        ? new RegExp(x.source, x.flags)
        : bufferOf(x)
          ? x.slice(0)
          : ArrayBuffer.isView(x)
            ? copyView(x)
            : x instanceof Map
              ? new Map()
              : x instanceof Set
                ? new Set()
                : Array.isArray(x)
                  ? new Array(x.length)
                  : Object.create(Object.getPrototypeOf(x));
  const proto = Object.getPrototypeOf(x);
  if (Object.getPrototypeOf(made) !== proto) Object.setPrototypeOf(made, proto);
  return made;
}

/**
 * A copy of `v` to compare against later, made before anything can change it: dates, patterns,
 * maps, sets and typed arrays copied with their contents, each object with its prototype and every
 * own property as it is defined, shared and cyclic parts kept so, and functions as they are.
 */
export function snapshot<T>(v: T): T {
  const made = new Map<object, object>();
  const copy = (x: unknown): unknown => {
    if (typeof x !== 'object' || x === null) return x;
    const was = made.get(x);
    if (was !== undefined) return was;
    const out = shellOf(x);
    made.set(x, out);
    if (x instanceof Map) for (const [k, e] of x) Map.prototype.set.call(out, copy(k), copy(e));
    else if (x instanceof Set) for (const e of x) Set.prototype.add.call(out, copy(e));
    for (const k of keysOf(x)) {
      const d = Object.getOwnPropertyDescriptor(x, k) as PropertyDescriptor;
      if ('value' in d) d.value = copy(d.value);
      Object.defineProperty(out, k, d);
    }
    if (Array.isArray(x))
      Object.defineProperty(
        out,
        'length',
        Object.getOwnPropertyDescriptor(x, 'length') as PropertyDescriptor,
      );
    if (!Object.isExtensible(x)) Object.preventExtensions(out);
    return out;
  };
  return copy(v) as T;
}

/**
 * Whether `a` and `b` hold the same data: values compare as `Object.is` does, dates, patterns,
 * maps, sets and typed arrays by contents in order, other objects by prototype and every own
 * property, and where one holds an object in two places the other must too.
 */
export function equal(a: unknown, b: unknown, descriptors = false): boolean {
  const ab = new Map<object, object>();
  const ba = new Map<object, object>();
  const eq = (x: unknown, y: unknown): boolean => {
    if (typeof x !== 'object' || typeof y !== 'object' || x === null || y === null)
      return Object.is(x, y);
    const paired = ab.get(x);
    if (paired !== undefined) return paired === y;
    if (ba.has(y)) return false;
    ab.set(x, y);
    ba.set(y, x);
    if (x === y) return true;
    if (descriptors && Object.isExtensible(x) !== Object.isExtensible(y)) return false;
    if (Object.getPrototypeOf(x) !== Object.getPrototypeOf(y)) return false;
    if (x instanceof Date && !Object.is(x.getTime(), (y as Date).getTime())) return false;
    if (
      x instanceof RegExp &&
      (x.source !== (y as RegExp).source || x.flags !== (y as RegExp).flags)
    )
      return false;
    if (bufferOf(x)) return sameBytes(new Uint8Array(x), new Uint8Array(y as ArrayBufferLike));
    if (ArrayBuffer.isView(x)) return sameBytes(bytesOf(x), bytesOf(y as ArrayBufferView));
    if (x instanceof Map || x instanceof Set) {
      const ys = y as Map<unknown, unknown> | Set<unknown>;
      if (x.size !== ys.size) return false;
      const yi = ys.entries();
      for (const [xk, xv] of x.entries()) {
        const [yk, yv] = yi.next().value as [unknown, unknown];
        if (!eq(xk, yk) || !eq(xv, yv)) return false;
      }
    }
    if (Array.isArray(x)) {
      if (x.length !== (y as unknown[]).length) return false;
      if (
        descriptors &&
        Object.getOwnPropertyDescriptor(x, 'length')?.writable !==
          Object.getOwnPropertyDescriptor(y, 'length')?.writable
      )
        return false;
    }
    const kx = keysOf(x);
    if (kx.length !== keysOf(y).length) return false;
    for (const k of kx) {
      const dx = Object.getOwnPropertyDescriptor(x, k) as PropertyDescriptor;
      const dy = Object.getOwnPropertyDescriptor(y, k);
      if (dy === undefined || 'value' in dx !== 'value' in dy) return false;
      if (
        descriptors &&
        (dx.configurable !== dy.configurable ||
          dx.enumerable !== dy.enumerable ||
          dx.writable !== dy.writable)
      )
        return false;
      if ('value' in dx ? !eq(dx.value, dy.value) : dx.get !== dy.get || dx.set !== dy.set)
        return false;
    }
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

/** What `x` holds, each with its path from `at`: own data properties, map keys and entries, set entries, and a view's buffer. */
function* partsOf(x: object, at: string): Generator<[unknown, string]> {
  if (x instanceof Map) {
    let i = 0;
    for (const [k, v] of x) {
      yield [k, `${at} key ${i}`];
      yield [v, `${at} entry ${i++}`];
    }
  } else if (x instanceof Set) {
    let i = 0;
    for (const v of x) yield [v, `${at} entry ${i++}`];
  } else if (ArrayBuffer.isView(x)) yield [x.buffer, `${at}.buffer`];
  for (const k of keysOf(x)) {
    const d = Object.getOwnPropertyDescriptor(x, k) as PropertyDescriptor;
    if (!('value' in d)) continue;
    yield [
      d.value,
      Array.isArray(x) || typeof k === 'symbol' ? `${at}[${String(k)}]` : `${at}.${k}`,
    ];
  }
}

/** Whether nothing can change `x` itself: frozen, and not a kind whose contents a freeze leaves writable. */
const inert = (x: object): boolean =>
  Object.isFrozen(x) &&
  !(
    x instanceof Map ||
    x instanceof Set ||
    x instanceof WeakMap ||
    x instanceof WeakSet ||
    x instanceof Date ||
    bufferOf(x) ||
    ArrayBuffer.isView(x)
  );

/**
 * Where a copy holds an object reachable from its source rather than its own, as a path from
 * `name`; undefined when it holds none. A frozen object can be shared, as nothing can change it,
 * but what it holds is looked through, and a frozen map, set, date or buffer still changes.
 */
export function sharedIn(copy: unknown, source: unknown, name: string): string | undefined {
  const theirs = new Set<object>();
  const reach = (x: unknown) => {
    if (typeof x !== 'object' || x === null || theirs.has(x)) return;
    theirs.add(x);
    for (const [part] of partsOf(x, '')) reach(part);
  };
  reach(source);
  const met = new Set<object>();
  const walk = (x: unknown, at: string): string | undefined => {
    if (typeof x !== 'object' || x === null) return undefined;
    if (theirs.has(x) && !inert(x)) return at;
    if (met.has(x)) return undefined;
    met.add(x);
    for (const [part, path] of partsOf(x, at)) {
      const found = walk(part, path);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  return walk(copy, name);
}
