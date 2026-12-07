import { bodyStart, cutOf, outOf, shownEnd } from './geometry';
import type { BuiltIn, Clip, Edge, Header, Link, ScoreMark } from './index';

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

/** The built mark when available, or the visible edge of its fade while previewing a clip. */
export function linkTime(
  lane: Clip | Header,
  edge: Edge,
  mark: string | undefined,
  duration: number,
  shift: number,
): number | undefined {
  const name = mark ?? (edge === 'start' ? edge : undefined);
  const at = name === undefined ? undefined : markAt(lane, name);
  if (at !== undefined) return at + shift;
  if (mark !== undefined && !isBuiltIn(mark)) return undefined;
  const clip = 'pass' in lane;
  const end = Math.min(clip ? shownEnd(lane) : lane.end, duration);
  if (mark === 'in')
    return Math.min(end, (clip ? bodyStart(lane) : lane.start) + (lane.fadeIn ?? 0));
  if (mark === 'out') {
    const cut = clip ? cutOf(lane) : undefined;
    const out = cut ? cut.at - cut.fade : clip ? outOf(lane) : lane.end - (lane.fadeOut ?? 0);
    return Math.min(end, out);
  }
  return edge === 'start' ? lane.start : end;
}
