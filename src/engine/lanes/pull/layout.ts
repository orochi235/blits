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
  for (const key of Object.keys(into)) {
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
