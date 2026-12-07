type Drained = ReadonlyMap<unknown, { extra: number }>;

const draining = new WeakMap<object, Map<string, Set<Drained>>>();

/** Drivers register only while they have an attachment eligible for that tag. */
export function register(mix: object, tag: string, driver: Drained): void {
  let tags = draining.get(mix);
  if (tags === undefined) {
    tags = new Map();
    draining.set(mix, tags);
  }
  let set = tags.get(tag);
  if (set === undefined) {
    set = new Set();
    tags.set(tag, set);
  }
  set.add(driver);
}

export function unregister(mix: object, tag: string, driver: Drained): void {
  const tags = draining.get(mix);
  const set = tags?.get(tag);
  if (set?.delete(driver) && set.size === 0) tags?.delete(tag);
  if (tags?.size === 0) draining.delete(mix);
}

export function drainers(mix: object, tag: string): ReadonlySet<Drained> | undefined {
  return draining.get(mix)?.get(tag);
}

export function wholeCount(value: unknown): number {
  if (typeof value !== 'number') return 0;
  const n = Math.floor(value);
  return n > 0 && Number.isSafeInteger(n) ? n : 0;
}
