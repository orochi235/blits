import type { BuiltIn, Link, ScoreMark } from './index';

/** A key telling apart every distinct link, whatever its ids hold. */
export const linkKey = (l: Link) =>
  JSON.stringify([
    l.from.clip,
    l.from.edge,
    l.from.mark ?? null,
    l.to.clip,
    l.to.mark ?? null,
    l.to.edge,
  ]);

/** Score ms of mark `name` on a lane: one placed inside it, else its own in, coast or out. */
export function markAt(
  lane: { inner?: readonly ScoreMark[]; marks?: BuiltIn },
  name: string,
): number | undefined {
  return lane.inner?.find((m) => m.label === name)?.at ?? lane.marks?.[name as keyof BuiltIn];
}

/** Whether `name` is one of blits' own marks, which a lane leaves out until it knows its time. */
export const isBuiltIn = (name: string): name is keyof BuiltIn =>
  name === 'start' || name === 'in' || name === 'coast' || name === 'out' || name === 'end';
