import type { Mix } from '@msb235/blits';
import type { Built } from './compile';
import { COLOR_AXES, colorAxesOf, type Mixed, type ReadPose } from './kit';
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

export function columnsFor(n: number, colorAxes = COLOR_AXES): Columns {
  return {
    offset: new Float64Array(n * 2),
    turn: new Float64Array(n),
    scale: new Float64Array(n),
    color: new Float64Array(n * colorAxes),
    opacity: new Float64Array(n),
    glow: new Float64Array(n),
  };
}

/** A staging frame owns one buffer per channel for as long as it is reused. */
class ScratchColumns implements Readonly<Columns> {
  declare private readonly scratchBrand: undefined;
  readonly offset: Float64Array;
  readonly turn: Float64Array;
  readonly scale: Float64Array;
  readonly color: Float64Array;
  readonly opacity: Float64Array;
  readonly glow: Float64Array;

  constructor(n: number, colorAxes: number) {
    const columns = columnsFor(n, colorAxes);
    this.offset = columns.offset;
    this.turn = columns.turn;
    this.scale = columns.scale;
    this.color = columns.color;
    this.opacity = columns.opacity;
    this.glow = columns.glow;
    Object.freeze(this);
  }
}

export const scratchFor = (n: number, colorAxes = COLOR_AXES) => new ScratchColumns(n, colorAxes);

/** A probe's pose, copied: probes write into a pose the mix reuses. */
export const copied = (p: ReadPose): ReadPose => ({
  ...p,
  ...(p.offset ? { offset: [...p.offset] } : {}),
  ...(p.color ? { color: [...p.color] } : {}),
});

const axes = { offset: 2, turn: 1, scale: 1, color: 0, opacity: 1, glow: 1 } as const;
const keys = Object.keys(axes) as (keyof Columns)[];
const colors = new WeakMap<Mix<Subject, Mixed>, number>();

/**
 * Pulls `m`'s frame into `out`, and gives what it threw on a value it cannot pull, or null. A mix
 * that throws leaves `out` holding the last frame.
 */
export function tryPull(
  m: Mix<Subject, Mixed>,
  subjects: readonly Subject[],
  out: Columns,
  scratch?: ScratchColumns,
): string | null {
  try {
    let colorAxes = colors.get(m);
    if (colorAxes === undefined) {
      colorAxes = colorAxesOf(m.pose().color);
      colors.set(m, colorAxes);
    }
    const n = subjects.length;
    for (const key of keys) {
      const needed = n * (key === 'color' ? colorAxes : axes[key]);
      if (out[key].length < needed)
        throw new RangeError(
          `blits: pull's array for ${key} has room for fewer than ${n} subjects`,
        );
    }
    const staged = scratch;
    const into =
      staged === undefined ||
      keys.some((key) => keys.some((other) => staged[key].buffer === out[other].buffer))
        ? columnsFor(n, colorAxes)
        : staged;
    m.pull(subjects, into);
    for (const key of keys) {
      const count = n * (key === 'color' ? colorAxes : axes[key]);
      out[key].set(into[key].subarray(0, count));
    }
    return null;
  } catch (err) {
    return messageOf(err);
  }
}

export interface FrameSample {
  full?: ReadPose;
  solos: ReadonlyMap<string, ReadPose>;
  weights: ReadonlyMap<string, number>;
}

/** Reads the picked subject independently of the bulk pull, keeping faults local to that read. */
export function sampleOf(
  built: Built,
  subject: Subject,
  report: (id: string | null, error: string) => void,
): FrameSample {
  const { mix, solos, handles, groupHandles } = built;
  const soloPoses = new Map<string, ReadPose>();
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
  const full = sample(null, () => copied(mix.probe(subject)));
  if (full === undefined) return { solos: soloPoses, weights };
  for (const group of [handles, groupHandles])
    for (const [id, handle] of group) {
      const weight = sample(id, () => handle.weightOf(subject));
      if (weight !== undefined) weights.set(id, weight);
    }
  return { full, solos: soloPoses, weights };
}
