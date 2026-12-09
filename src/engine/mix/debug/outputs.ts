import { clone, isolateShared } from './clone.js';

export { Baseline } from './baseline.js';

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
