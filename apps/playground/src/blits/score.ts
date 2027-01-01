import type { Mark, Placement } from '@msb235/blits';
import type { Clip, ClipEdit, Header, Link, ScoreMark } from '@pg/widgets/ScoreLanes';
import { waitOn } from './anchor';
import { anchorsFault, cuedIn, heldEnd, heldVoiceEnd } from './anchorFaults';
import { newBlendFault, syncBlend } from './blend';
import { blendOf } from './blendSpec';
import {
  askedOf,
  authoredClip,
  clipOf,
  drawnFrom,
  freezeOf,
  heldBy,
  loopAt,
  type Played,
  playedOf,
} from './clip';
import type { Built } from './compile';
import { type Composition, type Group, isMotion, type Voice } from './composition';
import { rowsOf, underSpan } from './groups';
import { without } from './keyed';
import { queryPicking } from './pickQuery';
import { clockOf, placedFall, placedOf } from './placed';
import { sameJson } from './same';
import { cutUnder, headerOf, type Laying } from './scoreHeaders';
import { linksOf } from './scoreLinks';
import { type Subject, subjectsOf } from './stage';

export interface ScoreOptions {
  /**
   * The composition compiled and never synced, whose mix says when every voice and group plays.
   */
  built: Built;
  /** Groups whose members are hidden. */
  folded?: ReadonlySet<string>;
}

export interface Score {
  clips: Clip[];
  links: Link[];
  headers: Header[];
  /** The marks the composition announces. */
  marks: ScoreMark[];
}

const NO_OWNER_FADES: NonNullable<Clip['ownerFades']> = [];

/** The score of `c`: a lane per voice and per group, in `rowsOf` order, less what folds hide. */
export function clipsOf(c: Composition, subjects: readonly Subject[], opts: ScoreOptions): Score {
  const { built } = opts;
  const o: Laying = {
    composition: c,
    built,
    placed: placedOf(built),
    ...(c.mix?.reduce ? { reduce: true } : {}),
  };
  const voices = new Map(c.voices.map((v) => [v.id, v]));
  const groups = new Map((c.groups ?? []).map((g) => [g.id, g]));
  const clips: Clip[] = [];
  const headers: Header[] = [];
  let hideBelow = Number.POSITIVE_INFINITY;
  const above: Header[] = [];
  for (const row of rowsOf(c)) {
    if (row.depth > hideBelow) continue;
    hideBelow = Number.POSITIVE_INFINITY;
    while ((above.at(-1)?.depth ?? -1) >= row.depth) above.pop();
    const lane = clips.length + headers.length;
    const g = row.kind === 'group' ? groups.get(row.id) : undefined;
    const v = row.kind === 'voice' ? voices.get(row.id) : undefined;
    if (g) {
      const folded = opts.folded?.has(g.id) ?? false;
      const header = headerOf(g, lane, row.depth, folded, o, above.at(-1));
      headers.push(header);
      above.push(header);
      if (folded) hideBelow = row.depth;
    } else if (v) {
      const h = built.handles.get(v.id);
      const owner = above.at(-1);
      const placed = o.placed.get(v.id) ?? {};
      const fitted = groups.get(v.owner ?? '')?.kind === 'span';
      const clip = h
        ? clipOf(
            playedOf(built, v, h, () => subjects, owner?.entry ?? owner?.start),
            lane,
            placed,
            fitted,
            placedFall(built, v, placed, h, owner, o.reduce ?? false),
            o.reduce,
          )
        : authoredClip(v, lane, o.reduce);
      if (row.depth > 0) clip.depth = row.depth;
      if (fitted) clip.locked = true;
      if (blendOf(c, v)) clip.label += ' · blend';
      const limit = (edit: 'move' | 'passes') =>
        above.reduce((until, header) => {
          const group = groups.get(header.id);
          const { out, end } = group?.anchor ?? {};
          const bound =
            group?.kind === 'owner' &&
            group.rate > 0 &&
            (typeof out === 'object' || typeof end === 'object')
              ? (heldEnd(c, group, { voice: v, edit }) ?? Infinity)
              : header.endsWithMembers
                ? (header.heldAt ?? Infinity)
                : header.end;
          return Math.min(until, bound);
        }, Infinity);
      const moveLimit = limit('move');
      if (clip.cut) {
        const end = v.anchor?.end ?? v.anchor?.out;
        const held = typeof end === 'object' ? heldVoiceEnd(c, v, end) : undefined;
        const bound =
          typeof end === 'number'
            ? clip.cut.at
            : held === undefined
              ? Infinity
              : held + (v.anchor?.out === undefined ? 0 : clip.cut.fade);
        const until = Math.min(moveLimit, bound);
        if (until > clip.cut.at) clip.cut.moves = { until };
      }
      const cut = cutUnder(above, moveLimit, limit('passes'));
      if (owner) clip.ownerFades = owner.memberFades ?? NO_OWNER_FADES;
      if (cut && (!clip.cut || cut.at < clip.cut.at)) clip.cut = cut;
      else if (cut && cut.at === clip.cut?.at) {
        clip.cut.fade = Math.max(cut.fade, clip.cut.fade);
        if (!cut.moves) delete clip.cut.moves;
        else if (clip.cut.moves)
          clip.cut.moves.until = Math.min(clip.cut.moves.until, cut.moves.until);
      }
      clips.push(clip);
    }
  }
  const links = linksOf(c, built);
  const marks = (c.announced ?? []).map((a) => ({ at: a.at, label: a.name }));
  return { clips, links, headers, marks };
}

/** A role no voice holds and no saved blend is keyed by. */
function freshRole(c: Composition): string {
  const used = new Set([...c.voices.map((v) => v.role), ...Object.keys(c.blends ?? {})]);
  let n = 1;
  while (used.has(`group ${n}`)) n++;
  return `group ${n}`;
}

/** `edit` applied to voice `v`, or `v` itself when the edit leaves its clip as it was. */
function edited(
  c: Composition,
  v: Voice,
  edit: Exclude<ClipEdit, { kind: 'group' }>,
  built: Built,
): Voice {
  switch (edit.kind) {
    case 'move': {
      if (underSpan(c, v.id)) return v;
      const start = startOf(c, v, edit.start, built);
      return start === v.start ? v : { ...v, start };
    }
    case 'passes': {
      const at = cuedAt(c, v, built);
      const loop = at === undefined ? v.loop : loopAt(at.played, at.cue ?? Number.NaN, edit.passes);
      return loop === v.loop || (v.loop === false && loop === 1) ? v : { ...v, loop };
    }
    case 'fadeIn':
      return edit.ms === (v.fade.in ?? 0) ? v : { ...v, fade: { ...v.fade, in: edit.ms } };
    case 'fadeOut':
      return edit.ms === (v.fade.out ?? 0) ? v : { ...v, fade: { ...v.fade, out: edit.ms } };
    case 'hatch':
      if (isMotion(v.patch) || edit.hatch === freezeOf(v)) return v;
      return edit.hatch === null ? without(v, 'freeze') : { ...v, freeze: edit.hatch };
    case 'link': {
      const anchor = linkedAnchor(c, v, edit.link);
      if (anchor === null) return v;
      // A blend's members share one anchor, so one naming a member would wait on itself.
      const to = c.voices.find((x) => x.id === edit.link.to.clip);
      if (to && to.role === v.role && blendOf(c, v)) return v;
      return { ...v, anchor };
    }
  }
}

/**
 * The placement `x`, a voice or a group, takes from a link dragged off its edge onto another
 * voice's or group's, or null where the link changes nothing or blits could not resolve it.
 */
function linkedAnchor(
  c: Composition,
  x: Voice | Group,
  link: Extract<ClipEdit, { kind: 'link' }>['link'],
): Placement | null {
  if (link.from.mark !== undefined || link.to.mark !== undefined || link.join !== undefined)
    return null;
  const to = [...c.voices, ...(c.groups ?? [])].find((y) => y.id === link.to.clip);
  if (!to || to.id === x.id) return null;
  if (!cuedIn(c).some((y) => y.id === x.id)) return null;
  const query = queryPicking(c, x, to, link.from.edge, link.to.edge);
  if (query === undefined) return null;
  if (link.from.edge === 'start' && underSpan(c, x.id)) return null;
  const [mark, other]: [Mark, Mark] = link.from.edge === 'start' ? ['start', 'in'] : ['end', 'out'];
  const anchor = waitOn(x.anchor, link.from.edge, query, link.to.edge);
  // A link the score drew from a bare name already meets the edge it is redrawn onto.
  const named = waitOn(undefined, link.from.edge, to.name, link.to.edge);
  const same = [anchor, named].some((a) => sameJson(a[mark], x.anchor?.[mark]));
  if (same && x.anchor?.[other] === undefined) return null;
  return anchor;
}

/** Voice `v` as `built` plays it, with the score ms of its cue where that has one; undefined where it failed to compile. */
function cuedAt(
  c: Composition,
  v: Voice,
  built: Built,
): { played: Played; cue: number | undefined } | undefined {
  const h = built.handles.get(v.id);
  if (h === undefined) return undefined;
  const cue = placedOf(built).get(v.id)?.start;
  const owner = h.owner && built.mix.timing(h.owner);
  const opens = owner?.shows?.from ?? owner?.plays?.from;
  // The array the draw asked about, so what the mix said of it then is read again.
  let subjects = askedOf(built);
  const over = () => {
    subjects ??= subjectsOf(c.stage);
    return subjects;
  };
  return { played: playedOf(built, v, h, over, opens), cue };
}

/**
 * The `start` a clip moved to score ms `to` gives voice `v`: the move from where `built` drew it,
 * on the voice's owner's clock.
 */
function startOf(c: Composition, v: Voice, to: number, built: Built): number {
  const at = cuedAt(c, v, built);
  if (at?.cue === undefined) return to;
  const { played, cue } = at;
  if (to === drawnFrom(played, cue)) return v.start;
  return Math.max(0, v.start + (to - heldBy(played, cue)) * clockOf(played.h.owner));
}

/** `edit` applied to `c`, or `c` itself where an anchor would break; `built` is the build `clipsOf` drew from, so a move is read as it was. */
export function applyEdit(c: Composition, edit: ClipEdit, built: Built): Composition {
  if (edit.kind === 'group') {
    const next = syncBlend(regrouped(c, edit.clip, edit.with), edit.with ?? edit.clip);
    const role = next.voices.find((voice) => voice.id === edit.clip)?.role;
    return newBlendFault(c, next, role) === null && anchorsFault(c, next) === null ? next : c;
  }
  const group = edit.kind === 'link' ? c.groups?.find((g) => g.id === edit.clip) : undefined;
  if (group && edit.kind === 'link') {
    const anchor = linkedAnchor(c, group, edit.link);
    if (anchor === null) return c;
    const groups = c.groups?.map((g) => (g.id === group.id ? { ...g, anchor } : g));
    const next = { ...c, ...(groups ? { groups } : {}) };
    return anchorsFault(c, next) === null ? next : c;
  }
  let changed = false;
  const voices = c.voices.map((v) => {
    if (v.id !== edit.clip) return v;
    const next = edited(c, v, edit, built);
    changed ||= next !== v;
    return next;
  });
  if (!changed) return c;
  const next = syncBlend({ ...c, voices }, edit.clip);
  return anchorsFault(c, next) === null ? next : c;
}

/**
 * Voice `id` leaves its group, then joins `other`'s: it takes `other`'s role, or both take a fresh
 * one when `other` has none. A group left with one voice is dissolved.
 */
function regrouped(c: Composition, id: string, other: string | null): Composition {
  const self = c.voices.find((v) => v.id === id);
  const target = other === null ? undefined : c.voices.find((v) => v.id === other);
  if (!self || (other !== null && (!target || other === id))) return c;
  if (
    target === undefined
      ? self.role === undefined
      : target.role !== undefined && self.role === target.role
  )
    return c;
  const role = target ? (target.role ?? freshRole(c)) : undefined;
  let voices = c.voices.map((v): Voice => {
    if (v.id !== id && v.id !== target?.id) return v;
    return role === undefined ? without(v, 'role') : { ...v, role };
  });
  const left = self.role;
  if (left !== undefined && left !== role) {
    const rest = voices.filter((v) => v.role === left);
    if (rest.length === 1) voices = voices.map((v) => (v.role === left ? without(v, 'role') : v));
  }
  return { ...c, voices };
}
