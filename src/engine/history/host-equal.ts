import { plainObject } from '../mix/debug/clone.js';

declare function structuredClone<T>(value: T): T;

/**
 * Whether serialized host fields describe the same values and object references. It tells apart
 * every type `structuredClone` copies by value; one that cannot be read at once, as a `Blob`, reads
 * as changed.
 */
export function same(a: unknown, b: unknown): boolean {
  return equal(a, b, new Map(), new Map());
}

/**
 * Checker output ignores own-key insertion order and Error stacks, and accepts opaque values
 * of the same clone type when their contents cannot be compared synchronously.
 */
export function sameOutput(a: unknown, b: unknown): boolean {
  return equalOutput(a, b, new Map(), new Map());
}

/** Whether the indexed prefix compares as one graph, including sharing between entries. */
export function pairOutputPrefix(from: unknown[], to: unknown[]): Map<object, object> | undefined {
  if (to.length < from.length) return undefined;
  const left = new Map<object, object>([[from, to]]);
  const right = new Map<object, object>([[to, from]]);
  for (let i = 0; i < from.length; i++) {
    const has = Object.hasOwn(from, i);
    if (has !== Object.hasOwn(to, i) || (has && !equalOutput(from[i], to[i], left, right, from)))
      return undefined;
  }
  right.delete(to);
  return right;
}

function equal(
  a: unknown,
  b: unknown,
  left: Map<object, object>,
  right: Map<object, object>,
): boolean {
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null)
    return Object.is(a, b);
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (left.has(a) || right.has(b)) return left.get(a) === b && right.get(b) === a;
  left.set(a, b);
  right.set(b, a);
  if (Object.is(a, b)) return true;

  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (a instanceof RegExp && b instanceof RegExp)
    return a.source === b.source && a.flags === b.flags;
  if (a instanceof Map && b instanceof Map)
    return a.size === b.size && equal([...a], [...b], left, right);
  if (a instanceof Set && b instanceof Set)
    return a.size === b.size && equal([...a], [...b], left, right);
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b))
    return (
      a.byteOffset === b.byteOffset &&
      a.byteLength === b.byteLength &&
      equal(a.buffer, b.buffer, left, right) &&
      sameViewExtent(a, b)
    );
  if (isBuffer(a) && isBuffer(b)) {
    if (
      a.byteLength !== b.byteLength ||
      a.maxByteLength !== b.maxByteLength ||
      a.resizable !== b.resizable ||
      a.growable !== b.growable
    )
      return false;
    const bytes = new Uint8Array(b);
    return new Uint8Array(a).every((n, i) => n === bytes[i]);
  }
  if (a instanceof Error && b instanceof Error)
    return (
      a.name === b.name &&
      a.message === b.message &&
      a.stack === b.stack &&
      Object.hasOwn(a, 'cause') === Object.hasOwn(b, 'cause') &&
      equal(a.cause, b.cause, left, right)
    );
  if (isBoxed(a)) return Object.is(a.valueOf(), b.valueOf());
  // A clone keeps this method only on a platform type such as `DOMRect`, which lists its fields by it.
  const { toJSON } = a as { toJSON?: unknown };
  if (!plainObject(a) && !Array.isArray(a) && typeof toJSON === 'function')
    return equal(toJSON.call(a), toJSON.call(b), left, right);
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
  } else {
    const proto = Object.getPrototypeOf(a);
    if (proto !== null && proto !== Object.prototype) {
      if (typeof ImageData !== 'undefined' && a instanceof ImageData && b instanceof ImageData)
        return (
          a.width === b.width &&
          a.height === b.height &&
          a.colorSpace === b.colorSpace &&
          a.pixelFormat === b.pixelFormat &&
          equal(a.data, b.data, left, right)
        );
      return false;
    }
  }
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  return (
    ak.length === bk.length &&
    ak.every(
      (k, i) =>
        k === bk[i] &&
        equal((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], left, right),
    )
  );
}

/** ES2024's fields of a buffer, which the package's `lib` does not type. */
type Buffer = ArrayBufferLike & {
  readonly maxByteLength?: number;
  readonly resizable?: boolean;
  readonly detached?: boolean;
  readonly growable?: boolean;
};

function isBuffer(v: object): v is Buffer {
  return (
    v instanceof ArrayBuffer ||
    (typeof SharedArrayBuffer !== 'undefined' && v instanceof SharedArrayBuffer)
  );
}

type Resizable = ArrayBuffer & { readonly maxByteLength: number; resize(length: number): void };

/** Equal extents can diverge after a resize. Shrink a copy to the view's start, or grow an empty view. */
function sameViewExtent(a: ArrayBufferView, b: ArrayBufferView): boolean {
  const buffer = a.buffer as Buffer;
  if (!buffer.resizable) return true;
  const unit = a instanceof DataView ? 1 : (a as Uint8Array).BYTES_PER_ELEMENT;
  const start = a.byteOffset;
  const length = a.byteLength;
  if (buffer.byteLength - start - length >= unit) return true;
  const size = length > 0 ? start : start + unit;
  if (size > (buffer as Resizable).maxByteLength) return true;
  return resizedExtent(a, size) === resizedExtent(b, size);
}

function resizedExtent(view: ArrayBufferView, size: number): number {
  const copy = structuredClone(view);
  (copy.buffer as Resizable).resize(size);
  try {
    if (!(copy instanceof DataView)) Uint8Array.prototype.values.call(copy);
    return copy.byteLength;
  } catch {
    return -1;
  }
}

function detached(buffer: Buffer): boolean {
  if (buffer.detached !== undefined) return buffer.detached;
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength !== 0) return false;
  try {
    new Uint8Array(buffer);
    return false;
  } catch {
    return true;
  }
}

function isBoxed(v: object): boolean {
  return v instanceof Number || v instanceof String || v instanceof Boolean || v instanceof BigInt;
}

/** The browser type's observable image fields, without bringing DOM types into the engine. */
declare const ImageData: new (
  ...args: never[]
) => {
  readonly width: number;
  readonly height: number;
  readonly colorSpace: string;
  readonly pixelFormat?: string;
  readonly data: ArrayBufferView;
};

/** The fields a structured output exposes for comparison and diagnostics. */
export interface OutputParts {
  readonly name: string;
  readonly fields: ReadonlyMap<PropertyKey, unknown>;
  /** Buffer contents have values but no separate identity within the graph. */
  readonly bytes?: Uint8Array;
}

/** Native values do not expose their contents through enumerable fields. */
const geometry = [
  'DOMPoint',
  'DOMPointReadOnly',
  'DOMRect',
  'DOMRectReadOnly',
  'DOMMatrix',
  'DOMMatrixReadOnly',
  'DOMQuad',
];

function geometryJSON(value: object): (() => unknown) | undefined {
  const globals = globalThis as unknown as Record<
    string,
    { prototype: { toJSON?: () => unknown } } | undefined
  >;
  const proto = Object.getPrototypeOf(value);
  for (const name of geometry) {
    const platform = globals[name]?.prototype;
    if (platform !== undefined && platform === proto) return platform.toJSON;
  }
  return undefined;
}

export function outputParts(value: object): OutputParts | undefined {
  const parts = (name: string, fields: [PropertyKey, unknown][]): OutputParts => ({
    name,
    fields: new Map(fields),
  });
  if (value instanceof Date) return parts('Date', [['time', value.getTime()]]);
  if (value instanceof RegExp)
    return parts('RegExp', [
      ['source', value.source],
      ['flags', value.flags],
    ]);
  if (value instanceof Map) {
    const fields = new Map<PropertyKey, unknown>();
    let i = 0;
    for (const [key, item] of value) {
      fields.set(`[${i}].key`, key);
      fields.set(`[${i++}].value`, item);
    }
    return { name: 'Map', fields };
  }
  if (value instanceof Set) {
    const fields = new Map<PropertyKey, unknown>();
    let i = 0;
    for (const item of value) fields.set(`[${i++}]`, item);
    return { name: 'Set', fields };
  }
  if (ArrayBuffer.isView(value)) {
    const { buffer } = value;
    const fields: [PropertyKey, unknown][] = [['buffer', buffer]];
    if (!detached(buffer))
      fields.unshift(['byteOffset', value.byteOffset], ['byteLength', value.byteLength]);
    return parts(Object.prototype.toString.call(value).slice(8, -1), fields);
  }
  if (isBuffer(value)) {
    const buffer = parts(Object.prototype.toString.call(value).slice(8, -1), [
      ['byteLength', value.byteLength],
      ['maxByteLength', value.maxByteLength],
      ['resizable', value.resizable],
      ['growable', value.growable],
    ]);
    return detached(value) ? buffer : { ...buffer, bytes: new Uint8Array(value) };
  }
  if (value instanceof Error) {
    const error = parts('Error', [
      ['name', value.name],
      ['message', value.message],
    ]);
    if (Object.hasOwn(value, 'cause'))
      return parts('Error', [...error.fields, ['cause', value.cause]]);
    return error;
  }
  if (isBoxed(value))
    return parts(Object.prototype.toString.call(value).slice(8, -1), [['value', value.valueOf()]]);
  if (Array.isArray(value) || plainObject(value)) return undefined;
  const toJSON = geometryJSON(value);
  if (toJSON !== undefined)
    return parts(Object.prototype.toString.call(value).slice(8, -1), [
      ['value', toJSON.call(value)],
    ]);
  if (typeof ImageData !== 'undefined' && value instanceof ImageData)
    return parts('ImageData', [
      ['width', value.width],
      ['height', value.height],
      ['colorSpace', value.colorSpace],
      ['pixelFormat', value.pixelFormat],
      ['data', value.data],
    ]);
  return parts(Object.prototype.toString.call(value).slice(8, -1), []);
}

export function outputKeys(value: object): PropertyKey[] {
  const keys: PropertyKey[] = Object.keys(value);
  for (const key of Object.getOwnPropertySymbols(value))
    if (Object.prototype.propertyIsEnumerable.call(value, key)) keys.push(key);
  return keys;
}

function equalOutput(
  a: unknown,
  b: unknown,
  left: Map<object, object>,
  right: Map<object, object>,
  root?: object,
): boolean {
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null)
    return Object.is(a, b);
  if (a === root || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (left.has(a) || right.has(b)) return left.get(a) === b && right.get(b) === a;
  left.set(a, b);
  right.set(b, a);

  const ap = outputParts(a);
  const bp = outputParts(b);
  if (ap !== undefined || bp !== undefined) {
    if (
      ap === undefined ||
      bp === undefined ||
      ap.name !== bp.name ||
      ap.fields.size !== bp.fields.size ||
      ap.bytes?.length !== bp.bytes?.length
    )
      return false;
    if (ap.bytes !== undefined && !ap.bytes.every((n, i) => n === bp.bytes?.[i])) return false;
    for (const [key, value] of ap.fields)
      if (!bp.fields.has(key) || !equalOutput(value, bp.fields.get(key), left, right, root))
        return false;
    return true;
  }
  if (Array.isArray(a) && a.length !== (b as unknown[]).length) return false;
  const keys = outputKeys(a);
  return (
    keys.length === outputKeys(b).length &&
    keys.every(
      (key) =>
        Object.prototype.propertyIsEnumerable.call(b, key) &&
        equalOutput(
          (a as Record<PropertyKey, unknown>)[key],
          (b as Record<PropertyKey, unknown>)[key],
          left,
          right,
          root,
        ),
    )
  );
}
