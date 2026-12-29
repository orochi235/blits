import type { Query } from '@msb235/blits';
import { announcementsFor, type Item, markQueryFor, matches } from './anchor';
import { cuedIn } from './anchorFaults';
import { blendOf } from './blendSpec';
import type { Announced, Composition } from './composition';
import { writesOf } from './writes';

type Source = Item | Announced;
const isItem = (x: Source): x is Item => 'id' in x;

/** The one `asker`'s `q` picks from `heard`, then `items` in cue order, then `live`, a mark announced as it plays. */
function picked(q: Query, heard: Announced[], items: Item[], live: boolean): Source | undefined {
  const all: Source[] = [...heard, ...items];
  if (q.resolver === 'first') return all[0];
  if (live) return undefined;
  if (q.resolver === undefined || q.resolver === 'last') return all.at(-1);
  // A voice's marks move with every edit, so one is never picked by its time.
  if (items.length > 0) return undefined;
  const sign = q.resolver === 'earliest' ? 1 : -1;
  return heard.find((a) => heard.every((b) => b === a || sign * (b.at - a.at) > 0));
}

/** Queries that could pick `source`, the plainest first. */
function* queriesFor(source: Source): Iterable<Query> {
  const { name, score } = source;
  for (const base of [{ name }, ...(score === undefined ? [] : [{ name, score }])]) {
    yield base;
    yield { ...base, resolver: 'first' };
    for (const tag of source.tags ?? []) {
      yield { ...base, tag, resolver: 'first' };
      yield { ...base, tag };
    }
    if (isItem(source) && 'patch' in source)
      for (const writes of writesOf(source.patch)) yield { ...base, writes };
    yield { ...base, resolver: 'earliest' };
    yield { ...base, resolver: 'latest' };
    for (const tag of source.tags ?? []) {
      yield { ...base, tag, resolver: 'earliest' };
      yield { ...base, tag, resolver: 'latest' };
    }
  }
}

/**
 * How `asker` names `source`, a voice, a group or an authored announcement, so its anchor follows that
 * one: the plainest query that picks it for `asker` and every member of its blend, and still does once
 * the host announces its name live; failing one, the plainest right for what is authored. Undefined
 * where none is.
 */
export function queryPicking(
  c: Composition,
  asker: Item,
  source: Source,
): string | Query | undefined {
  const askers = 'patch' in asker ? (blendOf(c, asker)?.members ?? [asker]) : [asker];
  const cued = cuedIn(c);
  const live: Announced = { name: source.name, at: 0 };
  let right: Query | undefined;
  for (const q of queriesFor(source)) {
    let stays = true;
    const picks = askers.every((x) => {
      const heard = announcementsFor(c.announced ?? [], x, q);
      const items = cued.filter((y) => y.id !== x.id && matches(x, y, q));
      stays &&=
        announcementsFor([live], x, q).length === 0 || picked(q, heard, items, true) === source;
      return picked(q, heard, items, false) === source;
    });
    if (!picks) continue;
    if (stays) return plain(q);
    right ??= q;
  }
  return right && plain(right);
}

/** A query by name alone, as the name. */
const plain = (q: Query): string | Query =>
  q.name !== undefined && Object.keys(q).length === 1 ? q.name : q;

/** A live announcement can use its name where a reachable cue does not take it. */
export function liveMarkQuery(c: Composition, item: Item, name: string, score?: string) {
  const q = markQueryFor(item, name, score);
  if (q === undefined) return;
  const query = typeof q === 'string' ? { name: q } : q;
  const members = 'patch' in item ? (blendOf(c, item)?.members ?? [item]) : [item];
  const cued = cuedIn(c);
  return members.some((x) => cued.some((y) => y.id !== x.id && matches(x, y, query)))
    ? undefined
    : q;
}
