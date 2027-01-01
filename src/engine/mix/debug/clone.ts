import { callableData } from '../../../callable-data.js';

// Every runtime blits targets has it; the package's lib setting names no environment.
declare function structuredClone<T>(value: T): T;

const slow: unique symbol = Symbol('slow');

/**
 * `structuredClone(v)`, made directly for what records mostly hold — numbers, strings, and plain
 * objects and arrays of them two deep — with what `structuredClone` would give; anything else, or
 * anything it would refuse, goes to it. A read back copies a record per voice and subject.
 */
export function clone<T>(v: T): T {
  return withScratch(v, false);
}

/** `clone`, with shared memory copied into buffers of its own, which later writes to `v` do not reach. */
export function cloneApart<T>(v: T): T {
  return withScratch(v, false, true);
}

/**
 * A debugger's snapshot of a pose: what `structuredClone` would give, shared memory shared, but for
 * keeping the symbol keys of plain records and arrays, retaining what it refuses and omitting fields a
 * throwing getter refused.
 */
export function clonePose<T>(v: T): T {
  return withScratch(v, true);
}

/** A driver output snapshot, preserving enumerable symbol keys and isolating shared buffers. */
export function cloneOutput(v: unknown): unknown {
  return withScratch(v, true, true);
}

/**
 * The engine's own copy: `clonePose`, with shared memory copied apart, and an object `structuredClone`
 * would strip of its class kept by reference, at any depth.
 */
function engineCopy<T>(v: T): T {
  return withScratch(v, true, true, true);
}

export interface ArchiveCopy {
  reference(value: unknown): object;
  symbol(target: object, key: symbol, value: unknown): void;
}

/** Copies a sample using the engine’s rules, encoding the parts a store cannot hold. */
export function copyArchive<T>(v: T, archive: ArchiveCopy): T {
  const work = archiveScratch.busy ? fresh() : archiveScratch;
  work.archive = archive;
  try {
    return withScratch(v, true, true, true, work);
  } finally {
    work.archive = undefined;
  }
}

function withScratch<T>(v: T, loose: boolean, isolate = false, keeps = false, work = scratch): T {
  // A getter that clones while this one runs gets lists of its own.
  const s = work.busy ? fresh() : work;
  s.busy = true;
  s.loose = loose;
  s.isolate = isolate;
  s.keeps = keeps;
  try {
    const quick = copied(v, 2, s);
    if (quick !== slow) return quick as T;
    const native = structuredClone(v);
    return isolate ? (isolateShared(native) as T) : native;
  } finally {
    if (s.count > RETAINED) {
      s.from = [];
      s.to = [];
    } else {
      for (let i = 0; i < s.count; i++) {
        s.from[i] = undefined;
        s.to[i] = undefined;
      }
    }
    s.count = 0;
    s.readGetter = false;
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
  /** Whether it retains what `structuredClone` refuses, and takes symbol keys, which that leaves out. */
  loose: boolean;
  isolate: boolean;
  /** Whether an instance of a class not built in is kept by reference: see `builtIn`. */
  keeps: boolean;
  readGetter: boolean;
  archive: ArchiveCopy | undefined;
}

const fresh = (): Scratch => ({
  from: [],
  to: [],
  count: 0,
  index: null,
  busy: false,
  loose: false,
  isolate: false,
  keeps: false,
  readGetter: false,
  archive: undefined,
});

const SCANNED = 32;
const RETAINED = 256;
const scratch = fresh();
const archiveScratch = fresh();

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
  const canRestart = !s.loose && !s.readGetter;
  if (typeof v === 'symbol' || typeof v === 'function')
    return canRestart ? slow : (s.archive?.reference(v) ?? copiedNative(v, s));
  if (typeof v !== 'object' || v === null) return v;
  const had = met(s, v);
  if (had !== none) return had;
  if (ArrayBuffer.isView(v)) return clonedView(v, s);
  const array = Array.isArray(v);
  const plain = !array && plainObject(v);
  if (s.keeps && !array && !plain && !builtIn(v)) return s.archive?.reference(v) ?? v;
  if (isBuffer(v)) return copiedBuffer(v, s);
  if (v instanceof Date) return copiedNative(v, s);
  if (depth <= 0 && canRestart) return slow;

  if (array) {
    if (canRestart && Object.getPrototypeOf(v) !== Array.prototype) return slow;
    return properties(v, new Array(v.length), depth, s);
  }
  if (plain) return properties(v, {}, depth, s);
  if (canRestart) return slow;
  // Map and Set can point back into the part of the graph already copied.
  if (v instanceof Map) {
    const out = new Map();
    meet(s, v, out);
    for (const [key, value] of Map.prototype.entries.call(v))
      out.set(copied(key, depth - 1, s), copied(value, depth - 1, s));
    return out;
  }
  if (v instanceof Set) {
    const out = new Set();
    meet(s, v, out);
    for (const item of Set.prototype.values.call(v)) out.add(copied(item, depth - 1, s));
    return out;
  }
  if (v instanceof Error && s.loose && s.isolate && !s.keeps) {
    const out = new Error(v.message);
    Object.setPrototypeOf(out, Object.getPrototypeOf(v));
    out.name = v.name;
    if (v.stack !== undefined) out.stack = v.stack;
    meet(s, v, out);
    if (Object.hasOwn(v, 'cause'))
      Object.defineProperty(out, 'cause', {
        value: copied(v.cause, depth - 1, s),
        configurable: true,
        writable: true,
      });
    return out;
  }
  // An output snapshot flattens user classes even when a member is callable.
  if (s.loose && s.isolate && !s.keeps && !builtIn(v)) return properties(v, {}, depth, s);
  return copiedNative(v, s);
}

function copiedBuffer(v: ArrayBufferLike, s: Scratch): unknown {
  if (!s.isolate || !isShared(v)) return copiedNative(v, s);
  const out = separateBuffer(v);
  meet(s, v, out);
  return out;
}

/** By prototype, what `builtIn` answered. */
const builtIns = new WeakMap<object, boolean>();

/**
 * Whether `v` is an instance of a class the runtime defines, which `structuredClone` copies as one
 * or refuses. One of a class or subclass written in JavaScript comes back without its class. Told by the prototype alone, so no getter of `v` runs.
 */
export function builtIn(v: object): boolean {
  const proto = Object.getPrototypeOf(v) as object | null;
  if (proto === null) return true;
  let known = builtIns.get(proto);
  if (known === undefined) {
    const made = Object.getOwnPropertyDescriptor(proto, 'constructor')?.value as unknown;
    known =
      typeof made === 'function' &&
      /\{\s*\[native code\]\s*\}$/.test(Function.prototype.toString.call(made));
    builtIns.set(proto, known);
  }
  return known;
}

function copiedNative(v: unknown, s: Scratch): unknown {
  try {
    const native = structuredClone(v);
    const out = s.isolate ? isolateShared(native) : native;
    if (typeof v === 'object' && v !== null) meet(s, v, out);
    return out;
  } catch (error) {
    if (!s.loose) throw error;
    return s.archive?.reference(v) ?? v;
  }
}

const enumerable = Object.prototype.propertyIsEnumerable;
// Exact for an own key: it stops at the first object that holds the key.
const lookupGetter = (Object.prototype as { __lookupGetter__(key: string): unknown })
  .__lookupGetter__;

function properties(v: object, out: object, depth: number, s: Scratch): unknown {
  meet(s, v, out);
  const input = v as Record<string, unknown>;
  // `for…in` with this check, not `Object.keys` and a descriptor: those made a list and an object
  // a record, `seek` 10,000×3 1.65 MB a frame.
  for (const k in v) {
    if (!enumerable.call(v, k)) continue;
    if (!s.readGetter && lookupGetter.call(v, k) !== undefined) s.readGetter = true;
    let value: unknown;
    try {
      value = input[k];
    } catch (error) {
      if (!s.loose) throw error;
      continue;
    }
    const x = copied(value, depth - 1, s);
    if (x === slow) return slow;
    put(out, k, x);
  }
  if (s.loose)
    for (const key of Object.getOwnPropertySymbols(v)) {
      if (!enumerable.call(v, key)) continue;
      let value: unknown;
      try {
        value = (v as Record<PropertyKey, unknown>)[key];
      } catch {
        continue;
      }
      const copiedValue = copied(value, depth - 1, s);
      if (s.archive === undefined) put(out, key, copiedValue);
      else s.archive.symbol(out, key, copiedValue);
    }
  return out;
}

function put(out: object, key: PropertyKey, value: unknown): void {
  if (key in out) {
    Object.defineProperty(out, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  } else {
    (out as Record<PropertyKey, unknown>)[key] = value;
  }
}

/** Whether an array has enumerable own fields outside its sequence of indexed elements. */
export function hasArrayFields(value: readonly unknown[]): boolean {
  for (const key in value) {
    if (!enumerable.call(value, key)) continue;
    const index = Number(key);
    if (index < 0 || index >= value.length || !Number.isInteger(index) || String(index) !== key)
      return true;
  }
  return Object.getOwnPropertySymbols(value).some((key) => enumerable.call(value, key));
}

/** A copy a fold may write into: arrays, typed arrays and plain objects copied, the rest as is. */
export function copy(v: unknown): unknown {
  if (typeof v !== 'object' || v === null) return v;
  // Written out rather than through `arrayCopy`: `pull` calls this per key per subject per frame.
  if (Array.isArray(v))
    return v.some((item) => typeof item === 'object' && item !== null) || hasArrayFields(v)
      ? engineCopy(v)
      : [...v];
  if (ArrayBuffer.isView(v)) return viewCopy(v);
  return plainObject(v) ? engineCopy(v) : v;
}

/** The copy kept at a sample boundary, including mutable collections and callable fields. */
export function copySample(v: unknown): unknown {
  if (typeof v !== 'object' || v === null) return v;
  if (ArrayBuffer.isView(v)) return viewCopy(v);
  return engineCopy(v);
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

/** The built-in brand of an indexed view, including cross-realm views. */
export function typedArrayKind(v: ArrayBufferView): string | undefined {
  return typedArrayName.call(v);
}
const typedArrayKinds = globalThis as unknown as Record<string, TypedArrayConstructor>;

const dataViewBuffer = getter<ArrayBufferLike>(DataView.prototype, 'buffer');
const dataViewLength = getter<number>(DataView.prototype, 'byteLength');
const dataViewOffset = getter<number>(DataView.prototype, 'byteOffset');

const typedArrayBuffer = getter<ArrayBufferLike>(typedArray, 'buffer');
const typedArrayLength = getter<number>(typedArray, 'length');
const resizable = getter<boolean>(ArrayBuffer.prototype, 'resizable');
const growable =
  typeof SharedArrayBuffer === 'undefined'
    ? undefined
    : getter<boolean>(SharedArrayBuffer.prototype, 'growable');

const maxLength =
  typeof SharedArrayBuffer === 'undefined'
    ? undefined
    : getter<number>(SharedArrayBuffer.prototype, 'maxByteLength');
/** ES2024's options, which the package's `lib` does not type. */
type GrowableConstructor = new (
  length: number,
  options: { maxByteLength: number },
) => SharedArrayBuffer;

const typedArrayOffset = getter<number>(typedArray, 'byteOffset');

function isShared(v: object): v is SharedArrayBuffer {
  return typeof SharedArrayBuffer !== 'undefined' && v instanceof SharedArrayBuffer;
}

function isBuffer(v: object): v is ArrayBufferLike {
  return v instanceof ArrayBuffer || isShared(v);
}

function separateBuffer(v: SharedArrayBuffer): SharedArrayBuffer {
  const bytes = new Uint8Array(v);
  const maxByteLength = growable?.call(v) === true ? maxLength?.call(v) : undefined;
  const buffer =
    maxByteLength === undefined
      ? new SharedArrayBuffer(bytes.length)
      : new (SharedArrayBuffer as GrowableConstructor)(bytes.length, { maxByteLength });
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function clonedView(v: ArrayBufferView, s: Scratch): unknown {
  const name = typedArrayName.call(v);
  const buffer = name === undefined ? dataViewBuffer.call(v) : typedArrayBuffer.call(v);
  // Read the buffer's native flags, even when the caller gives it properties of its own.
  const flexible = flexibleBuffer(buffer);
  const had = met(s, buffer);
  if (flexible && !s.loose && !s.readGetter) return slow;
  if (flexible && had === none && !(s.isolate && isShared(buffer))) {
    // Clone the view natively to preserve whether it tracks the length of its buffer.
    try {
      const [out, clonedBuffer] = structuredClone([v, buffer] as const);
      meet(s, buffer, clonedBuffer);
      meet(s, v, out);
      return out;
    } catch (error) {
      if (!s.loose) throw error;
      return v;
    }
  }
  const outBuffer =
    had === none ? (copiedBuffer(buffer, s) as ArrayBufferLike) : (had as ArrayBufferLike);
  let out: unknown;
  try {
    out =
      name === undefined
        ? new DataView(outBuffer, dataViewOffset.call(v), dataViewLength.call(v))
        : new (typedArrayKinds[name] as TypedArrayConstructor)(
            outBuffer,
            typedArrayOffset.call(v),
            typedArrayLength.call(v),
          );
  } catch (error) {
    // Its buffer was transferred away, so there is nothing to look at.
    if (!s.loose) throw error;
    return s.archive?.reference(v) ?? v;
  }
  meet(s, v, out);
  return out;
}

/**
 * Isolates shared buffers in a driver output already cloned from the live value. Native cloning
 * preserves shared storage, so make those buffers, and the views onto them, independent.
 */
export function isolateShared(v: unknown, seen = new Map<object, unknown>()): unknown {
  if (typeof v !== 'object' || v === null || typeof SharedArrayBuffer === 'undefined') return v;
  if (seen.has(v)) return seen.get(v);
  if (v instanceof SharedArrayBuffer) {
    const buffer = separateBuffer(v);
    seen.set(v, buffer);
    return buffer;
  }
  if (ArrayBuffer.isView(v)) {
    const name = typedArrayName.call(v);
    const buffer = name === undefined ? dataViewBuffer.call(v) : typedArrayBuffer.call(v);
    if (!(buffer instanceof SharedArrayBuffer)) return v;
    const isolated = isolateShared(buffer, seen) as SharedArrayBuffer;
    const out =
      name === undefined
        ? new DataView(isolated, dataViewOffset.call(v), dataViewLength.call(v))
        : new (typedArrayKinds[name] as TypedArrayConstructor)(
            isolated,
            typedArrayOffset.call(v),
            typedArrayLength.call(v),
          );
    seen.set(v, out);
    return out;
  }
  seen.set(v, v);
  if (v instanceof Map) {
    const entries = [...v];
    v.clear();
    for (const [k, x] of entries) v.set(isolateShared(k, seen), isolateShared(x, seen));
  } else if (v instanceof Set) {
    const items = [...v];
    v.clear();
    for (const x of items) v.add(isolateShared(x, seen));
  } else {
    const out = v as Record<string, unknown>;
    for (const key of Object.keys(out)) {
      const x = isolateShared(out[key], seen);
      // A boxed string's characters are read-only.
      if (x !== out[key]) out[key] = x;
    }
    // Not enumerable, so not among its keys.
    if (v instanceof Error && Object.hasOwn(v, 'cause')) v.cause = isolateShared(v.cause, seen);
  }
  return v;
}

function flexibleBuffer(buffer: ArrayBufferLike): boolean {
  try {
    return resizable?.call(buffer) === true;
  } catch {
    return growable?.call(buffer) === true;
  }
}

function viewCopy(v: ArrayBufferView): unknown {
  const name = typedArrayName.call(v);
  try {
    if (name !== undefined) {
      const kind = typedArrayKinds[name] as TypedArrayConstructor;
      return new kind(v);
    }
    return new DataView(new Uint8Array(dataViewBytes(v)).buffer);
  } catch (error) {
    // One whose buffer was transferred away has nothing to copy. Out of memory is the host's to hear.
    if (error instanceof TypeError) return v;
    throw error;
  }
}

/** The visible bytes of a DataView, using its native fields even in a different realm. */
export function dataViewBytes(v: object): Uint8Array {
  return new Uint8Array(dataViewBuffer.call(v), dataViewOffset.call(v), dataViewLength.call(v));
}

/** Whether `copy` can copy `v` faithfully, when it is an object. */
export function copyable(v: object): boolean {
  return Array.isArray(v) || ArrayBuffer.isView(v) || plainObject(v);
}

/** Whether a mutating fold would share mutable rest data through the default copier. */
export function sharesRestData(value: unknown): boolean {
  if (typeof value === 'object' && value !== null) {
    if (!copyable(value)) return true;
    if (!ArrayBuffer.isView(value) && holdsPrimitives(value)) return false;
  }
  return sharesCopiedData(value);
}

/**
 * Whether every field of `v` is a primitive, so nothing in it can be shared. Asked first since a cue
 * checks the rest of each channel it writes, nearly always a few numbers, and `sharesCopiedData` lists
 * the keys and makes a set: 10,000 tween cues spent 3.7 ms there. False where it cannot say cheaply.
 */
function holdsPrimitives(v: object): boolean {
  try {
    for (const key in v) {
      const item = (v as Record<string, unknown>)[key];
      if ((typeof item === 'object' && item !== null) || typeof item === 'function') return false;
    }
  } catch {
    return false;
  }
  return Object.getOwnPropertySymbols(v).length === 0;
}

function sharesCopiedData(value: unknown, seen = new Set<object>()): boolean {
  if (typeof value === 'function') return !callableData(value).next().done;
  if (typeof value !== 'object' || value === null || seen.has(value)) return false;
  seen.add(value);
  if (ArrayBuffer.isView(value)) return false;
  if (Array.isArray(value) || plainObject(value)) {
    for (const key of Reflect.ownKeys(value)) {
      if (!enumerable.call(value, key)) continue;
      let item: unknown;
      try {
        item = (value as Record<PropertyKey, unknown>)[key];
      } catch {
        continue;
      }
      if (sharesCopiedData(item, seen)) return true;
    }
    return false;
  }
  if (!builtIn(value)) return true;
  if (value instanceof Map) {
    for (const [key, item] of Map.prototype.entries.call(value))
      if (sharesCopiedData(key, seen) || sharesCopiedData(item, seen)) return true;
    return false;
  }
  if (value instanceof Set) {
    for (const item of Set.prototype.values.call(value))
      if (sharesCopiedData(item, seen)) return true;
    return false;
  }
  return engineCopy(value) === value;
}

export function plainObject(v: object): boolean {
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}
