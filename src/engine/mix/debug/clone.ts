// Every runtime blits targets has it; the package's lib setting names no environment.
declare function structuredClone<T>(value: T): T;

const slow: unique symbol = Symbol('slow');

/**
 * `structuredClone(v)`, made directly for what records mostly hold — numbers, strings, and plain
 * objects and arrays of them two deep — with what `structuredClone` would give; anything else, or
 * anything it would refuse, goes to it. A read back copies a record per voice and subject.
 */
export function clone<T>(v: T): T {
  // A getter that clones while this one runs gets lists of its own.
  const s = scratch.busy ? fresh() : scratch;
  s.busy = true;
  try {
    const quick = copied(v, 2, s);
    return quick === slow ? structuredClone(v) : (quick as T);
  } finally {
    for (let i = 0; i < s.count; i++) {
      s.from[i] = undefined;
      s.to[i] = undefined;
    }
    s.count = 0;
    s.index = null;
    s.busy = false;
  }
}

/**
 * The objects one `clone` has met, each beside its copy: one met twice is shared, which
 * `structuredClone` keeps. Cleared by hand, as `length = 0` frees the arrays' storage and the next
 * push allocates it again.
 */
interface Scratch {
  from: (object | undefined)[];
  to: unknown[];
  count: number;
  /** The same pairs by object, once there are too many to scan: a long log would take n² looks. */
  index: Map<object, unknown> | null;
  busy: boolean;
}

const fresh = (): Scratch => ({
  from: [],
  to: [],
  count: 0,
  index: null,
  busy: false,
});

const SCANNED = 32;
const scratch = fresh();

function meet(s: Scratch, from: object, to: unknown): void {
  s.from[s.count] = from;
  s.to[s.count++] = to;
  if (s.index !== null) s.index.set(from, to);
  else if (s.count > SCANNED) {
    s.index = new Map();
    for (let i = 0; i < s.count; i++) s.index.set(s.from[i] as object, s.to[i]);
  }
}

/** The copy made of `v` already, or `none`. */
function met(s: Scratch, v: object): unknown {
  if (s.index !== null) return s.index.has(v) ? s.index.get(v) : none;
  for (let i = 0; i < s.count; i++) if (s.from[i] === v) return s.to[i];
  return none;
}

const none: unique symbol = Symbol('none');

function copied(v: unknown, depth: number, s: Scratch): unknown {
  if (typeof v === 'symbol' || typeof v === 'function') return slow;
  if (typeof v !== 'object' || v === null) return v;
  const had = met(s, v);
  if (had !== none) return had;
  if (ArrayBuffer.isView(v)) return clonedView(v, s);
  if (v instanceof Date || isBuffer(v)) {
    const out = structuredClone(v);
    meet(s, v, out);
    return out;
  }
  if (depth === 0) return slow;
  if (Array.isArray(v)) {
    if (Object.getPrototypeOf(v) !== Array.prototype) return slow;
    const out: unknown[] = new Array(v.length);
    meet(s, v, out);
    for (const k of Object.keys(v)) {
      if (!Object.hasOwn(v, k)) continue;
      const x = copied((v as unknown as Record<string, unknown>)[k], depth - 1, s);
      if (x === slow) return slow;
      put(out, k, x);
    }
    return out;
  }
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return slow;
  const out: Record<string, unknown> = {};
  meet(s, v, out);
  for (const k of Object.keys(v)) {
    if (!Object.hasOwn(v, k)) continue;
    const x = copied((v as Record<string, unknown>)[k], depth - 1, s);
    if (x === slow) return slow;
    put(out, k, x);
  }
  return out;
}

function put(out: object, key: string, value: unknown): void {
  if (key in out) {
    Object.defineProperty(out, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  } else {
    (out as Record<string, unknown>)[key] = value;
  }
}

/** A copy a fold may write into: arrays, typed arrays and plain objects copied, the rest as is. */
export function copy(v: unknown): unknown {
  if (typeof v !== 'object' || v === null) return v;
  // Written out rather than through `arrayCopy`: `pull` calls this per key per subject per frame.
  if (Array.isArray(v)) return [...v];
  if (ArrayBuffer.isView(v)) return viewCopy(v);
  return plainObject(v) ? clone(v) : v;
}

/** `v` with an array or a typed array copied, one level deep; anything else as is. */
export function arrayCopy(v: unknown): unknown {
  if (Array.isArray(v)) return [...v];
  if (ArrayBuffer.isView(v)) return viewCopy(v);
  return v;
}

const typedArray = Object.getPrototypeOf(Uint8Array.prototype) as object;

function getter<T>(proto: object, key: PropertyKey): (this: object) => T {
  return Object.getOwnPropertyDescriptor(proto, key)?.get as (this: object) => T;
}

interface TypedArrayConstructor {
  new (source: ArrayBufferView): ArrayBufferView;
  new (buffer: ArrayBufferLike, offset: number, length: number): ArrayBufferView;
}
const typedArrayName = getter<string | undefined>(typedArray, Symbol.toStringTag);
const typedArrayKinds = globalThis as unknown as Record<string, TypedArrayConstructor>;

const dataViewBuffer = getter<ArrayBufferLike>(DataView.prototype, 'buffer');
const dataViewLength = getter<number>(DataView.prototype, 'byteLength');
const dataViewOffset = getter<number>(DataView.prototype, 'byteOffset');

const typedArrayBuffer = getter<ArrayBufferLike>(typedArray, 'buffer');
const typedArrayLength = getter<number>(typedArray, 'length');
const typedArrayOffset = getter<number>(typedArray, 'byteOffset');

function isBuffer(v: object): v is ArrayBufferLike {
  return (
    v instanceof ArrayBuffer ||
    (typeof SharedArrayBuffer !== 'undefined' && v instanceof SharedArrayBuffer)
  );
}

function clonedView(v: ArrayBufferView, s: Scratch): unknown {
  const name = typedArrayName.call(v);
  const buffer = name === undefined ? dataViewBuffer.call(v) : typedArrayBuffer.call(v);
  // Only the native clone can preserve whether a view tracks a resizable buffer's length.
  const flexible = buffer as ArrayBufferLike & { resizable?: boolean; growable?: boolean };
  if (flexible.resizable || flexible.growable) return slow;
  const had = met(s, buffer);
  const outBuffer = had === none ? structuredClone(buffer) : (had as ArrayBufferLike);
  if (had === none) meet(s, buffer, outBuffer);
  const out =
    name === undefined
      ? new DataView(outBuffer, dataViewOffset.call(v), dataViewLength.call(v))
      : new (typedArrayKinds[name] as TypedArrayConstructor)(
          outBuffer,
          typedArrayOffset.call(v),
          typedArrayLength.call(v),
        );
  meet(s, v, out);
  return out;
}

function viewCopy(v: ArrayBufferView): unknown {
  const name = typedArrayName.call(v);
  if (name !== undefined) {
    const kind = typedArrayKinds[name] as TypedArrayConstructor;
    return new kind(v);
  }
  const bytes = new Uint8Array(
    dataViewBuffer.call(v),
    dataViewOffset.call(v),
    dataViewLength.call(v),
  );
  return new DataView(new Uint8Array(bytes).buffer);
}

/**
 * A value that starts a channel no fold writes into: only `merged` touches it after, and that
 * writes into arrays alone, so an object is the patch's own, not a copy made each frame.
 */
export function first(v: unknown): unknown {
  return Array.isArray(v) ? [...v] : v;
}

/** Whether `copy` can copy `v` faithfully, when it is an object. */
export function copyable(v: object): boolean {
  return Array.isArray(v) || ArrayBuffer.isView(v) || plainObject(v);
}

function plainObject(v: object): boolean {
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}
