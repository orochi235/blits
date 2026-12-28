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
  return equal(a, b, new Map(), new Map(), true);
}

/** Whether the indexed prefix compares as one graph, including sharing between entries. */
export function pairOutputPrefix(from: unknown[], to: unknown[]): Map<object, object> | undefined {
  if (to.length < from.length) return undefined;
  const left = new Map<object, object>([[from, to]]);
  const right = new Map<object, object>([[to, from]]);
  for (let i = 0; i < from.length; i++) {
    const has = Object.hasOwn(from, i);
    if (has !== Object.hasOwn(to, i) || (has && !equal(from[i], to[i], left, right, true)))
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
  output = false,
): boolean {
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null)
    return Object.is(a, b);
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (left.has(a) || right.has(b)) return left.get(a) === b && right.get(b) === a;
  left.set(a, b);
  right.set(b, a);
  if (!output && Object.is(a, b)) return true;

  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (a instanceof RegExp && b instanceof RegExp)
    return a.source === b.source && a.flags === b.flags;
  if (a instanceof Map && b instanceof Map)
    return a.size === b.size && equal([...a], [...b], left, right, output);
  if (a instanceof Set && b instanceof Set)
    return a.size === b.size && equal([...a], [...b], left, right, output);
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b))
    return (
      a.byteOffset === b.byteOffset &&
      a.byteLength === b.byteLength &&
      equal(a.buffer, b.buffer, left, right, output)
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
      (output || a.stack === b.stack) &&
      Object.hasOwn(a, 'cause') === Object.hasOwn(b, 'cause') &&
      equal(a.cause, b.cause, left, right, output)
    );
  if (isBoxed(a)) return Object.is(a.valueOf(), b.valueOf());
  // A clone keeps this method only on a platform type such as `DOMRect`, which lists its fields by it.
  const { toJSON } = a as { toJSON?: unknown };
  if (typeof toJSON === 'function')
    return equal(toJSON.call(a), toJSON.call(b), left, right, output);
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
          equal(a.data, b.data, left, right, output)
        );
      return output;
    }
  }
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  return (
    ak.length === bk.length &&
    ak.every(
      (k, i) =>
        (output ? Object.prototype.propertyIsEnumerable.call(b, k) : k === bk[i]) &&
        equal(
          (a as Record<string, unknown>)[k],
          (b as Record<string, unknown>)[k],
          left,
          right,
          output,
        ),
    )
  );
}

/** ES2024's fields of a buffer, which the package's `lib` does not type. */
type Buffer = ArrayBufferLike & {
  readonly maxByteLength?: number;
  readonly resizable?: boolean;
  readonly growable?: boolean;
};

function isBuffer(v: object): v is Buffer {
  return (
    v instanceof ArrayBuffer ||
    (typeof SharedArrayBuffer !== 'undefined' && v instanceof SharedArrayBuffer)
  );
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
