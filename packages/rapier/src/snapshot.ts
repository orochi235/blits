/** Copies Rapier descriptions and shapes while retaining the prototypes Rapier reads. */
export function snapshot<T>(value: T, seen = new WeakMap<object, object>()): T {
  if (value === null || typeof value !== 'object') return value;
  const existing = seen.get(value);
  if (existing !== undefined) return existing as T;
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return structuredClone(value);
  const copy: object = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);
  for (const key of Reflect.ownKeys(value)) {
    const property = Object.getOwnPropertyDescriptor(value, key) as PropertyDescriptor;
    if ('value' in property) property.value = snapshot(property.value, seen);
    Object.defineProperty(copy, key, property);
  }
  return copy as T;
}

/**
 * Copies a rigid body's description, all but its `userData`: that is the host's own, of any kind,
 * and Rapier keeps it by reference.
 */
export function snapshotBody(desc: unknown): unknown {
  const seen = new WeakMap<object, object>();
  const { userData } = (desc ?? {}) as { userData?: unknown };
  if (typeof userData === 'object' && userData !== null) seen.set(userData, userData);
  return snapshot(desc, seen);
}
