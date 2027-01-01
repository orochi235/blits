import { outputKeys, outputParts } from '../../history/host-equal.js';
import { clone, cloneOutput, isolateShared } from './clone.js';

export { Baseline } from './baseline.js';

/** An output as it stands, so a driver that reuses one object in place keeps each frame's own. */
export function snapshot(v: unknown): unknown {
  try {
    return isolateShared(clone(v));
  } catch {
    // Kept live, a reused output would compare equal to itself on every frame.
    return cloneOutput(v);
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
  const native = outputParts(v);
  if (native !== undefined) {
    let out = `${native.name}{`;
    for (const [key, item] of native.fields) {
      if (out.length > room) break;
      out += `${String(key)}:${rendered(item, Math.max(room - out.length, 0), within)},`;
    }
    if (native.bytes !== undefined && out.length <= room) {
      out += 'bytes:[';
      for (const byte of native.bytes) {
        if (out.length > room) break;
        out += `${byte},`;
      }
      out += ']';
    }
    within.delete(v);
    return `${out}}`;
  }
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
  for (const k of outputKeys(v)) {
    if (out.length > room) break;
    const value = () =>
      rendered((v as Record<PropertyKey, unknown>)[k], Math.max(room - out.length, 0), within);
    if (open && typeof k === 'string' && isIndex(k, length)) {
      gap(Number(k) - next);
      next = Number(k) + 1;
      add(value());
      continue;
    }
    // An array's own fields follow its elements.
    if (open) gap(length - next);
    open = false;
    add(`${JSON.stringify(String(k))}:${value()}`);
  }
  if (open && out.length <= room) gap(length - next);
  within.delete(v);
  return out + (list ? ']' : '}');
}

/**
 * The first semantic difference between two outputs, with previews as a fallback.
 */
export function apart(got: unknown, want: unknown): [got: string, want: string] {
  const a = show(got);
  const b = show(want);
  try {
    const at = difference(got, want, '', new Map(), new Map());
    if (at !== undefined) {
      const where = at.path === '' ? '' : ` at ${at.path}`;
      return [`${at.got}${where}`, `${at.want}${where}`];
    }
  } catch {
    // A value that throws when read has nothing more to show.
  }
  return [a, a === b ? `another ${b}` : b];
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
  left: Map<object, { other: object; path: string }>,
  right: Map<object, { other: object; path: string }>,
): Difference | undefined {
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null)
    return Object.is(a, b) ? undefined : { path, ...leaves(a, b) };
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return { path, ...leaves(a, b) };
  const l = left.get(a);
  const r = right.get(b);
  if (l !== undefined || r !== undefined) {
    if (l?.other === b && r?.other === a) return undefined;
    const shared = (entry: typeof l) =>
      entry === undefined
        ? 'a separate reference'
        : `the reference shared with ${entry.path || 'the root'}`;
    return { path, got: shared(l), want: shared(r) };
  }
  left.set(a, { other: b, path });
  right.set(b, { other: a, path });
  const ap = outputParts(a);
  const bp = outputParts(b);
  if (ap?.name !== bp?.name) return { path, ...leaves(a, b) };
  const at = (k: PropertyKey) => {
    if (typeof k === 'string') {
      if (ap !== undefined && k.startsWith('[')) return `${path}${k}`;
      if (Array.isArray(a) && isIndex(k, a.length)) return `${path}[${k}]`;
      if (/^[\w$]+$/.test(k)) return `${path}.${k}`;
    }
    return `${path}[${JSON.stringify(String(k))}]`;
  };
  for (const k of ap?.fields.keys() ?? outputKeys(a)) {
    const value = ap === undefined ? (a as Record<PropertyKey, unknown>)[k] : ap.fields.get(k);
    if (!(bp?.fields.has(k) ?? Object.prototype.propertyIsEnumerable.call(b, k)))
      return { path: at(k), got: show(value), want: 'nothing' };
    const other = bp === undefined ? (b as Record<PropertyKey, unknown>)[k] : bp.fields.get(k);
    const found = difference(value, other, at(k), left, right);
    if (found !== undefined) return found;
  }
  for (const k of bp?.fields.keys() ?? outputKeys(b))
    if (!(ap?.fields.has(k) ?? Object.prototype.propertyIsEnumerable.call(a, k)))
      return {
        path: at(k),
        got: 'nothing',
        want: show(bp === undefined ? (b as Record<PropertyKey, unknown>)[k] : bp.fields.get(k)),
      };
  if ((ap?.bytes === undefined) !== (bp?.bytes === undefined))
    return {
      path,
      got: ap?.bytes === undefined ? 'detached storage' : 'attached storage',
      want: bp?.bytes === undefined ? 'detached storage' : 'attached storage',
    };
  if (ap?.bytes !== undefined && bp?.bytes !== undefined)
    for (let i = 0; i < ap.bytes.length; i++)
      if (ap.bytes[i] !== bp.bytes[i])
        return { path: `${path}.bytes[${i}]`, ...leaves(ap.bytes[i], bp.bytes[i]) };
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
