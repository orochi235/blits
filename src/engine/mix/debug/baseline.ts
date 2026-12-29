import { outputKeys, outputParts, pairOutputPrefix } from '../../history/host-equal.js';

/** A snapshot keeps the shared prefix and its own length. A divergence starts a new prefix. */
class ArrayFrame {
  constructor(
    readonly entries: unknown[],
    readonly length: number,
  ) {}
}

class RecordFrame {
  readonly entries = new Map<PropertyKey, unknown>();

  constructor(readonly length: number | undefined) {}
}

/** The previous array and its shared storage at one path in the output. */
class Path {
  private prefix: Prefix | undefined;
  private readonly children = new Map<PropertyKey, Path>();

  constructor(private readonly saved: WeakMap<object, unknown>) {}

  save(value: unknown, seen: Seen): unknown {
    if (typeof value !== 'object' || value === null) {
      this.prefix = undefined;
      this.children.clear();
      return value;
    }
    const had = seen.get(value);
    if (had !== undefined) return had;
    if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) {
      this.prefix = undefined;
      this.children.clear();
      seen.set(value, value);
      return value;
    }
    if (Array.isArray(value) && indexed(value)) return this.saveArray(value, seen);

    this.prefix = undefined;
    const frame = new RecordFrame(Array.isArray(value) ? value.length : undefined);
    seen.set(value, frame);
    let changed = false;
    for (const key of outputKeys(value)) {
      const item = (value as Record<PropertyKey, unknown>)[key];
      const saved = this.saveChild(key, item, seen);
      changed ||= saved !== item;
      frame.entries.set(key, saved);
    }
    this.forgetAbsent(value);
    if (changed) return frame;
    seen.set(value, value);
    return value;
  }

  private saveArray(value: unknown[], seen: Seen): ArrayFrame {
    const prev = this.prefix;
    const shared = prev === undefined ? undefined : reusePrefix(prev, value, seen, this.saved);
    const entries = shared ?? new Array(value.length);
    const frame = new ArrayFrame(entries, value.length);
    seen.set(value, frame);
    entries.length = value.length;
    for (
      let i = shared !== undefined && prev !== undefined ? prev.value.length : 0;
      i < value.length;
      i++
    )
      if (Object.hasOwn(value, i)) entries[i] = this.saveChild(String(i), value[i], seen);
    if (shared === undefined) this.forgetAbsent(value);
    this.prefix = { value, entries };
    return frame;
  }

  private saveChild(key: PropertyKey, value: unknown, seen: Seen): unknown {
    if (typeof value !== 'object' || value === null) {
      this.children.delete(key);
      return value;
    }
    let child = this.children.get(key);
    if (child === undefined) {
      child = new Path(this.saved);
      this.children.set(key, child);
    }
    return child.save(value, seen);
  }

  private forgetAbsent(value: object): void {
    for (const key of this.children.keys())
      if (!Object.hasOwn(value, key)) this.children.delete(key);
  }
}

interface Prefix {
  value: unknown[];
  entries: unknown[];
}

/** Reuses the stored nodes wherever the new frame refers to an object already in its prefix. */
function reusePrefix(
  prev: Prefix,
  value: unknown[],
  seen: Seen,
  saved: WeakMap<object, unknown>,
): unknown[] | undefined {
  const pairs = pairOutputPrefix(prev.value, value);
  if (pairs === undefined) return undefined;
  for (const [fresh, old] of pairs) {
    const node = saved.get(old) ?? old;
    const existing = seen.get(fresh);
    const owner = seen.sources.get(node);
    if ((existing !== undefined && existing !== node) || (owner !== undefined && owner !== fresh))
      return undefined;
  }
  for (const [fresh, old] of pairs) seen.set(fresh, saved.get(old) ?? old);
  return prev.entries;
}

/** One frame’s correspondence must be one-to-one in both directions, across all paths. */
class Seen extends Map<object, unknown> {
  readonly sources = new Map<unknown, object>();

  override set(source: object, node: unknown): this {
    this.sources.delete(this.get(source));
    this.sources.set(node, source);
    return super.set(source, node);
  }
}

/**
 * An opaque container is kept intact. If a reference crosses its boundary, rebuilding only the
 * plain-data half could split that reference. Keep such snapshots intact as a whole.
 */
function canSave(value: unknown, owners: Map<object, object | undefined>, owner?: object): boolean {
  if (typeof value !== 'object' || value === null) return true;
  const traversable = Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype;
  if (!traversable) owner ??= value;
  if (owners.has(value)) return owners.get(value) === owner;
  owners.set(value, owner);
  if (!traversable) {
    const native = outputParts(value);
    if (native !== undefined)
      for (const field of native.fields.values()) if (!canSave(field, owners, owner)) return false;
  } else {
    for (const key of outputKeys(value))
      if (!canSave((value as Record<PropertyKey, unknown>)[key], owners, owner)) return false;
  }
  return true;
}

function rebuild(f: unknown, seen: Map<object, unknown>): unknown {
  if (!(f instanceof ArrayFrame || f instanceof RecordFrame)) return f;
  const had = seen.get(f);
  if (had !== undefined) return had;
  if (f instanceof ArrayFrame) {
    const array = new Array(f.length);
    seen.set(f, array);
    for (let i = 0; i < f.length; i++)
      if (Object.hasOwn(f.entries, i)) array[i] = rebuild(f.entries[i], seen);
    return array;
  }
  const out = f.length === undefined ? {} : new Array(f.length);
  seen.set(f, out);
  for (const [key, value] of f.entries)
    Object.defineProperty(out, key, {
      value: rebuild(value, seen),
      writable: true,
      enumerable: true,
      configurable: true,
    });
  return out;
}

/** A run’s outputs with append-only prefixes shared at every path. */
export class Baseline {
  private readonly saved = new WeakMap<object, unknown>();
  private path = new Path(this.saved);
  private readonly frames: unknown[] = [];

  push(value: unknown): void {
    if (!canSave(value, new Map())) {
      this.path = new Path(this.saved);
      this.frames.push(value);
      return;
    }
    const seen = new Seen();
    this.frames.push(this.path.save(value, seen));
    for (const [source, node] of seen) this.saved.set(source, node);
  }

  at(f: number): unknown {
    return rebuild(this.frames[f], new Map());
  }
}

/** Checks for extra enumerable keys that a reconstructed array would lose. */
function indexed(v: unknown[]): boolean {
  return outputKeys(v).every((key) => {
    if (typeof key !== 'string') return false;
    const i = Number(key);
    return Number.isInteger(i) && i >= 0 && i < v.length && String(i) === key;
  });
}
