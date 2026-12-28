import type { Anchor, MarkName, Query } from '@msb235/blits';
import { type Edge, type Link, linkKey } from '@pg/widgets/ScoreLanes';
import { announcementsFor, matches, soleFirst } from './anchor';
import type { Built } from './compile';
import type { Composition } from './composition';
import { rowsOf } from './groups';
import { timingOf } from './timing';
import { itemOf } from './timingClock';

const edgeOfMark = (m: MarkName): Edge => (m === 'start' || m === 'in' ? 'start' : 'end');
/** The mark a link meets in place of an edge: any but the voice's start and end. */
const innerMark = (m: MarkName) => (m === 'start' || m === 'end' ? {} : { mark: m });

/** The query, edge and mark of an anchor that selects by name, the last or the first of it. */
function targetOf(a: number | Anchor | undefined): { q: Query; edge: Edge; mark?: string } | null {
  if (a === undefined || typeof a === 'number') return null;
  let q: unknown;
  let edge: Edge;
  if (a.after !== undefined) [q, edge] = [a.after, 'end'];
  else if (a.with !== undefined) [q, edge] = [a.with, 'start'];
  else if (a.before !== undefined) [q, edge] = [a.before, 'start'];
  else if (a.of !== undefined) [q, edge] = [a.of, edgeOfMark(a.mark)];
  // A join waits on several voices, so it points at no one of them; `joinedLinks` draws those.
  else return null;
  const x = typeof q === 'string' ? { name: q } : (q as Query);
  const filtered = x.tag !== undefined || x.writes !== undefined;
  const named = x.resolver === undefined || x.resolver === 'first';
  if (x.name === undefined || filtered || !named) return null;
  return {
    q: x,
    edge,
    ...(a.of !== undefined ? innerMark(a.mark) : {}),
  };
}

export function linksOf(c: Composition, built?: Built): Link[] {
  const authored = [...c.voices, ...(c.groups ?? [])];
  const faulted = new Set(
    built
      ? authored
          .filter(({ id }) => !built.handles.has(id) && !built.groupHandles.has(id))
          .map(({ id }) => id)
      : [],
  );
  const byId = new Map(authored.map((item) => [item.id, item]));
  const named = rowsOf(c).flatMap(({ id }) => {
    const item = byId.get(id);
    return item === undefined || faulted.has(id) ? [] : [item];
  });
  const latestFirst = [...named].reverse();
  const links: Link[] = [];
  for (const v of named) {
    for (const [edge, inside] of [
      ['start', 'in'],
      ['end', 'out'],
    ] as const) {
      const slot = v.anchor?.[edge] === undefined ? inside : edge;
      const t = targetOf(v.anchor?.[slot]);
      const found = t ? latestFirst.filter((x) => matches(v, x, t.q)) : [];
      const [to] = found;
      // A `first` with more to choose from is a query, which `joinedLinks` draws.
      const heard = t?.q.resolver ? announcementsFor(c.announced ?? [], v, t.q).length : 0;
      const plain = t && (!t.q.resolver || soleFirst(t.q, found.length + heard));
      if (t && to && plain)
        links.push({
          from: { clip: v.id, edge, ...innerMark(slot) },
          to: { clip: to.id, edge: t.edge, ...(t.mark ? { mark: t.mark } : {}) },
        });
    }
  }
  return links.concat(joinedLinks(c, faulted));
}

/**
 * A link from each voice an `all`, an `any`, or a query anchor could wait on, as the Timing tab
 * resolves them: `all` when every step on some path from the anchor to that voice is an `all`,
 * else `any`.
 */
function joinedLinks(c: Composition, faulted: ReadonlySet<string>): Link[] {
  const t = timingOf(c, faulted);
  const kinds = new Map(t.nodes.map((n) => [n.id, n]));
  const into = new Map<string, typeof t.edges>();
  for (const e of t.edges) {
    const parents = into.get(e.to);
    if (parents === undefined) into.set(e.to, [e]);
    else parents.push(e);
  }
  const out = new Map<string, Link>();
  const walk = (node: string, from: Link['from'], all: boolean) => {
    const n = kinds.get(node);
    const every = all && n?.kind === 'join' && n.label === 'all';
    for (const e of into.get(node) ?? []) {
      const item = itemOf(e.from);
      if (item !== undefined) {
        const to = {
          clip: item,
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
  for (const [kind, id] of items) {
    if (faulted.has(id)) continue;
    for (const e of into.get(`${kind}:${id}`) ?? []) {
      if (e.sets === undefined || e.sets === 'turn') continue;
      if (!e.from.startsWith('join:') && !e.from.startsWith('query:')) continue;
      const edge: Edge = e.sets === 'start' || e.sets === 'in' ? 'start' : 'end';
      walk(e.from, { clip: id, edge, ...innerMark(e.sets) }, true);
    }
  }
  return [...out.values()];
}
