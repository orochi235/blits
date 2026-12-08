import { fadeRoom } from './drag';
import type { Clip, ClipEdit } from './index';

/** Applies clip-local edits the same way for a drag preview and a committed story edit. */
export function clipEdit(clip: Clip, edit: ClipEdit): Clip {
  if (clip.id !== edit.clip) return clip;
  if (edit.kind === 'move') return { ...clip, start: edit.start };
  if (edit.kind === 'passes') {
    const next = { ...clip, passes: edit.passes };
    return { ...next, fadeIn: Math.min(next.fadeIn, fadeRoom(next, 'fadeIn')) };
  }
  if (edit.kind === 'fadeIn') return { ...clip, fadeIn: edit.ms };
  if (edit.kind === 'fadeOut') return { ...clip, fadeOut: edit.ms };
  if (edit.kind === 'hatch')
    return {
      ...clip,
      freezeBefore: edit.hatch === 'before' || edit.hatch === 'both',
      freezeAfter: edit.hatch === 'after' || edit.hatch === 'both',
    };
  return clip;
}
