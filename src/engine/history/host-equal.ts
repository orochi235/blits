/** Whether serialized host fields describe the same values and object references. */
export function same(a: unknown, b: unknown): boolean {
  return equal(a, b, new Map(), new Map());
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
      equal(a.buffer, b.buffer, left, right)
    );
  if (a instanceof ArrayBuffer && b instanceof ArrayBuffer) {
    const bytes = new Uint8Array(b);
    return a.byteLength === b.byteLength && new Uint8Array(a).every((n, i) => n === bytes[i]);
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
  } else {
    const proto = Object.getPrototypeOf(a);
    if (proto !== null && proto !== Object.prototype) return false;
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
