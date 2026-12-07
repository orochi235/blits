import { same } from '../../history/history.js';
import { clone } from './clone.js';

/** An output as it stands, so a driver that reuses one object in place keeps each frame's own. */
export function snapshot(v: unknown): unknown {
  try {
    return clone(v);
  } catch {
    // Kept live, a reused output would compare equal to itself on every frame.
    return plainCopy(v, new Map());
  }
}

/** `v` read key by key into plain arrays and objects, as `same` compares it: a proxy as what it reads. */
function plainCopy(v: unknown, met: Map<object, unknown>): unknown {
  if (typeof v !== 'object' || v === null) return v;
  const had = met.get(v);
  if (had !== undefined) return had;
  const out = Array.isArray(v) ? new Array(v.length) : {};
  met.set(v, out);
  for (const k of Object.keys(v))
    Object.defineProperty(out, k, {
      value: plainCopy((v as Record<string, unknown>)[k], met),
      enumerable: true,
      writable: true,
      configurable: true,
    });
  return out;
}

/** `String(v)`, or failing that, as a value with no conversion of its own reads. */
function text(v: unknown): string {
  try {
    return String(v);
  } catch {
    try {
      return Object.prototype.toString.call(v);
    } catch {
      return '[a value that cannot be shown]';
    }
  }
}

/** A short rendering of an output, for a problem's sentence. */
export function show(v: unknown): string {
  let s: string;
  try {
    s = JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? `${x}n` : x)) ?? text(v);
  } catch {
    // A cycle, or a value that throws when read.
    s = text(v);
  }
  return s.length > 80 ? `${s.slice(0, 77)}...` : s;
}

/** What a caught throw says, whatever was thrown. */
export function describe(e: unknown): string {
  try {
    return e instanceof Error ? text(e.message) : text(e);
  } catch {
    return text(e);
  }
}

/**
 * A run's outputs, frame by frame. While each is an array the next extends, as a log of all put
 * out so far is, it keeps the last and each frame's length rather than every frame's whole log.
 */
export class Baseline {
  private whole: unknown[] | null = null;
  private last: unknown[] = [];
  private readonly lengths: number[] = [];

  push(v: unknown): void {
    if (this.whole === null) {
      if (Array.isArray(v) && indexed(v) && (this.lengths.length === 0 || extends_(this.last, v))) {
        this.last = v;
        this.lengths.push(v.length);
        return;
      }
      this.whole = this.lengths.map((n) => this.last.slice(0, n));
    }
    this.whole.push(v);
  }

  /** The output of frame `f`. */
  at(f: number): unknown {
    if (this.whole !== null) return this.whole[f];
    const n = this.lengths[f];
    return n === undefined ? undefined : this.last.slice(0, n);
  }

  /** Whether the outputs are a log that grew, each frame's extending the last. */
  get cumulative(): boolean {
    const n = this.lengths.length;
    return (
      this.whole === null && n > 1 && (this.lengths[n - 1] as number) > (this.lengths[0] as number)
    );
  }
}

/** Only numeric element keys survive reconstruction with `slice`. */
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

/** An array at any path grew while keeping the samples it had already emitted. */
export function appended(
  before: unknown,
  after: unknown,
  seen = new Map<object, Set<object>>(),
): boolean {
  if (
    before === after ||
    typeof before !== 'object' ||
    before === null ||
    typeof after !== 'object' ||
    after === null
  )
    return false;
  if (
    Array.isArray(before) &&
    Array.isArray(after) &&
    after.length > before.length &&
    extends_(before, after)
  )
    return true;
  let rights = seen.get(before);
  if (rights?.has(after)) return false;
  if (rights === undefined) {
    rights = new Set();
    seen.set(before, rights);
  }
  rights.add(after);
  const left = before as Record<string, unknown>;
  const right = after as Record<string, unknown>;
  return Object.keys(left).some(
    (k) => Object.hasOwn(right, k) && appended(left[k], right[k], seen),
  );
}
