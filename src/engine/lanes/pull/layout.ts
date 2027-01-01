import type { Channel, Columns } from '../../../types.js';
import { axesOf, hasStoredWidth } from '../../fold/channels.js';
import type { Mixer } from '../../mix/mixer.js';

/** One channel `pull` writes: where in the kit, how many numbers a subject, and its rest. */
export interface ColumnLayout {
  key: string;
  slot: number;
  axes: number;
  array: boolean;
  /** The rest, clamped, or NaN for a channel with none. */
  rest: Float64Array;
  bounds: readonly [number, number] | undefined;
}

export interface Column extends ColumnLayout {
  out: Float64Array;
}

export function clampRun(
  out: Float64Array,
  at: number,
  n: number,
  [lo, hi]: readonly [number, number],
): void {
  for (let i = at; i < at + n; i++) {
    const x = out[i] as number;
    out[i] = x < lo ? lo : x > hi ? hi : x;
  }
}

/**
 * The kit slot, width, rest and bounds of every channel `pull` was handed an array for: one record
 * a channel for the mix's life, paired with the output array for this call.
 */
export function columnsOf<I, O>(mix: Mixer<I, O>, into: Columns<O>): Column[] {
  const columns: Column[] = [];
  mix.pullColumns ??= new Map();
  const known = mix.pullColumns;
  const keys = Object.keys(into);
  for (
    let holder: object | null = into;
    holder !== null && holder !== Object.prototype;
    holder = Object.getPrototypeOf(holder)
  )
    for (const key of mix.names)
      if (Object.hasOwn(holder, key) && !keys.includes(key)) keys.push(key);
  for (const key of keys) {
    const out = (into as Record<string, Float64Array | undefined>)[key];
    if (out === undefined) continue;
    const had = known.get(key);
    if (had !== undefined) {
      columns.push({ ...had, out });
      continue;
    }
    const slot = mix.slotOf.get(key);
    if (slot === undefined) throw new Error(`blits: pull was handed ${key}, which the kit lacks`);
    const channel = mix.channels[slot] as Channel<unknown>;
    const rest = channel.rest;
    const axes = axesOf(channel);
    const bounds = channel.bounds as readonly [number, number] | undefined;
    const at = new Float64Array(axes).fill(Number.NaN);
    if (typeof rest === 'number') at[0] = rest;
    else if (Array.isArray(rest)) at.set(rest as number[]);
    if (bounds !== undefined) clampRun(at, 0, axes, bounds);
    const column = {
      key,
      slot,
      axes,
      array: Array.isArray(rest) || hasStoredWidth(channel),
      rest: at,
      bounds,
    };
    known.set(key, column);
    columns.push({ ...column, out });
  }
  return columns;
}

/** The bytes a column writes for `rows` subjects: its view's, up to `rows` of them. */
function extent(column: Column, rows: number): number {
  return Math.min(column.out.byteLength, rows * column.axes * Float64Array.BYTES_PER_ELEMENT);
}

const sharedLength =
  typeof SharedArrayBuffer === 'undefined'
    ? undefined
    : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength')?.get;

function shared(buffer: ArrayBufferLike): boolean {
  if (sharedLength === undefined) return false;
  if (buffer instanceof SharedArrayBuffer) return true;
  if (buffer instanceof ArrayBuffer) return false;
  try {
    sharedLength.call(buffer);
    return true;
  } catch {
    return false;
  }
}

function mayShare(a: Float64Array, b: Float64Array): boolean {
  const first = a.buffer;
  const second = b.buffer;
  return first === second || (shared(first) && shared(second));
}

/** Whether the next batch may overwrite a completed, unsaved row of an enclosing pull. */
export function overlapsRows(
  outer: readonly Column[],
  from: number,
  to: number,
  inner: readonly Column[],
  rows: number,
): boolean {
  for (const a of outer) {
    const start = a.out.byteOffset + from * a.axes * Float64Array.BYTES_PER_ELEMENT;
    const end = a.out.byteOffset + extent(a, to);
    if (start >= end) continue;
    for (const b of inner) {
      const other = b.out.byteOffset;
      const span = extent(b, rows);
      if (span > 0 && start < other + span && other < end && mayShare(a.out, b.out)) return true;
    }
  }
  return false;
}

/**
 * Whether row-major and column-major writes would visit the same destination twice: whether two
 * columns write a byte in common. A column that writes none overlaps nothing.
 */
export function overlaps(columns: readonly Column[], rows: number): boolean {
  for (let i = 0; i < columns.length; i++) {
    const a = columns[i] as Column;
    const width = extent(a, rows);
    if (width === 0) continue;
    const start = a.out.byteOffset;
    const end = start + width;
    for (let j = 0; j < i; j++) {
      const b = columns[j] as Column;
      // Distinct shared wrappers can refer to the same memory.
      if (!mayShare(a.out, b.out)) continue;
      const other = b.out.byteOffset;
      const span = extent(b, rows);
      if (span > 0 && start < other + span && other < end) return true;
    }
  }
  return false;
}
