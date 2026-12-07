import type { Anchor, MarkName, Placement, Query } from '../../types.js';
import { markOf } from '../marks/marks.js';
import { holders, scored, scoredGone, scoreVersion, unhold } from '../marks/scored.js';
import type { Mixer } from '../mix/mixer.js';
import { departedMark, departedMatches } from '../voice/gone/departed.js';
import { none, type Voice } from '../voice/voice.js';
import { nowSoFar } from './now.js';
import { ownerReading } from './owner.js';
import { startOf } from './place.js';
import type { Announced } from './transport/announce.js';
import { markAt } from './transport/pace.js';

/** What a voice's own owner's clock reads now: the mix clock for a voice no owner holds. */
export function localNow<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): number {
  return voice.owner === null ? mix.now : ownerReading(voice.owner, mix.now);
}

/** Mix time at host time `u`, for something pinned there; Infinity while the mix may never get there. */
export function mixAt<I, O>(mix: Mixer<I, O>, u: number): number {
  return mix.pace === null ? u : mix.pace.at(u, mix.u);
}

/**
 * The time an anchor answers on its voice's owner's clock: undefined while its target has none, so
 * its voice waits, and null where nothing it could follow is left, so its voice keeps where its
 * target last put it. A time before the owner starts answers `before`: undefined, so a start
 * waits, or -Infinity for a floor, which is no bound at all.
 */
export function resolve<I, O>(
  mix: Mixer<I, O>,
  a: number | NonNullable<Placement['start']>,
  self: Voice<I, O>,
  before?: number,
): number | undefined | null {
  const o = self.owner;
  if (typeof a === 'number') return o === null ? mixAt(mix, a - self.offset) : a;
  if ('all' in a) {
    // Every member is asked, so each one known keeps its answer for once its target has left.
    let latest = Number.NEGATIVE_INFINITY;
    let unknown = false;
    let gone = false;
    for (const m of a.all) {
      const t = member(mix, m, self, before);
      if (t === undefined) unknown = true;
      else if (t === null) gone = true;
      else latest = Math.max(latest, t);
    }
    return a.all.length === 0 || unknown ? undefined : gone ? null : latest;
  }
  if ('any' in a) {
    // A member still unknown answers no earlier than now plus its lead, so the earliest known one
    // stands once no unknown member could still come before it.
    const now = Number.isNaN(mix.now) ? Number.NEGATIVE_INFINITY : localNow(mix, self);
    let earliest = Number.POSITIVE_INFINITY;
    let lead = Number.POSITIVE_INFINITY;
    for (const m of a.any) {
      const t = member(mix, m, self, before);
      // Infinity is a host time the mix may never reach, and a member that meets nothing may yet
      // meet a voice cued later: either may still come earlier.
      if (t === undefined || t === null || t === Number.POSITIVE_INFINITY)
        lead = Math.min(lead, leadOf(m));
      else earliest = Math.min(earliest, t);
    }
    if (earliest === Number.POSITIVE_INFINITY) return undefined;
    return earliest > now + lead ? undefined : earliest;
  }
  let query: string | Query;
  let mark: MarkName;
  let by = a.by ?? 0;
  if ('of' in a) {
    query = a.of;
    mark = a.mark;
  } else if ('after' in a) {
    query = a.after;
    mark = 'end';
  } else if ('with' in a) {
    query = a.with;
    mark = 'start';
  } else {
    query = a.before;
    mark = 'start';
    by = -by;
  }
  const t = timeOf(mix, query, mark, self);
  if (t === undefined || t === null) return t;
  if (o === null) return t + by;
  const local = ownerReading(o, t);
  if (local === Number.NEGATIVE_INFINITY) return before;
  return Number.isFinite(local) ? local + by : undefined;
}

/**
 * The least an anchor still unknown can answer past now: a mark not yet known is not yet passed, so
 * it answers its `by` later or more, `before` its `by` earlier; `any` no less than its least member,
 * `all` no less than its greatest.
 */
function leadOf(a: Anchor): number {
  if ('any' in a) {
    let least = Number.POSITIVE_INFINITY;
    for (const m of a.any) least = Math.min(least, leadOf(m));
    return least;
  }
  if ('all' in a) {
    let most = Number.NEGATIVE_INFINITY;
    for (const m of a.all) most = Math.max(most, leadOf(m));
    return most;
  }
  return 'before' in a ? -(a.by ?? 0) : (a.by ?? 0);
}

/**
 * What one member of a join answers, or the time it last gave once nothing it could follow is left,
 * as a lone anchor keeps its voice where its target last put it.
 */
function member<I, O>(
  mix: Mixer<I, O>,
  a: Anchor,
  self: Voice<I, O>,
  before?: number,
): number | undefined | null {
  const t = resolve(mix, a, self, before);
  if (t === undefined) return t;
  if (t === null) return self.answers?.get(a) ?? null;
  if (!mix.projecting) {
    self.answers ??= new Map();
    self.answers.set(a, t);
  }
  return t;
}

/**
 * Picks among the times a query meets, as its resolver says, in the order they are met. A time not
 * yet known from a voice that has left will never be: `left` tells it apart from one still to come.
 */
class Pick {
  any = false;
  firstOrder = Number.POSITIVE_INFINITY;
  lastOrder = Number.NEGATIVE_INFINITY;
  first: number | undefined;
  last: number | undefined;
  firstLeft = false;
  lastLeft = false;
  /** Whether a time it met is still to be known. */
  open = false;
  pick: number | undefined;
  constructor(
    readonly resolver: NonNullable<Query['resolver']>,
    readonly now: number,
  ) {}
  take(order: number, t: number | undefined, left = false): void {
    this.any = true;
    if (order < this.firstOrder) {
      this.firstOrder = order;
      this.first = t;
      this.firstLeft = left;
    }
    if (order > this.lastOrder) {
      this.lastOrder = order;
      this.last = t;
      this.lastLeft = left;
    }
    if (t !== undefined) this.consider(t);
    else if (!left) this.open = true;
  }
  /** Takes what `o` picked as though its times had been met here. */
  merge(o: Pick): void {
    if (!o.any) return;
    this.any = true;
    if (o.firstOrder < this.firstOrder) {
      this.firstOrder = o.firstOrder;
      this.first = o.first;
      this.firstLeft = o.firstLeft;
    }
    if (o.lastOrder > this.lastOrder) {
      this.lastOrder = o.lastOrder;
      this.last = o.last;
      this.lastLeft = o.lastLeft;
    }
    if (o.open) this.open = true;
    if (o.pick !== undefined) this.consider(o.pick);
  }
  private consider(t: number): void {
    const p = this.pick;
    if (
      this.resolver === 'earliest'
        ? p === undefined || t < p
        : this.resolver === 'latest'
          ? p === undefined || t > p
          : this.resolver === 'next' && t >= this.now && (p === undefined || t < p)
    )
      this.pick = t;
  }
  /** Undefined while what it picks has no time yet, null where it met nothing that will. */
  answer(): number | undefined | null {
    if (!this.any) return null;
    if (this.resolver === 'first') return this.first ?? (this.firstLeft ? null : undefined);
    if (this.resolver === 'last') return this.last ?? (this.lastLeft ? null : undefined);
    return this.pick ?? (this.open ? undefined : null);
  }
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
  pick: Pick;
  owned: Voice<I, O>[];
  /**
   * What the cued voices on the score answered, kept while no voice on it has been cued, retimed,
   * retired or has left since, the cued list is the one it read, and reduced motion is as it was.
   * Not kept where one of them reads another voice's clock (an owner's, a fit's, its children's).
   */
  live: Pick | null;
  liveOf: readonly Voice<I, O>[] | null;
  liveVersion: number;
  liveReduced: boolean;
}

/**
 * The mix time a query answers: `mark` of the voice it picks, among those cued and those that have
 * left, never the asker; or a mark the host announced on the score, which is the same time for
 * any mark. Undefined while what it picks has no such time, null where it meets nothing that will
 * have one. A query naming no score looks
 * among the asker's siblings, the voices its owner holds.
 */
function timeOf<I, O>(
  mix: Mixer<I, O>,
  key: string | Query,
  mark: MarkName,
  self: Voice<I, O>,
): number | undefined | null {
  const q = typeof key === 'string' ? { name: key } : key;
  const score = q.score ?? self.spec.score;
  const anywhere = q.score !== undefined;
  const resolver = q.resolver ?? 'last';
  let now = nowSoFar(mix);
  // A pending voice placed at a mark the frame just passed still starts from it, partway in.
  if (resolver === 'next' && self.state === 'pending') now = Math.min(now, startOf(self));
  const picked = new Pick(resolver, now);
  const matches = (v: Voice<I, O>) =>
    v !== self &&
    v.spec.score === score &&
    (anywhere || v.owner === self.owner) &&
    (q.name === undefined || v.spec.name === q.name) &&
    (q.tag === undefined || (v.spec.tags ?? none).includes(q.tag)) &&
    (q.writes === undefined || (v.patch.writes as readonly unknown[]).includes(q.writes));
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
  const forgotten = new Pick(resolver, now);
  for (let i = 0; i < mixes.length; i++) {
    const m = mixes[i] as Mixer<I, O>;
    // Whether it keeps any forgotten voice on the score, matched by this query or not: one it keeps
    // holds it on the score's list for every query.
    let departed = false;
    for (const d of m.departed.all) {
      if (d.score === score) departed = true;
      if (departedMatches(d, q, score, anywhere, owner))
        forgotten.take(d.id, departedMark(d, mark), true);
    }
    if (score === undefined || m.projecting || mix.projecting) {
      for (const v of [...m.gone, ...m.cued])
        if (matches(v)) picked.take(v.id, markOf(m, v, mark), v.state === 'done');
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
      for (const v of cued) if (matches(v)) picked.take(v.id, markOf(m, v, mark));
      for (const v of list) if (matches(v)) picked.take(v.id, markOf(m, v, mark), true);
      continue;
    }
    const fold = foldOf(m, list, key, mark, self, resolver);
    const version = scoreVersion(m, score);
    const reduced = m.reduced;
    if (
      fold.live === null ||
      fold.liveOf !== m.cued ||
      fold.liveVersion !== version ||
      fold.liveReduced !== reduced
    ) {
      const live = new Pick(resolver, Number.NEGATIVE_INFINITY);
      let keeps = true;
      for (const v of cued) {
        if (!matches(v)) continue;
        if (v.owner !== null || v.holding !== null || v.fitting !== null) keeps = false;
        live.take(v.id, markOf(m, v, mark));
      }
      fold.live = live;
      fold.liveOf = keeps ? m.cued : null;
      fold.liveVersion = version;
      fold.liveReduced = reduced;
    }
    picked.merge(fold.live);
    for (; fold.seen < list.length; fold.seen++) {
      const v = list[fold.seen] as Voice<I, O>;
      if (!matches(v)) continue;
      if (v.owner === null) fold.pick.take(v.id, markOf(m, v, mark), true);
      else fold.owned.push(v);
    }
    picked.merge(fold.pick);
    for (const v of fold.owned) picked.take(v.id, markOf(m, v, mark), true);
  }
  for (const a of mix.announced)
    if (hears(a, q, score, anywhere, self.owner === null, mix.slot))
      picked.take(a.order, Number.isNaN(a.at) ? undefined : markAt(mix.pace, a, mix.u));
  return (picked.any ? picked : forgotten).answer();
}

/**
 * Whether a mark the host announced answers `q` on `score`, asked from the mix in `slot` by a voice
 * no owner holds (`unowned`): a query naming no score hears only its own mix's.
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
    (anywhere || unowned) &&
    a.score === score &&
    (score !== undefined || a.slot === slot) &&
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
      pick: new Pick(resolver, Number.NEGATIVE_INFINITY),
      owned: [],
      live: null,
      liveOf: null,
      liveVersion: -1,
      liveReduced: false,
    };
    byMix.set(m, fold);
  }
  return fold;
}
