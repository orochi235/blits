import type { MarkName, Query } from '../../types.js';
import { noteControls } from '../history/history.js';
import { markOf } from '../marks/marks.js';
import { holders, scored, scoredGone, scoreVersion, unhold } from '../marks/scored.js';
import type { Mixer } from '../mix/mixer.js';
import { departedMark, departedMatches } from '../voice/gone/departed.js';
import type { Ref } from '../voice/ref.js';
import { none, type Voice } from '../voice/voice.js';
import { writesChannel } from '../voice/writes.js';
import type { Target } from './anchor.js';
import { matchesCueLayer } from './cue-layer.js';
import { mixTime } from './map.js';
import { nowSoFar } from './now.js';
import { localAt, selectedReading } from './origin.js';
import { type MarkClock, Pick } from './pick.js';
import { readsAt, readsThen, startOf } from './place.js';
import { markedStart } from './started.js';
import type { Announced } from './transport/announce.js';
import { heldHost } from './transport/drive-host.js';
import { markAt } from './transport/pace.js';

/** What a voice's own owner's clock reads now: the mix clock for a voice no owner holds. */
export function localNow<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): number {
  return localAt(voice, mix.sampled);
}

/** Mix time at host time `u`, for something pinned there; Infinity while the mix may never get there. */
export function mixAt<I, O>(mix: Mixer<I, O>, u: number): number {
  const drive = mix.clock.drive;
  if (drive !== null) {
    // Held, the drive lands a start host time has reached where it holds, as rate 0 does live.
    const host = heldHost(drive);
    if (!Number.isNaN(host)) return u <= host ? mix.now : Number.POSITIVE_INFINITY;
  }
  return mix.pace === null ? u : mix.pace.at(u, mix.u);
}

/** A join member’s last local reading and its chronological date. */
export interface ResolvedTime {
  readonly time: number;
  readonly at?: number;
  readonly floor?: number;
  readonly unmet?: boolean;
}

/** The last picked announcement, which can age out while its offset start still waits. */
export interface NextAnnouncement {
  readonly time: number;
  readonly order: number;
  readonly slot: number;
}

/** An open next query’s last sample and its selected source, if it has found one. */
export interface NextReading {
  readonly from: number;
  readonly time: number;
  readonly order?: number;
  readonly slot?: number;
  readonly announced?: boolean;
  readonly clock?: MarkClock;
}

type PriorNext = number | NextAnnouncement | NextReading;

export interface Answer {
  time: number | undefined | null;
  at?: number;
  floor?: number;
  lower?: number;
  /** Set where it is the mark of a sibling whose start their owner's clock turned short of. */
  unmet?: boolean;
  /** The id of the voice, or the order of the announcement, whose mark it is; absent for a join or none. */
  source?: number;
  heard?: boolean;
}

/** What an announcement is known by once its mix has let it go. */
export interface Heard {
  readonly name: string;
  readonly score: string | undefined;
  readonly tags: readonly string[];
}

/**
 * What an anchor, or a member of a join, last answered as it placed its voice, and whose mark gave it.
 * Its slot settled, this is what placed the voice, whatever a query would pick since.
 */
export interface Source {
  /** On the asker's owner's clock, offset included. */
  readonly time: number;
  readonly floor?: number;
  /** The voice's id; absent for a join or an announcement. */
  readonly voice?: number;
  readonly announced?: Heard;
}

/**
 * The time an anchor answers on its voice's owner's clock: undefined while its target has none, so
 * its voice waits, and null where nothing it could follow is left, so its voice keeps where its
 * target last put it. A sibling’s start before their owner opens is read on the extended owner
 * clock. Other pre-opening marks answer `before`. Without `keep`, a read that only asks, it keeps
 * nothing of what a join's members gave.
 */
export function resolve<I, O>(
  mix: Mixer<I, O>,
  a: number | Target,
  self: Voice<I, O>,
  before?: number,
  path = 'start',
  keep = true,
): Answer {
  const answer = answered(mix, a, self, before, path, keep);
  if (keep && typeof a !== 'number') noteSource(mix, self, path, answer);
  return answer;
}

/**
 * Keeps whose mark `answer` is. One with no time yet has placed nothing, and one with nothing left to
 * follow leaves its voice where the source before put it.
 */
function noteSource<I, O>(mix: Mixer<I, O>, self: Voice<I, O>, path: string, answer: Answer): void {
  const { time, floor, source, heard } = answer;
  if (time === null) return;
  const was = self.sources?.get(path);
  if (time === undefined) {
    if (was === undefined) return;
    self.sources?.delete(path);
  } else {
    // An announcement's name is its own for good, so one still known by the same order needs no look.
    const of = heard === true ? mix.announced.find((a) => a.order === source) : undefined;
    const voice = heard === true ? undefined : source;
    if (
      was !== undefined &&
      Object.is(was.time, time) &&
      was.floor === floor &&
      was.voice === voice &&
      (of === undefined || was.announced?.tags === of.tags) &&
      (was.announced === undefined) === (heard !== true)
    )
      return;
    const announced = of === undefined ? was?.announced : of;
    self.sources ??= new Map();
    self.sources.set(path, {
      time,
      ...(floor === undefined ? {} : { floor }),
      ...(voice === undefined ? {} : { voice }),
      ...(heard !== true || announced === undefined
        ? {}
        : {
            announced: { name: announced.name, score: announced.score, tags: announced.tags },
          }),
    });
  }
  noteControls(mix, self);
}

function answered<I, O>(
  mix: Mixer<I, O>,
  a: number | Target,
  self: Voice<I, O>,
  before: number | undefined,
  path: string,
  keep: boolean,
): Answer {
  const o = self.owner;
  if (typeof a === 'number') {
    if (o !== null) return { time: a, at: mixTime(o, a) };
    const host = (path === 'out' ? self.hostOut : self.hostStart) ?? a - self.offset;
    const time = mixAt(mix, host);
    return { time, at: time };
  }
  if (a.form === 'all' || a.form === 'any') {
    const all = a.form === 'all';
    let known: Answer | undefined;
    let lower = all ? -Infinity : Infinity;
    let unknown = false;
    let gone = false;
    for (const [i, m] of a.members.entries()) {
      const result = member(mix, m, self, before, `${path}.${i}`, keep);
      const { time, at } = result;
      const bound = result.lower ?? at ?? -Infinity;
      lower = all ? Math.max(lower, bound) : Math.min(lower, bound);
      if (time === undefined) unknown = true;
      else if (time === null) gone = true;
      else if (
        at !== undefined &&
        (all || at !== Infinity) &&
        (known?.at === undefined || (all ? at > known.at : at < known.at))
      )
        known = result;
    }
    if (all && gone && !unknown) return { time: null, lower };
    if (known?.at === undefined || (all ? unknown : known.at > lower))
      return { time: undefined, lower };
    // Its latest member bounds an `all`, whichever one was kept: an `any` around it reads this.
    // A join has no mark of its own: its members say whose theirs are.
    return { ...known, source: undefined, heard: undefined, ...(all && { lower }) };
  }
  const { query, mark, shift: by } = a;
  // A span's fit reads `earliest`, so it asks for no mark that fit decides.
  const uncut = path.startsWith('earliest') && o !== null ? o : false;
  const next = typeof query !== 'string' && query.resolver === 'next';
  const previous = next ? priorNext(self, path) : undefined;
  const now = nowSoFar(mix);
  const cutoff = next
    ? nextCutoff(now, previous, previous === undefined ? nextFrom(self) : undefined)
    : now;
  const picked = pickMark(mix, query, mark, self, uncut, cutoff, previous, now, before);
  const t = picked.answer();
  const source = picked.any ? picked.source : undefined;
  const heard = picked.heard;
  if (keep && next && nextOpen(self, path)) {
    const old = typeof previous === 'object' && 'from' in previous ? previous : undefined;
    const time = t != null && Number.isFinite(t) ? t : Infinity;
    const order = picked.order;
    const slot = picked.slot;
    if (
      old?.from !== now ||
      old.time !== time ||
      old.order !== order ||
      old.slot !== slot ||
      old.announced !== picked.announced ||
      old.clock !== picked.clock
    ) {
      self.answers ??= new Map();
      const reading: NextReading = {
        from: now,
        time,
        order,
        slot,
        announced: picked.announced,
        clock: picked.clock,
      };
      self.answers.set(nextKey(path), reading);
      noteControls(mix, self);
    }
  }
  if (t === undefined || t === null || t === Infinity) {
    const now = Number.isNaN(mix.sampled) ? -Infinity : mix.sampled;
    const lower =
      o === null
        ? now + by
        : by === 0 || now === -Infinity
          ? now
          : mixTime(o, localNow(mix, self) + by);
    return { time: t, at: t === Infinity ? t : undefined, lower, source, heard };
  }
  if (o === null) return { time: t + by, at: t + by, source, heard };
  const local = picked.local ?? selectedReading(o, t, now, picked.clock, mark === 'start');
  if (local === -Infinity)
    return { time: before, at: before === undefined ? undefined : t, source, heard };
  if (!Number.isFinite(local)) return { time: undefined, source, heard };
  const time = local + by;
  const projected = mixTime(o, time);
  const at =
    by !== 0
      ? projected
      : picked.clock === 'sibling' && mark === 'start' && t <= mix.sampled
        ? readsAt(o, time, mix.sampled)
        : t;
  const floor = at > projected ? at : undefined;
  if (picked.sibling && t <= mix.sampled) {
    const sibling = o.holding?.children.find((v) => v.id === picked.source);
    if (sibling?.state === 'pending' && !readsThen(mix, o, sibling.start, startOf(sibling)))
      return { time, at, floor, unmet: true, source, heard };
  }
  return { time, at, floor, source, heard };
}

/**
 * What one member of a join answers, or the time it last gave once nothing it could follow is left,
 * as a lone anchor keeps its voice where its target last put it. With `keep`, it keeps what it gave.
 */
export function member<I, O>(
  mix: Mixer<I, O>,
  a: Target,
  self: Voice<I, O>,
  before: number | undefined,
  path: string,
  keep: boolean,
): Answer {
  const result = resolve(mix, a, self, before, path, keep);
  const t = result.time;
  if (t === undefined) return result;
  const previous = self.answers?.get(path);
  if (t === null) {
    if (previous === undefined) return result;
    const time = typeof previous === 'number' ? previous : previous.time;
    const floor = typeof previous === 'object' && 'floor' in previous ? previous.floor : undefined;
    const at = typeof previous === 'object' && 'at' in previous ? previous.at : undefined;
    const owner = self.owner;
    const unmet = typeof previous === 'object' && 'unmet' in previous && previous.unmet === true;
    const date = at ?? floor ?? (owner === null ? time : mixTime(owner, time));
    return { time, at: date, floor, ...(unmet && { unmet }) };
  }
  // A read that only asks keeps nothing.
  const time = typeof previous === 'object' ? previous.time : previous;
  const floor = typeof previous === 'object' && 'floor' in previous ? previous.floor : undefined;
  const at = typeof previous === 'object' && 'at' in previous ? previous.at : undefined;
  if (keep && (!Object.is(time, t) || floor !== result.floor || at !== result.at)) {
    self.answers ??= new Map();
    self.answers.set(path, {
      time: t,
      ...(result.at === undefined ? {} : { at: result.at }),
      ...(result.floor === undefined ? {} : { floor: result.floor }),
      ...(result.unmet === true ? { unmet: true } : {}),
    });
    noteControls(mix, self);
  }
  return result;
}

/**
 * What one anchor has read of one mix's gone voices on its score. A gone voice's marks no longer
 * move, so each is read once as it arrives at the end of the list; a list replaced, by a seek or by
 * history letting go of some, or reduced motion turned on or off, starts the read over. A gone voice an owner still holds reads on that
 * owner's clock, so it is read again each time.
 */
interface Fold<I, O> {
  list: readonly Voice<I, O>[];
  mark: MarkName;
  /** Reduced motion as it read them: an `in` or `end` reads through it. */
  reduced: boolean;
  seen: number;
  pick: Pick<I, O>;
  owned: Ref<Voice<I, O>>[];
  /**
   * What the cued voices on the score answered, kept while no voice on it has been cued, retimed,
   * retired or has left since, the cued list is the one it read, and reduced motion is as it was.
   * Not kept where one of them reads another voice's clock (an owner's, a fit's, its children's).
   */
  live: Pick<I, O> | null;
  liveOf: number;
  liveVersion: number;
  liveReduced: boolean;
}

const nextKey = (path: string): string => `next:${path}`;

/** The interval a next query has not yet searched, shared by placement, checking and paging. */
export function nextCutoff(now: number, previous: PriorNext | undefined, first?: number): number {
  const from =
    typeof previous === 'number'
      ? previous
      : previous === undefined
        ? first
        : 'from' in previous
          ? previous.from
          : previous.time;
  return Math.min(now, from ?? now);
}

export function nextFrom<I, O>(voice: Voice<I, O>): number {
  return Math.min(voice.cuedAt, startOf(voice));
}

function nextOpen<I, O>(voice: Voice<I, O>, path: string): boolean {
  return path.startsWith('out')
    ? !voice.outSet && voice.state !== 'fading' && voice.state !== 'done'
    : voice.state === 'pending';
}

export function priorNext<I, O>(voice: Voice<I, O> | null, path: string): PriorNext | undefined {
  if (voice === null || !nextOpen(voice, path)) return undefined;
  const pick = voice.answers?.get(nextKey(path));
  return typeof pick === 'number' || (pick !== undefined && ('order' in pick || 'from' in pick))
    ? pick
    : undefined;
}

export function nextSource(
  previous: PriorNext | undefined,
  order: number,
  slot: number,
  announced: boolean,
): boolean {
  return (
    typeof previous === 'object' &&
    previous.order === order &&
    previous.slot === slot &&
    ('from' in previous ? previous.announced === announced : announced)
  );
}

export function nextAnnouncement(previous: PriorNext | undefined): NextAnnouncement | undefined {
  if (typeof previous !== 'object' || previous.order === undefined || previous.slot === undefined)
    return undefined;
  if ('from' in previous && !previous.announced) return undefined;
  return previous as NextAnnouncement;
}

/** How `mark` of a voice reads for `self`, at mix time `t`. */
function pickedClock<I, O>(
  v: Voice<I, O>,
  self: Voice<I, O>,
  mark: MarkName,
  t: number | undefined,
): MarkClock {
  if (v.owner === null || v.owner !== self.owner) return 'mix';
  // A seek can take the clock past a start as it plays, which leaves nothing to read it back from.
  if (Number.isFinite(v.begunSeq))
    return t !== undefined && t === markedStart(v) ? v.start : 'played';
  return mark === 'start' && Number.isFinite(v.startFloor) ? 'floor' : 'sibling';
}

/**
 * A query's pick of `mark` from the voices it matches, among those cued and those that have
 * left, never the asker; or a mark the host announced on the score, which is the same time for
 * any mark. Undefined while what it picks has no such time, null where it meets nothing that will
 * have one. A query naming no score looks
 * among the asker's siblings, the voices its owner holds.
 */
function pickMark<I, O>(
  mix: Mixer<I, O>,
  key: string | Query,
  mark: MarkName,
  self: Voice<I, O>,
  uncut: Voice<I, O> | false,
  cutoff: number,
  previous: PriorNext | undefined,
  now: number,
  before: number | undefined,
): Pick<I, O> {
  const q = typeof key === 'string' ? { name: key } : key;
  const score = q.score ?? self.spec.score;
  const anywhere = q.score !== undefined;
  const resolver = q.resolver ?? 'last';
  const clockOwner = resolver === 'next' ? self.owner : null;
  const picked = new Pick(resolver, cutoff, clockOwner, mark, now, before);
  const matches = (v: Voice<I, O>) =>
    v !== self &&
    matchesCueLayer(q, v.spec) &&
    v.spec.score === score &&
    (anywhere || v.owner === self.owner) &&
    (q.name === undefined || v.spec.name === q.name) &&
    (q.tag === undefined || (v.spec.tags ?? none).includes(q.tag)) &&
    (q.writes === undefined || writesChannel(v.patch.writes, q.writes));
  // A query naming a score looks in every mix on the transport that holds a voice on it; one
  // naming none, in its own.
  const listed = anywhere && score !== undefined && !mix.projecting;
  const mixes = !anywhere
    ? [mix]
    : listed
      ? holders(mix, score)
      : (mix.transport.members as unknown as Mixer<I, O>[]);
  // Voices forgotten on leaving answer only where no voice the mix still knows does.
  const owner = self.owner?.id ?? -1;
  const forgotten = new Pick(resolver, cutoff, clockOwner, mark, now, before);
  let present = false;
  const take = (v: Voice<I, O>, m: Mixer<I, O>) => {
    if (!matches(v)) return;
    const retained = nextSource(previous, v.id, m.slot, false);
    if (retained) present = true;
    const at = markOf(m, v, mark, uncut);
    picked.take(
      v.id,
      at,
      v.state === 'done',
      pickedClock(v, self, mark, at),
      m.slot,
      false,
      retained,
    );
  };
  for (let i = 0; i < mixes.length; i++) {
    const m = mixes[i] as Mixer<I, O>;
    // Whether it keeps any forgotten voice on the score, matched by this query or not: one it keeps
    // holds it on the score's list for every query.
    const departed = score !== undefined && m.departed.hasScore(score);
    for (const d of m.departed.all) {
      if (!departedMatches(d, q, score, anywhere, owner)) continue;
      const sibling = d.clock !== null && d.clock === self.owner;
      const at = departedMark(d, mark);
      const retained = nextSource(previous, d.id, m.slot, false);
      if (retained) present = true;
      if (retained || resolver !== 'next' || (at !== undefined && at >= m.departed.nextFrom))
        (retained ? picked : forgotten).take(
          d.id,
          at,
          true,
          !sibling ? 'mix' : at !== undefined && at === d.marks.start ? d.start : 'played',
          m.slot,
          false,
          retained,
        );
    }
    if (score === undefined || m.projecting || mix.projecting) {
      for (const v of m.gone) take(v, m);
      for (const v of m.cued) take(v, m);
      continue;
    }
    const cued = scored(m, score);
    const list = scoredGone(m, score);
    if (cued.size === 0 && list.length === 0 && !departed) {
      if (listed) {
        unhold(m, score);
        i--;
      }
      continue;
    }
    // `next` asks what is still ahead of now, which a running pick cannot keep.
    if (resolver === 'next') {
      for (const v of cued) take(v, m);
      for (const v of list) take(v, m);
      continue;
    }
    const fold = foldOf(m, list, key, mark, self, resolver);
    const version = scoreVersion(m, score);
    const reduced = m.reduced;
    if (
      fold.live === null ||
      fold.liveOf !== m.scored.cuedRevision ||
      fold.liveVersion !== version ||
      fold.liveReduced !== reduced
    ) {
      const live = new Pick<I, O>(resolver, Number.NEGATIVE_INFINITY);
      let keeps = true;
      for (const v of cued) {
        if (!matches(v)) continue;
        if (v.owner !== null || v.holding !== null || v.fitting !== null) keeps = false;
        const at = markOf(m, v, mark, uncut);
        live.take(v.id, at, false, pickedClock(v, self, mark, at));
      }
      fold.live = live;
      fold.liveOf = keeps ? m.scored.cuedRevision : -1;
      fold.liveVersion = version;
      fold.liveReduced = reduced;
    }
    picked.merge(fold.live);
    for (; fold.seen < list.length; fold.seen++) {
      const v = list[fold.seen] as Voice<I, O>;
      if (!matches(v)) continue;
      if (v.owner === null) fold.pick.take(v.id, markOf(m, v, mark, uncut), true);
      else fold.owned.push(v.ref);
    }
    picked.merge(fold.pick);
    for (const { voice: v } of fold.owned)
      if (v !== null) {
        const at = markOf(m, v, mark, uncut);
        picked.take(v.id, at, true, pickedClock(v, self, mark, at));
      }
  }
  for (const a of mix.announced) {
    const retained = nextSource(previous, a.order, a.slot, true);
    if (retained) present = true;
    if (hears(a, q, score, anywhere, self.owner === null, mix.slot) && mix.clock.keeps(a))
      picked.take(
        a.order,
        Number.isNaN(a.at) ? undefined : markAt(mix.pace, a, mix.u),
        false,
        'mix',
        a.slot,
        true,
        retained,
      );
  }
  if (
    !present &&
    typeof previous === 'object' &&
    previous.order !== undefined &&
    previous.slot !== undefined
  ) {
    const announced = nextAnnouncement(previous);
    if (announced === undefined || mix.clock.keeps(announced))
      picked.take(
        previous.order,
        previous.time,
        false,
        'clock' in previous ? previous.clock : 'mix',
        previous.slot,
        announced !== undefined,
        true,
      );
  }
  return picked.any ? picked : forgotten;
}

/**
 * Adds to `out` the announced marks that `next` can still pick from before mix time `reach`, dated by
 * `timeOf`: for each such anchor of a voice pending now, or at frame `firstSeq` or later, which a seek
 * can go back to, the earliest from the voice's start on.
 */
export function nextPicks<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  reach: number,
  firstSeq: number,
  firstSample: number,
  timeOf: (a: Announced) => number,
  out: Set<Announced>,
): void {
  const anchor = voice.spec.anchor;
  const visit = (side: number | Target | undefined, path: string): void => {
    if (side === undefined || typeof side === 'number') return;
    if (side.form === 'all' || side.form === 'any') {
      for (const [i, member] of side.members.entries()) visit(member, `${path}.${i}`);
      return;
    }
    const q = typeof side.query === 'string' ? { name: side.query } : side.query;
    if (q.resolver !== 'next') return;
    const prior = priorNext(voice, path);
    const picked = nextAnnouncement(prior);
    const first =
      path.startsWith('out') && voice.begunSeq < firstSeq ? firstSample : nextFrom(voice);
    const from = nextCutoff(firstSample, prior, first);
    const score = q.score ?? voice.spec.score;
    // A later drop or rewind can change which announcing slots the voice hears.
    const picks = new Map<number, { mark: Announced; time: number }>();
    for (const a of mix.announced) {
      const t = timeOf(a);
      if (picked !== undefined && nextSource(picked, a.order, a.slot, true)) out.add(a);
      if (!(t >= from && t < reach)) continue;
      const pick = picks.get(a.slot);
      if (pick !== undefined && t >= pick.time) continue;
      if (hears(a, q, score, q.score !== undefined, voice.owner === null, mix.slot))
        picks.set(a.slot, { mark: a, time: t });
    }
    for (const { mark } of picks.values()) out.add(mark);
  };
  if (voice.state === 'pending' || voice.begunSeq >= firstSeq) {
    visit(anchor?.start ?? anchor?.in, 'start');
    if (voice.owner?.fitting != null) visit(voice.spec.earliest, 'earliest');
  }
  if (nextOpen(voice, 'out') || (voice.outAt >= firstSample && voice.doneSeq >= firstSeq))
    visit(anchor?.out ?? anchor?.end, 'out');
}

/**
 * Whether a mark the host announced answers `q` on `score`, asked from the mix in `slot` by a voice
 * no owner holds (`unowned`): a query naming no score hears only its own mix's. It does not ask
 * whether the mix that announced it is still on the transport, which `Transport.keeps` answers.
 */
export function hears(
  a: Announced,
  q: Query,
  score: string | undefined,
  anywhere: boolean,
  unowned: boolean,
  slot: number,
): boolean {
  return (
    q.writes === undefined &&
    matchesCueLayer(q) &&
    (anywhere || unowned) &&
    a.score === score &&
    (anywhere || a.slot === slot) &&
    (q.name === undefined || a.name === q.name) &&
    (q.tag === undefined || a.tags.includes(q.tag))
  );
}

/** `self`'s read of `m`'s gone voices for one query, started over where the list has changed under it. */
function foldOf<I, O>(
  m: Mixer<I, O>,
  list: readonly Voice<I, O>[],
  key: string | Query,
  mark: MarkName,
  self: Voice<I, O>,
  resolver: NonNullable<Query['resolver']>,
): Fold<I, O> {
  self.folds ??= new Map();
  // Weakly, so a mix dropped from the transport takes what was read of it with it.
  let byMix = self.folds.get(key) as WeakMap<Mixer<I, O>, Fold<I, O>> | undefined;
  if (byMix === undefined) {
    byMix = new WeakMap();
    self.folds.set(key, byMix as WeakMap<object, unknown>);
  }
  let fold = byMix.get(m);
  if (
    fold === undefined ||
    fold.list !== list ||
    fold.mark !== mark ||
    fold.reduced !== m.reduced
  ) {
    fold = {
      list,
      mark,
      reduced: m.reduced,
      seen: 0,
      pick: new Pick<I, O>(resolver, Number.NEGATIVE_INFINITY),
      owned: [],
      live: null,
      liveOf: -1,
      liveVersion: -1,
      liveReduced: false,
    };
    byMix.set(m, fold);
  }
  return fold;
}
