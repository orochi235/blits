import type { Mix } from '@msb235/blits';
import { COLOR_AXES, type Mixed } from './kit';
import { messageOf } from './spec';
import type { Subject } from './stage';

export interface Columns {
  offset: Float64Array;
  turn: Float64Array;
  scale: Float64Array;
  color: Float64Array;
  opacity: Float64Array;
  glow: Float64Array;
}

export function columnsFor(n: number): Columns {
  return {
    offset: new Float64Array(n * 2),
    turn: new Float64Array(n),
    scale: new Float64Array(n),
    color: new Float64Array(n * COLOR_AXES),
    opacity: new Float64Array(n),
    glow: new Float64Array(n),
  };
}

/** A probe's pose, copied: probes write into a pose the mix reuses. */
export const copied = (p: Mixed): Mixed => ({
  ...p,
  offset: [...p.offset],
  ...(p.color ? { color: [...p.color] } : {}),
});

/**
 * Pulls `m`'s frame into `out`, and gives what it threw on a value it cannot pull, or null. A mix
 * that throws leaves `out` holding the last frame.
 */
export function tryPull(
  m: Mix<Subject, Mixed>,
  subjects: readonly Subject[],
  out: Columns,
  scratch = columnsFor(subjects.length),
): string | null {
  try {
    m.pull(subjects, scratch);
    if (out !== scratch) {
      for (const key of Object.keys(out) as (keyof Columns)[]) out[key].set(scratch[key]);
    }
    return null;
  } catch (err) {
    return messageOf(err);
  }
}
