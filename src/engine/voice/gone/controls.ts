import { packedSwitches, type ReducedSwitch, unpackedSwitches } from '../../time/reduced.js';
import { pairsOf, stallsOf } from '../../time/stalls.js';
import type { Controls } from '../voice.js';

/**
 * A voice’s controls as a store keeps them. The switch times and stalls are arrays, or, for
 * controls sharing the paged voice’s own array, counts into that array.
 */
export type PackedControls = Omit<Controls, 'stalls' | 'stilled'> & {
  stalls?: readonly number[] | number | null;
  stilled?: readonly ReducedSwitch[] | number | null;
};

type Logs = Pick<Controls, 'stalls' | 'stilled'>;

/** Controls to page out, with the logs of the voice paged out with them, if any. */
export function packControls(c: Controls, own?: Logs): PackedControls {
  const { stalls, stilled } = c;
  const sharedStalls =
    stalls != null && stalls.list === own?.stalls?.list && stalls.n <= own.stalls.n;
  const sharedSwitches =
    stilled != null && stilled.list === own?.stilled?.list && stilled.n <= own.stilled.n;
  return {
    ...c,
    stalls: sharedStalls ? stalls.n : pairsOf(stalls ?? null),
    stilled: sharedSwitches ? stilled.n : packedSwitches(stilled ?? null),
  };
}

export function unpackControls(c: PackedControls, own?: Logs): Controls {
  const { stalls, stilled } = c;
  return {
    ...c,
    stalls:
      typeof stalls === 'number' ? { list: own?.stalls?.list ?? [], n: stalls } : stallsOf(stalls),
    stilled:
      typeof stilled === 'number'
        ? { list: own?.stilled?.list ?? [], n: stilled }
        : unpackedSwitches(stilled),
  };
}
