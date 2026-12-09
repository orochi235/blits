import { childTimeFor, ownTimeFor } from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';
import { type Clock, crossingWith, elapsedWith, rateWith, timeWith } from './clock.js';

/** A clock a voice ran on before its current one, until its local time `until`. */
export interface Past extends Clock {
  until: number;
  /** The voice's `rebuilds` while it ran on this clock. */
  rebuilds: number;
  /** Whether the voice left it by a seek. */
  sought: boolean;
  /** Mix time of the seek that left this clock, when it was recorded. */
  soughtAt?: number;
  /** How many clocks the voice had left before it, those let go included; absent from a store written before it was kept. */
  n?: number;
}

/** The most past clocks a voice keeps. */
export const MOST = 256;

/**
 * Keeps the clock a voice is leaving at its local time `u`, ahead of a rate change, ramp or seek,
 * where a subject's origin could still be found on it.
 */
export function leave<I, O>(
  voice: Voice<I, O>,
  u: number,
  sought = false,
  kept = false,
  soughtAt?: number,
): void {
  const past = voice.clocks;
  // A voice with neither stagger nor children is only ever asked when its clock read 0, and where
  // one running back last reached it.
  const reach =
    voice.holding !== null || voice.spec.stagger !== undefined || voice.spec.marks !== undefined
      ? Number.POSITIVE_INFINITY
      : 0;
  // A seek that keeps state leaves the clock a frozen record's end is found on: see `keptEnd`.
  if (
    !sought &&
    !kept &&
    !voice.freezesAfter &&
    past !== null &&
    !canRunBack(voice) &&
    reached(past, 0) >= reach &&
    reached(past, fresh(voice)) >= reach
  )
    return;
  const { anchorNow, anchorElapsed, rate, ramp, rebuilds } = voice;
  const n = leftCount(past);
  const left: Past = { anchorNow, anchorElapsed, rate, ramp, until: u, rebuilds, sought, n };
  if (soughtAt !== undefined) left.soughtAt = soughtAt;
  if (past === null) voice.clocks = [left];
  // Down to the latest half, so the copy comes once every MOST / 2 clocks, not on each.
  else if (past.length >= MOST) voice.clocks = [...past.slice(past.length - MOST / 2), left];
  else past.push(left);
}

/**
 * The mix time the latest clock a voice left since its last seek ran back to `elapsed` on, before
 * it was left; NaN where none did.
 */
export function pastRunBack<I, O>(voice: Voice<I, O>, elapsed: number): number {
  const past = voice.clocks;
  if (past === null) return Number.NaN;
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i] as Past;
    if (p.sought) break;
    const t = ranBackOn(p, elapsed, p.until);
    if (!Number.isNaN(t)) return t;
  }
  return Number.NaN;
}

/** Whether the clock has a backward leg before it turns or ends. */
function canRunBack(clock: Clock): boolean {
  return clock.rate < 0 || (clock.ramp?.from ?? 0) < 0 || (clock.ramp?.to ?? 0) < 0;
}

/** A backward crossing on this clock, up to the time it was last read. */
export function ranBackOn(clock: Clock, elapsed: number, until: number): number {
  const t = crossingWith(clock, elapsed, -1);
  return Number.isFinite(t) && t <= until ? t : Number.NaN;
}

/**
 * The mix time a voice's clock got to `elapsed` running forward, where the clock it runs on now was
 * entered past it by seeks that kept state: the moment of the seek that crossed it, or where a clock
 * before read it. NaN where its clock now reads it itself, where a seek since rebuilt its records,
 * which step as though this clock had always run, and where its past clocks no longer say.
 */
export function keptEnd<I, O>(voice: Voice<I, O>, elapsed: number, now: number): number {
  const end = keptLocalEnd(voice, elapsed);
  if (end?.at !== undefined) return end.at;
  const owner = voice.owner;
  if (owner === null) return end?.local ?? Number.NaN;
  const own = ownTimeFor(owner, end?.local ?? timeWith(voice, elapsed));
  const kept = keptEnd(owner, own, now);
  if (!Number.isNaN(kept) || end === undefined) return kept;
  const bound = end.until ?? now;
  const forward = crossing(owner, own, -Infinity, bound, 1);
  const latest = crossing(owner, own, forward, bound, -1);
  return Number.isFinite(latest) ? latest : origin(owner, own, true, false);
}

interface KeptEnd {
  local: number;
  at?: number;
  until?: number;
}

function keptLocalEnd<I, O>(voice: Voice<I, O>, elapsed: number): KeptEnd | undefined {
  const past = voice.clocks;
  if (past === null || !(voice.anchorElapsed >= elapsed)) return undefined;
  let at = voice.anchorNow;
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i] as Past;
    if (p.until !== at || p.rebuilds !== voice.rebuilds) return undefined;
    if (!(elapsedWith(p, p.until) >= elapsed)) return { local: at, at: p.soughtAt };
    const t = timeWith(p, elapsed);
    if (p.anchorElapsed < elapsed && t >= p.anchorNow && t <= p.until)
      return { local: t, until: p.soughtAt };
    if (p.anchorElapsed === elapsed && rateWith(p, p.anchorNow) > 0)
      return { local: p.anchorNow, until: p.soughtAt };
    at = p.anchorNow;
  }
  return undefined;
}

/** How many clocks a voice has left, those let go included. */
export function leftCount(past: readonly Past[] | null): number {
  return past === null || past.length === 0
    ? 0
    : ((past[past.length - 1] as Past).n ?? past.length - 1) + 1;
}

/** A voice's past clocks as they stood when it had left `count`. */
export function pastAt(past: Past[], count: number): Past[] | null {
  const keep = past.length - (leftCount(past) - count);
  if (keep >= past.length) return past;
  return keep <= 0 ? null : past.slice(0, keep);
}

/** The most a voice's past clocks from index `from` read before they were left. */
function reached(past: readonly Past[], from: number): number {
  let most = Number.NEGATIVE_INFINITY;
  for (let i = from; i < past.length; i++) {
    const p = past[i] as Past;
    const e = elapsedWith(p, p.until);
    if (e > most) most = e;
  }
  return most;
}

/** Where a walk for a record rebuilt by the voice's last seek starts: its first clock since. */
function fresh<I, O>(voice: Voice<I, O>): number {
  const past = voice.clocks;
  if (past === null) return 0;
  let i = 0;
  while (i < past.length && (past[i] as Past).rebuilds !== voice.rebuilds) i++;
  return i;
}

/**
 * Where a walk for a stateful record at `elapsed` starts after a seek back before it: the clock that
 * seek entered, since a subject sent back before its start starts afresh.
 */
function backFrom<I, O>(voice: Voice<I, O>, past: readonly Past[], elapsed: number): number {
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i] as Past;
    if (p.sought && (past[i + 1]?.anchorElapsed ?? voice.anchorElapsed) < elapsed) return i + 1;
  }
  return 0;
}

/**
 * The mix time a voice's clock first read `elapsed`, or will by its controls now, through its owners'
 * clocks. A clock entered already past it, by a seek, answers where that clock would have read it.
 * `rebuilt` starts from the last seek that rebuilt state, as a stateful record does.
 */
export function originOf<I, O>(voice: Voice<I, O>, elapsed: number, rebuilt: boolean): number {
  return origin(voice, elapsed, rebuilt, true);
}

function origin<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  rebuilt: boolean,
  subject: boolean,
): number {
  const past = voice.clocks;
  // A voice with no first pass shows every subject from its start, whatever its stagger.
  let t = subject && voice.beginless ? voice.start : Number.NaN;
  if (past !== null && Number.isNaN(t)) {
    const from = rebuilt ? Math.max(fresh(voice), backFrom(voice, past, elapsed)) : 0;
    for (let i = from; i < past.length; i++) {
      const p = past[i] as Past;
      const at = timeWith(p, elapsed);
      if (at <= p.until) {
        t = at;
        break;
      }
    }
  }
  // Infinity where its clock will never read it: the subject waits for a clock that will.
  if (Number.isNaN(t)) t = timeWith(voice, elapsed);
  return voice.owner === null ? t : origin(voice.owner, ownTimeFor(voice.owner, t), rebuilt, false);
}

/** The latest forward crossing of an owned voice's end after a prior subject step. */
export function endOrigin<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  now: number,
  stepped: number,
): number {
  const first = originOf(voice, elapsed, true);
  if (!(first <= stepped && stepped < now)) return first;
  const recent = crossing(voice, elapsed, stepped, now, 1);
  return recent > stepped ? recent : first;
}

function crossing<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  after: number,
  now: number,
  direction: number,
  historical = false,
): number {
  const past = voice.clocks;
  const from = past === null ? 0 : fresh(voice);
  let latest = after;
  function on(clock: Clock, until: number): void {
    for (const way of [direction, -direction]) {
      if (voice.owner === null && way !== direction) continue;
      const at = crossingWith(clock, elapsed, way);
      if (!Number.isFinite(at) || at > until) continue;
      if (voice.owner === null) {
        if (at <= now) latest = Math.max(latest, at);
      } else {
        const up = direction * way;
        latest = crossing(
          voice.owner,
          ownTimeFor(voice.owner, at, up < 0),
          latest,
          now,
          up,
          historical,
        );
      }
    }
  }
  if (historical && voice.owner !== null) {
    // Owned clocks change at a local anchor and are restored when the owner crosses it again.
    // A displaced clock still describes that portion of the owner's walk.
    let until = Infinity;
    for (let later = voice.later; later !== null; later = later.prev) {
      on(later, later.prev?.anchorNow ?? Infinity);
      if (later === voice.later) until = later.anchorNow;
    }
    on(voice, until);
    until = voice.anchorNow;
    for (let earlier = voice.earlier; earlier !== null; earlier = earlier.prev) {
      on(earlier, until);
      until = earlier.anchorNow;
    }
  } else {
    for (let i = past?.length ?? 0; i >= from; i--) {
      const clock = past?.[i];
      on(clock ?? voice, clock?.until ?? Infinity);
      if (voice.owner === null && latest > after) break;
    }
  }
  return latest;
}

/**
 * What an owner's clock reads at mix time `now`, through every owner above it: -Infinity before it
 * starts, where its children show nothing.
 */
export function ownerReading<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerReading(owner.owner, now);
  return t >= owner.start ? childTimeFor(owner, elapsedWith(owner, t)) : Number.NEGATIVE_INFINITY;
}

/** Reads an owner's clock for an anchor, whose mark may precede the owner's opening. */
export function ownerAnchor<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerAnchor(owner.owner, now);
  return childTimeFor(owner, elapsedWith(owner, t));
}

/** The clock a voice ran at local time `t`. */
export function clockAt<I, O>(voice: Voice<I, O>, t: number): Clock {
  if (voice.owner !== null) {
    if (t >= voice.anchorNow) {
      let clock: Clock = voice;
      for (let later = voice.later; later !== null && t >= later.anchorNow; later = later.prev)
        clock = later;
      return clock;
    }
    let oldest = undefined;
    for (let earlier = voice.earlier; earlier !== null; earlier = earlier.prev) {
      if (t >= earlier.anchorNow) return earlier;
      oldest = earlier;
    }
    if (oldest !== undefined) return oldest;
  }
  if (t < voice.anchorNow && voice.clocks !== null) {
    for (let i = voice.clocks.length - 1; i >= 0; i--) {
      const past = voice.clocks[i] as Past;
      if (t >= past.anchorNow && t <= past.until) return past;
    }
  }
  return voice;
}

/** Reads the clock an owner ran at mix time `now`, through every owner above it. */
export function ownerReadingAt<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerReadingAt(owner.owner, now);
  return t >= owner.start
    ? childTimeFor(owner, elapsedWith(clockAt(owner, t), t))
    : Number.NEGATIVE_INFINITY;
}

function elapsedAt<I, O>(voice: Voice<I, O>, now: number): number {
  const t = voice.owner === null ? now : ownerReadingAt(voice.owner, now);
  return t === Number.NEGATIVE_INFINITY ? t : elapsedWith(clockAt(voice, t), t);
}

/** Finds the mix-time crossing on a clock that ran through an owner's clock. */
export function ownedRunBack<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  from: number,
  now: number,
): number {
  if (!(from < now && elapsedAt(voice, from) >= elapsed && elapsedAt(voice, now) <= elapsed))
    return Number.NaN;
  const recent = crossing(voice, elapsed, from, now, -1, true);
  if (recent > from) return recent;
  // A seek or a step in a remap can cross without ever reading exactly this elapsed time.
  let lo = from;
  let hi = now;
  for (;;) {
    const mid = lo + (hi - lo) / 2;
    if (!(mid > lo && mid < hi)) return hi;
    if (elapsedAt(voice, mid) >= elapsed) lo = mid;
    else hi = mid;
  }
}

interface Start {
  local: number;
  at: number;
  rebuilds: number[];
}

const started = new WeakMap<object, Start>();

/** A mix seek puts the voice back on a different set of clocks. */
export function forgetStart(voice: object): void {
  started.delete(voice);
}

export function copyStart(from: object, to: object): void {
  const start = started.get(from);
  if (start !== undefined) started.set(to, start);
}

/** The mix time a voice started, or will by its owners' controls now: where its clock read 0. */
export function startedAt<I, O>(voice: Voice<I, O>, now: number): number {
  const owner = voice.owner;
  if (owner === null) return voice.start;
  const had = started.get(voice);
  if (had?.local === voice.start && had.at <= now) {
    let o: Voice<I, O> | null = owner;
    let i = 0;
    while (o !== null && o.rebuilds === had.rebuilds[i]) {
      o = o.owner;
      i++;
    }
    if (o === null && i === had.rebuilds.length) return had.at;
  }
  const t = origin(owner, ownTimeFor(owner, voice.start), false, false);
  // An owner standing still reads the child's start at every mix time since it stopped; the child
  // started no earlier than its cue, so its fade in counts from there.
  const at =
    t < voice.cuedAt &&
    (voice.cueOwnerTime ?? ownerReadingAt(owner, voice.cuedAt)) === voice.start
      ? voice.cuedAt
      : t;
  if (Number.isFinite(at) && at <= now) {
    const rebuilds: number[] = [];
    for (let o: Voice<I, O> | null = owner; o !== null; o = o.owner) rebuilds.push(o.rebuilds);
    started.set(voice, { local: voice.start, at, rebuilds });
  }
  return at;
}
