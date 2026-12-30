import { callableData, isClass } from '../callable-data.js';

// Every runtime blits targets has it; the package's lib setting names no environment.
declare function structuredClone<T>(value: T, options?: { transfer: ArrayBuffer[] }): T;

/** `v` through `structuredClone`, as a history store keeps what `pack` gives. */
export const roundTrip = <T>(v: T): T => structuredClone(v);

type TypedArrayOf = new (
  buffer: ArrayBufferLike,
  offset: number,
  length: number,
) => ArrayBufferView;

const typedArrayProto: object = Object.getPrototypeOf(Uint8Array.prototype);
const getter = (proto: object, key: PropertyKey) =>
  Object.getOwnPropertyDescriptor(proto, key)?.get as (this: object) => unknown;
const typedName = getter(typedArrayProto, Symbol.toStringTag);
const typedBuffer = getter(typedArrayProto, 'buffer');
const typedOffset = getter(typedArrayProto, 'byteOffset');
const typedLength = getter(typedArrayProto, 'length');
const typedBytes = getter(typedArrayProto, 'byteLength');
const dataBuffer = getter(DataView.prototype, 'buffer');
const dataOffset = getter(DataView.prototype, 'byteOffset');
const dataLength = getter(DataView.prototype, 'byteLength');
const arrayBufferLength = getter(ArrayBuffer.prototype, 'byteLength');
const sharedBufferLength =
  typeof SharedArrayBuffer === 'undefined'
    ? undefined
    : getter(SharedArrayBuffer.prototype, 'byteLength');
const resizable = getter(ArrayBuffer.prototype, 'resizable');
const maxArrayLength = getter(ArrayBuffer.prototype, 'maxByteLength');
const growable =
  typeof SharedArrayBuffer === 'undefined'
    ? undefined
    : getter(SharedArrayBuffer.prototype, 'growable');
const maxSharedLength =
  typeof SharedArrayBuffer === 'undefined'
    ? undefined
    : getter(SharedArrayBuffer.prototype, 'maxByteLength');

const detachedFlag = getter(ArrayBuffer.prototype, 'detached');

/** Whether a buffer was transferred away, which leaves it no bytes to view. */
function detached(buffer: object): boolean {
  if (brand(buffer) !== '[object ArrayBuffer]') return false;
  if (detachedFlag !== undefined) return detachedFlag.call(buffer) === true;
  try {
    new Uint8Array(buffer as ArrayBuffer, 0, 0);
    return false;
  } catch {
    return true;
  }
}

type BufferOf = new (size: number, options?: { maxByteLength: number }) => ArrayBufferLike;

function capacity(x: object, shared: boolean) {
  const flexible = (shared ? growable : resizable)?.call(x) === true;
  const max =
    (shared ? maxSharedLength : maxArrayLength)?.call(x) ??
    (shared ? sharedBufferLength : arrayBufferLength)?.call(x);
  return { flexible, max: max as number };
}

function reference(value: unknown): value is object {
  return (typeof value === 'object' && value !== null) || typeof value === 'function';
}

const mapSize = getter(Map.prototype, 'size');
const setSize = getter(Set.prototype, 'size');
const regexpSource = getter(RegExp.prototype, 'source');
const regexpFlags = 'dgimsuvy';
const regexpOptions = [
  'hasIndices',
  'global',
  'ignoreCase',
  'multiline',
  'dotAll',
  'unicode',
  'unicodeSets',
  'sticky',
].map((key) => getter(RegExp.prototype, key));

const weakBrandKey = {};
const brands = new Map<string, (this: object) => unknown>([
  ['[object ArrayBuffer]', arrayBufferLength],
  ['[object Map]', mapSize],
  ['[object Set]', setSize],
  ['[object Date]', Date.prototype.getTime],
  ['[object RegExp]', regexpSource],
  [
    '[object WeakMap]',
    function () {
      return WeakMap.prototype.has.call(this, weakBrandKey);
    },
  ],
  [
    '[object WeakSet]',
    function () {
      return WeakSet.prototype.has.call(this, weakBrandKey);
    },
  ],
]);
if (sharedBufferLength !== undefined) brands.set('[object SharedArrayBuffer]', sharedBufferLength);

/** Use local intrinsics to inspect objects from this realm or another one. */
function brand(x: object): string {
  if (ArrayBuffer.isView(x)) return '';
  // Inspect the tag without invoking an application getter on the subject or state.
  let tag: PropertyDescriptor | undefined;
  for (let p: object | null = x; p !== null && tag === undefined; p = Object.getPrototypeOf(p))
    tag = Object.getOwnPropertyDescriptor(p, Symbol.toStringTag);
  const name =
    tag === undefined
      ? Object.prototype.toString.call(x)
      : typeof tag.value === 'string'
        ? `[object ${tag.value}]`
        : '';
  const check = brands.get(name);
  if (check !== undefined && hasBrand(x, check)) return name;
  // A subclass can override the visible tag without changing its built-in storage.
  if (tag !== undefined)
    for (const [other, test] of brands) if (other !== name && hasBrand(x, test)) return other;
  return '';
}

function hasBrand(x: object, check: (this: object) => unknown): boolean {
  try {
    check.call(x);
    return true;
  } catch {
    return false;
  }
}

function regexFlags(x: object): string {
  return regexpOptions.map((option, i) => (option?.call(x) ? regexpFlags[i] : '')).join('');
}

/** A view's type, buffer and place in it; 0 long at 0 once its buffer is detached or shrinks past it. */
function viewOf(view: ArrayBufferView) {
  const name = typedName.call(view) as string | undefined;
  // A typed array answers 0 there itself, where a DataView throws.
  const lost = name === undefined && !hasBrand(view, dataLength);
  return name === undefined
    ? {
        name,
        buffer: dataBuffer.call(view) as ArrayBufferLike,
        offset: lost ? 0 : (dataOffset.call(view) as number),
        length: lost ? 0 : (dataLength.call(view) as number),
      }
    : {
        name,
        buffer: typedBuffer.call(view) as ArrayBufferLike,
        offset: typedOffset.call(view) as number,
        length: typedLength.call(view) as number,
      };
}

/** Own keys other than contents already compared through built-in storage, and a callable's code. */
function keysOf(x: object): PropertyKey[] {
  if (typeof x === 'function') return Array.from(callableData(x), ([key]) => key);
  const keys = Reflect.ownKeys(x);
  if (Array.isArray(x)) return keys.filter((key) => key !== 'length');
  if (ArrayBuffer.isView(x) && typedName.call(x) !== undefined) {
    const length = typedLength.call(x) as number;
    return keys.filter(
      (key) =>
        typeof key !== 'string' ||
        String(Number(key)) !== key ||
        !Number.isInteger(Number(key)) ||
        Number(key) < 0 ||
        Number(key) >= length,
    );
  }
  return keys;
}

/** An empty `x` to fill in. A detached buffer's is attached, so that views can be made on it first. */
function shellOf(
  x: object,
  kind: string,
  copy: (value: unknown) => unknown,
  compact?: { buffer: ArrayBufferLike; start: number },
): object {
  if (ArrayBuffer.isView(x)) {
    const { name, buffer, offset: original, length } = viewOf(x);
    const backing = compact?.buffer ?? (copy(buffer) as ArrayBufferLike);
    const offset = original - (compact?.start ?? 0);
    if (name === undefined) return new DataView(backing, offset, length);
    const ArrayType = (globalThis as unknown as Record<string, TypedArrayOf>)[name] as TypedArrayOf;
    return new ArrayType(backing, offset, length);
  }
  switch (kind) {
    case '[object Date]':
      return new Date(Date.prototype.getTime.call(x));
    case '[object RegExp]':
      return new RegExp(regexpSource.call(x) as string, regexFlags(x));
    case '[object Map]':
      return new Map();
    case '[object Set]':
      return new Set();
    case '[object WeakMap]':
      return new WeakMap();
    case '[object WeakSet]':
      return new WeakSet();
    case '[object ArrayBuffer]':
    case '[object SharedArrayBuffer]': {
      const bytes = detached(x) ? new Uint8Array(0) : new Uint8Array(x as ArrayBufferLike);
      const shared = kind === '[object SharedArrayBuffer]';
      const { flexible, max } = capacity(x, shared);
      const BufferType = (shared ? SharedArrayBuffer : ArrayBuffer) as BufferOf;
      const clone = new BufferType(bytes.length, flexible ? { maxByteLength: max } : undefined);
      new Uint8Array(clone).set(bytes);
      return clone;
    }
    default:
      return Array.isArray(x) ? new Array(x.length) : Object.create(Object.getPrototypeOf(x));
  }
}

/** The function each callable in a snapshot was made for. */
const standsFor = new WeakMap<object, object>();

/** The function whose code a callable has: the one it stands for in a snapshot, or itself. */
const codeOf = (fn: object): object => standsFor.get(fn) ?? fn;

/**
 * A copy of `v` to compare against later, made before anything can change it: dates, patterns,
 * maps, sets and typed arrays copied with their contents, each object with its prototype and every
 * own property as it is defined and shared and cyclic parts kept so, memory under several shared
 * buffers among them. A function is stood for by
 * one with a copy of its data, as `callableData` gives it. With origins, subject identity can be
 * checked against the original.
 */
export function snapshot<T>(v: T, origins?: WeakMap<object, object>): T {
  const made = new Map<object, object>();
  const pending: { source: object; out: object; kind: string }[] = [];
  const storageOf = storages();
  const compact = compactViews(memoryGraph(v, storages()));
  const copy = (x: unknown): unknown => {
    if (!reference(x)) return x;
    const was = made.get(x);
    if (was !== undefined) return was;
    const kind = brand(x);
    // Another wrapper on memory already copied becomes one more on the copy.
    const storage = origins === undefined ? storageOf(x, kind) : x;
    const out =
      typeof x === 'function'
        ? () => {}
        : storage === x
          ? shellOf(x, kind, copy, compact.get(x))
          : structuredClone(made.get(storage) as object);
    const proto = Object.getPrototypeOf(x);
    if (Object.getPrototypeOf(out) !== proto) Object.setPrototypeOf(out, proto);
    made.set(x, out);
    if (typeof x === 'function') standsFor.set(out, codeOf(x));
    origins?.set(out, x);
    pending.push({ source: x, out, kind });
    return out;
  };
  const result = copy(v);
  // Register each shell before copying metadata, which can point back to its buffer or view.
  for (const { source, out, kind } of pending) {
    if (kind === '[object Map]')
      for (const [key, entry] of Map.prototype.entries.call(source))
        Map.prototype.set.call(out, copy(key), copy(entry));
    else if (kind === '[object Set]')
      for (const entry of Set.prototype.values.call(source))
        Set.prototype.add.call(out, copy(entry));
    for (const key of keysOf(source)) {
      const descriptor = Object.getOwnPropertyDescriptor(source, key) as PropertyDescriptor;
      if ('value' in descriptor) descriptor.value = copy(descriptor.value);
      Object.defineProperty(out, key, descriptor);
    }
    if (Array.isArray(source))
      Object.defineProperty(
        out,
        'length',
        Object.getOwnPropertyDescriptor(source, 'length') as PropertyDescriptor,
      );
    if (!Object.isExtensible(source)) Object.preventExtensions(out);
  }
  for (const { source, out } of pending)
    if (detached(source)) structuredClone(out, { transfer: [out as ArrayBuffer] });
  return result as T;
}

/**
 * Whether `a` and `b` hold the same data: values compare as `Object.is` does, dates, patterns,
 * maps, sets and typed arrays by contents in order, other objects by prototype and every own
 * property, and where one holds an object in two places the other must too, as it must memory held
 * through two shared buffers. A view compares by the
 * bytes it views, wherever they lie in its buffer, unless the buffer is held some other way too or
 * carries properties of its own: then the buffers and the view's place in them must match. Either
 * way both buffers must be shared ones or neither. A function compares by the data it carries and
 * by its code: the same function, or, where both carry data, one that reads the same (`sameCode`).
 * Overlaps between views match at the same relative offsets. With `origins`, `b` is a snapshot
 * taken of `a`. Bytes no view covers count only where the buffer is held some other way too, so a write
 * to them through `view.buffer` goes unseen, as does a method swapped on a function. Own-key
 * order counts for nonfunctions in this snapshot comparison.
 */
export function equal(
  a: unknown,
  b: unknown,
  descriptors = false,
  origins?: WeakMap<object, object>,
): boolean {
  const ab = new Map<object, object>();
  const ba = new Map<object, object>();
  // The third says the two are methods on a pair of functions.
  const pending: [unknown, unknown, 'method'?][] = [[a, b]];
  const views: [ViewRange, ViewRange][] = [];
  const storedAB = new Map<object, object>();
  const storedBA = new Map<object, object>();
  const storageOfA = storages();
  const storageOfB = storages();
  const graphA = memoryGraph(a, storageOfA);
  const graphB = memoryGraph(b, storageOfB);
  while (pending.length > 0) {
    const [x, y, how] = pending.pop() as (typeof pending)[number];
    if (!reference(x) || !reference(y)) {
      if (!Object.is(x, y)) return false;
      continue;
    }
    if (typeof x !== typeof y) return false;
    if (typeof x === 'function' && origins === undefined && !sameCode(x, y, how === 'method'))
      return false;
    if (origins !== undefined && origins.get(y) !== x) return false;
    const paired = ab.get(x);
    if (paired !== undefined) {
      if (paired !== y) return false;
      continue;
    }
    if (ba.has(y)) return false;
    ab.set(x, y);
    ba.set(y, x);
    if (descriptors && Object.isExtensible(x) !== Object.isExtensible(y)) return false;
    if (Object.getPrototypeOf(x) !== Object.getPrototypeOf(y)) return false;
    const kind = brand(x);
    if (kind !== brand(y)) return false;
    if (
      kind === '[object Date]' &&
      !Object.is(Date.prototype.getTime.call(x), Date.prototype.getTime.call(y))
    )
      return false;
    if (
      kind === '[object RegExp]' &&
      (regexpSource.call(x) !== regexpSource.call(y) || regexFlags(x) !== regexFlags(y))
    )
      return false;
    if (kind === '[object ArrayBuffer]' || kind === '[object SharedArrayBuffer]') {
      const shared = kind === '[object SharedArrayBuffer]';
      const a = capacity(x, shared);
      const b = capacity(y, shared);
      if (a.flexible !== b.flexible || a.max !== b.max) return false;
      if (origins === undefined) {
        const from = storageOfA(x, kind);
        const to = storageOfB(y, kind);
        if ((storedAB.get(from) ?? to) !== to || (storedBA.get(to) ?? from) !== from) return false;
        storedAB.set(from, to);
        storedBA.set(to, from);
      }
      if (!sameBuffer(x, y)) return false;
    } else if (ArrayBuffer.isView(x)) {
      if (!ArrayBuffer.isView(y)) return false;
      const a = graphA.views.get(x) as ViewRange;
      const b = graphB.views.get(y) as ViewRange;
      if (a.name !== b.name || a.length !== b.length || brand(a.buffer) !== brand(b.buffer))
        return false;
      if (!sameView(x, y)) return false;
      if (graphA.held.has(a.storage) || graphB.held.has(b.storage)) {
        if (a.offset !== b.offset) return false;
        pending.push([a.buffer, b.buffer]);
      } else views.push([a, b]);
    } else if (ArrayBuffer.isView(y)) return false;
    if (kind === '[object Map]' || kind === '[object Set]') {
      const size = kind === '[object Map]' ? mapSize : setSize;
      const entries = kind === '[object Map]' ? Map.prototype.entries : Set.prototype.entries;
      if (size.call(x) !== size.call(y)) return false;
      const yi = entries.call(y);
      for (const [xk, xv] of entries.call(x)) {
        const [yk, yv] = yi.next().value as [unknown, unknown];
        pending.push([xk, yk], [xv, yv]);
      }
    }
    if (Array.isArray(x) !== Array.isArray(y)) return false;
    if (Array.isArray(x)) {
      if (x.length !== (y as unknown[]).length) return false;
      if (
        descriptors &&
        Object.getOwnPropertyDescriptor(x, 'length')?.writable !==
          Object.getOwnPropertyDescriptor(y, 'length')?.writable
      )
        return false;
    }
    const callable = typeof x === 'function';
    let kx = keysOf(x);
    let ky = keysOf(y);
    if (callable && origins !== undefined) {
      const kept = (k: PropertyKey) => !swapped(x, y, k, origins);
      kx = kx.filter(kept);
      ky = ky.filter(kept);
    }
    if (kx.length !== ky.length) return false;
    if (!callable && origins !== undefined && kx.some((key, i) => key !== ky[i])) return false;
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
      if ('value' in dx)
        pending.push([
          dx.value,
          dy.value,
          callable && typeof dx.value === 'function' ? 'method' : undefined,
        ]);
      else if (dx.get !== dy.get || dx.set !== dy.set) return false;
    }
  }
  return sameOverlaps(views);
}

/** Whether two buffers hold the same bytes, or are both detached. */
function sameBuffer(x: object, y: object): boolean {
  const gone = detached(x);
  if (gone || detached(y)) return gone === detached(y);
  return sameBytes(new Uint8Array(x as ArrayBufferLike), new Uint8Array(y as ArrayBufferLike));
}

/** Whether two views view the same bytes, or both lost theirs with their buffers. */
function sameView(v: ArrayBufferView, w: ArrayBufferView): boolean {
  const gone = detached(viewOf(v).buffer);
  if (gone || detached(viewOf(w).buffer)) return gone === detached(viewOf(w).buffer);
  return sameBytes(bytesOf(v), bytesOf(w));
}

/** The bytes a view views, its buffer being attached. */
function bytesOf(view: ArrayBufferView): Uint8Array {
  const { name, buffer, offset, length } = viewOf(view);
  return new Uint8Array(
    buffer,
    offset,
    name === undefined ? length : (typedBytes.call(view) as number),
  );
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/**
 * Whether a key on a function is a method since added, replaced or taken away, `y` being the
 * snapshot of `x`: that is code, not data.
 */
function swapped(x: object, y: object, key: PropertyKey, origins: WeakMap<object, object>) {
  const now = Object.getOwnPropertyDescriptor(x, key);
  const was = Object.getOwnPropertyDescriptor(y, key);
  const code = (d: PropertyDescriptor | undefined) =>
    d === undefined || !('value' in d) || typeof d.value === 'function';
  return code(now) && code(was) && (was === undefined || origins.get(was.value) !== now?.value);
}

/** Whether a callable carries data of its own, or on a method of it. */
function carriesData(fn: object): boolean {
  const met = new Set([fn]);
  for (const f of met)
    for (const [, { value }] of callableData(f)) {
      if (typeof value !== 'function') return true;
      met.add(value);
    }
  return false;
}

/**
 * Whether two callables are one function, or copies of one as far as can be seen: alike in source,
 * name, length and prototype. What a closure or a bind holds cannot be seen, so only one that
 * carries data, which a clone must copy, or a `method` on one may be a copy.
 */
function sameCode(x: object, y: object, method = false): boolean {
  const a = codeOf(x);
  const b = codeOf(y);
  if (a === b) return true;
  if (!method && !(carriesData(x) && carriesData(y))) return false;
  const text = Function.prototype.toString;
  const own = (fn: object, key: string) => Object.getOwnPropertyDescriptor(fn, key)?.value;
  return (
    !(isClass(a) || isClass(b)) &&
    text.call(a) === text.call(b) &&
    own(a, 'name') === own(b, 'name') &&
    own(a, 'length') === own(b, 'length') &&
    (own(a, 'prototype') === own(b, 'prototype') ||
      (untouched(a) &&
        untouched(b) &&
        Object.getPrototypeOf(own(a, 'prototype')) === Object.getPrototypeOf(own(b, 'prototype'))))
  );
}

/** Whether a function's `prototype` holds only what every `function` is given on one, whatever it inherits. */
function untouched(fn: object): boolean {
  const proto: unknown = Object.getOwnPropertyDescriptor(fn, 'prototype')?.value;
  return (
    typeof proto === 'object' &&
    proto !== null &&
    Reflect.ownKeys(proto).every(
      (key) => key === 'constructor' && Object.getOwnPropertyDescriptor(proto, key)?.value === fn,
    )
  );
}

/** Whether a callable carries data that can change. A method on it is code, though what the method carries is looked through. */
function mutableCallable(fn: object): boolean {
  for (const [, data] of callableData(fn))
    if (typeof data.value !== 'function' && (data.writable || data.configurable)) return true;
  return false;
}

/** What `x` holds, each with its path from `at`: own data properties, map keys and entries, set entries, and a view's buffer. */
function* partsOf(x: object, at: string, buffers = true): Generator<[unknown, string]> {
  if (typeof x === 'function') {
    for (const [key, data] of callableData(x))
      yield [data.value, typeof key === 'symbol' ? `${at}[${String(key)}]` : `${at}.${key}`];
    return;
  }
  const kind = brand(x);
  if (kind === '[object Map]') {
    let i = 0;
    for (const [k, v] of Map.prototype.entries.call(x)) {
      yield [k, `${at} key ${i}`];
      yield [v, `${at} entry ${i++}`];
    }
  } else if (kind === '[object Set]') {
    let i = 0;
    for (const entry of Set.prototype.values.call(x)) yield [entry, `${at} entry ${i++}`];
  } else if (ArrayBuffer.isView(x)) {
    const { buffer } = viewOf(x);
    if (buffers || Reflect.ownKeys(buffer).length > 0) yield [buffer, `${at}.buffer`];
  }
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
  !ArrayBuffer.isView(x) &&
  ![
    '[object Map]',
    '[object Set]',
    '[object WeakMap]',
    '[object WeakSet]',
    '[object Date]',
    '[object ArrayBuffer]',
    '[object SharedArrayBuffer]',
  ].includes(brand(x));

/**
 * Different SharedArrayBuffer wrappers can address the same bytes, so a byte changed through one is
 * looked for through the other, then restored. Another thread can write that byte meanwhile, and put
 * the probe back before it is looked at again, so no single probe decides. Each flips other bits, so a
 * source that happens to hold, or be given, one probe's value does not hold the next. The two are
 * apart where more undisturbed probes went unseen in the source than it followed; a tie, as when
 * every probe is disturbed, is taken as shared.
 */
function sameStorage(a: object, b: object): boolean {
  const source = new Uint8Array(a as SharedArrayBuffer);
  const copy = new Uint8Array(b as SharedArrayBuffer);
  if (source.length === 0 || source.length !== copy.length) return false;
  let followed = 0;
  let unseen = 0;
  for (const mask of [255, 1, 2, 4]) {
    const original = Atomics.xor(copy, 0, mask);
    const probe = original ^ mask;
    const seen = Atomics.load(source, 0);
    const undisturbed = Atomics.load(copy, 0) === probe;
    Atomics.compareExchange(copy, 0, probe, original);
    if (seen === probe) followed++;
    else if (undisturbed) unseen++;
  }
  return unseen <= followed;
}

/**
 * Answers for each object of one graph the first met on its storage: itself, except for a shared
 * buffer on the memory of one met before. Only a graph's second shared buffer is probed.
 */
function storages(): (x: object, kind?: string) => object {
  const first = new Map<object, object>();
  return (x, kind = brand(x)) => {
    if (kind !== '[object SharedArrayBuffer]') return x;
    let storage = first.get(x);
    if (storage === undefined) {
      storage = x;
      for (const [met, of] of first)
        if (met === of && sameStorage(met, x)) {
          storage = met;
          break;
        }
      first.set(x, storage);
    }
    return storage;
  };
}

interface ViewRange extends ReturnType<typeof viewOf> {
  storage: object;
  bytes: number;
}

function rangeOf(view: ArrayBufferView, storageOf: ReturnType<typeof storages>): ViewRange {
  const range = viewOf(view);
  return {
    ...range,
    storage: storageOf(range.buffer),
    bytes: range.name === undefined ? range.length : (typedBytes.call(view) as number),
  };
}

function memoryGraph(root: unknown, storageOf: ReturnType<typeof storages>) {
  const seen = new Set<object>();
  const held = new Set<object>();
  const views = new Map<object, ViewRange>();
  const pending = [root];
  while (pending.length > 0) {
    const value = pending.pop();
    if (!reference(value) || seen.has(value)) continue;
    seen.add(value);
    if (ArrayBuffer.isView(value)) views.set(value, rangeOf(value, storageOf));
    else {
      const kind = brand(value);
      if (kind === '[object ArrayBuffer]' || kind === '[object SharedArrayBuffer]')
        held.add(storageOf(value, kind));
    }
    for (const [part] of partsOf(value, '', false)) pending.push(part);
  }
  return { seen, held, views };
}

function endOf(range: ViewRange): number {
  return range.offset + range.bytes;
}

function groupedRanges<T>(values: Iterable<T>, rangeOf: (value: T) => ViewRange): Map<object, T[]> {
  const groups = new Map<object, T[]>();
  for (const value of values) {
    const range = rangeOf(value);
    if (range.bytes === 0) continue;
    const group = groups.get(range.storage);
    if (group === undefined) groups.set(range.storage, [value]);
    else group.push(value);
  }
  for (const group of groups.values()) group.sort((a, b) => rangeOf(a).offset - rangeOf(b).offset);
  return groups;
}

function compactViews(graph: ReturnType<typeof memoryGraph>) {
  const compact = new Map<object, { buffer: ArrayBufferLike; start: number }>();
  const ranges = [...graph.views].filter(
    ([, range]) => !graph.held.has(range.storage) && !detached(range.buffer),
  );
  const groups = groupedRanges(ranges, ([, range]) => range);
  for (const [view, range] of ranges) {
    if (range.bytes !== 0) continue;
    const BufferType =
      brand(range.buffer) === '[object SharedArrayBuffer]' ? SharedArrayBuffer : ArrayBuffer;
    compact.set(view, { buffer: new BufferType(0), start: range.offset });
  }
  for (const group of groups.values()) {
    let first = 0;
    while (first < group.length) {
      const [, range] = group[first] as [object, ViewRange];
      const start = Math.floor(range.offset / 8) * 8;
      let end = endOf(range);
      let last = first + 1;
      while (last < group.length) {
        const [, next] = group[last] as [object, ViewRange];
        if (next.offset >= end) break;
        end = Math.max(end, endOf(next));
        last++;
      }
      const BufferType =
        brand(range.buffer) === '[object SharedArrayBuffer]' ? SharedArrayBuffer : ArrayBuffer;
      const buffer = new BufferType(end - start);
      new Uint8Array(buffer).set(
        new Uint8Array(range.buffer, range.offset, end - range.offset),
        range.offset - start,
      );
      for (; first < last; first++) compact.set(group[first]?.[0] as object, { buffer, start });
    }
  }
  return compact;
}

function sameOverlaps(pairs: [ViewRange, ViewRange][]): boolean {
  // Every overlap in either graph must occur at the same offsets in its paired ranges.
  for (const side of [0, 1] as const) {
    const other = side === 0 ? 1 : 0;
    for (const group of groupedRanges(pairs, (pair) => pair[side]).values()) {
      for (let i = 0; i < group.length; i++) {
        const first = group[i] as [ViewRange, ViewRange];
        const a = first[side];
        const x = first[other];
        for (let j = i + 1; j < group.length; j++) {
          const second = group[j] as [ViewRange, ViewRange];
          const b = second[side];
          if (b.offset >= endOf(a)) break;
          const y = second[other];
          if (x.storage !== y.storage || y.offset - x.offset !== b.offset - a.offset) return false;
        }
      }
    }
  }
  return true;
}

/** References reachable through data properties and collection entries. */
export function referencesIn(root: unknown): Set<object> {
  const seen = new Set<object>();
  const pending = [root];
  while (pending.length > 0) {
    const value = pending.pop();
    if (!reference(value) || seen.has(value)) continue;
    seen.add(value);
    for (const [part] of partsOf(value, '')) pending.push(part);
  }
  return seen;
}

/**
 * Where a copy holds an object reachable from its source rather than its own, as a path from
 * `name`; undefined when it holds none. A frozen object can be shared, as nothing can change it,
 * but what it holds is looked through, and a frozen map, set, date or buffer still changes.
 */
export function sharedIn(copy: unknown, source: unknown, name: string): string | undefined {
  const storageOf = storages();
  const theirs = memoryGraph(source, storageOf);
  const ranges = groupedRanges(theirs.views.values(), (range) => range);
  const met = new Set<object>();
  const root = function* (): Generator<[unknown, string]> {
    yield [copy, name];
  };
  const path = [root()];
  while (path.length > 0) {
    const next = path[path.length - 1]?.next();
    if (next === undefined || next.done) {
      path.pop();
      continue;
    }
    const [x, at] = next.value;
    if (!reference(x)) continue;
    if (theirs.seen.has(x) && (typeof x === 'function' ? mutableCallable(x) : !inert(x))) return at;
    if (met.has(x)) continue;
    met.add(x);
    if (ArrayBuffer.isView(x)) {
      const range = rangeOf(x, storageOf);
      if (
        range.bytes > 0 &&
        (theirs.held.has(range.storage) ||
          ranges
            .get(range.storage)
            ?.some((source) => source.offset < endOf(range) && range.offset < endOf(source)))
      )
        return `${at}.buffer`;
    } else {
      const kind = brand(x);
      if (kind === '[object ArrayBuffer]' || kind === '[object SharedArrayBuffer]') {
        const storage = storageOf(x, kind);
        if (theirs.held.has(storage) || ranges.has(storage)) return at;
      }
    }
    path.push(partsOf(x, at, false));
  }
  return undefined;
}
