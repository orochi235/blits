import { same } from '../../history/history.js';
import { clone, isolateShared } from './clone.js';

/** An output as it stands, so a driver that reuses one object in place keeps each frame's own. */
export function snapshot(v: unknown): unknown {
  try {
    return isolateShared(clone(v));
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
  if (
    ArrayBuffer.isView(v) ||
    (typeof SharedArrayBuffer !== 'undefined' && v instanceof SharedArrayBuffer)
  ) {
    const isolated = isolateShared(v, met);
    if (isolated !== v) return isolated;
  }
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
    s =
      JSON.stringify(v, (_k, x) => {
        if (typeof x === 'bigint') return `${x}n`;
        if (typeof x === 'number' && !Number.isFinite(x)) return String(x);
        return x;
      }) ?? text(v);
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
