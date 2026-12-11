import { clipEdit } from './clip-edit';
import type { Clip, ClipEdit, Link } from './index';

export const playheadIn = (time: number, duration: number): number =>
  Math.max(0, Math.min(time, duration));

type Point = Link['from'];
const pointKey = ({ clip, edge }: Point) => JSON.stringify([clip, edge]);

export function editLink(links: Link[], edit: Extract<ClipEdit, { kind: 'link' }>): Link[] {
  const from = pointKey(edit.link.from);
  const next = [...links.filter((link) => pointKey(link.from) !== from), edit.link];
  const dependencies = new Map<string, Link[]>();
  for (const link of next) {
    const key = pointKey(link.from);
    const siblings = dependencies.get(key);
    if (siblings) siblings.push(link);
    else dependencies.set(key, [link]);
  }

  const visiting = new Set<string>();
  function waits(point: Point): boolean {
    const key = pointKey(point);
    if (key === from) return true;
    if (visiting.has(key)) return true;
    visiting.add(key);
    const related = dependencies.get(key) ?? [];
    const reachesSource = (link: Link) => waits(targetOf(link.to));
    const cycle =
      (point.edge === 'end' && waits({ clip: point.clip, edge: 'start' })) ||
      (related[0]?.join === 'any' ? related.every(reachesSource) : related.some(reachesSource));
    visiting.delete(key);
    return cycle;
  }

  return waits(targetOf(edit.link.to)) ? links : next;
}

function targetOf(to: Link['to']): Point {
  if (to.mark === undefined) return to;
  return { clip: to.clip, edge: to.mark === 'out' || to.mark === 'end' ? 'end' : 'start' };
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
    if (clip.id === edit.clip && edit.kind === 'move' && clip.cut !== undefined)
      return clipEdit(clip, { ...edit, start: Math.min(edit.start, clip.cut.at - 1) });
    return clipEdit(clip, edit);
  });
}
