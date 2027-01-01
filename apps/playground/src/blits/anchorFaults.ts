import type { Anchor, Placement, Wait } from '@msb235/blits';
import { Mixer } from '../../../../src/engine/mix/mixer';
import { readAnchor } from '../../../../src/engine/time/anchor';
import { resolve } from '../../../../src/engine/time/resolve';
import { VoiceHandle } from '../../../../src/engine/voice/handle';
import { announced, hears, type Item, matches, queried } from './anchor';
import { blendOf, strayOf } from './blendSpec';
import { type Built, close, compile, scoreNamesOf } from './compile';
import { type Announced, blendBy, type Composition, type Group, type Voice } from './composition';
import { orderedItems } from './groups';
import { type Placed, placedOf } from './placed';
import { subjectsOf } from './stage';

const EDGES = ['start', 'in', 'out', 'end'] as const;
type Edge = (typeof EDGES)[number];

/** A time past every score, ms: late enough that an end set there cuts nothing short. */
const LATE = 1e9;

/** What blits makes of a composition. */
interface Settled {
  /** The voices and groups it cued, in cue order. */
  items: readonly Item[];
  /** The marks it gives each of them, by id. */
  marks: ReadonlyMap<string, Placed>;
  /** Marks from each simulation, for checking complete joins against one playback. */
  alternatives: readonly ReadonlyMap<string, Placed>[];
  /** The ids of those it refused to cue, for a placement that waits on itself. */
  refused: ReadonlySet<string>;
}

const settledBy = new WeakMap<Composition, Settled>();

function settle(c: Composition): Settled {
  const known = settledBy.get(c);
  if (known !== undefined) return known;
  const all = orderedItems(c);
  const [early, late] = withStandIns(c, all);
  const first = play(early);
  const other = late === undefined ? undefined : play(late);
  let made: Settled = { ...first, alternatives: [first.marks] };
  if (other !== undefined) {
    const marks = new Map(first.marks);
    for (const [id, placed] of other.marks) marks.set(id, { ...placed, ...marks.get(id) });
    made = { ...first, marks, alternatives: [first.marks, other.marks] };
  }
  settledBy.set(c, made);
  return made;

  function play(played: Composition) {
    const built = compile(played, subjectsOf(c.stage), { listed: false, name: 'anchor check' });
    try {
      const items = all.filter((x) => built.handles.has(x.id) || built.groupHandles.has(x.id));
      const refused = built.errors.flatMap((e) =>
        e.voice !== null && e.field === 'cue' && e.error.endsWith('waits on itself')
          ? [e.voice]
          : [],
      );
      return {
        items,
        marks: marksIn(built, items, played.announced ?? []),
        refused: new Set(refused),
      };
    } finally {
      close(built);
    }
  }
}

/** The voices and groups blits cues for `c`, in cue order. */
export const cuedIn = (c: Composition): readonly Item[] => settle(c).items;

/** Marks the engine reached while settling an edit. */
export const settledMarks = (c: Composition): Settled['marks'] => settle(c).marks;

/**
 * When group `g`'s own out or end takes it out if a member plays on, ms; undefined for none. blits
 * lets a group go with its last member, so it is asked with one that never ends.
 */
export function heldEnd(
  c: Composition,
  g: Group,
  probe?: { voice: Voice; edit: 'move' | 'passes' },
): number | undefined {
  if (g.anchor?.out === undefined && g.anchor?.end === undefined) return undefined;
  const of = heldEnds.get(c) ?? new Map<string, number | undefined>();
  heldEnds.set(c, of);
  const key = JSON.stringify([g.id, probe?.voice.id, probe?.edit]);
  if (of.has(key)) return of.get(key);
  let id = 'plays on';
  while (everyItem(c).some((x) => x.id === id || x.name === id)) id += '+';
  const endless: Voice = {
    id,
    name: id,
    hue: 0,
    patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: {} }] },
    start: 0,
    rate: 1,
    loop: true,
    weight: 1,
    fade: {},
    owner: g.id,
  };
  const blend = probe === undefined ? undefined : blendOf(c, probe.voice);
  const voices =
    probe === undefined
      ? c.voices
      : c.voices.map((voice): Voice => {
          if (voice.id !== probe.voice.id && (blend === undefined || voice.role !== blend.role))
            return voice;
          if (probe.edit === 'move') {
            const anchor = fixed(fixed(voice.anchor ?? {}, 'start'), 'in');
            return { ...voice, start: LATE, anchor };
          }
          const { out: _out, end: _end, ...anchor } = voice.anchor ?? {};
          return { ...voice, loop: true, anchor };
        });
  const at = settledMarks({ ...c, voices: [endless, ...voices] }).get(g.id)?.end;
  const end = at !== undefined && (probe?.edit !== 'move' || at < LATE) ? at : undefined;
  of.set(key, end);
  return end;
}

/** The latest end an anchor can impose as the clip moves later. */
export function heldVoiceEnd(c: Composition, v: Voice, end: Anchor): number | undefined {
  const role = blendBy(c, v.role) === undefined ? undefined : v.role;
  const late = {
    ...c,
    voices: c.voices.map((voice) => {
      if (voice !== v && (role === undefined || voice.role !== role)) return voice;
      const { anchor: _, ...rest } = voice;
      return { ...rest, start: LATE };
    }),
  };
  const built = compile(late, subjectsOf(c.stage), { listed: false, name: 'end probe' });
  try {
    built.transport.sync(0);
    const h = built.handles.get(v.id);
    if (!(h instanceof VoiceHandle) || !(built.mix instanceof Mixer)) return undefined;
    const voice = VoiceHandle.voiceOf(h);
    if (voice === null) return undefined;
    // Read the target before placement clamps it to the probe's own late start.
    const mix = built.mix;
    const target = readAnchor(end, 'end');
    let deadline: number | undefined;
    playUntil(
      built,
      late.announced ?? [],
      [end],
      (at, consider) => {
        deadline = resolve(mix, target, voice, undefined, 'out', false).at;
        if (deadline !== undefined) consider(deadline);
        return deadline !== undefined && deadline <= at;
      },
      LATE,
    );
    return deadline !== undefined && deadline < LATE ? deadline : undefined;
  } finally {
    close(built);
  }
}

const heldEnds = new WeakMap<Composition, Map<string, number | undefined>>();

/** Play through known answers while either edge can still be placed. */
function marksIn(
  built: Built,
  items: readonly Item[],
  announcements: readonly Announced[],
): Map<string, Placed> {
  const anchors: Anchor[] = [];
  const waits = items.flatMap((x) => {
    const handle = built.handles.get(x.id) ?? built.groupHandles.get(x.id);
    if (handle === undefined) return [];
    return EDGES.flatMap((edge) => {
      const anchor = x.anchor?.[edge];
      if (typeof anchor !== 'object') return [];
      anchors.push(anchor);
      return [{ handle, edge }];
    });
  });
  return playUntil(built, announcements, anchors, (at, consider) =>
    waits.reduce((done, { handle, edge }) => {
      const wait = built.mix.waits(handle)[edge];
      if (wait?.at !== undefined) consider(wait.at);
      return done && wait?.state !== 'waiting' && !(wait?.at !== undefined && wait.at > at);
    }, true),
  );
}

/** Run through known edges and the latest time an open branch could still beat them. */
function playUntil(
  built: Built,
  announcements: readonly Announced[],
  anchors: readonly Anchor[],
  settled: (at: number, consider: (t: number) => void) => boolean,
  limit = Infinity,
): Map<string, Placed> {
  const marks = new Map<string, Placed>();
  let minShift = 0;
  let maxShift = 0;
  for (const anchor of anchors)
    for (const leaf of leavesOf(anchor)) {
      const shift = shiftOf(leaf);
      minShift = Math.min(minShift, shift);
      maxShift = Math.max(maxShift, shift);
    }
  let at = 0;
  for (;;) {
    for (const [id, placed] of placedOf(built)) marks.set(id, placed);
    let next = Infinity;
    let last = 0;
    const consider = (t: number) => {
      if (!Number.isFinite(t) || t >= limit) return;
      if (t > at) next = Math.min(next, t);
      last = Math.max(last, t);
    };
    if (settled(at, consider)) break;
    for (const { at: time } of announcements) consider(time);
    for (const known of marks.values())
      for (const t of Object.values(known)) if (t !== undefined) consider(t);
    const past = last + maxShift - minShift + Math.max(1, Math.abs(last) * Number.EPSILON);
    const ahead = next === Infinity ? Math.min(past, limit - 1) : next;
    if (!(ahead > at) || !Number.isFinite(ahead)) break;
    at = ahead;
    built.transport.sync(at);
  }
  return marks;
}

/** The source the engine picks for this edge of each asker in a placement probe. */
export function pickedSources(
  c: Composition,
  askers: readonly Item[],
  edge: Edge,
): (Item | Announced | undefined)[] {
  const items = orderedItems(c);
  const [played] = withStandIns(c, items);
  const built = compile(played, subjectsOf(c.stage), { listed: false, name: 'wire check' });
  try {
    marksIn(built, items, played.announced ?? []);
    const sourceOf = (wait: Wait | undefined) => {
      if (wait?.state !== 'known') return undefined;
      if (wait.announced !== undefined) return built.announcements.get(wait.announced.tags);
      if (wait.voice === undefined) return undefined;
      return items.find((item) => handleOf(item)?.id === wait.voice);
    };
    const handleOf = (item: Item) => built.handles.get(item.id) ?? built.groupHandles.get(item.id);
    return askers.map((asker) => {
      const handle = handleOf(asker);
      return handle === undefined ? undefined : sourceOf(built.mix.waits(handle)[edge]);
    });
  } finally {
    close(built);
  }
}

/** Every one-voice anchor under `a`, itself where it is one. */
function* leavesOf(a: Anchor): Iterable<Parameters<typeof queried>[0]> {
  const joined = a.all ?? a.any;
  if (joined === undefined) yield a as Parameters<typeof queried>[0];
  else for (const member of joined) yield* leavesOf(member);
}

/** The engine applies the direction of the anchor to its authored offset. */
function shiftOf(anchor: Parameters<typeof queried>[0]): number {
  const target = readAnchor(anchor, 'anchor check');
  return 'shift' in target ? target.shift : 0;
}

/** Give each speculative host answer a private query in the checker’s build. */
function withStandIns(c: Composition, items: readonly Item[]): [Composition, Composition?] {
  const scores = scoreNamesOf(c);
  let score = 'anchor check';
  for (let n = 2; scores.has(score); n++) score = `anchor check ${n}`;
  const standIns = new Map<string, { mark: Announced; starts: boolean; ends: boolean }>();
  const shared = new Map<string, Placement>();
  const divergent = new Set<string>();
  const leads = new Map<string, Voice>();
  for (const voice of c.voices) {
    const { role } = voice;
    if (role === undefined || blendBy(c, role) === undefined) continue;
    const lead = leads.get(role);
    if (lead === undefined) leads.set(role, voice);
    else if (strayOf(lead, voice) !== null) divergent.add(role);
  }
  const rewrite = (x: Item, anchor: Anchor, late: boolean): Anchor => {
    if (anchor.all !== undefined) return { all: anchor.all.map((a) => rewrite(x, a, late)) };
    if (anchor.any !== undefined) return { any: anchor.any.map((a) => rewrite(x, a, late)) };
    const { query, mark } = queried(anchor);
    if (!hears(x, query) || announced(c, x, query) || ownName(x, query)) return anchor;
    if (items.some((y) => matches(x, y, query))) return anchor;
    const key = JSON.stringify([query.score ?? x.score, query.name, query.tag]);
    let standIn = standIns.get(key);
    if (standIn === undefined) {
      standIn = { mark: { name: String(standIns.size), score, at: 0 }, starts: false, ends: false };
      standIns.set(key, standIn);
    }
    if (late) standIn.ends = true;
    else standIn.starts = true;
    return {
      of: {
        score,
        name: standIn.mark.name,
        ...(query.resolver !== undefined ? { resolver: query.resolver } : {}),
      },
      mark,
      ...(anchor.by !== undefined ? { by: shiftOf(anchor) } : {}),
    };
  };
  const item = <T extends Item>(x: T): T => {
    if (x.anchor === undefined) return x;
    const role = 'patch' in x && blendBy(c, x.role) !== undefined ? x.role : undefined;
    if (role !== undefined && divergent.has(role)) return x;
    let anchor = role === undefined ? undefined : shared.get(role);
    if (anchor === undefined) {
      anchor = { ...x.anchor };
      for (const edge of EDGES) {
        const a = anchor[edge];
        if (typeof a === 'object') anchor[edge] = rewrite(x, a, edge === 'out' || edge === 'end');
      }
      if (role !== undefined) shared.set(role, anchor);
    }
    return { ...x, anchor };
  };
  const voices = c.voices.map(item);
  const groups = c.groups?.map(item);
  const build = (late: boolean): Composition => ({
    ...c,
    voices,
    ...(groups !== undefined ? { groups } : {}),
    announced: [
      ...(c.announced ?? []),
      ...Array.from(standIns.values(), ({ mark, starts, ends }) => ({
        ...mark,
        at: ends && (!starts || late) ? LATE : 0,
      })),
    ],
  });
  return [...standIns.values()].some(({ starts, ends }) => starts && ends)
    ? [build(false), build(true)]
    : [build(false)];
}

/** Whether `q` describes `asker` by its own name. blits never matches the asker, so that is a wait on itself. */
const ownName = (asker: Item, q: ReturnType<typeof queried>['query']): boolean =>
  q.name === asker.name && matches(asker, { ...asker }, q);

/** What a one-voice anchor that nothing in the composition matches is taken to answer. */
interface Unmatched {
  /** One the host could still announce. */
  host: boolean;
  /** One that names its own asker. */
  self: boolean;
}

/**
 * Whether anchor `a` of `asker`'s gets an answer in `c`, by the marks blits placed; with `marked`
 * false, whether it has anything to ask, answer or not.
 */
function answered(c: Composition, asker: Item, a: Anchor, none: Unmatched, marked = true): boolean {
  const { items, alternatives } = settle(c);
  return alternatives.some((marks) => answersIn(a, marks));

  function answersIn(a: Anchor, marks: Settled['marks']): boolean {
    const member = (one: Anchor) => answersIn(one, marks);
    if (a.all !== undefined) return a.all.every(member);
    if (a.any !== undefined) return a.any.some(member);
    const { query, mark } = queried(a);
    const met = items.filter((y) => y.id !== asker.id && matches(asker, y, query));
    const heard = announced(c, asker, query);
    if (met.length === 0 && !heard)
      return ownName(asker, query) ? none.self : none.host && hears(asker, query);
    if (!marked) return true;
    const has = (y: Item | undefined) => y !== undefined && marks.get(y.id)?.[mark] !== undefined;
    const resolver = query.resolver ?? 'last';
    // Every announcement is made before the first cue, so a voice is always later.
    if (resolver === 'first') return heard || has(met[0]);
    if (resolver === 'last') return met.length === 0 || has(met.at(-1));
    return heard || met.some(has);
  }
}

const everyItem = (c: Composition): Item[] => [...c.voices, ...(c.groups ?? [])];

/** `c` with `x`'s placement replaced, and that of every member of a blend it is in, which share one. */
export function placedBy(c: Composition, x: Item, placement: Placement | undefined): Composition {
  const role = 'patch' in x && blendBy(c, x.role) !== undefined ? x.role : undefined;
  const set = <T extends Item>(y: T): T => {
    const member = y.id === x.id || (role !== undefined && 'patch' in y && y.role === role);
    if (!member) return y;
    const { anchor: _, ...rest } = y;
    return (placement === undefined ? rest : { ...rest, anchor: placement }) as T;
  };
  return {
    ...c,
    voices: c.voices.map(set<Voice>),
    ...(c.groups ? { groups: c.groups.map(set<Group>) } : {}),
  };
}

/** `p` with `edge` at a fixed time: its start where the voice's own `start` puts it, its end late. */
function fixed(p: Placement, edge: Edge): Placement {
  const next = { ...p };
  if (edge === 'start' || edge === 'in') delete next[edge];
  else next[edge] = LATE;
  return next;
}

/** Whether an anchor of `x`'s goes unanswered in `c` only because it waits on the edge it places. */
function selfWaits(c: Composition, x: Item): boolean {
  const { anchor } = x;
  if (anchor === undefined) return false;
  return EDGES.some((edge) => {
    const a = anchor[edge];
    if (typeof a !== 'object' || answered(c, x, a, { host: true, self: false })) return false;
    return answered(placedBy(c, x, fixed(anchor, edge)), x, a, { host: true, self: true });
  });
}

/** Whether the edges written by a preset get marks now, or can get them from a live host. */
export function placementAnswer(c: Composition, x: Item, placement: Placement, change: Placement) {
  const next = placedBy(c, x, placement);
  const role = 'patch' in x && blendBy(c, x.role) !== undefined ? x.role : undefined;
  let live = false;
  for (const asker of everyItem(next)) {
    if (asker.id !== x.id && !(role !== undefined && 'patch' in asker && asker.role === role))
      continue;
    for (const edge of EDGES) {
      const anchor = change[edge];
      if (typeof anchor !== 'object' || answered(next, asker, anchor, { host: false, self: false }))
        continue;
      if (!answered(next, asker, anchor, { host: true, self: false })) return 'never';
      live = true;
    }
  }
  return live ? 'live' : 'answered';
}

/** Whether `x` placed by `placement` in `c` would wait on its own start or end. */
export function waitsOnSelf(c: Composition, x: Item, placement: Placement): boolean {
  const next = placedBy(c, x, placement);
  const self = everyItem(next).find((y) => y.id === x.id);
  return self !== undefined && (selfWaits(next, self) || refusal(c, next) !== undefined);
}

/** The first voice or group blits refuses in `next` for waiting on itself, and did not in `c`. */
const refusal = (c: Composition, next: Composition): Item | undefined => {
  const { refused } = settle(next);
  return everyItem(next).find((x) => refused.has(x.id) && !settle(c).refused.has(x.id));
};

/** The first voice or group an edit makes wait on its own marks. */
function selfWaiter(c: Composition, next: Composition): Item | undefined {
  const refused = refusal(c, next);
  if (refused !== undefined) return refused;
  const before = new Map(everyItem(c).map((x) => [x.id, x]));
  return everyItem(next).find((x) => {
    if (!selfWaits(next, x)) return false;
    const old = before.get(x.id);
    return (
      old?.anchor === undefined ||
      JSON.stringify(old.anchor) !== JSON.stringify(x.anchor) ||
      !selfWaits(c, old)
    );
  });
}

/**
 * `next` with each voice or group the edit stopped compiling given back the code it had in `c`. Its
 * own field reports the fault, and what waits on it is judged as if the code still ran.
 */
function mended(c: Composition, next: Composition): Composition {
  const before = new Map(settle(c).items.map((x) => [x.id, x]));
  const cued = new Set(settle(next).items.map((x) => x.id));
  const lost = everyItem(next).filter((x) => !cued.has(x.id) && before.has(x.id));
  if (lost.length === 0) return next;
  const back = new Set(lost.map((x) => x.id));
  const voice = (v: Voice): Voice => {
    const old = back.has(v.id) ? before.get(v.id) : undefined;
    if (old === undefined || !('patch' in old)) return v;
    const { patch, weight, stagger, target } = old;
    return { ...v, patch, weight, stagger, target };
  };
  const group = (g: Group): Group => {
    const old = back.has(g.id) ? before.get(g.id) : undefined;
    if (old === undefined || 'patch' in old) return g;
    if (g.kind !== 'span' || g.span === undefined) return { ...g, weight: old.weight };
    return { ...g, weight: old.weight, span: { ...g.span, fit: old.span?.fit } };
  };
  const blends =
    next.blends &&
    Object.fromEntries(
      Object.entries(next.blends).map(([role, by]) => [role, blendBy(c, role) ?? by]),
    );
  return {
    ...next,
    voices: next.voices.map(voice),
    ...(next.groups ? { groups: next.groups.map(group) } : {}),
    ...(blends ? { blends } : {}),
  };
}

/** The first voice or group whose unchanged anchor had an answer or a target in `c`, and has none in `next`. */
function anchorLoser(c: Composition, next: Composition): Item | undefined {
  const now = mended(c, next);
  const before = new Map(everyItem(c).map((x) => [x.id, x]));
  const none = { host: false, self: false };
  return everyItem(now).find((x) => {
    const old = before.get(x.id);
    return (
      old !== undefined &&
      EDGES.some((edge) => {
        const a = x.anchor?.[edge];
        return (
          typeof a === 'object' &&
          a === old.anchor?.[edge] &&
          // A target that never gets to its mark is still what the anchor names.
          [true, false].some(
            (marked) => answered(c, old, a, none, marked) && !answered(now, x, a, none, marked),
          )
        );
      })
    );
  });
}

const anchored = (c: Composition): boolean =>
  everyItem(c).some((x) => EDGES.some((edge) => typeof x.anchor?.[edge] === 'object'));

/** Why the edit of `c` to `next` breaks an anchor, by a wait on its own marks or a lost target; null when it breaks none. */
export function anchorsFault(c: Composition, next: Composition): string | null {
  if (next === c || !anchored(next)) return null;
  const waiter = selfWaiter(c, next);
  if (waiter) return `“${waiter.name}” would wait on its own mark`;
  const loser = anchorLoser(c, next);
  return loser ? `“${loser.name}” would lose what its anchor waits on` : null;
}
