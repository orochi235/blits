import { same } from '../../history/history.js';

/** A snapshot keeps the shared prefix and its own length. A divergence starts a new prefix. */
class ArrayFrame {
  constructor(
    readonly entries: unknown[],
    readonly length: number,
  ) {}
}

class RecordFrame {
  readonly entries = new Map<string, unknown>();

  constructor(readonly length: number | undefined) {}
}

/** The previous array and its shared storage at one path in the output. */
class Path {
  private prefix: { value: unknown[]; entries: unknown[] } | undefined;
  private readonly children = new Map<string, Path>();

  save(value: unknown, seen: Map<object, unknown>): unknown {
    if (
      typeof value !== 'object' ||
      value === null ||
      (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype)
    ) {
      this.prefix = undefined;
      this.children.clear();
      return value;
    }
    const had = seen.get(value);
    if (had !== undefined) return had;
    if (Array.isArray(value) && indexed(value)) return this.saveArray(value, seen);

    this.prefix = undefined;
    const frame = new RecordFrame(Array.isArray(value) ? value.length : undefined);
    seen.set(value, frame);
    let changed = false;
    for (const key of Object.keys(value)) {
      const item = (value as Record<string, unknown>)[key];
      const saved = this.saveChild(key, item, seen);
      changed ||= saved !== item;
      frame.entries.set(key, saved);
    }
    this.forgetAbsent(value);
    if (changed) return frame;
    seen.set(value, value);
    return value;
  }

  private saveArray(value: unknown[], seen: Map<object, unknown>): ArrayFrame {
    const prev = this.prefix;
    const extend = prev !== undefined && extends_(prev.value, value);
    const entries = extend ? prev.entries : new Array(value.length);
    const frame = new ArrayFrame(entries, value.length);
    seen.set(value, frame);
    entries.length = value.length;
    for (let i = extend ? prev.value.length : 0; i < value.length; i++)
      if (Object.hasOwn(value, i)) entries[i] = this.saveChild(String(i), value[i], seen);
    if (!extend) this.forgetAbsent(value);
    this.prefix = { value, entries };
    return frame;
  }

  private saveChild(key: string, value: unknown, seen: Map<object, unknown>): unknown {
    if (typeof value !== 'object' || value === null) {
      this.children.delete(key);
      return value;
    }
    let child = this.children.get(key);
    if (child === undefined) {
      child = new Path();
      this.children.set(key, child);
    }
    return child.save(value, seen);
  }

  private forgetAbsent(value: object): void {
    for (const key of this.children.keys())
      if (!Object.hasOwn(value, key)) this.children.delete(key);
  }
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
  private readonly path = new Path();
  private readonly frames: unknown[] = [];

  push(value: unknown): void {
    this.frames.push(this.path.save(value, new Map()));
  }

  at(f: number): unknown {
    return rebuild(this.frames[f], new Map());
  }
}

/** Checks for extra enumerable keys that a reconstructed array would lose. */
function indexed(v: unknown[]): boolean {
  return Object.keys(v).every((key) => {
    const i = Number(key);
    return Number.isInteger(i) && i >= 0 && i < v.length && String(i) === key;
  });
}

function extends_(from: unknown[], to: unknown[]): boolean {
  if (to.length < from.length) return false;
  for (let i = 0; i < from.length; i++) {
    const has = Object.hasOwn(from, i);
    if (has !== Object.hasOwn(to, i) || (has && !same(from[i], to[i]))) return false;
  }
  return true;
}
