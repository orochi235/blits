import { css, layersOf, type Pulled, partsOf, type Watched } from '@msb235/blits';
import { sameSubject } from './ids.js';

/** Keeps an own data field even when its name is Object.prototype's setter. */
function write<T>(out: Record<string, T>, key: string, value: T): void {
  if (key === '__proto__')
    Object.defineProperty(out, key, {
      value,
      configurable: true,
      enumerable: true,
      writable: true,
    });
  else out[key] = value;
}

function segment(prefix: string, name: string): string {
  if (/[.[\]]/.test(name) || name === '') return `${prefix}[${JSON.stringify(name)}]`;
  return prefix === '' ? name : `${prefix}.${name}`;
}

/** Object keys have no stable plot name. Symbols are labeled by their description. */
function mapSegment(prefix: string, name: unknown): string | undefined {
  if (name === null) return `${prefix}[null]`;
  switch (typeof name) {
    case 'string':
      return segment(prefix, name);
    case 'number':
    case 'boolean':
    case 'undefined':
      return `${prefix}[${name}]`;
    case 'bigint':
      return `${prefix}[${name}n]`;
    case 'symbol':
      return `${prefix}[Symbol(${JSON.stringify(name.description) ?? ''})]`;
    default:
      return undefined;
  }
}

type Visit = { pose: unknown; key: string } | { leave: object };

/** Each numeric part of a pose under a flat key: `x`, `position[1]`, `color.l`. */
export function flatten(pose: unknown, out: Record<string, number> = {}, key = '', _depth = 0) {
  const active = new Set<object>();
  const stack: Visit[] = [{ pose, key }];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    if ('leave' in next) {
      active.delete(next.leave);
      continue;
    }
    const { pose, key } = next;
    if (typeof pose === 'number') {
      if (key !== '') write(out, key, pose);
      continue;
    }
    if (typeof pose !== 'object' || pose === null || active.has(pose)) continue;
    active.add(pose);
    stack.push({ leave: pose });
    if (Array.isArray(pose) || ArrayBuffer.isView(pose)) {
      const values = pose as ArrayLike<unknown>;
      for (let i = values.length - 1; i >= 0; i--)
        stack.push({ pose: values[i], key: `${key}[${i}]` });
    } else {
      const entries = pose instanceof Map ? [...pose] : Object.entries(pose);
      for (let i = entries.length - 1; i >= 0; i--) {
        const [k, v] = entries[i] as [unknown, unknown];
        const path = mapSegment(key, k);
        if (path !== undefined) stack.push({ pose: v, key: path });
      }
    }
  }
  return out;
}

/** A color pose as the CSS color it shows, then an ordered blend mode's layers, bottom first. */
export const colorsOf = (pose: ArrayLike<number>): string[] => [
  css(pose),
  ...(layersOf(pose) ?? []),
];

const isColor = (kind: string | undefined) => kind !== undefined && /^(?:color|ink)\(/.test(kind);

/**
 * A pose as the plots show it, each channel read by its kind. A color channel, blend modes
 * included, is the CSS color it shows, then an ordered mode's layers bottom first; an `affine`
 * channel is its parts, `at.x` to `at.scaleY`; any other channel is its numbers by `flatten`.
 */
export function readPose(
  pose: unknown,
  entry: Pick<Watched, 'channels' | 'kinds'>,
): { values: Record<string, number>; colors: Record<string, string[]> } {
  const values: Record<string, number> = {};
  const colors: Record<string, string[]> = {};
  if (typeof pose !== 'object' || pose === null) return { values, colors };
  const fields = pose as Record<string, unknown>;
  const named = new Set(entry.channels);
  entry.channels.forEach((name, i) => {
    if (!Object.hasOwn(fields, name)) return;
    const v = fields[name];
    if (v === undefined) return;
    const kind = entry.kinds[i];
    const key = segment('', name);
    if (isColor(kind) && isNumbers(v)) write(colors, key, colorsOf(v));
    else if (kind === 'affine' && isNumbers(v))
      for (const [part, n] of Object.entries(partsOf(v))) values[segment(key, part)] = n;
    else flatten(v, values, key);
  });
  for (const [k, v] of Object.entries(fields))
    if (!named.has(k)) flatten(v, values, segment('', k));
  return { values, colors };
}

const isNumbers = (v: unknown): v is ArrayLike<number> =>
  Array.isArray(v) || (ArrayBuffer.isView(v) && !(v instanceof DataView));

/** Channel shapes are fixed for a watched kit, including on engines that omit pull shapes. */
const shapes = new WeakMap<Watched, Map<string, boolean>>();

function arrayOf(e: Watched, name: string, subject: unknown, probe: unknown): boolean {
  let byName = shapes.get(e);
  const known = byName?.get(name);
  if (known !== undefined) return known;
  let value = (probe as Record<string, unknown> | undefined)?.[name];
  if (value === undefined) {
    try {
      value = (e.read(subject) as Record<string, unknown> | undefined)?.[name];
    } catch {}
  }
  if (value === undefined) return e.kinds[e.channels.indexOf(name)]?.startsWith('vec(') === true;
  byName ??= new Map();
  byName.set(name, isNumbers(value));
  shapes.set(e, byName);
  return isNumbers(value);
}

function pullIndex({ axes, subjects }: Pulled<unknown>, subject: unknown): number {
  if (axes === undefined) return -1;
  let index = subjects.length - 1;
  while (index >= 0 && !sameSubject(subjects[index], subject)) index--;
  return index;
}

function hasRow(column: Float64Array, width: number, index: number) {
  return width > 0 && (index + 1) * width <= column.length;
}

/** Whether this pull supplied a column for the subject, including a column of missing values. */
export function readsSubject(pull: Pulled<unknown>, subject: unknown): boolean {
  const index = pullIndex(pull, subject);
  if (index < 0) return false;
  for (const name in pull.columns) {
    if (!Object.hasOwn(pull.columns, name)) continue;
    const column = pull.columns[name];
    const width = pull.axes?.[name];
    if (column !== undefined && width !== undefined && hasRow(column, width, index)) return true;
  }
  return false;
}

/** The latest host read of each column at the selected time. */
export function pulledPose(
  entry: Watched,
  pulls: readonly Pulled<unknown>[],
  subject: unknown,
  frameTime: number,
  at: number,
  probe?: { order?: number; pose: unknown },
): Record<string, unknown> | undefined {
  let fields: Record<string, unknown> | undefined;
  const since = probe?.order;
  for (const pull of pulls) {
    const { columns, axes, arrays, sampled, order } = pull;
    if (!Object.is(sampled ?? frameTime, at)) continue;
    if (probe !== undefined && (since === undefined || (order ?? since) <= since)) continue;
    const index = pullIndex(pull, subject);
    if (index < 0) continue;
    for (const [name, column] of Object.entries(columns)) {
      const width = axes?.[name];
      if (column === undefined || width === undefined || !hasRow(column, width, index)) continue;
      fields ??= Object.create(null) as Record<string, unknown>;
      const start = index * width;
      const array = width > 1 || (arrays?.[name] ?? arrayOf(entry, name, subject, probe?.pose));
      const row = column.subarray(start, start + width);
      fields[name] = row.every(Number.isNaN) ? undefined : array ? row : row[0];
    }
  }
  return fields;
}
