import { bodyStart, fadeStart, MAX_PASSES, outOf, passEnd, shownEnd } from './geometry';
import type { Clip, ClipEdit, Hatch } from './index';

export type Handle = 'body' | 'fadeIn' | 'fadeOut' | 'end';

/** The edit dragging `handle` by `dt` ms makes; the end drags from where it is drawn, by `viewEnd`. */
export function dragEdit(
  c: Clip,
  handle: Handle,
  dt: number,
  viewEnd = Number.POSITIVE_INFINITY,
): ClipEdit | null {
  if (c.skipped) return null;
  if (handle === 'body') {
    if (c.locked) return null;
    const start = Math.min(c.start + dt, Math.max(c.start, moveRoom(c)));
    return { clip: c.id, kind: 'move', start: Math.max(0, start) };
  }
  if (handle === 'end') return endEdit(c, dt, viewEnd);
  const was = handle === 'fadeIn' ? c.fadeIn : c.fadeOut;
  const ms = Math.min(fadeRoom(c, handle), Math.max(0, was + dt));
  return { clip: c.id, kind: handle, ms };
}

/** The latest a clip can start and still show 1 ms of its first pass before a cut that stays put. */
const moveRoom = (c: Clip): number =>
  c.cut
    ? (c.cut.moves?.until ?? c.cut.at) - 1 - (bodyStart(c) - c.start)
    : Number.POSITIVE_INFINITY;

/** An open loop made finite: its first stop, or one pass. */
export const endLoop = (c: Clip): ClipEdit | null => dragEdit(c, 'end', 0);

/** The stop nearest `x`: of `c.stops`, or the whole number from 1 to `MAX_PASSES`. */
function nearest(c: Clip, x: number): number {
  if (!c.stops) return Math.min(MAX_PASSES, Math.max(1, Math.round(x)));
  return c.stops.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best));
}

/** Where the cut holds the clip's end, as a position in passes; Infinity where nothing does. */
function endRoom(c: Clip): number {
  if (!c.cut) return Number.POSITIVE_INFINITY;
  return ((c.cut.moves?.grows ? c.cut.moves.until : c.cut.at) - bodyStart(c)) / c.pass;
}

function atCut(c: Clip, room: number): number {
  return c.stops
    ? (c.stops.find((s) => s >= room) ?? (c.stops.at(-1) as number))
    : Math.min(MAX_PASSES, Math.ceil(room));
}

/** The control's numeric position and range, from the same stops that a drag can reach. */
export function endRange(c: Clip): { min: number; max: number; value: number } {
  const room = endRoom(c);
  const min = c.stops?.[0] ?? 1;
  const max = Math.max(min, atCut(c, room));
  return { min, max, value: Math.min(max, Math.max(min, Math.min(c.passes, room))) };
}

/**
 * The passes that would draw the clip's end at `viewEnd`, less its fade out and any wait before
 * that, or its first stop where none would; Infinity for a clip that ends in view.
 */
function clippedAt(c: Clip, viewEnd: number): number {
  if (shownEnd(c) <= viewEnd) return Number.POSITIVE_INFINITY;
  const wait = Number.isFinite(c.passes) ? outOf(c) - passEnd(c) : 0;
  const passes = (viewEnd - c.fadeOut - wait - bodyStart(c)) / c.pass;
  return Math.max(c.stops?.[0] ?? 1, passes);
}

/**
 * The end dragged `dt` from where it is drawn (its own end, its group's cut, or `viewEnd`), snapped
 * to whole passes, or to the clip's `stops`. Under a group's cut it snaps to the cut too, and no
 * further: reaching the cut keeps passes that already reach it, or takes the fewest that do.
 */
function endEdit(c: Clip, dt: number, viewEnd: number): ClipEdit | null {
  if (c.pass <= 0 || c.stops?.length === 0) return null;
  const passes = (n: number): ClipEdit => ({ clip: c.id, kind: 'passes', passes: n });
  const room = endRoom(c);
  const from = Math.min(c.passes, room, clippedAt(c, viewEnd));
  if (!Number.isFinite(from)) return passes(c.stops?.[0] ?? 1);
  if (dt === 0) return null;
  const target = from + dt / c.pass;
  const near = nearest(c, target);
  // Past MAX_PASSES the snap can land behind where it began: never move against the drag.
  if (near !== from && Math.sign(near - from) !== Math.sign(dt)) return null;
  if (dt > 0 && Number.isFinite(c.passes) && near < c.passes) return null;
  if (near < room && Math.abs(target - near) <= room - target) return passes(near);
  if (c.passes >= room) return null;
  return passes(atCut(c, room));
}

/** The end stepped by key to the next of its stops, or whole passes, in direction `dir`. */
export function stepEnd(c: Clip, dir: 1 | -1): ClipEdit | null {
  if (c.pass <= 0) return null;
  const room = endRoom(c);
  const from = Math.min(c.passes, room);
  if (!Number.isFinite(from)) return null;
  const eps = 1e-9;
  const next = c.stops
    ? dir > 0
      ? c.stops.find((s) => s > from + eps)
      : [...c.stops].reverse().find((s) => s < from - eps)
    : dir > 0
      ? Math.floor(from + eps) + 1
      : Math.ceil(from - eps) - 1;
  return next === undefined ? null : endEdit(c, (next - from) * c.pass, Number.POSITIVE_INFINITY);
}

/** The longest a fade can be: a fade in, the clip up to its out; a fade out, which follows it, any. */
export function fadeRoom(c: Clip, handle: 'fadeIn' | 'fadeOut'): number {
  if (handle === 'fadeOut') return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.min(outOf(c), c.cut?.at ?? Number.POSITIVE_INFINITY) - fadeStart(c));
}

/** A bounded editing control moved to its first or last legal value. */
export function limitEdit(c: Clip, handle: Handle, last: boolean): ClipEdit | null {
  if (c.skipped || handle === 'body') return null;
  if (handle === 'end') {
    if (c.pass <= 0 || c.stops?.length === 0) return null;
    const { min, max } = endRange(c);
    return { clip: c.id, kind: 'passes', passes: last ? max : min };
  }
  const ms = last ? fadeRoom(c, handle) : 0;
  return Number.isFinite(ms) ? { clip: c.id, kind: handle, ms } : null;
}

export function hatchOf(c: Clip): Hatch {
  if (c.hatch !== undefined) return c.hatch;
  if (c.freezeBefore && c.freezeAfter) return 'both';
  if (c.freezeBefore) return 'before';
  if (c.freezeAfter) return 'after';
  return null;
}

/** Whether `c` can be grouped with `o`: another lane's clip, not skipped or in its group already. */
export const canGroup = (c: Clip, o: Clip): boolean =>
  !c.skipped &&
  !o.skipped &&
  o.lane !== c.lane &&
  (c.group === undefined || o.group !== c.group);

/** Dropping clip `id` on `lane`'s label groups it with that lane's first clip. */
export function groupDrop(clips: readonly Clip[], id: string, lane: number): ClipEdit | null {
  const moving = clips.find((c) => c.id === id);
  const target = clips.find((c) => c.lane === lane && c.id !== id);
  if (!moving || !target || !canGroup(moving, target)) return null;
  return { clip: id, kind: 'group', with: target.id };
}
