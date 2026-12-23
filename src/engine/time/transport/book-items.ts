import type { Hit, Marked } from '../../../types.js';
import { childSpeed } from '../../../values/motion/easing/remap.js';
import type { Voice } from '../../voice/voice.js';
import { type Clock, rateWith } from '../clock.js';
import { lastTook, mixTime, nextTook, shortOf } from '../map.js';
import { clockAt, elapsedAt, ownerReadingAt } from '../origin.js';
import { turnedBack } from '../owner.js';
import type { Stint } from '../stints.js';

/** A mark as the mix lists it, with what tells it apart from every other for good. */
export type Listed = Marked & { order: number };

/** Whether voice ms `at` falls in a pass of a patch `duration` long: 0 up to it, or 0 on for none. */
export function inPass(at: number, duration: number): boolean {
  return at >= 0 && (duration > 0 ? at < duration : Number.isFinite(at));
}

/** Refuses hits a voice could never play. */
export function checkHits(hits: readonly Hit[], duration: number): void {
  for (const h of hits)
    if (!inPass(h.at, duration))
      throw new RangeError(
        duration > 0
          ? `blits: a hit's at is voice ms into a pass, 0 up to ${duration}, not ${h.at}`
          : `blits: a hit's at is voice ms, 0 or more, not ${h.at}`,
      );
}

/**
 * The furthest a voice's clock reads between mix times `from` and `to`: at `to`, or where a ramp
 * of its own or an owner's crosses rate 0 between them, which can turn it back.
 */
export function furthest<I, O>(voice: Voice<I, O>, from: number, to: number): number {
  return atTurns(voice, from, to, voice.elapsedAt(to), Math.max);
}

/** The least a voice's clock reads between mix times `from` and `to`, with `now` between them. */
export function lowest<I, O>(voice: Voice<I, O>, from: number, now: number, to: number): number {
  const ends = Math.min(elapsedAt(voice, from), voice.elapsedAt(now), voice.elapsedAt(to));
  return atTurns(voice, from, to, ends, Math.min);
}

/** The least a voice's clock reads from `now` on, up to its last turn. */
export function lowestAhead<I, O>(voice: Voice<I, O>, now: number): number {
  return atTurns(voice, now, Number.POSITIVE_INFINITY, voice.elapsedAt(now), Math.min);
}

/**
 * Voice ms a voice the mix was put at `now` in has played up to there: what it reads, or running back,
 * the furthest it read before it turned, -Infinity where it never ran forward.
 */
export function playedTo<I, O>(voice: Voice<I, O>, now: number): number {
  if (runsOn(voice) || !(voice.directionAt(now) < 0)) return voice.elapsedAt(now);
  const start = Number.NEGATIVE_INFINITY;
  return atTurns(voice, start, now, latePeak(voice, start, now), Math.max);
}

/** `got`, or what a voice reads where a ramp of its clocks turns between `from` and `to`, as `pick` picks. */
function atTurns<I, O>(
  voice: Voice<I, O>,
  from: number,
  to: number,
  got: number,
  pick: (a: number, b: number) => number,
): number {
  for (let c: Voice<I, O> | null = voice; c !== null; c = c.owner) {
    const turn = turnOf(c);
    if (Number.isNaN(turn)) continue;
    const { owner } = c;
    const at =
      owner === null ? turn : runsOn(owner) ? mixTime(owner, turn) : nextTook(owner, turn, from);
    if (at > from && at < to) got = pick(got, voice.elapsedAt(at));
  }
  return got;
}

/**
 * The furthest a voice's clock read as it turned back between mix times `from` and `to`, both counted,
 * where the ramp that turned it has already been replaced, or an owner has since run back through the
 * turn; -Infinity where none did.
 */
export function latePeak<I, O>(voice: Voice<I, O>, from: number, to: number): number {
  let hi = -Infinity;
  for (let c: Voice<I, O> | null = voice; c !== null; c = c.owner) {
    const stints = c.stints ?? [];
    // The one it runs on counts too under owners running back, which can have taken it through its turn.
    const last = c.owner !== null && turnedBack(c) ? stints.length - 1 : stints.length - 2;
    for (let i = last; i >= 0; i--) {
      const next = stints[i + 1];
      if (next !== undefined && next.since < from) break;
      const clock = stints[i] as Stint;
      if (turnOf(clock) <= (next?.from ?? Infinity))
        hi = Math.max(hi, peakOf(voice, c, clock, from, to));
    }
  }
  return hi;
}

/** What a voice read as `clock`, one of `c`'s, turned it back between `from` and `to`; -Infinity where it did not. */
function peakOf<I, O>(
  voice: Voice<I, O>,
  c: Voice<I, O>,
  clock: Clock,
  from: number,
  to: number,
): number {
  const turn = turnOf(clock);
  const at = c.owner === null ? turn : lastTook(c.owner, turn, shortOf(from), to);
  return at >= from && at <= to && turnsBack(voice, c, clock, at)
    ? elapsedAt(voice, at)
    : -Infinity;
}

/** Whether a voice's clock, and each above it, only runs forward by its controls now. */
export function runsOn<I, O>(voice: Voice<I, O>): boolean {
  for (let c: Voice<I, O> | null = voice; c !== null; c = c.owner)
    if (c.backs || c.turns) return false;
  return true;
}

/** The local time a clock's ramp takes its rate through 0, either way; NaN where none does. */
function turnOf(clock: Clock): number {
  const r = clock.ramp;
  if (r === null || !(r.from * r.to < 0)) return Number.NaN;
  return clock.anchorNow + (r.over * r.from) / (r.from - r.to);
}

/**
 * Whether a voice reads furthest where the ramp of `clock`, of `turned`, the voice or an owner of the
 * voice, crosses rate 0 at mix time `at`. The clocks under `turned` say which way its turn shows, and
 * those above it only when.
 */
function turnsBack<I, O>(
  voice: Voice<I, O>,
  turned: Voice<I, O>,
  clock: Clock,
  at: number,
): boolean {
  let way = Math.sign((clock.ramp as NonNullable<Clock['ramp']>).from);
  for (let c = voice; c !== turned; ) {
    const owner = c.owner as Voice<I, O>;
    const t = ownerReadingAt(owner, at);
    way *= Math.sign(rateWith(clockAt(c, t, at), t));
    // Where a remap holds still it turns nothing around.
    if (owner.remap !== null) way *= Math.sign(childSpeed(owner.remap, elapsedAt(owner, at))) || 1;
    c = owner;
  }
  return way > 0;
}

/** Voice ms pass `pass` of a patch `duration` long starts at; 0 for the first, even an endless one. */
export function passStart(pass: number, duration: number): number {
  return pass === 0 ? 0 : pass * duration;
}

/** A mark's identity: its voice and which of its marks, or the announcement. */
export function keyOf(m: Listed): number | string {
  const k = m.order * 6;
  switch (m.mark) {
    case undefined:
      return k;
    case 'start':
      return k + 1;
    case 'in':
      return k + 2;
    case 'coast':
      return k + 3;
    case 'out':
      return k + 4;
    case 'end':
      return k + 5;
    default:
      return `${m.order}\u0000${m.mark}`;
  }
}
