import { clone } from './clone.js';

/** An output as it stands, so a driver that reuses one object in place keeps each frame's own. */
export function snapshot(v: unknown): unknown {
  try {
    return clone(v);
  } catch {
    return v;
  }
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
