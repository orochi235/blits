import { fadeRoom } from './drag';
import type { Clip, ClipEdit, Hatch } from './index';

/** The stories' stand-in for an engine: what an edit of a clip alone makes of it. */
export function clipEdit(clip: Clip, edit: ClipEdit): Clip {
  if (clip.id !== edit.clip) return clip;
  switch (edit.kind) {
    case 'move':
      return {
        ...clip,
        start: edit.start,
        ...(clip.entry === undefined ? {} : { entry: clip.entry + edit.start - clip.start }),
      };
    case 'passes': {
      const next = { ...clip, passes: edit.passes };
      return { ...next, fadeIn: Math.min(clip.fadeIn, fadeRoom(next, 'fadeIn')) };
    }
    case 'fadeIn':
    case 'fadeOut':
      return { ...clip, [edit.kind]: edit.ms };
    case 'hatch':
      return withHatch(clip, edit.hatch);
    default:
      return clip;
  }
}

/** With hatch `chosen`, or its group's for none; a clip playing backward swaps the edges it shows. */
function withHatch(clip: Clip, chosen: Hatch): Clip {
  const hatch = chosen ?? clip.groupHatch ?? null;
  return {
    ...clip,
    freezeBefore: hatch === 'both' || hatch === (clip.backward ? 'after' : 'before'),
    freezeAfter: hatch === 'both' || hatch === (clip.backward ? 'before' : 'after'),
    hatch: hatch ?? undefined,
    inheritedHatch: chosen === null && hatch !== null ? true : undefined,
  };
}
