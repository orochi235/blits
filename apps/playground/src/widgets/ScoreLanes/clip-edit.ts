import { fadeRoom } from './drag';
import { clipEnd, fadeStart, outOf, passEnd } from './geometry';
import type { BuiltIn, Clip, ClipEdit, Cut, Hatch } from './index';

/**
 * Applies clip-local edits the same way for a drag preview and a committed story edit. What the
 * clip says of where blits put it follows the edit, as far as the clip alone can tell.
 */
export function clipEdit(clip: Clip, edit: ClipEdit): Clip {
  if (clip.id !== edit.clip) return clip;
  switch (edit.kind) {
    case 'move':
      return withStart(clip, edit.start);
    case 'passes':
      return withPasses(clip, edit.passes);
    case 'fadeIn': {
      const marks = clip.marks?.in !== undefined && { in: fadeStart(clip) + edit.ms };
      return {
        ...clip,
        fadeIn: edit.ms,
        fadePeak: undefined,
        ...(marks && { marks: { ...clip.marks, ...marks } }),
      };
    }
    case 'fadeOut': {
      const marks = clip.marks?.end !== undefined && { end: outOf(clip) + edit.ms };
      return {
        ...clip,
        fadeOut: edit.ms,
        ...(marks && { marks: { ...clip.marks, ...marks } }),
      };
    }
    case 'hatch':
      return withHatch(clip, edit.hatch);
    default:
      return clip;
  }
}

function withStart(clip: Clip, start: number): Clip {
  const by = start - clip.start;
  const next = { ...clip, start };
  if (clip.marks) next.marks = shifted(clip.marks, ['start', 'in', 'coast', 'out', 'end'], by);
  if (clip.inner) next.inner = clip.inner.map((m) => ({ ...m, at: m.at + by }));
  if (clip.fadePeak) next.fadePeak = { ...clip.fadePeak, at: clip.fadePeak.at + by };
  if (clip.cut) next.cut = cutAfter(next, clip.cut, by);
  return next;
}

function withPasses(clip: Clip, passes: number): Clip {
  const next = { ...clip, passes };
  const from = passEnd(clip);
  const by = passEnd(next) - from;
  if (clip.marks) next.marks = shifted(clip.marks, followers(clip, clip.marks, from), by);
  if (clip.tickPasses !== undefined && clip.pass > 0)
    // The booker counts passes from the clock's own zero, some of which may lie before the bar.
    next.tickPasses = Math.max(1, Math.round(passes - (clip.tickStart ?? 0) / clip.pass));
  if (outOf(next) !== outOf(clip)) next.fadePeak = undefined;
  if (clip.cut) next.cut = cutAfter(next, clip.cut, 0);
  next.fadeIn = Math.min(next.fadeIn, fadeRoom(next, 'fadeIn'));
  return next;
}

/** `marks` with those named moved `by` ms, or dropped where that leaves them no time. */
function shifted(marks: BuiltIn, names: readonly (keyof BuiltIn)[], by: number): BuiltIn {
  const out = { ...marks };
  for (const name of names) {
    const at = marks[name];
    if (at === undefined) continue;
    if (Number.isFinite(by)) out[name] = at + by;
    else delete out[name];
  }
  return out;
}

/** The marks that follow the clip's last pass, which ended at `end`. */
function followers(clip: Clip, marks: BuiltIn, end: number): (keyof BuiltIn)[] {
  const { out } = marks;
  const at = (t: number | undefined) => t !== undefined && Math.abs(t - end) < 1e-6;
  // Staggered subjects can play on past the voice's own out. An anchored out before the last pass
  // ends follows nothing, and cuts the clip at its end mark.
  const staggered = out !== undefined && out < end && clip.cut?.at !== marks.end;
  if (at(out) || staggered) return ['coast', 'out', 'end'];
  return at(marks.coast) ? ['coast'] : [];
}

/** Where `cut` falls on `next`, a clip edited so that its start moved `by` ms. */
function cutAfter(next: Clip, cut: Cut, by: number): Cut {
  if (!cut.moves) return cut;
  const at = cut.moves.grows ? Math.max(cut.at, clipEnd(next)) : cut.at + by;
  return { ...cut, at: Math.min(at, cut.moves.until) };
}

/** With hatch `chosen`, or its group's for none; a clip playing backward swaps the edges it shows. */
function withHatch(clip: Clip, chosen: Hatch): Clip {
  const { freezeBefore, freezeAfter } = clip;
  const swapped =
    (clip.hatch === 'before' && freezeAfter && !freezeBefore) ||
    (clip.hatch === 'after' && freezeBefore && !freezeAfter);
  const hatch = chosen ?? clip.groupHatch ?? null;
  return {
    ...clip,
    freezeBefore: hatch === 'both' || hatch === (swapped ? 'after' : 'before'),
    freezeAfter: hatch === 'both' || hatch === (swapped ? 'before' : 'after'),
    hatch: clip.hatch === undefined || hatch === null ? undefined : hatch,
    inheritedHatch: chosen === null && hatch !== null ? true : undefined,
  };
}
