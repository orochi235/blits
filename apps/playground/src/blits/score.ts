import type { Anchor, Mark, MarkName, Query } from '@msb235/blits';
import {
  type Clip,
  type ClipEdit,
  type Edge,
  type Header,
  type Link,
  linkKey,
  type ScoreMark,
} from '@pg/widgets/ScoreLanes';
import { answers, findsOnly, waitOn, waitsOnSelf, waitsOnSelfIn } from './anchor';
import { blendOf, introducesBlendFault, syncBlend } from './blend';
import {
  clipOf,
  enteredAt,
  freezeOf,
  heldIn,
  passesOf,
  placeFrom,
  playOf,
  reverseStopsOf,
  startsPartway,
  stopsOf,
} from './clip';
import type { Built } from './compile';
import { type Composition, periodOf, type Voice } from './composition';
import { scopeOf } from './expr';
import { rowsOf, underSpan } from './groups';
import { without } from './keyed';
import { clockOf, placedOf } from './placed';
import { sameJson } from './same';
import { cutUnder, headerOf, type Laying } from './scoreHeaders';
import type { Subject } from './stage';
import { timingOf } from './timing';

const edgeOfMark = (m: MarkName): Edge => (m === 'start' || m === 'in' ? 'start' : 'end');
/** The mark a link meets in place of an edge: any but the voice's start and end. */
const innerMark = (m: MarkName) => (m === 'start' || m === 'end' ? {} : { mark: m });

/** The voice or group name, score, and edge an anchor points at, when it selects by name alone. */
function targetOf(
  a: number | Anchor | undefined,
): { name: string; score?: string; edge: Edge; mark?: string } | null {
  if (a === undefined || typeof a === 'number') return null;
  let q: unknown;
  let edge: Edge;
  if ('after' in a) [q, edge] = [a.after, 'end'];
  else if ('with' in a) [q, edge] = [a.with, 'start'];
  else if ('before' in a) [q, edge] = [a.before, 'start'];
  else if ('of' in a) [q, edge] = [a.of, edgeOfMark(a.mark)];
  // A join waits on several voices, so it points at no one of them; `joinedLinks` draws those.
  else return null;
  const x = typeof q === 'string' ? { name: q } : (q as Query);
  const filtered = x.tag !== undefined || x.writes !== undefined || x.resolver !== undefined;
  if (x.name === undefined || filtered) return null;
  return {
    name: x.name,
    ...(x.score !== undefined ? { score: x.score } : {}),
    edge,
    ...('of' in a ? innerMark(a.mark) : {}),
  };
}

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
      const header = headerOf(g, lane, row.depth, folded, o);
      headers.push(header);
      above.push(header);
      if (folded) hideBelow = row.depth;
    } else if (v) {
      const h = o.built?.handles.get(v.id);
      const p = o.placed?.get(v.id);
      const fitted = underSpan(c, v.id);
      const playing = h && p && fitted ? without(v, 'seek') : v;
      const clip = clipOf(playing, lane, subjects, scope, h ? clockOf(h) : v.rate, heldIn(c, v));
      if (row.depth > 0) clip.depth = row.depth;
      if (fitted) clip.locked = true;
      if (blendOf(c, v)) clip.label += ' · blend';
      if (o.reduce) [clip.fadeIn, clip.fadeOut] = [0, 0];
      if (h && p) placeFrom(clip, playing, h, p, above.at(-1)?.start);
      const cut = cutUnder(above);
      if (cut && !(clip.cut && clip.cut.at < cut.at)) clip.cut = cut;
      clips.push(clip);
    }
  }
  const links: Link[] = [];
  const named = [...c.voices, ...(c.groups ?? [])];
  for (const v of named) {
    for (const edge of ['start', 'end'] as const) {
      const a =
        edge === 'start' ? (v.anchor?.start ?? v.anchor?.in) : (v.anchor?.end ?? v.anchor?.out);
      const t = targetOf(a);
      const to = t && named.find((x) => x.name === t.name && answers(v, x, t.score));
      if (t && to)
        links.push({
          from: { clip: v.id, edge },
          to: { clip: to.id, edge: t.edge, ...(t.mark ? { mark: t.mark } : {}) },
        });
    }
  }
  links.push(...joinedLinks(c));
  const marks = (c.announced ?? []).map((a) => ({ at: a.at, label: a.name }));
  return { clips, links, headers, marks };
}

/**
 * A link from each voice an `all`, an `any`, or a query anchor could wait on, as the Timing tab
 * resolves them: `all` when every step on some path from the anchor to that voice is an `all`,
 * else `any`.
 */
function joinedLinks(c: Composition): Link[] {
  const t = timingOf(c);
  const kinds = new Map(t.nodes.map((n) => [n.id, n]));
  const into = new Map<string, typeof t.edges>();
  for (const e of t.edges) into.set(e.to, [...(into.get(e.to) ?? []), e]);
  const out = new Map<string, Link>();
  const walk = (node: string, from: Link['from'], all: boolean) => {
    const n = kinds.get(node);
    const every = all && n?.kind === 'join' && n.label === 'all';
    for (const e of into.get(node) ?? []) {
      const item = /^(voice|group):(.*)$/.exec(e.from);
      if (item) {
        const to = {
          clip: item[2] as string,
          edge: edgeOfMark(e.mark),
          ...innerMark(e.mark),
        };
        const link: Link = { from, to, join: every ? 'all' : 'any' };
        const key = linkKey(link);
        // A target some path requires is required, whichever path reaches it first.
        if (to.clip !== from.clip && (every || !out.has(key))) out.set(key, link);
      } else if (e.from.startsWith('join:') || e.from.startsWith('query:'))
        walk(e.from, from, every);
    }
  };
  const items = [
    ...c.voices.map((v) => ['voice', v.id] as const),
    ...(c.groups ?? []).map((g) => ['group', g.id] as const),
  ];
  for (const [kind, id] of items)
    for (const e of into.get(`${kind}:${id}`) ?? []) {
      if (e.sets === undefined || e.sets === 'turn') continue;
      if (!e.from.startsWith('join:') && !e.from.startsWith('query:')) continue;
      const edge: Edge = e.sets === 'start' || e.sets === 'in' ? 'start' : 'end';
      walk(e.from, { clip: id, edge }, true);
    }
  return [...out.values()];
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
): Voice {
  switch (edit.kind) {
    case 'move': {
      if (underSpan(c, v.id)) return v;
      const start = startOf(c, v, edit.start, built);
      return start === v.start ? v : { ...v, start };
    }
    case 'passes': {
      const h = built?.handles.get(v.id);
      if (built && h && clockOf(h.owner) < 0) {
        const placed = placedOf(built);
        const start = placed.get(v.id)?.start;
        if (start === undefined) return v;
        const g = c.groups?.find((group) => group.id === v.owner);
        const from = g && (placed.get(g.id)?.start ?? g.start);
        const stops = reverseStopsOf(v, h, start, from);
        if (v.loop !== true) {
          // Every loop whose interval is clipped to the same size shares one stop.
          const loop = passesOf(v);
          const current = [...stops].reverse().find((stop) => stop.loop <= loop);
          if (current && Math.abs(current.passes - edit.passes) < 1e-9) return v;
        }
        const stop = stops.find((s) => Math.abs(s.passes - edit.passes) < 1e-9);
        return stop ? { ...v, loop: stop.loop } : v;
      }
      if (!startsPartway(v) || (built && underSpan(c, v.id))) {
        if (edit.passes === passesOf(v)) return v;
        return { ...v, loop: Number.isFinite(edit.passes) ? edit.passes : true };
      }
      // Its clip shows what is left to play, so the loop is the fewest that leave that much.
      const left = playOf(periodOf(v.patch) ?? 0, v.rate, passesOf(v), v.seek).passes;
      if (edit.passes === left) return v;
      const stop = stopsOf(v).find((s) => Math.abs(s.passes - edit.passes) < 1e-9);
      return stop && stop.loop !== v.loop ? { ...v, loop: stop.loop } : v;
    }
    case 'fadeIn':
      return edit.ms === (v.fade.in ?? 0) ? v : { ...v, fade: { ...v.fade, in: edit.ms } };
    case 'fadeOut':
      return edit.ms === (v.fade.out ?? 0) ? v : { ...v, fade: { ...v.fade, out: edit.ms } };
    case 'hatch':
      if (edit.hatch === freezeOf(v)) return v;
      return edit.hatch === null ? without(v, 'freeze') : { ...v, freeze: edit.hatch };
    case 'link': {
      const to = c.voices.find((x) => x.id === edit.link.to.clip);
      // blits looks for a name only among the asker's siblings on its score, where another voice
      // sharing it may answer instead.
      if (!to || !findsOnly(c, v, to)) return v;
      if (edit.link.from.edge === 'start' && underSpan(c, v.id)) return v;
      // A blend's members share one anchor, so one naming a member would wait on itself.
      if (to.role === v.role && blendOf(c, v)) return v;
      const [mark, other]: [Mark, Mark] =
        edit.link.from.edge === 'start' ? ['start', 'in'] : ['end', 'out'];
      const anchor = waitOn(v.anchor, edit.link.from.edge, to.name, edit.link.to.edge);
      const same = sameJson(anchor[mark], v.anchor?.[mark]);
      if (same && v.anchor?.[other] === undefined) return v;
      return waitsOnSelf(c, v, anchor) ? v : { ...v, anchor };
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
  const g = c.groups?.find((x) => x.id === v.owner);
  const from = g && (placed.get(g.id)?.start ?? g.start);
  const drawn = enteredAt(v, h, start, from) ?? start;
  return Math.max(0, v.start + (to - drawn) * clockOf(h.owner));
}

/** `edit` applied to `c`; `built` is the build `clipsOf` drew from, so a move is read as it was. */
export function applyEdit(c: Composition, edit: ClipEdit, built?: Built): Composition {
  if (edit.kind === 'group') {
    const next = syncBlend(regrouped(c, edit.clip, edit.with), edit.with ?? edit.clip);
    const role = next.voices.find((voice) => voice.id === edit.clip)?.role;
    return introducesBlendFault(c, next, role) || waitsOnSelfIn(c, next) ? c : next;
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
  return edit.kind === 'link' && waitsOnSelfIn(c, next) ? c : next;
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
