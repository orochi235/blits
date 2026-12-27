import { pairsOf, type Stalls, stallsOf } from '../../time/stalls.js';
import type { Controls } from '../voice.js';

/**
 * A voice's controls as a store keeps them. Their stalls are pairs of mix times, or for a voice paged
 * out whole, how many of its own it had by then where they are those: a list each would grow a long
 * log by the square.
 */
export type PackedControls = Omit<Controls, 'stalls'> & {
  /** Absent from a store written before a voice kept them. */
  stalls?: readonly number[] | number | null;
};

/** Controls to page out, with `own` the stalls of the voice paged out with them. */
export function packControls(c: Controls, own: Stalls | null = null): PackedControls {
  if (c.stalls == null) return { ...c, stalls: null };
  const shared = c.stalls.list === own?.list && c.stalls.n <= own.n;
  return { ...c, stalls: shared ? c.stalls.n : pairsOf(c.stalls) };
}

export function unpackControls(c: PackedControls, own: Stalls | null = null): Controls {
  const { stalls } = c;
  if (stalls == null) return { ...c, stalls: null };
  if (typeof stalls === 'number') return { ...c, stalls: { list: own?.list ?? [], n: stalls } };
  return { ...c, stalls: stallsOf(stalls) };
}
