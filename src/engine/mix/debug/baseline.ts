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
    if (seen.raw.has(value)) {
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
    // An intact container outside this split still points to the fresh object.
    if (fresh !== node) {
      const parents = seen.raw.get(fresh);
      if (parents != null) {
        if (!pairs.has(parents.first)) return undefined;
        if (parents.more !== undefined)
          for (const parent of parents.more) if (!pairs.has(parent)) return undefined;
      }
    }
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

  constructor(readonly raw: ReadonlyMap<object, RawParents>) {
    super();
  }

  override set(source: object, node: unknown): this {
    this.sources.delete(this.get(source));
    this.sources.set(node, source);
    return super.set(source, node);
  }
}

type RawParents = { first: object; more?: object[] } | null;

/** Objects reachable through intact containers, with their incoming edges inside those containers. */
function rawParts(value: unknown): Map<object, RawParents> {
  const raw = new Map<object, RawParents>();
  const seen = new Set<object>();
  const visit = (item: unknown, parent?: object): void => {
    if (typeof item !== 'object' || item === null) return;
    const plain = Array.isArray(item) || Object.getPrototypeOf(item) === Object.prototype;
    const intact = !plain || parent !== undefined;
    if (intact) {
      const prior = raw.get(item);
      if (prior !== undefined) {
        if (parent !== undefined) {
          if (prior === null) raw.set(item, { first: parent });
          else {
            prior.more ??= [];
            prior.more.push(parent);
          }
        }
        return;
      }
      raw.set(item, parent === undefined ? null : { first: parent });
    } else {
      if (seen.has(item)) return;
      seen.add(item);
    }
    const inside = intact ? item : undefined;
    if (plain) {
      for (const key of outputKeys(item))
        visit((item as Record<PropertyKey, unknown>)[key], inside);
    } else {
      const native = outputParts(item);
      if (native !== undefined) for (const field of native.fields.values()) visit(field, inside);
    }
  };
  visit(value);
  return raw;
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
  private readonly path = new Path(this.saved);
  private readonly frames: unknown[] = [];

  push(value: unknown): void {
    const seen = new Seen(rawParts(value));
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
