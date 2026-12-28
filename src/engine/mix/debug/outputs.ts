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

const SHOWN = 80;

/** A short rendering of an output, telling apart whatever `same` does in the part it shows. */
function show(v: unknown): string {
  let s: string;
  try {
    s = rendered(v, SHOWN, new Set());
  } catch {
    // A value that throws when read.
    s = text(v);
  }
  return s.length > SHOWN ? `${s.slice(0, SHOWN - 3)}...` : s;
}

const isField = (v: object, k: string) => Object.prototype.propertyIsEnumerable.call(v, k);

const isIndex = (k: string, length: number) => {
  const n = Number(k);
  return Number.isInteger(n) && n >= 0 && n < length && String(n) === k;
};

/** `v` in full, or cut off somewhere past `room` characters. `within` holds the objects it is inside. */
function rendered(v: unknown, room: number, within: Set<object>): string {
  if (typeof v === 'string') return JSON.stringify(v.length > room ? v.slice(0, room + 1) : v);
  if (Object.is(v, -0)) return '-0';
  if (typeof v === 'bigint') return `${v}n`;
  if (typeof v === 'function') return `[function ${text(v.name) || 'without a name'}]`;
  if (typeof v !== 'object' || v === null) return text(v);
  if (within.has(v)) return '[circular]';
  within.add(v);
  const list = Array.isArray(v);
  let out = list ? '[' : '{';
  const add = (part: string) => {
    out += out.length > 1 ? `,${part}` : part;
  };
  const gap = (n: number) => {
    if (n > 0) add(n === 1 ? '<hole>' : `<${n} holes>`);
  };
  let next = 0;
  const length = list ? v.length : 0;
  let open = list;
  for (const k of Object.keys(v)) {
    if (out.length > room) break;
    const value = () =>
      rendered((v as Record<string, unknown>)[k], Math.max(room - out.length, 0), within);
    if (open && isIndex(k, length)) {
      gap(Number(k) - next);
      next = Number(k) + 1;
      add(value());
      continue;
    }
    // An array's own fields follow its elements.
    if (open) gap(length - next);
    open = false;
    add(`${JSON.stringify(k)}:${value()}`);
  }
  if (open && out.length <= room) gap(length - next);
  within.delete(v);
  return out + (list ? ']' : '}');
}

/**
 * How two outputs `same` tells apart read in a problem's sentence, `got` first. Where cut short they
 * read alike, each is its value where the two first differ, and where that is.
 */
export function apart(got: unknown, want: unknown): [got: string, want: string] {
  const a = show(got);
  const b = show(want);
  if (a !== b) return [a, b];
  try {
    const at = difference(got, want, '', new Map());
    if (at !== undefined) {
      const where = at.path === '' ? '' : ` at ${at.path}`;
      return [`${at.got}${where}`, `${at.want}${where}`];
    }
  } catch {
    // A value that throws when read has nothing more to show.
  }
  return [a, `another ${b}`];
}

interface Difference {
  path: string;
  got: string;
  want: string;
}

/** Where `a` and `b` first differ, walked as `same` walks them; undefined where they do not. */
function difference(
  a: unknown,
  b: unknown,
  path: string,
  pairs: Map<object, Set<object>>,
): Difference | undefined {
  if (Object.is(a, b)) return undefined;
  const objects = typeof a === 'object' && typeof b === 'object' && a !== null && b !== null;
  if (!objects || Array.isArray(a) !== Array.isArray(b)) return { path, ...leaves(a, b) };
  let seen = pairs.get(a);
  if (seen?.has(b)) return undefined;
  if (seen === undefined) {
    seen = new Set();
    pairs.set(a, seen);
  }
  seen.add(b);
  const at = (k: string) => {
    if (Array.isArray(a) && isIndex(k, a.length)) return `${path}[${k}]`;
    return /^[\w$]+$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`;
  };
  for (const k of Object.keys(a)) {
    const value = (a as Record<string, unknown>)[k];
    if (!isField(b, k)) return { path: at(k), got: show(value), want: 'nothing' };
    const found = difference(value, (b as Record<string, unknown>)[k], at(k), pairs);
    if (found !== undefined) return found;
  }
  for (const k of Object.keys(b))
    if (!isField(a, k))
      return { path: at(k), got: 'nothing', want: show((b as Record<string, unknown>)[k]) };
  if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length)
    return { path: `${path}.length`, got: String(a.length), want: String(b.length) };
  return undefined;
}

/** Two values that differ, neither or only one an object or array: long text from where it differs. */
function leaves(a: unknown, b: unknown): { got: string; want: string } {
  const got = show(a);
  const want = show(b);
  if (got !== want) return { got, want };
  const [s, t] = [String(a), String(b)];
  let i = 0;
  while (i < s.length && s[i] === t[i]) i++;
  if (typeof a !== typeof b || s === t) return { got, want: `another ${want}` };
  const from = `from character ${i}`;
  return { got: `${show(s.slice(i))} ${from}`, want: `${show(t.slice(i))} ${from}` };
}

/** What a caught throw says, whatever was thrown. */
export function describe(e: unknown): string {
  try {
    return e instanceof Error ? text(e.message) : text(e);
  } catch {
    return text(e);
  }
}
