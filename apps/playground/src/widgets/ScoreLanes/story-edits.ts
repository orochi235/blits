import { fadeRoom } from './drag';
import type { Clip, ClipEdit, Link } from './index';

export const playheadIn = (time: number, duration: number): number =>
  Math.max(0, Math.min(time, duration));

export function editLink(links: Link[], edit: Extract<ClipEdit, { kind: 'link' }>): Link[] {
  const from = edit.link.from;
  return [
    ...links.filter((link) => link.from.clip !== from.clip || link.from.edge !== from.edge),
    edit.link,
  ];
}

function group(clips: Clip[], edit: Extract<ClipEdit, { kind: 'group' }>): Clip[] {
  const self = clips.find((clip) => clip.id === edit.clip);
  const target = clips.find((clip) => clip.id === edit.with);
  if (!self || self === target || (edit.with !== null && !target)) return clips;
  const left = self.group;
  let joined = target?.group;
  if (target && joined === undefined) {
    const taken = new Set(clips.map((clip) => clip.group));
    const stem = `g-${target.id}`;
    joined = stem;
    for (let i = 2; taken.has(joined); i++) joined = `${stem}-${i}`;
  }
  if (left === joined) return clips;
  const dissolve = left !== undefined && clips.filter((clip) => clip.group === left).length === 2;
  return clips.map((clip) => {
    if (clip === self || clip === target) return { ...clip, group: joined };
    return dissolve && clip.group === left ? { ...clip, group: undefined } : clip;
  });
}

export function editClips(clips: Clip[], edit: ClipEdit): Clip[] {
  if (edit.kind === 'group') return group(clips, edit);
  return clips.map((clip) => {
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
  });
}
