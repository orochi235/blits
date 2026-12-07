interface Reads {
  objects: WeakSet<object>;
  values: Set<unknown>;
}

/** Reads made before the mix starts linking subjects into its chains. */
const reads = new WeakMap<object, Reads>();

function reference(subject: unknown): subject is object {
  return (typeof subject === 'object' && subject !== null) || typeof subject === 'function';
}

export function readEarly(mix: object, subject: unknown): void {
  let r = reads.get(mix);
  if (r === undefined) {
    r = { objects: new WeakSet(), values: new Set() };
    reads.set(mix, r);
  }
  if (reference(subject)) r.objects.add(subject);
  else r.values.add(subject);
}

export function wasReadEarly(mix: object, subject: unknown): boolean {
  const r = reads.get(mix);
  return r !== undefined && (reference(subject) ? r.objects.has(subject) : r.values.has(subject));
}
