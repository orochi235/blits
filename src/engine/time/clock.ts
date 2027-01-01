import type { Curve } from '../../values/motion/easing/easing.js';
import { timeRounding } from '../trace/trace-time.js';
import { type Stalls, stoodIn } from './stalls.js';

/** Refuses a ramp's length that is not a finite time of 0 or more, which would poison the clock. */
export function rampTime(over: number): void {
  if (!(over >= 0 && over < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits: a ramp takes a finite time of 0 or more, not ${over}`);
}

/** Refuses a host time given to `sync` that is not a finite number. */
export function checkHostTime(timestamp: number): void {
  if (!Number.isFinite(timestamp))
    throw new RangeError(
      `blits: sync was given ${timestamp}; it takes the host clock as a finite number`,
    );
}

/**
 * How many passes a voice's `loop` plays: one for none or `false`, Infinity for `true`.
 *
 * @category voice
 */
export function passesOf(loop: boolean | number | undefined): number {
  const l = loop ?? false;
  return l === true ? Number.POSITIVE_INFINITY : l === false ? 1 : l;
}

/** How long a patch of `duration` ms plays over `passes` passes: endless with no duration or end. */
export const spanOf = (duration: number, passes: number): number =>
  duration > 0 && Number.isFinite(passes) ? duration * passes : Number.POSITIVE_INFINITY;

/** Whether `elapsed` voice ms is past the last of `passes` passes of a patch of `duration` ms. */
const over = (elapsed: number, duration: number, passes: number): boolean =>
  Number.isFinite(passes) && elapsed >= duration * passes;

/**
 * The pass `elapsed` voice ms falls in, of a patch of `duration` ms playing `passes` passes: the
 * last once they are done, a fraction's included. The quotient and the remainder can round to
 * different passes (`50 / 0.1` is 500, `50 % 0.1` nearly 0.1), so the pass is settled against the
 * product the phase is measured from. With `edge`, the start of a pass after the first reads as the
 * end of the one before.
 *
 * @category voice
 */
export function passAt(elapsed: number, duration: number, passes: number, edge = false): number {
  if (!(duration > 0) || duration === Number.POSITIVE_INFINITY) return 0;
  if (over(elapsed, duration, passes)) return Math.ceil(passes) - 1;
  let pass = Math.floor(elapsed / duration);
  // A pass too short for the quotient to stay in the double range: the largest double stands for it.
  if (pass === Number.POSITIVE_INFINITY) return Number.MAX_VALUE;
  if (pass * duration > elapsed) pass -= 1;
  else if ((pass + 1) * duration <= elapsed) pass += 1;
  return edge && pass > 0 && elapsed === pass * duration ? pass - 1 : pass;
}

/**
 * How far into its pass `elapsed` voice ms is, 0..1, as {@link passAt | `passAt`} places it: once the
 * passes are done, where the last ends, which is short of 1 for a fraction of a pass.
 *
 * @category voice
 */
export function phaseAt(elapsed: number, duration: number, passes: number, edge = false): number {
  if (!(duration > 0) || duration === Number.POSITIVE_INFINITY) return 0;
  const pass = passAt(elapsed, duration, passes, edge);
  if (over(elapsed, duration, passes)) return passes - pass;
  if (pass === Number.MAX_VALUE) return 0;
  if (edge && (pass + 1) * duration - elapsed <= 4 * Number.EPSILON * Math.abs(elapsed)) return 1;
  const u = (elapsed - pass * duration) / duration;
  return u < 0 ? 0 : u > 1 ? 1 : u;
}

/**
 * When what brings a voice in, its fade in and its climb back from a fade out, is read as of at mix
 * time `now`: where a fade out began from then on, or the two ramps multiply into a rise. One to rest
 * leaves them running.
 */
export function heldBy(out: { at: number; rest: boolean } | null, now: number): number {
  return out !== null && !out.rest && out.at < now ? out.at : now;
}

/**
 * A fade in from `since` over `fadeIn` at mix time `now`, 0..1. It stands still where a fade out
 * began, as `heldBy` has it, from `stop` on, and through `stalls`.
 */
export function fadeInAt(
  fadeIn: number,
  out: { at: number; over: number; rest: boolean } | null,
  ease: Curve | undefined,
  now: number,
  since: number,
  stalls: Stalls | null,
  stop = Number.POSITIVE_INFINITY,
): number {
  let end = heldBy(out, now);
  if (stop < end) end = stop;
  const u = clampWeight(climbedAt(since, end, stalls) / fadeIn);
  return u === 1 ? 1 : ease ? ease(u) : u;
}

function climbedAt(since: number, end: number, stalls: Stalls | null): number {
  return end - since - (stalls === null ? 0 : stoodIn(stalls, since, end));
}

/** Whether an incoming envelope still has progress left after an outgoing fade has cleared. */
export function envelopeClimbs(
  fadeIn: number,
  since: number,
  now: number,
  back: Parameters<typeof riseEnd>[0] | null,
  stalls: Stalls | null,
): boolean {
  return (
    (back !== null && now < riseEnd(back)) || (fadeIn > 0 && climbedAt(since, now, stalls) < fadeIn)
  );
}

/** When a climb back from a fade out reaches full weight, mix time. */
export function riseEnd(back: { from: number; at: number; over: number; gain?: number }): number {
  return back.at + (back.from === 1 && back.gain !== undefined ? 1 : 1 - back.from) * back.over;
}

export function riseWeight(
  back: { from: number; at: number; over: number; gain?: number } | null,
  ease: Curve | undefined,
  now: number,
): number {
  if (back === null) return 1;
  const step = Math.max(0, (now - back.at) / back.over);
  const u = clampWeight(back.from + step);
  const eased = u < 1 && ease ? ease(u) : u;
  const gain = back.gain ?? 1;
  if (gain === 1) return eased;
  const span = 1 - back.from;
  const progress = clampWeight(span > 0 ? step / span : step);
  return eased * (gain + (1 - gain) * progress);
}

/**
 * A voice's own fade this frame, 0..1: in from `since` over `fadeIn`, out along its ramp, and back
 * up the same curve where a fade out was turned around.
 */
export function envelope(
  fadeIn: number,
  out: { at: number; over: number; rest: boolean } | null,
  ease: Curve | undefined,
  reduced: boolean,
  now: number,
  since: number,
  back: { from: number; at: number; over: number; gain?: number } | null = null,
  stalls: Stalls | null = null,
): number {
  let w = 1;
  if (fadeIn > 0 && !reduced) w *= fadeInAt(fadeIn, out, ease, now, since, stalls);
  if (back && !reduced) w *= riseWeight(back, ease, heldBy(out, now));
  if (out && !out.rest) {
    if (reduced || out.over === 0) return 0;
    const u = clampWeight(1 - (now - out.at) / out.over);
    w *= u < 1 && ease ? ease(u) : u;
  }
  return w;
}

/** A voice's own fade at mix time `now`, its fade in counting from `since`. */
export function voiceEnvelope(
  voice: {
    readonly fade: { readonly in?: number };
    readonly out: { at: number; over: number; rest: boolean } | null;
    readonly ease: Curve | undefined;
    readonly back: { from: number; at: number; over: number } | null;
    readonly stalls: Stalls | null;
  },
  reduced: boolean,
  now: number,
  since: number,
): number {
  return envelope(
    voice.fade.in ?? 0,
    voice.out,
    voice.ease,
    reduced,
    now,
    since,
    voice.back,
    voice.stalls,
  );
}

/**
 * A subject's shown time with the voice's edge rules already resolved. Before the start (also
 * represented by NaN), it shows 0 if it holds the first frame. Past the end it shows `span`
 * unless the voice hides that part of the clock. NaN means it shows nothing.
 */
export function frozenTime(raw: number, before: boolean, hidesPast: boolean, span: number): number {
  if (!(raw >= 0)) return before ? 0 : Number.NaN;
  return raw > span ? (hidesPast ? Number.NaN : span) : raw;
}

/**
 * `Object.is` for two numbers, which V8 answers by boxing both where it does not inline the call: 32
 * bytes a subject in a fill's loop (bench/allocs.mjs, 2026-10-09).
 */
export function same(a: number, b: number): boolean {
  return a === b ? a !== 0 || 1 / a === 1 / b : Number.isNaN(a) && Number.isNaN(b);
}

/** A weight, or any other share, held to 0..1; -0 is held to 0, and NaN stays NaN. */
export function clampWeight(raw: number): number {
  return raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
}

/**
 * A voice's weight for one subject: its own `base`, times its fade and what the subject's own ramp
 * out of it leaves (1 without one), held to 0..1 once, after both.
 */
export function weighed(base: number, fade: number, parting: number): number {
  return clampWeight(base * (fade * parting));
}

/**
 * Whether a voice's `at` goes unasked for a subject at `weight`: nothing it returns would fold. A voice
 * fading to rest is still asked, since its delta is what says it has arrived.
 */
export function silent(
  voice: { readonly out: { readonly rest: boolean } | null },
  weight: number,
): boolean {
  return !(weight > 0) && voice.out?.rest !== true;
}

/** What sets a clock: its rate, and where it was last anchored. */
export interface Clock {
  anchorNow: number;
  /** The owner time the clock changed, when distinct from its rate anchor. */
  clockSince?: number;
  /** The local clock's last nonzero direction while paused. */
  lastWay?: number;
  anchorElapsed: number;
  rate: number;
  ramp: {
    from: number;
    to: number;
    over: number;
    /** The exact resting point preserved by a rebase and the anchor elapsed it was relative to. */
    rest?: number;
    restAnchor?: number;
    /** The unsplit ramp, while an owner can still run back over the turn. */
    opening?: Clock;
  } | null;
}

export function clockBoundary(clock: Clock): number {
  return clock.clockSince ?? clock.anchorNow;
}

/**
 * What a clock reads at `now`: `anchorElapsed` plus its rate integrated from `anchorNow`. Without a
 * ramp the rate is constant; with one it moves linearly from `from` to `to` over `over` ms from the
 * anchor, and holds `to` after.
 */
export function elapsedWith(c: Clock, now: number): number {
  const dt = now - c.anchorNow;
  const r = c.ramp;
  if (r === null) return c.anchorElapsed + run(c.rate, dt);
  if (dt <= 0) return c.anchorElapsed + run(r.from, dt);
  if (ended(c, now)) return rampEnd(c.anchorElapsed, r) + run(r.to, dt - r.over);
  return c.anchorElapsed + r.from * dt + ((r.to - r.from) * dt * dt) / (2 * r.over);
}

function rampEnd(elapsed: number, r: NonNullable<Clock['ramp']>): number {
  const { rest } = r;
  return rest === undefined
    ? elapsed + r.from * r.over + ((r.to - r.from) * r.over) / 2
    : rest + (elapsed - (r.restAnchor as number));
}

/**
 * When a ramp through 0 turns a clock around, which reads its furthest there. Every reader takes the
 * turn from here: worked out in another order it can round to either side, and miss the turn itself.
 */
export function rampTurn(c: Clock, r: NonNullable<Clock['ramp']>): number {
  return c.anchorNow + (r.over * r.from) / (r.from - r.to);
}

/** Whether a ramp takes a clock's rate through 0. */
export function turnsAround(r: NonNullable<Clock['ramp']>): boolean {
  return r.from * r.to < 0;
}

/** How far `rate` carries a clock over `dt`; a clock at rest goes nowhere, however long the gap. */
function run(rate: number, dt: number): number {
  return rate === 0 ? 0 : rate * dt;
}

/**
 * Whether a clock's ramp is over at `now`, counting a time within a few ulps of its end as past it:
 * host time far from 0 has lost the low bits that would put it exactly there.
 */
export function ended(c: Clock, now: number): boolean {
  const r = c.ramp;
  if (r === null) return true;
  const end = c.anchorNow + r.over;
  return now >= end - 4 * Number.EPSILON * Math.max(Math.abs(end), r.over);
}

/**
 * The ramp a clock is under at `now`: the rate it heads for and the ms left of it, from `now` on;
 * null once it has none or it has ended. Never more than the ramp's length, so a clock anchored
 * ahead of `now`, or not yet anchored, has all of it left.
 */
export function rampOf(c: Clock, now: number): { to: number; left: number } | null {
  const r = c.ramp;
  if (r === null) return null;
  const left = c.anchorNow + r.over - now;
  if (Number.isNaN(left)) return { to: r.to, left: r.over };
  if (ended(c, now)) return null;
  return { to: r.to, left: left > r.over ? r.over : left };
}

/** Whether `c` stands still for good from before `at`, a time ahead: at rate 0, or past the end of a ramp to it. */
export function restsBefore(c: Clock, at: number): boolean {
  const r = c.ramp;
  if (r === null) return c.rate === 0;
  const end = c.anchorNow + r.over;
  return r.to === 0 && at > end + timeRounding(at, end);
}

/** Mix time kept finite, so a clock run past the largest number stops there rather than at Infinity. */
export function clampTime(t: number): number {
  return t > Number.MAX_VALUE ? Number.MAX_VALUE : t < -Number.MAX_VALUE ? -Number.MAX_VALUE : t;
}

/** A clock reading the negative of `c` at each moment. */
function reversed(c: Clock): Clock {
  const r = c.ramp;
  return {
    anchorNow: c.anchorNow,
    anchorElapsed: -c.anchorElapsed,
    rate: -c.rate,
    ramp:
      r === null
        ? null
        : {
            from: -r.from,
            to: -r.to,
            over: r.over,
            rest: r.rest === undefined ? undefined : -r.rest,
            restAnchor: r.restAnchor === undefined ? undefined : -r.restAnchor,
          },
  };
}

/** The time a clock reads `elapsed`, inverting `elapsedWith`; Infinity where it never will. */
export function timeWith(c: Clock, elapsed: number): number {
  const e0 = c.anchorElapsed;
  const r = c.ramp;
  if (r === null) {
    if (c.rate > 0) return c.anchorNow + (elapsed - e0) / c.rate;
    return elapsed <= e0 ? c.anchorNow : Number.POSITIVE_INFINITY;
  }
  // Where its first leg ends: at its turn, or with the ramp.
  const turn = turnsAround(r) ? rampTurn(c, r) : c.anchorNow + r.over;
  if (elapsed <= e0) {
    if (elapsed === e0) return c.anchorNow;
    if (r.from > 0) return c.anchorNow + (elapsed - e0) / r.from;
    if (!(r.from < 0 && r.to > 0)) return c.anchorNow;
    const bottom = elapsedWith(c, turn);
    if (elapsed < bottom) return Number.POSITIVE_INFINITY;
    if (elapsed === bottom) return turn;
    return Math.min(turn, c.anchorNow + rampTimeTo(r, elapsed - e0, -1));
  }
  const atEnd = rampEnd(e0, r);
  const peaks = r.from > 0 && r.to < 0;
  const top = peaks ? elapsedWith(c, turn) : atEnd;
  if (elapsed <= top) {
    if (elapsed === top) return peaks ? turn : c.anchorNow + r.over;
    if (r.from < 0) {
      const at = (-r.from + rootRate(r, elapsed - e0)) / (r.to - r.from);
      return c.anchorNow + at * r.over;
    }
    return Math.min(turn, c.anchorNow + rampTimeTo(r, elapsed - e0, 1));
  }
  if (r.to <= 0) return Number.POSITIVE_INFINITY;
  return c.anchorNow + r.over + (elapsed - atEnd) / r.to;
}

/** The magnitude of the rate at a crossing, scaled to keep shallow ramps in range. */
function rootRate(r: NonNullable<Clock['ramp']>, delta: number): number {
  const scale = Math.max(Math.abs(r.from), Math.abs(r.to));
  if (scale === 0) return 0;
  const from = r.from / scale;
  const change = r.to / scale - from;
  return scale * Math.sqrt(Math.max(0, from * from + 2 * change * (delta / r.over / scale)));
}

/** Time to the first crossing along the starting direction, without subtracting nearly equal rates. */
function rampTimeTo(r: NonNullable<Clock['ramp']>, delta: number, direction: number): number {
  return delta / (r.from / 2 + (direction * rootRate(r, delta)) / 2);
}

/**
 * Whether a clock runs back by its controls: at a rate below 0, or on a ramp between rates neither
 * of which is above it. A ramp through 0 says neither way until it has turned.
 */
export function backsWith(c: Clock): boolean {
  const r = c.ramp;
  return r === null ? c.rate < 0 : r.from <= 0 && r.to <= 0 && (r.from < 0 || r.to < 0);
}

/**
 * The time a clock running back reads `elapsed`: `timeWith` for the clock that reads the negative
 * of this one, which runs forward where this runs back.
 */
export function backWith(c: Clock, elapsed: number): number {
  return timeWith(reversed(c), -elapsed);
}

/** The first crossing on a leg going in `direction` after the clock was anchored. */
export function crossingWith(c: Clock, elapsed: number, direction: number): number {
  const r = c.ramp;
  if (r !== null && turnsAround(r)) {
    const turn = rampTurn(c, r);
    if (r.from * direction > 0) {
      const at = direction > 0 ? timeWith(c, elapsed) : backWith(c, elapsed);
      return at >= c.anchorNow && at <= turn ? at : Infinity;
    }
    const e = elapsedWith(c, turn);
    if ((elapsed - e) * direction < 0) return Infinity;
    const leg = {
      anchorNow: turn,
      anchorElapsed: e,
      rate: r.to,
      ramp: { from: 0, to: r.to, over: c.anchorNow + r.over - turn },
    };
    return direction > 0 ? timeWith(leg, elapsed) : backWith(leg, elapsed);
  }
  if (r === null ? c.rate * direction <= 0 : r.from * direction <= 0 && r.to * direction <= 0)
    return Infinity;
  const at = direction > 0 ? timeWith(c, elapsed) : backWith(c, elapsed);
  return at >= c.anchorNow && (elapsed - c.anchorElapsed) * direction >= 0 ? at : Infinity;
}

/** The phase `elapsed` voice ms puts a voice at, before its start included. */
export function phaseOf(elapsed: number, duration: number, passes: number): number {
  return elapsed < 0 ? phaseBefore(elapsed, duration) : phaseAt(elapsed, duration, passes);
}

/**
 * The phase of a time before 0, for a loop with no first pass: where the pass before 0, and each
 * one before that, would read it.
 */
export function phaseBefore(elapsed: number, duration: number): number {
  if (!(duration > 0 && Number.isFinite(duration))) return 0;
  if (elapsed === Math.round(elapsed / duration) * duration) return 0;
  const into = elapsed % duration;
  return (into < 0 ? into + duration : into) / duration;
}

/** A clock's rate at `now`. */
export function rateWith(c: Clock, now: number): number {
  const r = c.ramp;
  if (r === null) return c.rate;
  if (ended(c, now)) return r.to;
  const u = (now - c.anchorNow) / r.over;
  return u <= 0 ? r.from : r.from + (r.to - r.from) * u;
}

/** Moves a clock's anchor to `now`, carrying what is left of a ramp. */
export function rebaseWith(c: Clock, now: number): void {
  if (c.ramp !== null && now < c.anchorNow) return;
  const rate = rateWith(c, now);
  const at = elapsedWith(c, now);
  const r = c.ramp;
  if (r !== null) {
    if (ended(c, now)) c.ramp = null;
    else {
      const left = { from: rate, to: r.to, over: c.anchorNow + r.over - now } as NonNullable<
        Clock['ramp']
      >;
      if (r.to === 0) {
        left.rest = rampEnd(c.anchorElapsed, r);
        left.restAnchor = at;
      }
      c.ramp = left;
    }
  }
  c.anchorElapsed = at;
  c.anchorNow = now;
}

/** A copy of a clock, anchored at `now`: see `rebaseWith`. */
export function rebased(c: Clock, now: number): Clock {
  const copy = { ...c };
  rebaseWith(copy, now);
  return copy;
}

/**
 * Sets a clock's rate from `now`: at once, or moving there linearly over `over` ms from the rate it
 * has then, so what it reads stays continuous and so does its speed.
 */
export function retime(c: Clock, now: number, rate: number, over: number): void {
  const from = rateWith(c, now);
  c.lastWay = Math.sign((over > 0 ? from : rate) || from || rate) || c.lastWay;
  c.anchorElapsed = elapsedWith(c, now);
  c.anchorNow = now;
  c.ramp = over > 0 && rate !== from ? { from, to: rate, over } : null;
  c.rate = rate;
}

/**
 * The fixed interval a voice's `step` runs at: its own `stepMs`, else the mix's. Undefined where
 * it steps once a frame by the frame's gap, as every voice does under reduced motion.
 */
export function stepOf(
  mix: { readonly opts: { readonly stepMs?: number }; readonly reducedNow: boolean },
  voice: { readonly spec: { readonly stepMs?: number } },
): number | undefined {
  return mix.reducedNow ? undefined : fixedStepOf(mix, voice);
}

/** The configured grid, including while reduced motion suspends fixed steps. */
export function fixedStepOf(
  mix: { readonly opts: { readonly stepMs?: number } },
  voice: { readonly spec: { readonly stepMs?: number } },
): number | undefined {
  const tick = voice.spec.stepMs ?? mix.opts.stepMs;
  return tick !== undefined && tick > 0 ? tick : undefined;
}

/** How long a fade of `ms` lasts on `mix`: none under reduced motion, which one of 0 ms does not ask. */
export function fadeMsFor(mix: { readonly reduced: boolean }, ms: number): number {
  return ms === 0 || mix.reduced ? 0 : ms;
}
