import type { Mark, SpanHandle } from '@msb235/blits';
import type { Clip, ClipEdit, Header, Link, ScoreMark } from '@pg/widgets/ScoreLanes';
import { itemQueryFor, losesAnchor, waitOn, waitsOnSelf, waitsOnSelfIn } from './anchor';
import { blendOf, introducesBlendFault, syncBlend } from './blend';
import {
  clipOf,
  enteredAt,
  freezeOf,
  groupHatchOf,
  passesLeft,
  passesOf,
  placeFrom,
  startsPartway,
  stopsOf,
  windowStopsOf,
} from './clip';
import type { Built } from './compile';
import { type Composition, isMotion, type Voice } from './composition';
import { scopeOf } from './expr';
import { ancestorsOf, rowsOf, underSpan } from './groups';
import { without } from './keyed';
import { clockOf, placedOf } from './placed';
import { sameJson } from './same';
import { cutUnder, headerOf, type Laying } from './scoreHeaders';
import { linksOf } from './scoreLinks';
import { type Subject, subjectsOf } from './stage';
import { delaysIn } from './stagger';

export interface ScoreOptions {
  /**
   * The composition compiled and never synced, to place every clip and each group's extent where
   * blits put them. Without it, everything sits where its own fields say.
   */
  built?: Built;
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

/** The score of `c`: a lane per voice and per group, in `rowsOf` order, less what folds hide. */
export function clipsOf(
  c: Composition,
  subjects: readonly Subject[],
  opts: ScoreOptions = {},
): Score {
  const scope = opts.built?.scope ?? scopeOf(c.levels);
  const o: Laying = {
    ...(opts.built ? { built: opts.built, placed: placedOf(opts.built) } : {}),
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
      const h = o.built?.handles.get(v.id);
      const p = o.placed?.get(v.id);
      const fitted = underSpan(c, v.id);
      const delays = delaysIn(v, subjects, scope);
      const clip = clipOf(v, lane, delays, h ? clockOf(h) : v.rate, groupHatchOf(groups, v));
      if (row.depth > 0) clip.depth = row.depth;
      if (fitted) clip.locked = true;
      if (blendOf(c, v)) clip.label += ' · blend';
      if (o.reduce) [clip.fadeIn, clip.fadeOut] = [0, 0];
      const owner = above.at(-1);
      if (h && p?.start !== undefined) {
        const fit = fitted ? (h.owner as SpanHandle<Subject> | undefined)?.result : undefined;
        const shed =
          (fit?.skipped ?? 0) > 0 && v.anchor?.end === undefined && v.anchor?.out === undefined;
        placeFrom(clip, v, h, p, {
          from: owner?.entry ?? owner?.start,
          delays: delays ?? undefined,
          fitted,
          shed,
        });
      } else if (h && o.placed !== undefined) {
        clip.pending = true;
        delete clip.ticks;
        delete clip.tickStart;
      }
      const cut = cutUnder(above);
      if (
        cut &&
        (!clip.cut || cut.at < clip.cut.at || (cut.at === clip.cut.at && cut.fade > clip.cut.fade))
      )
        clip.cut = cut;
      clips.push(clip);
    }
  }
  const links = linksOf(c, opts.built);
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
  built: Built | undefined,
  cued?: (id: string) => boolean,
): Voice {
  switch (edit.kind) {
    case 'move': {
      if (underSpan(c, v.id)) return v;
      const start = startOf(c, v, edit.start, built);
      return start === v.start ? v : { ...v, start };
    }
    case 'passes': {
      const h = built?.handles.get(v.id);
      const placed = h && built ? placedOf(built) : undefined;
      const start = placed?.get(v.id)?.start;
      const from = built && placed && h?.owner ? ownerEntry(c, v, built, placed) : undefined;
      if (built && h && start !== undefined && (clockOf(h.owner) < 0 || (from ?? start) > start)) {
        const delays = delaysIn(v, subjectsOf(c.stage), built.scope) ?? undefined;
        const stops = windowStopsOf(v, h, start, from, delays);
        if (v.loop !== true) {
          // Every loop whose interval is clipped to the same size shares one stop.
          const loop = passesOf(v);
          const current = [...stops].reverse().find((stop) => stop.loop <= loop);
          if (current && Math.abs(current.passes - edit.passes) < 1e-9) return v;
        }
        const stop = stops.find((s) => Math.abs(s.passes - edit.passes) < 1e-9);
        return stop ? { ...v, loop: stop.loop } : v;
      }
      const delays = delaysIn(v, subjectsOf(c.stage), built?.scope ?? scopeOf(c.levels));
      if (!startsPartway(v) && delays === null) {
        if (edit.passes === passesOf(v)) return v;
        return { ...v, loop: Number.isFinite(edit.passes) ? edit.passes : true };
      }
      // Its clip shows what is left to play, so the loop is the fewest that leave that much.
      const visible = (loop: number) => passesLeft(v, loop, delays);
      if (edit.passes === visible(passesOf(v))) return v;
      const stop = stopsOf(v, visible).find((s) => Math.abs(s.passes - edit.passes) < 1e-9);
      return stop && stop.loop !== v.loop ? { ...v, loop: stop.loop } : v;
    }
    case 'fadeIn':
      return edit.ms === (v.fade.in ?? 0) ? v : { ...v, fade: { ...v.fade, in: edit.ms } };
    case 'fadeOut':
      return edit.ms === (v.fade.out ?? 0) ? v : { ...v, fade: { ...v.fade, out: edit.ms } };
    case 'hatch':
      if (isMotion(v.patch) || edit.hatch === freezeOf(v)) return v;
      return edit.hatch === null ? without(v, 'freeze') : { ...v, freeze: edit.hatch };
    case 'link': {
      if (
        edit.link.from.mark !== undefined ||
        edit.link.to.mark !== undefined ||
        edit.link.join !== undefined
      )
        return v;
      const to = c.voices.find((x) => x.id === edit.link.to.clip);
      if (!to) return v;
      if (cued && !cued(v.id)) return v;
      const query = itemQueryFor(c, v, to, cued);
      if (query === undefined) return v;
      if (edit.link.from.edge === 'start' && underSpan(c, v.id)) return v;
      // A blend's members share one anchor, so one naming a member would wait on itself.
      if (to.role === v.role && blendOf(c, v)) return v;
      const [mark, other]: [Mark, Mark] =
        edit.link.from.edge === 'start' ? ['start', 'in'] : ['end', 'out'];
      const anchor = waitOn(v.anchor, edit.link.from.edge, query, edit.link.to.edge);
      const same = sameJson(anchor[mark], v.anchor?.[mark]);
      if (same && v.anchor?.[other] === undefined) return v;
      return waitsOnSelf(c, v, anchor, cued) ? v : { ...v, anchor };
    }
  }
}

/**
 * The `start` a clip moved to score ms `to` gives voice `v`: the move from where `built` drew it,
 * on the voice's owner's clock.
 */
function startOf(c: Composition, v: Voice, to: number, built: Built | undefined): number {
  const h = built?.handles.get(v.id);
  const placed = built && placedOf(built);
  const start = placed?.get(v.id)?.start;
  if (!h || !placed || start === undefined) return to;
  const ownerClock = clockOf(h.owner);
  const from = h.owner ? ownerEntry(c, v, built, placed) : undefined;
  if (ownerClock >= 0) {
    if (to === (from === undefined ? start : Math.max(from, start))) return v.start;
    return Math.max(0, v.start + (to - start) * ownerClock);
  }
  const delays = delaysIn(v, subjectsOf(c.stage), built.scope) ?? undefined;
  const drawn = enteredAt(v, h, start, from, delays) ?? start;
  if (to === drawn) return v.start;
  const entry = enteredAt(v, h, start, undefined, delays) ?? start;
  return Math.max(0, v.start + (to - entry) * ownerClock);
}

function ownerEntry(
  c: Composition,
  v: Voice,
  built: Built,
  placed: ReturnType<typeof placedOf>,
): number | undefined {
  let header: Header | undefined;
  for (const [depth, owner] of ancestorsOf(c, v.id).entries()) {
    header = headerOf(owner, depth, depth, false, { built, placed }, header);
  }
  return header?.entry ?? header?.start;
}

/** `edit` applied to `c`; `built` is the build `clipsOf` drew from, so a move is read as it was. */
export function applyEdit(c: Composition, edit: ClipEdit, built?: Built): Composition {
  if (edit.kind === 'group') {
    const next = syncBlend(regrouped(c, edit.clip, edit.with), edit.with ?? edit.clip);
    const role = next.voices.find((voice) => voice.id === edit.clip)?.role;
    return introducesBlendFault(c, next, role) || losesAnchor(c, next) || waitsOnSelfIn(c, next)
      ? c
      : next;
  }
  const cued =
    edit.kind === 'link' && built
      ? (id: string) => built.handles.has(id) || built.groupHandles.has(id)
      : undefined;
  let changed = false;
  const voices = c.voices.map((v) => {
    if (v.id !== edit.clip) return v;
    const next = edited(c, v, edit, built, cued);
    changed ||= next !== v;
    return next;
  });
  if (!changed) return c;
  const next = syncBlend({ ...c, voices }, edit.clip);
  return edit.kind === 'link' && waitsOnSelfIn(c, next, cued) ? c : next;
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
