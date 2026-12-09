import type { Channel, Columns } from '../../../types.js';
import { axesOf, isVec } from '../../fold/channels.js';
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
  const keys = Object.getOwnPropertyNames(into);
  for (
    let proto = Object.getPrototypeOf(into);
    proto !== null && proto !== Object.prototype;
    proto = Object.getPrototypeOf(proto)
  )
    for (const key of mix.names)
      if (Object.hasOwn(proto, key) && !keys.includes(key)) keys.push(key);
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
      array: Array.isArray(rest) || isVec(channel),
      rest: at,
      bounds,
    };
    known.set(key, column);
    columns.push({ ...column, out });
  }
  return columns;
}

/** Whether row-major and column-major writes would visit the same destination twice. */
export function overlaps(columns: readonly Column[], rows: number): boolean {
  for (let i = 0; i < columns.length; i++) {
    const a = columns[i] as Column;
    const start = a.out.byteOffset;
    const end = start + rows * a.axes * Float64Array.BYTES_PER_ELEMENT;
    for (let j = 0; j < i; j++) {
      const b = columns[j] as Column;
      const other = b.out.byteOffset;
      if (
        a.out.buffer === b.out.buffer &&
        start < other + rows * b.axes * Float64Array.BYTES_PER_ELEMENT &&
        other < end
      )
        return true;
    }
  }
  return false;
}
