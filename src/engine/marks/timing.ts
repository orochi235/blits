import { refuse } from '../../refuse.js';
import type { Handle, Stretch, SubjectTiming, Timing, TimingOptions } from '../../types.js';
import { childSpeed, childTimeFor, ownTimeFor } from '../../values/motion/easing/remap.js';
import type { Mixer } from '../mix/mixer.js';
import {
  type Clock,
  clockBoundary,
  crossingWith,
  elapsedWith,
  ended,
  fadeMsFor,
  passesOf,
  rateWith,
  spanOf,
} from '../time/clock.js';
import { mixTime } from '../time/owner.js';
import { startOf } from '../time/place.js';
import { VoiceHandle } from '../voice/handle.js';
import { delayAhead } from '../voice/stagger/delay.js';
import type { Voice } from '../voice/voice.js';
import { partEnd } from './arcs.js';
import { hostOf, markOf } from './marks.js';

/** Part of a clock on which it runs one way: straight at `rate` through `e` at `at`, or along `curve`'s ramp. */
interface Leg {
  from: number;
  to: number;
  at: number;
  e: number;
  rate: number;
  curve: Clock | null;
}

/** One voice's clock on the way up to the mix's: the voice asked about first, then each owner. */
interface Level<I, O> {
  readonly voice: Voice<I, O>;
  readonly legs: readonly Leg[];
}

/** Gathers the times a level's walk visits. */
type Visit = (from: number, to: number) => void;

/** `mix.timing`: see `Mix.timing`. */
export function timingOf<I, O>(
  mix: Mixer<I, O>,
  handle: Handle<I>,
  opts: TimingOptions<I> = {},
): Timing<I> {
  const voice = voiceIn(mix, handle);
  const loop = opts.loop;
  if (loop !== undefined && loop !== true && !(Number.isInteger(loop) && loop >= 1))
    refuse('timing', 'loop', 'true or a whole number of passes', loop);
  mix.readDepth++;
  try {
    return work(mix, voice, opts);
  } finally {
    mix.endRead();
  }
}

function voiceIn<I, O>(mix: Mixer<I, O>, handle: Handle<I>): Voice<I, O> {
  const voice =
    handle instanceof VoiceHandle
      ? (VoiceHandle.voiceOf(handle as VoiceHandle<I, O>) as Voice<I, O> | null)
      : undefined;
  if (voice === null)
    throw new Error('blits: timing cannot answer for a voice that left and was paged out');
  if (voice === undefined || VoiceHandle.hostOf(handle as VoiceHandle<I, O>) !== mix.handles)
    throw new Error('blits: timing takes a handle this mix returned');
  return voice;
}

function work<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, opts: TimingOptions<I>): Timing<I> {
  const owner = voice.owner;
  const still = {
    skipped: voice.skipped,
    freeze: freezeOf(voice),
    ownersFreeze: owner === null || voice.motion !== undefined ? undefined : freezeOf(owner),
  };
  const passes = opts.loop === undefined ? voice.passes : passesOf(opts.loop);
  const owns = voice.holding !== null;
  const span = spanOf(voice.duration, passes);
  const levels: Level<I, O>[] = [];
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner)
    levels.push({ voice: v, legs: v === voice ? ownLegs(v, span) : legsOf(v, 0) });

  const opens = opensAt(levels, 0);
  // An owner that opens past its start, and stands still there, never marks that start.
  const marked = Number.isFinite(voice.start) ? startOf(voice, true) : Number.POSITIVE_INFINITY;
  const begun = Number.isFinite(marked) ? marked : opens;
  const start = hostOf(mix, begun);
  const pace = paceOf(
    mix,
    levels,
    Math.max(
      Number.isFinite(opens) ? opens : Number.isFinite(begun) ? begun : 0,
      Number.isNaN(mix.sampled) ? Number.NEGATIVE_INFINITY : mix.sampled,
    ),
  );
  const pass =
    owns || pace.bent || !(voice.duration > 0 && voice.duration < Number.POSITIVE_INFINITY)
      ? undefined
      : voice.duration / Math.abs(pace.rate);
  if (!Number.isFinite(start))
    return {
      state: 'waiting',
      ...still,
      rate: pace.rate,
      pass,
      plays: undefined,
      shows: undefined,
      elapsed: Number.NaN,
      subjects: [],
    };

  // Its start cuts it, but for an owner running back, which plays it on through its start.
  let least: number = owner === null ? begun : Number.POSITIVE_INFINITY;
  if (owner !== null)
    climb(levels, 1, voice.start, Number.POSITIVE_INFINITY, (from) => {
      if (from < least) least = from;
    });
  if (least === Number.POSITIVE_INFINITY || (least === Number.NEGATIVE_INFINITY && held(levels)))
    least = Number.isFinite(opens) ? opens : begun;
  else if (voice.startFloor > least) least = voice.startFloor;
  const shownFrom = Math.max(opens, least);
  const other = span !== voice.span;
  const shownTo =
    (voice.state === 'pending' || other) && spentAtStart(voice, levels, opens, span)
      ? opens
      : cutAt(mix, levels, pace.rate === 0 && !pace.bent, other);

  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  let enters = Number.POSITIVE_INFINITY;
  let leaves = Number.NEGATIVE_INFINITY;
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  const visit: Visit = (a, b) => {
    const lo = a > least ? a : least;
    if (!(b > lo)) return;
    if (lo < from) from = lo;
    if (b > to) to = b;
    const shownLo = lo > shownFrom ? lo : shownFrom;
    const shownHi = b < shownTo ? b : shownTo;
    if (!(shownHi > shownLo)) return;
    if (shownLo < enters) enters = shownLo;
    if (shownHi > leaves) leaves = shownHi;
  };
  /** Takes in the passes of subjects `soon` to `late` into the voice, leaving theirs in `from` and `to`. */
  const take = (soon: number, late: number): void => {
    from = Number.POSITIVE_INFINITY;
    to = Number.NEGATIVE_INFINITY;
    const endless = beginless(voice, span);
    climb(
      levels,
      0,
      endless ? Number.NEGATIVE_INFINITY : soon,
      endless ? Number.POSITIVE_INFINITY : late + span,
      visit,
    );
    if (from < first) first = from;
    if (to > last) last = to;
  };

  const subjects: SubjectTiming<I>[] = [];
  const staggers = voice.spec.stagger !== undefined;
  let reached = true;
  if (owns) {
    from = Number.POSITIVE_INFINITY;
    to = Number.NEGATIVE_INFINITY;
    visit(least, markOf(mix, voice, 'end') ?? Number.POSITIVE_INFINITY);
    if (from < first) first = from;
    if (to > last) last = to;
  } else {
    const asked = opts.subjects ?? voice.named?.list;
    if (asked !== undefined) {
      // One asked before the first frame is kept for it, where a trace's would be swept as it comes.
      const hold = Number.isNaN(mix.sampled) ? true : 'trace';
      let swept = false;
      for (const subject of asked) {
        const met = voice.subjects.get(subject);
        if (!(met?.reaches ?? mix.aims(voice, subject))) continue;
        let delay = voice.sharing ? undefined : met?.delay;
        if (delay === undefined) {
          delay = staggers ? delayAhead(mix, voice, subject, hold, swept) : 0;
          swept = true;
        }
        take(delay, delay);
        const none = !(to > from);
        subjects.push({
          subject,
          delay,
          from: none ? start : hostOf(mix, from),
          to: none ? start : hostOf(mix, to),
        });
      }
      reached = subjects.length > 0;
    }
    if (asked === undefined || !reached) take(voice.soonest, voice.latest);
  }

  const shows: Stretch | undefined =
    reached && leaves > enters ? { from: hostOf(mix, enters), to: hostOf(mix, leaves) } : undefined;
  const none = !(last > first);
  const plays: Stretch = none
    ? { from: start, to: start }
    : { from: hostOf(mix, first), to: hostOf(mix, last) };
  return {
    state: shows === undefined ? 'never' : 'shows',
    ...still,
    rate: pace.rate,
    pass,
    plays,
    shows,
    elapsed: readAt(levels, shows !== undefined ? enters : none ? begun : first),
    subjects,
  };
}

/** The freeze a voice plays with, by its two edges. */
function freezeOf<I, O>(voice: Voice<I, O>): Timing<I>['freeze'] {
  if (voice.freezesBefore) return voice.freezesAfter ? 'both' : 'before';
  return voice.freezesAfter ? 'after' : undefined;
}

/** Whether the voice, its passes lasting `span`, has no first pass to start from: see `Voice.beginless`. */
const beginless = <I, O>(voice: Voice<I, O>, span: number): boolean =>
  span === voice.span
    ? voice.beginless
    : (voice.spec.rate ?? 1) < 0 && !Number.isFinite(span) && voice.motion === undefined;

/** The clock of the voice asked about, its passes lasting `span`. */
function ownLegs<I, O>(voice: Voice<I, O>, span: number): Leg[] {
  const ends = (ms: number): number => (Number.isFinite(ms) ? ms : 0);
  const sought = voice.spec.seek;
  const back = (voice.spec.rate ?? 1) < 0;
  if (voice.skipped && voice.holding === null) {
    const e = sought ?? (back ? ends(span) : 0);
    return [straight(-Infinity, Infinity, voice.start, e, voice.spec.rate ?? 1)];
  }
  // Cued backward it starts at its last pass's end, wherever the loop asked about puts that.
  const moved = back && sought === undefined && !voice.written && span !== voice.span;
  return legsOf(voice, moved ? ends(span) - ends(voice.span) : 0);
}

function straight(from: number, to: number, at: number, e: number, rate: number): Leg {
  return { from, to, at, e, rate, curve: null };
}

/** A voice's clock as it stands, and as it stood before each change it keeps, read `by` ms further on. */
function legsOf<I, O>(voice: Voice<I, O>, by: number): Leg[] {
  const out: Leg[] = [];
  if (voice.owner !== null && (voice.earlier !== null || voice.later !== null)) {
    const clocks: Clock[] = [voice];
    for (let c = voice.earlier; c !== null; c = c.prev) clocks.unshift(c);
    for (let c = voice.later; c !== null; c = c.prev) clocks.push(c);
    for (let i = 0; i < clocks.length; i++) {
      const next = clocks[i + 1];
      const clock = clocks[i] as Clock;
      const from = i === 0 ? -Infinity : clockBoundary(clock);
      addLegs(out, clock, from, next === undefined ? Infinity : clockBoundary(next), by);
    }
    return out;
  }
  let from = -Infinity;
  for (const past of voice.clocks ?? []) {
    addLegs(out, past, from, past.until, by);
    from = past.until;
  }
  addLegs(out, voice, from, Infinity, by);
  return out;
}

/** Adds what `clock` does from `from` to `to`, cut where its ramp starts, turns and ends. */
function addLegs(out: Leg[], clock: Clock, from: number, to: number, by: number): void {
  const { anchorNow: at, ramp } = clock;
  const e = clock.anchorElapsed + by;
  if (ramp === null) {
    if (to > from) out.push(straight(from, to, at, e, clock.rate));
    return;
  }
  const done = at + ramp.over;
  const turn =
    ramp.from * ramp.to < 0 ? at + (ramp.over * ramp.from) / (ramp.from - ramp.to) : done;
  const moved = by === 0 ? clock : { ...clock, anchorElapsed: e };
  if (from < at) out.push(straight(from, Math.min(to, at), at, e, ramp.from));
  for (const [a, b, rate] of [
    [at, turn, ramp.from || ramp.to],
    [turn, done, ramp.to],
  ] as const) {
    const lo = Math.max(a, from);
    const hi = Math.min(b, to);
    if (hi > lo) out.push({ from: lo, to: hi, at, e, rate, curve: moved });
  }
  if (to > done)
    out.push(
      straight(
        Math.max(from, done),
        to,
        done,
        e + ((ramp.from + ramp.to) * ramp.over) / 2,
        ramp.to,
      ),
    );
}

/** What a leg reads at its clock's time `t`; one standing still reads the same however far off `t` is. */
function readLeg(leg: Leg, t: number): number {
  if (leg.curve !== null) return elapsedWith(leg.curve, t);
  return leg.rate === 0 ? leg.e : leg.e + leg.rate * (t - leg.at);
}

/** When a leg reads `e`, which lies within what it reads. */
function reachLeg(leg: Leg, e: number): number {
  if (leg.curve === null) return leg.at + (e - leg.e) / leg.rate;
  const way = Math.sign(leg.rate);
  if ((readLeg(leg, leg.from) - e) * way >= 0) return leg.from;
  if ((readLeg(leg, leg.to) - e) * way <= 0) return leg.to;
  return crossingWith(leg.curve, e, way);
}

/**
 * Visits each stretch of mix time through which the clock at `i` reads from `lo` up to `hi`, up
 * through every owner above it as each clock stands, before its owner opens too. From `i` 1 on,
 * `lo` and `hi` are times on the clock its children run on.
 */
function climb<I, O>(
  levels: readonly Level<I, O>[],
  i: number,
  lo: number,
  hi: number,
  visit: Visit,
): void {
  const level = levels[i];
  if (level === undefined) {
    visit(lo, hi);
    return;
  }
  const { voice } = level;
  if (i > 0 && voice.remap !== null) {
    lo = ownTimeFor(voice, lo, voice.backs);
    hi = ownTimeFor(voice, hi, voice.backs);
  }
  for (const leg of level.legs) {
    if (leg.rate === 0) {
      if (lo <= leg.e && leg.e < hi) climb(levels, i + 1, leg.from, leg.to, visit);
      continue;
    }
    let a = reachLeg(leg, leg.rate > 0 ? lo : hi);
    let b = reachLeg(leg, leg.rate > 0 ? hi : lo);
    if (a < leg.from) a = leg.from;
    if (b > leg.to) b = leg.to;
    if (b > a) climb(levels, i + 1, a, b, visit);
  }
}

/** What the clock at `i` reads at mix time `t`. */
function readAt<I, O>(levels: readonly Level<I, O>[], t: number): number {
  let e = t;
  for (let i = levels.length - 1; i >= 0; i--) {
    const { voice, legs } = levels[i] as Level<I, O>;
    e = readLeg(legAt(legs, e), e);
    if (i > 0) e = childTimeFor(voice, e);
  }
  return e;
}

function legAt(legs: readonly Leg[], t: number): Leg {
  for (const leg of legs) if (t < leg.to) return leg;
  return legs[legs.length - 1] as Leg;
}

/** Whether an owner's clock stands still, so what it holds has no time to start from but its own. */
const held = <I, O>(levels: readonly Level<I, O>[]): boolean =>
  levels.some(({ legs }, i) => i > 0 && legs.every((leg) => leg.rate === 0));

/**
 * The mix time the voice at `i` goes live: once its owner is and its owner's clock is past its
 * start, at once where that clock opens past it. Infinity where it never is.
 */
function opensAt<I, O>(levels: readonly Level<I, O>[], i: number): number {
  const { voice } = levels[i] as Level<I, O>;
  if (voice.owner === null) return voice.start;
  const open = opensAt(levels, i + 1);
  let first = Number.POSITIVE_INFINITY;
  if (Number.isFinite(open) && Number.isFinite(voice.start))
    climb(levels, i + 1, voice.start, Number.POSITIVE_INFINITY, (from, to) => {
      const at = Math.max(from, open);
      if (to > at && at < first) first = at;
    });
  return Math.max(first, voice.startFloor);
}

/** How fast the voice's clock runs at mix time `t`, per host ms, and whether a ramp or a remap bends it from there on. */
function paceOf<I, O>(
  mix: Mixer<I, O>,
  levels: readonly Level<I, O>[],
  t: number,
): { rate: number; bent: boolean } {
  let rate = mix.transport.rate;
  let bent = mix.transport.ramping !== null;
  let e = t;
  for (let i = levels.length - 1; i >= 0; i--) {
    const { voice, legs } = levels[i] as Level<I, O>;
    const leg = legAt(legs, e);
    const ramped = leg.curve ?? (voice.ramp !== null && !ended(voice, e) ? voice : null);
    if (ramped !== null) bent = true;
    rate *= ramped === null ? leg.rate : rateWith(ramped, e);
    e = readLeg(leg, e);
    if (i === 0 || voice.remap === null) continue;
    if (voice.remap.curve !== null) bent = true;
    rate *= childSpeed(voice.remap, e);
    e = childTimeFor(voice, e);
  }
  // Never -0, which a clock held under one running back would read.
  return { rate: rate === 0 ? 0 : rate, bent };
}

/**
 * Whether a voice leaves as it goes live, at mix time `opens`: its clock is past the
 * last pass it knows of. A subject staggered later that its spec doesn't name is met only after.
 */
function spentAtStart<I, O>(
  voice: Voice<I, O>,
  levels: readonly Level<I, O>[],
  opens: number,
  span: number,
): boolean {
  if (voice.holding !== null || !Number.isFinite(opens)) return false;
  const e = readAt(levels, opens);
  const back = paceWay(levels) < 0;
  if (back) return !beginless(voice, span) && e <= voice.soonest;
  return Number.isFinite(span) && e >= span + voice.latest;
}

/** Which way the voice's clock runs through its owners' as each stands, or last ran while held. */
function paceWay<I, O>(levels: readonly Level<I, O>[]): number {
  let way = 1;
  for (const { voice } of levels) if (voice.backs) way = -way;
  return way;
}

/**
 * The mix time at which a voice is gone for another reason than its passes running out: a fade
 * set or under way, its arc's blend, or its leaving, or the same of any owner. With `other`, asked as
 * if it looped otherwise, one that left as its passes ran out has not.
 */
function cutAt<I, O>(
  mix: Mixer<I, O>,
  levels: readonly Level<I, O>[],
  paused: boolean,
  other: boolean,
): number {
  const { voice } = levels[0] as Level<I, O>;
  let cut = Number.POSITIVE_INFINITY;
  const by = (t: number | undefined): void => {
    if (t !== undefined && t < cut) cut = t;
  };
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    if (v.arc !== null && v !== voice) by(markOf(mix, v, 'end'));
    if (v.part >= 0) by(partEnd(mix, v));
    const out = v.out;
    const ran = other && v.passed;
    if (v.state === 'done' && !ran) by(Math.min(v.doneAt, v.decidedAt));
    else if (out !== null && !ran) {
      // One its owner keeps past its passes is brought back by its clock, where that moves.
      if (!out.stays || paused)
        by(out.at + (out.rest ? (out.deadline ?? Number.POSITIVE_INFINITY) : out.over));
    } else if (Number.isFinite(v.outAt))
      by(v.outAt + fadeMsFor(mix, Number.isNaN(v.outOver) ? (v.fade.out ?? 0) : v.outOver));
  }
  // What an owner holds shows nothing once the owner's own clock is back before its start.
  levels.forEach(({ voice: o }, i) => {
    if (o.holding === null || o.owner === null) return;
    let until = Number.NEGATIVE_INFINITY;
    climb(levels, i + 1, o.start, Number.POSITIVE_INFINITY, (_, to) => {
      if (to > until) until = to;
    });
    by(until);
  });
  // A fit jumps a voice to its end where its clock is anchored, or before it plays at all.
  if (voice.skipped && voice.owner !== null)
    by(
      voice.anchorNow === voice.start
        ? Number.NEGATIVE_INFINITY
        : mixTime(voice.owner, voice.anchorNow, true),
    );
  return cut;
}
