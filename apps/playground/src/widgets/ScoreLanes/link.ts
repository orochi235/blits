import { bodyStart, cutOf, fadeStart, outOf, passEnd, shownEnd } from './geometry';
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
  const inner = lane.inner?.find((m) => m.label === name)?.at;
  return inner ?? (isBuiltIn(name) ? lane.marks?.[name] : undefined);
}

/** Whether `name` is one of blits' own marks, which a lane leaves out until it knows its time. */
export const isBuiltIn = (name: string): name is keyof BuiltIn =>
  name === 'start' || name === 'in' || name === 'coast' || name === 'out' || name === 'end';

/** Where the clip begins to fall, held to its bar: at its out, or for its cut's fade before that. */
function fallStart(c: Clip): number {
  const out = c.ends ? c.ends.at - c.ends.fade : outOf(c);
  if (c.ownerFades?.length)
    return Math.max(
      bodyStart(c),
      c.ownerFades.reduce((at, fall) => Math.min(at, fall.at - fall.fade), out),
    );
  const cut = cutOf(c);
  return cut ? Math.max(bodyStart(c), Math.min(out, cut.at - cut.fade)) : out;
}

/**
 * The placed mark when available, else where the lane's bar is drawn to reach it. An unmarked edge
 * past the view meets it at the view's end, as does one that never comes.
 */
export function linkTime(
  lane: Clip | Header,
  edge: Edge,
  mark: string | undefined,
  duration: number,
): number | undefined {
  const at = mark === undefined ? lane.marks?.[edge] : markAt(lane, mark);
  if (at !== undefined) return mark === undefined && edge === 'end' ? Math.min(at, duration) : at;
  if (mark !== undefined && !isBuiltIn(mark)) return undefined;
  const clip = 'pass' in lane;
  const end = Math.min(clip ? shownEnd(lane) : lane.end, duration);
  switch (mark ?? edge) {
    case 'start':
      return lane.start;
    case 'in':
      return Math.min(
        end,
        (clip ? fadeStart(lane) : (lane.fadeFrom ?? lane.start)) + (lane.fadeIn ?? 0),
      );
    case 'coast': {
      const coast = clip ? passEnd(lane) : Number.POSITIVE_INFINITY;
      return Number.isFinite(coast) ? Math.min(end, coast) : undefined;
    }
    case 'out':
      return Math.min(
        end,
        clip ? fallStart(lane) : (lane.fadeEnd ?? lane.end) - (lane.fadeOut ?? 0),
      );
    default:
      return end;
  }
}
