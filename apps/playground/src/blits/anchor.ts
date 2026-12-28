import type { Anchor, Mark, Placement, Query } from '@msb235/blits';
import { blendBy, type Composition, type Group, type Voice } from './composition';
import { orderedItems } from './groups';
import { writesOf } from './writes';

type Rec = Record<string, unknown>;
const obj = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown): v is string => typeof v === 'string';

/** Whether an anchor places a voice's or group's start, so blits ignores its `start`. */
export const placesStart = (a: { start?: unknown; in?: unknown } | undefined): boolean =>
  a?.start !== undefined || a?.in !== undefined;

/** Why blits refuses a start anchor on what a span holds. */
export const SPAN_PLACES_START = 'a span places it, so it takes no start anchor';

/**
 * Whether blits finds `x` for an anchor of `asker`'s, as `timeOf` does: on the query's `score`, or
 * the asker's, and where the query names none, only among the asker's siblings.
 */
export const answers = (
  asker: { score?: string; owner?: string },
  x: { score?: string; owner?: string },
  score?: string,
): boolean =>
  x !== asker &&
  x.score === (score ?? asker.score) &&
  (score !== undefined || x.owner === asker.owner);

/**
 * Whether blits reads the host's announced marks for `asker`'s query `q`, as `timeOf` does: never
 * for a `writes` query, else for one naming a score, or an asker no group holds.
 */
export const hears = (asker: { owner?: string }, q: Query): boolean =>
  q.writes === undefined && (q.score !== undefined || asker.owner === undefined);

/**
 * How `asker` names the mark the host announces as `name` on `score`: by the name alone where blits
 * looks for it on the asker's own score, by a query naming the score where it does not, and
 * undefined where no query of the asker's can hear an unscored mark.
 */
export function markQueryFor(
  asker: { score?: string; owner?: string },
  name: string,
  score: string | undefined,
): string | Query | undefined {
  if (score === asker.score && hears(asker, { name })) return name;
  return score === undefined ? undefined : { name, score };
}

type Item = Voice | Group;

/**
 * Whether a name query of `asker`'s finds `x` and nothing else: no other voice or group it could
 * pick shares `x`'s name, so no resolver can land on another.
 */
const findsOnly = (
  c: Composition,
  asker: Item,
  x: Item,
  cued: (id: string) => boolean,
  score?: string,
): boolean =>
  cued(x.id) &&
  answers(asker, x, score) &&
  ![...c.voices, ...(c.groups ?? [])].some(
    (y) =>
      cued(y.id) &&
      y.id !== x.id &&
      y.id !== asker.id &&
      y.name === x.name &&
      answers(asker, y, score),
  );

/** A unique name locally, or on the source's explicitly named score. */
export function itemQueryFor(
  c: Composition,
  asker: Item,
  source: Item,
  cued: (id: string) => boolean = () => true,
): string | Query | undefined {
  if (findsOnly(c, asker, source, cued)) return source.name;
  const score = source.score;
  if (score !== undefined && findsOnly(c, asker, source, cued, score))
    return { name: source.name, score };
}

function queried(a: Exclude<Anchor, { all: readonly Anchor[] } | { any: readonly Anchor[] }>) {
  const given =
    a.of !== undefined
      ? a.of
      : a.after !== undefined
        ? a.after
        : a.with !== undefined
          ? a.with
          : a.before;
  const query: Query = typeof given === 'string' ? { name: given } : given;
  return { query, mark: a.of !== undefined ? a.mark : a.after !== undefined ? 'end' : 'start' };
}

const matches = (asker: Item, y: Item, q: Query): boolean =>
  answers(asker, y, q.score) &&
  (q.name === undefined || y.name === q.name) &&
  (q.tag === undefined || (y.tags ?? []).includes(q.tag)) &&
  (q.writes === undefined || ('patch' in y && (writesOf(y.patch) as string[]).includes(q.writes)));

export function matchingItems(c: Composition, asker: Item, q: Query): Item[] {
  return orderedItems(c).filter((item) => item.id !== asker.id && matches(asker, item, q));
}

const announced = (c: Composition, asker: Item, q: Query): boolean =>
  hears(asker, q) &&
  (c.announced ?? []).some(
    (mark) =>
      mark.score === (q.score ?? asker.score) &&
      (q.name === undefined || mark.name === q.name) &&
      (q.tag === undefined || (mark.tags ?? []).includes(q.tag)),
  );

/** Whether `y` gives the mark `mark`: one of the five every voice and group has, or one placed inside it. */
const hasMark = (y: Pick<Item, 'marks'>, mark: string): boolean =>
  MARKS.includes(mark) || Object.hasOwn(y.marks ?? {}, mark);

/** The first voice or group whose unchanged anchor loses its available targets in the edited composition. */
function anchorLoser(c: Composition, next: Composition): Item | undefined {
  const before = orderedItems(c);
  const after = orderedItems(next);
  const oldById = new Map(before.map((x) => [x.id, x]));
  const finds = (composition: Composition, items: Item[], asker: Item, a: Anchor): boolean => {
    if (a.all !== undefined)
      return a.all.every((member) => finds(composition, items, asker, member));
    if (a.any !== undefined)
      return a.any.some((member) => finds(composition, items, asker, member));
    const { query, mark } = queried(a);
    const met = items.filter((y) => matches(asker, y, query));
    const heard = announced(composition, asker, query);
    const resolver = query.resolver ?? 'last';
    if (resolver === 'first' && heard) return true;
    if (resolver === 'first' || resolver === 'last') {
      const picked = resolver === 'first' ? met[0] : met.at(-1);
      return picked === undefined ? heard : hasMark(picked, mark);
    }
    return heard || met.some((y) => hasMark(y, mark));
  };
  return after.find((x) => {
    const old = oldById.get(x.id);
    return (
      old !== undefined &&
      (['start', 'in', 'out', 'end'] as const).some((edge) => {
        const anchor = x.anchor?.[edge];
        return (
          typeof anchor === 'object' &&
          anchor === old.anchor?.[edge] &&
          finds(c, before, old, anchor) &&
          !finds(next, after, x, anchor)
        );
      })
    );
  });
}

/** A side of a placement: its start (`start` or `in`) or its out (`out` or `end`). */
type Side = 'start' | 'out';

/** Whether an edited placement has no way to resolve without its own start or end. */
export function waitsOnSelf(
  c: Composition,
  x: Item,
  placement: Placement,
  cued: (id: string) => boolean = () => true,
): boolean {
  const self: Item = { ...x, anchor: placement };
  const items = orderedItems(c)
    .filter((y) => cued(y.id))
    .map((y) => (y.id === x.id ? self : y));
  let from: Side = 'start';
  const seen = { start: new Map<Item, boolean>(), out: new Map<Item, boolean>() };
  const waits = (y: Item, side: Side): boolean => {
    if (y === self && side === from) return true;
    const known = seen[side].get(y);
    if (known !== undefined) return known;
    seen[side].set(y, false);
    const result = sideWaits(y, side);
    seen[side].set(y, result);
    return result;
  };
  const anchorWaits = (asker: Item, a: Anchor): boolean => {
    if (a.all !== undefined) return a.all.some((member) => anchorWaits(asker, member));
    if (a.any !== undefined)
      return a.any.length > 0 && a.any.every((member) => anchorWaits(asker, member));
    const { query, mark } = queried(a);
    const met = items.filter((y) => matches(asker, y, query));
    if (met.length === 0)
      return (
        asker === self &&
        query.name === self.name &&
        matches(asker, { ...self }, query) &&
        !announced(c, asker, query)
      );
    const sideOf = (y: Item): Side =>
      mark === 'out' || mark === 'end' || (mark === 'coast' && plainOwner(y)) ? 'out' : 'start';
    const resolver = query.resolver ?? 'last';
    if (resolver === 'first' && announced(c, asker, query)) return false;
    if (resolver === 'first' || resolver === 'last') {
      const picked = resolver === 'first' ? met[0] : met.at(-1);
      return picked !== undefined && waits(picked, sideOf(picked));
    }
    return !announced(c, asker, query) && met.every((y) => waits(y, sideOf(y)));
  };
  const sideWaits = (y: Item, side: Side): boolean => {
    const a = y.anchor;
    const by = side === 'start' ? [a?.start, a?.in] : [a?.out, a?.end];
    if (side === 'out' && waits(y, 'start')) return true;
    return (
      by.some((b) => typeof b === 'object' && anchorWaits(y, b)) ||
      (side === 'out' &&
        by.every((b) => b === undefined) &&
        plainOwner(y) &&
        items.some((child) => child.owner === y.id && waits(child, 'out')))
    );
  };
  for (const side of ['start', 'out'] as const) {
    from = side;
    seen.start.clear();
    seen.out.clear();
    if (sideWaits(self, side)) return true;
  }
  return false;
}

const plainOwner = (x: Item): boolean => 'kind' in x && x.kind === 'owner';

/** The first voice or group an edit makes wait on its own marks. */
function selfWaiter(
  c: Composition,
  next: Composition,
  cued: (id: string) => boolean = () => true,
): Item | undefined {
  const all = (k: Composition) => [...k.voices, ...(k.groups ?? [])];
  const before = new Map(all(c).map((x) => [x.id, x]));
  return all(next).find((x) => {
    if (!cued(x.id) || x.anchor === undefined || !waitsOnSelf(next, x, x.anchor, cued))
      return false;
    const old = before.get(x.id);
    return (
      old?.anchor === undefined ||
      JSON.stringify(old.anchor) !== JSON.stringify(x.anchor) ||
      !waitsOnSelf(c, old, old.anchor, cued)
    );
  });
}

/** Whether an edit introduces a wait on the asker's own marks. */
export const waitsOnSelfIn = (
  c: Composition,
  next: Composition,
  cued?: (id: string) => boolean,
): boolean => selfWaiter(c, next, cued) !== undefined;

/** Why the edit of `c` to `next` breaks an anchor, by a wait on its own marks or a lost target; null when it breaks none. */
export function anchorsFault(
  c: Composition,
  next: Composition,
  cued?: (id: string) => boolean,
): string | null {
  const waiter = selfWaiter(c, next, cued);
  if (waiter) return `“${waiter.name}” would wait on its own mark`;
  const loser = anchorLoser(c, next);
  return loser ? `“${loser.name}” would lose what its anchor waits on` : null;
}

/**
 * The first voice `x` can wait on by a plain name: a cued sibling on its score, the only voices
 * blits looks among for a name, whose name finds no other. Never one of `x`'s own blend, which takes
 * the anchor too and would wait on itself. Undefined when there is none.
 */
export const waitableOf = (
  c: Composition,
  x: Item,
  cued: (id: string) => boolean = () => true,
): Voice | undefined => {
  const role = 'patch' in x && blendBy(c, x.role) !== undefined ? x.role : undefined;
  return c.voices.find(
    (v) => v.id !== x.id && (role === undefined || v.role !== role) && findsOnly(c, x, v, cued),
  );
};

/** A voice's own five marks, which a mark placed inside it cannot be named. */
export const MARKS: readonly string[] = ['start', 'in', 'coast', 'out', 'end'] satisfies Mark[];
const RESOLVERS = ['last', 'first', 'next', 'earliest', 'latest'];
const QUERY = ['score', 'name', 'tag', 'writes', 'resolver'];
const SUGAR = ['after', 'with', 'before'];
// blits nests joins without limit; this only bounds the recursion a pasted or loaded anchor drives.
const MAX_DEPTH = 32;

/** A field set that `known` lacks. One left undefined is one left out, as blits reads it. */
const extra = (v: Rec, known: readonly string[]) =>
  Object.keys(v).find((k) => v[k] !== undefined && !known.includes(k));

function queryFault(q: unknown): string | null {
  if (str(q)) return null;
  if (!obj(q)) return 'selects by a name or a query such as {"tag": "lead"}';
  const odd = extra(q, QUERY);
  if (odd !== undefined) return `a query has no "${odd}"`;
  for (const k of QUERY) if (q[k] !== undefined && !str(q[k])) return `a query's ${k} is text`;
  if (q.resolver !== undefined && !RESOLVERS.includes(q.resolver as string))
    return `a resolver is one of ${RESOLVERS.join(', ')}`;
  return null;
}

function anchorFault(a: unknown, depth = 0): string | null {
  if (!obj(a)) return 'an anchor is an object such as {"after": "intro"}';
  const join = a.all !== undefined ? 'all' : a.any !== undefined ? 'any' : null;
  if (join) {
    const list = a[join];
    if (extra(a, [join]) !== undefined) return `${join} holds only its list`;
    if (!Array.isArray(list) || list.length === 0) return `${join} takes a list of anchors`;
    if (depth >= MAX_DEPTH) return 'joins nest too deep';
    return list.map((x) => anchorFault(x, depth + 1)).find((f) => f !== null) ?? null;
  }
  if (a.by !== undefined && !num(a.by)) return 'by is a number of ms';
  if (a.of !== undefined) {
    const odd = extra(a, ['of', 'mark', 'by']);
    if (odd !== undefined) return `an anchor has no "${odd}"`;
    if (!str(a.mark) || a.mark === '')
      return `mark is one of ${MARKS.join(', ')}, or a mark placed inside the voice`;
    return queryFault(a.of);
  }
  const kind = SUGAR.filter((k) => a[k] !== undefined);
  if (kind.length !== 1) return 'an anchor takes one of of, after, with, before, all, any';
  const odd = extra(a, [kind[0] as string, 'by']);
  if (odd !== undefined) return `an anchor has no "${odd}"`;
  return queryFault(a[kind[0] as string]);
}

/** Why `p` is no blits `Placement`, or null when it is one. */
export function placementFault(p: unknown): string | null {
  if (!obj(p)) return 'a placement is an object such as {"start": {"after": "intro"}}';
  const odd = extra(p, ['start', 'in', 'out', 'end']);
  if (odd !== undefined) return `a placement has start or in, and out or end, not "${odd}"`;
  if (p.start !== undefined && p.in !== undefined) return 'a placement takes one of start and in';
  if (p.out !== undefined && p.end !== undefined) return 'a placement takes one of out and end';
  for (const [k, v] of Object.entries(p)) {
    const fault = v === undefined || num(v) ? null : anchorFault(v);
    if (fault !== null) return `${k}: ${fault}`;
  }
  return null;
}

/**
 * `p` with its `slot` side waiting on the start or the end of `name`: `start` replaces `start` or
 * `in`, `end` replaces `end` or `out`, as `{ with }` for a start and `{ after }` for an end.
 */
export function waitOn(
  p: Placement | undefined,
  slot: 'start' | 'end',
  name: string | Query,
  edge: 'start' | 'end',
): Placement {
  const { [slot === 'start' ? 'in' : 'out']: _, ...rest } = p ?? {};
  return { ...rest, [slot]: edge === 'end' ? { after: name } : { with: name } };
}

/** Updates only the edges a placement preset names, removing aliases of those edges. */
export function mergePlacement(base: Placement | undefined, change: Placement): Placement {
  const next = { ...base };
  if (placesStart(change)) {
    delete next.start;
    delete next.in;
  }
  if (change.out !== undefined || change.end !== undefined) {
    delete next.out;
    delete next.end;
  }
  return { ...next, ...change };
}

/** A placement typed as JSON; blank is none. */
export function parsePlacement(text: string): { placement?: Placement } | { error: string } {
  if (text.trim() === '') return {};
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
  const fault = placementFault(raw);
  if (fault !== null) return { error: fault };
  return Object.keys(raw as Rec).length > 0 ? { placement: raw as Placement } : {};
}

/** A placement to start from: `make` it from another voice's name. */
export interface Preset {
  make(name: string): Placement;
  /** It does not refer to the suggested voice. */
  withoutVoice?: true;
  /** It waits on the mark "beat" the host announces with no score. */
  beat?: true;
  /** The mark it waits on that the suggested voice must place inside itself. */
  mark?: string;
}

/** Placements to start from, by what each does. */
export const PLACEMENTS: Record<string, Preset> = {
  'start after it ends': { make: (name) => ({ start: { after: name } }) },
  'start with it': { make: (name) => ({ start: { with: name } }) },
  'start 200 ms before it': { make: (name) => ({ start: { before: name, by: 200 } }) },
  'start when its last pass ends': { make: (name) => ({ start: { of: name, mark: 'coast' } }) },
  'be fully in 100 ms after it is': {
    make: (name) => ({ in: { of: name, mark: 'in', by: 100 } }),
  },
  'start at the mark "peak" it places inside itself': {
    make: (name) => ({ start: { of: name, mark: 'peak' } }),
    mark: 'peak',
  },
  'fade out when it starts': { make: (name) => ({ out: { with: name } }) },
  'start at 1 s, be gone by 3 s': {
    make: () => ({ start: 1000, end: 3000 }),
    withoutVoice: true,
  },
  'start with the mark "beat"': {
    make: () => ({ start: { with: 'beat' } }),
    beat: true,
    withoutVoice: true,
  },
  'start after the first voice, group or mark tagged "lead"': {
    make: () => ({ start: { after: { tag: 'lead', resolver: 'first' } } }),
    withoutVoice: true,
  },
  'start after the last voice writing glow': {
    make: () => ({ start: { after: { writes: 'glow' } } }),
    withoutVoice: true,
  },
  'start after it and "beat" both': {
    make: (name) => ({ start: { all: [{ after: name }, { with: 'beat' }] } }),
    beat: true,
  },
  'start after it or "beat", whichever is first': {
    make: (name) => ({ start: { any: [{ after: name }, { with: 'beat' }] } }),
    beat: true,
  },
};

/** Why `x` cannot use `preset` on `it`, the voice suggested, or null when it can: one waiting on an
 *  unscored "beat" needs an asker that hears it, one under a span, which places it, takes no start
 *  anchor, and one waiting on a mark placed inside `it` needs that mark there. */
export function presetFault(
  x: { score?: string; owner?: string },
  preset: Preset,
  it: Pick<Voice, 'name' | 'marks'> | undefined,
  spanned = false,
): string | null {
  if (spanned && placesStart(preset.make('it'))) return SPAN_PLACES_START;
  if (preset.beat && markQueryFor(x, 'beat', undefined) !== 'beat')
    return 'in a group or on a score, an unscored "beat" is never heard';
  if (preset.withoutVoice) return null;
  if (it === undefined) return 'no voice to wait on';
  if (preset.mark !== undefined && !hasMark(it, preset.mark))
    return `${it.name} places no mark "${preset.mark}"`;
  return null;
}
