import type { Mix } from '@msb235/blits';
import type { Built } from './compile';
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

export interface FrameSample {
  full: Mixed;
  solos: ReadonlyMap<string, Mixed>;
  weights: ReadonlyMap<string, number>;
}

/** Reads the picked subject independently of the bulk pull, keeping faults local to that read. */
export function sampleOf(
  built: Built,
  subject: Subject,
  report: (id: string | null, error: string) => void,
): FrameSample | undefined {
  const { mix, solos, handles, groupHandles } = built;
  const soloPoses = new Map<string, Mixed>();
  const weights = new Map<string, number>();
  const blamed = new Set<string>();
  const sample = <T>(id: string | null, read: () => T): T | undefined => {
    try {
      return read();
    } catch (err) {
      const error = messageOf(err);
      if (id !== null || !blamed.has(error)) report(id, error);
      blamed.add(error);
      return undefined;
    }
  };
  for (const [id, solo] of solos) {
    const pose = sample(id, () => copied(solo.probe(subject)));
    if (pose !== undefined) soloPoses.set(id, pose);
  }
  for (const group of [handles, groupHandles])
    for (const [id, handle] of group) {
      const weight = sample(id, () => handle.weightOf(subject));
      if (weight !== undefined) weights.set(id, weight);
    }
  const full = sample(null, () => copied(mix.probe(subject)));
  if (full === undefined) return;
  return { full, solos: soloPoses, weights };
}
