import { bodyStart, fadeStart, MAX_PASSES, outOf, passEnd } from './geometry';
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
  if (dt >= 0 && handle === 'fadeIn' && risesOut(c)) return null;
  const room = fadeRoom(c, handle);
  const ms = Math.min(room, Math.max(0, Math.min(c[handle], room) + dt));
  return { clip: c.id, kind: handle, ms };
}

/**
 * Whether the clip's fade in is drawn as far as it can be: to its out or its cut, which may come
 * before the fade is over. What is left of the fade is not shown, so no drag can lengthen it.
 */
const risesOut = (c: Clip): boolean =>
  c.fadePeak !== undefined || c.fadeIn >= fadeRoom(c, 'fadeIn');

/** The latest a clip can start and still show 1 ms of its first pass before a cut that stays put. */
const moveRoom = (c: Clip): number =>
  c.cut
    ? (c.cut.moves?.until ?? c.cut.at) - 1 - (bodyStart(c) - c.start)
    : Number.POSITIVE_INFINITY;

/** An open loop made finite: its first stop, or one pass. */
export const endLoop = (c: Clip): ClipEdit | null => dragEdit(c, 'end', 0);

/** Most a computed time may fall short of another and still count as the same, ms. */
const EPS = 1e-6;

/** How many stops the clip's end has: its own, or every whole number of passes to `MAX_PASSES`. */
const stopCount = (c: Clip): number => c.stops?.length ?? MAX_PASSES;

/** The passes of the clip's `i`th stop. */
const stopAt = (c: Clip, i: number): number => c.stops?.[i] ?? i + 1;

/**
 * Score ms the clip's end is drawn at with `n` passes: its last pass's end, or an out placed later
 * than that, and its fade out, held to a cut that more passes do not move and to `viewEnd`.
 */
function endAt(
  c: Clip,
  n: number,
  viewEnd = Number.POSITIVE_INFINITY,
  stopEnd = bodyStart(c) + c.pass * n,
): number {
  const placed = c.marks?.out;
  const late =
    placed !== undefined && placed > passEnd(c) + EPS ? placed : Number.NEGATIVE_INFINITY;
  const own = Math.max(stopEnd, late) + c.fadeOut;
  const cut = c.cut?.moves?.grows
    ? (c.cut.moves.passesUntil ?? c.cut.moves.until)
    : (c.cut?.at ?? Number.POSITIVE_INFINITY);
  return Math.min(own, cut, viewEnd);
}

const stopEndAt = (c: Clip, i: number): number => endAt(c, stopAt(c, i), Infinity, c.stopEnds?.[i]);

/** The clip's first stop drawn to `time` or later, by index; its last where none is. */
function reaching(c: Clip, time: number): number {
  let lo = 0;
  let hi = stopCount(c) - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (stopEndAt(c, mid) >= time - EPS) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/**
 * The control's position and range, in passes a drag can reach. The last stop is the fewest passes
 * drawn as far as any, which for a clip that is cut is to the cut.
 */
export function endRange(c: Clip): { min: number; max: number; value: number } {
  const min = stopAt(c, 0);
  const max = stopAt(c, reaching(c, stopEndAt(c, stopCount(c) - 1)));
  return { min, max, value: Math.min(max, Math.max(min, c.passes)) };
}

/**
 * The end dragged `dt` from where it is drawn (its own end, its cut, or `viewEnd`), to whichever of
 * its stops in that direction is drawn nearest, the longer of two as near; null where that is the
 * passes it has, which count as a stop where they are drawn. Reaching the cut takes the fewest
 * passes that do, and an end drawn there already goes no further.
 */
function endEdit(c: Clip, dt: number, viewEnd: number): ClipEdit | null {
  if (c.pass <= 0 || c.stops?.length === 0) return null;
  const passes = (n: number): ClipEdit => ({ clip: c.id, kind: 'passes', passes: n });
  const from = endAt(c, c.passes, viewEnd);
  const open = !Number.isFinite(c.passes);
  const first = stopAt(c, 0);
  if (!Number.isFinite(from)) return passes(first);
  if (dt === 0) return null;
  // Every stop is drawn past the view, so none is nearest: the least passes come soonest into it.
  const least = stopEndAt(c, 0);
  if (dt < 0 && least >= viewEnd && least < endAt(c, c.passes)) return passes(first);
  const last = stopAt(c, stopCount(c) - 1);
  const target = from + dt;
  const i = reaching(c, Math.min(target, stopEndAt(c, stopCount(c) - 1)));
  let best = c.passes;
  let at = from;
  let off = Math.abs(dt);
  // Passes past the last stop are no stop: the end leaves them once dragged half of one.
  if (Number.isFinite(c.passes) && c.passes > last && off >= c.pass / 2)
    off = Number.POSITIVE_INFINITY;
  for (let j = Math.max(0, i - 1); j <= i; j++) {
    const n = stopAt(c, j);
    if (!open && (dt < 0 ? n > c.passes : n < c.passes)) continue;
    const end = stopEndAt(c, j);
    if (open && dt > 0 && end <= from + EPS) continue;
    const by = Math.abs(end - target);
    if (by < off - EPS || (by <= off + EPS && end > at + EPS)) {
      best = n;
      at = end;
      off = by;
    }
  }
  return best === c.passes ? null : passes(best);
}

/** The end stepped by key to the next of its stops, or whole passes, in direction `dir`. */
export function stepEnd(c: Clip, dir: 1 | -1): ClipEdit | null {
  if (c.pass <= 0 || c.stops?.length === 0 || !Number.isFinite(endAt(c, c.passes))) return null;
  const { min, max, value } = endRange(c);
  const eps = 1e-9;
  const next = c.stops
    ? dir > 0
      ? c.stops.find((s) => s > value + eps)
      : [...c.stops].reverse().find((s) => s < value - eps)
    : dir > 0
      ? Math.floor(value + eps) + 1
      : Math.ceil(value - eps) - 1;
  if (next === undefined || next < min || next > max) return null;
  return { clip: c.id, kind: 'passes', passes: next };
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
    const { min, max, value } = endRange(c);
    const passes = last ? max : min;
    return passes === value ? null : { clip: c.id, kind: 'passes', passes };
  }
  if (last && handle === 'fadeIn' && risesOut(c)) return null;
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
  !c.skipped && !o.skipped && o.lane !== c.lane && (c.group === undefined || o.group !== c.group);

/** Dropping clip `id` on `lane`'s label groups it with that lane's first clip. */
export function groupDrop(clips: readonly Clip[], id: string, lane: number): ClipEdit | null {
  const moving = clips.find((c) => c.id === id);
  const target = clips.find((c) => c.lane === lane && c.id !== id);
  if (!moving || !target || !canGroup(moving, target)) return null;
  return { clip: id, kind: 'group', with: target.id };
}
