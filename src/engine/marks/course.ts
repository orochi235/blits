import { childSpeed, childTimeFor } from '../../values/motion/easing/remap.js';
import type { Mixer } from '../mix/mixer.js';
import { type Clock, clockBoundary, elapsedWith, rateWith } from '../time/clock.js';
import { ownerReads, runsThrough } from '../time/map.js';
import { nextBelow, type Stint } from '../time/stints.js';
import type { Voice } from '../voice/voice.js';

/**
 * Part of a clock on which it runs one way, between two times on the clock it runs on: straight at
 * `rate` through `e` at `at`, or along `curve`'s ramp.
 */
export interface Leg {
  readonly from: number;
  readonly to: number;
  readonly at: number;
  readonly e: number;
  readonly rate: number;
  /** The way it runs, or last ran while it stands still: 1 or -1. */
  readonly turn: number;
  readonly curve: Clock | null;
}

/** A stretch of mix time through which a voice's clock runs one way, on one leg of every clock above it. */
export interface Stage<I, O> {
  readonly from: number;
  readonly to: number;
  readonly leg: Leg;
  /** Its owner, and the owner's own stage over this stretch; null for a voice on the mix clock. */
  readonly owner: Voice<I, O> | null;
  readonly under: Stage<I, O> | null;
  /** Which way it runs in mix time, 0 standing still, and which way it last ran where it does. */
  readonly way: number;
  readonly turn: number;
}

/** Two mix times, the first included. */
export type Span = readonly [from: number, to: number];

export function straight(at: number, e: number, rate: number, turn = Math.sign(rate) || 1): Leg {
  return { from: -Infinity, to: Infinity, at, e, rate, turn, curve: null };
}

/** What `clock` does from `from` to `to`, read `by` ms further on, cut where a ramp starts, turns and ends. */
function legsOf(clock: Clock, from = -Infinity, to = Infinity, by = 0): Leg[] {
  const { anchorNow: at, ramp } = clock;
  const e = clock.anchorElapsed + by;
  if (ramp === null)
    return [
      { ...straight(at, e, clock.rate, Math.sign(clock.rate) || clock.lastWay || 1), from, to },
    ];
  const done = at + ramp.over;
  const turned = ramp.from * ramp.to < 0;
  const turn = turned ? at + (ramp.over * ramp.from) / (ramp.from - ramp.to) : done;
  const last = Math.sign(ramp.to) || Math.sign(ramp.from) || 1;
  const first = Math.sign(ramp.from) || last;
  const curve = by === 0 ? clock : { ...clock, anchorElapsed: e };
  const out: Leg[] = [];
  const add = (a: number, b: number, leg: Leg): void => {
    const lo = Math.max(a, from);
    const hi = Math.min(b, to);
    if (hi > lo) out.push({ ...leg, from: lo, to: hi });
  };
  add(-Infinity, at, straight(at, e, ramp.from, first));
  add(at, turn, { ...straight(at, e, first), curve });
  if (turned) add(turn, done, { ...straight(at, e, last), curve });
  const end = e + ((ramp.from + ramp.to) * ramp.over) / 2;
  add(done, Infinity, straight(done, end, ramp.to, last));
  return out;
}

/** What a leg reads at its clock's time `t`; one standing still reads the same however far off `t` is. */
function readLeg(leg: Leg, t: number): number {
  if (leg.curve !== null) return elapsedWith(leg.curve, t);
  return leg.rate === 0 ? leg.e : leg.e + leg.rate * (t - leg.at);
}

/** When a leg that moves reads `e`; a ramp's, held to the ramp. */
function reachLeg(leg: Leg, e: number): number {
  if (leg.curve === null) return leg.at + (e - leg.e) / leg.rate;
  if ((readLeg(leg, leg.from) - e) * leg.turn >= 0) return leg.from;
  if ((readLeg(leg, leg.to) - e) * leg.turn <= 0) return leg.to;
  return runsThrough(leg.curve, e, leg.turn);
}

/** The time on the clock the voice runs on at mix time `t`, on this stage. */
function localAt<I, O>(s: Stage<I, O>, t: number): number {
  return s.under === null ? t : childTime(s.under, s.owner as Voice<I, O>, t);
}

/** What the children of `owner`, on stage `s`, read at mix time `t`. */
function childTime<I, O>(s: Stage<I, O>, owner: Voice<I, O>, t: number): number {
  return childTimeFor(owner, readStage(s, t));
}

/** What the clock on this stage reads at mix time `t`. */
export function readStage<I, O>(s: Stage<I, O>, t: number): number {
  return readLeg(s.leg, localAt(s, t));
}

/** The mix time a stage that moves reads `e`, or would were it to run on past its ends. */
export function reachStage<I, O>(s: Stage<I, O>, e: number): number {
  const local = reachLeg(s.leg, e);
  return s.under === null ? local : reachChild(s.under, s.owner as Voice<I, O>, local);
}

/**
 * The mix time the children of `owner`, on stage `s`, read `t`: where a remap holds `t` over a
 * stretch of the owner's clock, the edge the stage comes to first, by the way it runs.
 */
function reachChild<I, O>(s: Stage<I, O>, owner: Voice<I, O>, t: number): number {
  return reachStage(s, ownerReads(owner, t, s.turn < 0));
}

export function stageAt<I, O>(stages: readonly Stage<I, O>[], t: number): Stage<I, O> {
  for (const s of stages) if (t < s.to) return s;
  return stages[stages.length - 1] as Stage<I, O>;
}

/** The courses of a voice and of each owner above it: the voice's first. */
export interface Course<I, O> {
  readonly voice: Voice<I, O>;
  readonly stages: readonly Stage<I, O>[];
  readonly above: Course<I, O> | null;
}

/**
 * The course of `voice`'s clock through mix time: as it ran until `now`, and as it will from then on
 * as every clock stands. It runs on both before its owner opens and after, for a caller to cut.
 * `own` puts another clock in its place, and `by` reads it that much further on.
 */
export function courseOf<I, O>(voice: Voice<I, O>, now: number, own?: Leg, by = 0): Course<I, O> {
  if (voice.owner === null) {
    const stages: Stage<I, O>[] = [];
    let from = -Infinity;
    const run = (legs: readonly Leg[]): void => {
      for (const leg of legs) {
        const way = Math.sign(leg.rate);
        stages.push({
          from: leg.from,
          to: leg.to,
          leg,
          owner: null,
          under: null,
          way,
          turn: leg.turn,
        });
      }
    };
    if (own !== undefined) run([own]);
    else {
      const stints = voice.stints ?? [];
      for (let i = 1; i < stints.length; i++) {
        const until = (stints[i] as Stint).from;
        if (until > from) run(legsOf(stints[i - 1] as Stint, from, until, by));
        from = Math.max(from, until);
      }
      run(legsOf(voice, from, Infinity, by));
    }
    return { voice, stages, above: null };
  }
  const above = courseOf(voice.owner, now);
  const stages: Stage<I, O>[] = [];
  const clocks: Clock[] = [voice];
  if (own === undefined) {
    const stints = voice.stints;
    if (stints !== null) {
      clocks.length = 0;
      for (let i = stints.length - 1; i >= 0; i = nextBelow(stints, i)) {
        const s = stints[i] as Stint;
        clocks.push(s.n === voice.stint ? voice : s);
      }
      clocks.reverse();
    }
  }
  if (clocks.length === 1) {
    const legs = own === undefined ? legsOf(voice, -Infinity, Infinity, by) : [own];
    for (const s of above.stages) along(stages, s, voice.owner, legs, s.from, s.to);
    return { voice, stages, above };
  }
  const since = clocks.map((c, i) => (i === 0 ? -Infinity : clockBoundary(c)));
  const made = writtenAt(above, voice.owner, since, now, clocks.at(-1) === voice);
  const legs = clocks.map((c) => legsOf(c, -Infinity, Infinity, by));
  for (const s of above.stages) {
    const cuts = [s.from, s.to];
    for (const t of made) if (t > s.from && t < s.to) cuts.push(t);
    if (s.way !== 0)
      for (const local of since) {
        const t = reachChild(s, voice.owner, local);
        if (t > s.from && t < s.to) cuts.push(t);
      }
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1] as number;
      const b = cuts[i] as number;
      if (!(b > a)) continue;
      const mid =
        a === -Infinity ? (b === Infinity ? 0 : b - 1) : b === Infinity ? a + 1 : (a + b) / 2;
      const local = childTime(s, voice.owner, mid);
      // An owner's clock back before a change runs the child on the clock before it: see `unfit`.
      let k = 0;
      while (
        k + 1 < clocks.length &&
        (made[k + 1] as number) <= mid &&
        local >= (since[k + 1] as number)
      )
        k++;
      along(stages, s, voice.owner, legs[k] as Leg[], a, b);
    }
  }
  return { voice, stages, above };
}

/**
 * The mix time each of a child's clocks replaced the one before it, given the time on its owner's
 * clock it did: the first the owner's clock read that since the change before. Nothing keeps it, so
 * where the owner passed that time more than once by `now`, the first may be the wrong one; a change
 * made just now, as the `latest` may be, is known.
 */
function writtenAt<I, O>(
  above: Course<I, O>,
  owner: Voice<I, O>,
  since: readonly number[],
  now: number,
  latest: boolean,
): number[] {
  const out = [-Infinity];
  for (let k = 1; k < since.length; k++) {
    const local = since[k] as number;
    const least = out[k - 1] as number;
    let at = now;
    const just =
      latest &&
      k === since.length - 1 &&
      childTime(stageAt(above.stages, now), owner, now) === local;
    if (!just)
      for (const s of above.stages) {
        if (s.to < least || s.from > now) continue;
        const lo = Math.max(s.from, least);
        const hi = Math.min(s.to, now);
        if ((childTime(s, owner, lo) - local) * (childTime(s, owner, hi) - local) > 0) continue;
        if (s.way === 0 && childTime(s, owner, hi) !== local) continue;
        at = s.way === 0 ? lo : Math.min(hi, Math.max(lo, reachChild(s, owner, local)));
        break;
      }
    out.push(at);
  }
  return out;
}

/** Adds a child's stages over its owner's stage `s` from `a` to `b`, on a clock of `legs`. */
function along<I, O>(
  out: Stage<I, O>[],
  s: Stage<I, O>,
  owner: Voice<I, O>,
  legs: readonly Leg[],
  a: number,
  b: number,
): void {
  const add = (leg: Leg, from: number, to: number): void => {
    const way = Math.sign(leg.rate) * s.way;
    out.push({ from, to, leg, owner, under: s, way, turn: leg.turn * s.turn });
  };
  if (legs.length === 1) {
    add(legs[0] as Leg, a, b);
    return;
  }
  if (s.way === 0) {
    const local = childTime(s, owner, a === -Infinity ? b : a);
    add(legs.find((leg) => local < leg.to) ?? (legs[legs.length - 1] as Leg), a, b);
    return;
  }
  const run = s.way > 0 ? legs : [...legs].reverse();
  for (const leg of run) {
    const enters = s.way > 0 ? leg.from : leg.to;
    const leaves = s.way > 0 ? leg.to : leg.from;
    const from = Number.isFinite(enters) ? Math.max(a, reachChild(s, owner, enters)) : a;
    const to = Number.isFinite(leaves) ? Math.min(b, reachChild(s, owner, leaves)) : b;
    if (to > from) add(leg, from, to);
  }
}

/** When the clock `voice` runs on is at or past its start, as its owner's course takes it there and back. */
export function pastStart<I, O>(voice: Voice<I, O>, above: Course<I, O>): Span[] {
  const out: [number, number][] = [];
  for (const s of above.stages) {
    let { from, to } = s;
    if (s.way === 0) {
      if (!(childTime(s, above.voice, from === -Infinity ? to : from) >= voice.start)) continue;
    } else {
      const t = reachChild(s, above.voice, voice.start);
      if (s.way > 0) from = Math.max(from, t);
      else to = Math.min(to, t);
    }
    if (!(to > from)) continue;
    const prior = out[out.length - 1];
    if (prior !== undefined && from <= prior[1]) prior[1] = to;
    else out.push([from, to]);
  }
  return out;
}

/**
 * When a child's clock reads each of `times` once a ramp that has yet to turn its owner's back has:
 * at the turn, for one the owner never gets to. Undefined with no such ramp.
 */
export function onceTurned<I, O>(
  above: Course<I, O>,
  times: readonly number[],
): number[] | undefined {
  let turning = false;
  for (let c: Course<I, O> | null = above; c !== null; c = c.above) turning ||= c.voice.turns;
  const { stages } = above;
  let first = stages.length;
  while (first > 0 && (stages[first - 1] as Stage<I, O>).way < 0) first--;
  if (!turning || first === stages.length) return undefined;
  return times.map((t) => {
    const s =
      stages.find((x, i) => i >= first && childTime(x, above.voice, x.to) <= t) ??
      (stages[stages.length - 1] as Stage<I, O>);
    return Math.max(s.from, reachChild(s, above.voice, t));
  });
}

/** What two lists of stretches, each in order, share. */
export function meet(a: readonly Span[], b: readonly Span[]): Span[] {
  const out: Span[] = [];
  for (const [from, to] of a)
    for (const [lo, hi] of b)
      if (Math.min(to, hi) > Math.max(from, lo)) out.push([Math.max(from, lo), Math.min(to, hi)]);
  return out;
}

/**
 * When an owner runs what it holds: while every owner above it is at or past the start of the one
 * below, behind which a child reads no time at all. Null for always.
 */
export function running<I, O>(owner: Course<I, O> | null): readonly Span[] | null {
  let out: readonly Span[] | null = null;
  for (let c = owner; c !== null && c.above !== null; c = c.above) {
    const on = pastStart(c.voice, c.above);
    out = out === null ? on : meet(out, on);
  }
  return out;
}

/**
 * The mix time a voice goes live: once its owner is and its owner's clock is past its start, at once
 * where that clock opens past it. Infinity where it never is, as where the owner's clock runs back
 * past 0 with the voice still to start, which leaves then.
 */
export function opening<I, O>(mix: Mixer<I, O>, course: Course<I, O>, now: number): number {
  const { voice, above } = course;
  if (above === null) return voice.start;
  const begun = Number.isFinite(voice.begunSeq);
  const open = opening(mix, above, now);
  if (!Number.isFinite(voice.start) || !Number.isFinite(open)) return begun ? now : Infinity;
  const on = running(above);
  // One still waiting has not started, whatever its owner's clock has passed.
  let at = voice.state === 'pending' ? Math.max(open, now) : open;
  at = Math.max(at, voice.startFloor);
  const first = firstStart(mix, course, above, on, at);
  return begun && !(first <= now) ? now : first;
}

function firstStart<I, O>(
  mix: Mixer<I, O>,
  { voice }: Course<I, O>,
  above: Course<I, O>,
  on: readonly Span[] | null,
  least: number,
): number {
  const { start } = voice;
  // Under history one its owner ran back past waits on, while something else keeps that owner.
  const waits =
    mix.holdsQuiet && (above.above !== null || (above.voice.holding?.children.length ?? 0) > 1);
  for (const s of above.stages)
    for (const [lo, hi] of on ?? [ALWAYS]) {
      const a = Math.max(s.from, lo, least);
      const b = Math.min(s.to, hi);
      if (!(b > a)) continue;
      const local = childTime(s, above.voice, a);
      if (local > start || (local === start && s.way >= 0)) return a;
      if (s.way > 0) {
        const t = reachChild(s, above.voice, start);
        if (t < b) return Math.max(a, t);
      } else if (s.way < 0 && !waits && childTime(s, above.voice, b) <= 0) return Infinity;
    }
  return Infinity;
}

const ALWAYS: Span = [-Infinity, Infinity];

/** How fast the voice's clock runs at mix time `t`, per host ms, and whether a ramp or a remap bends it from there on. */
export function paceAt<I, O>(
  mix: Mixer<I, O>,
  course: Course<I, O>,
  t: number,
): { rate: number; bent: boolean } {
  let rate = mix.clock.rate;
  let bent = mix.clock.ramping !== null;
  // Each stage's leg is what its clock did over that stretch; the voice's live clock may since differ.
  for (let s: Stage<I, O> | null = stageAt(course.stages, t); s !== null; s = s.under) {
    const { leg } = s;
    if (leg.curve !== null) bent = true;
    rate *= leg.curve === null ? leg.rate : rateWith(leg.curve, localAt(s, t));
    if (s.owner === null || s.under === null) break;
    const voice = s.owner;
    if (voice.remap === null) continue;
    if (voice.remap.curve !== null) bent = true;
    rate *= childSpeed(voice.remap, readStage(s.under, t));
  }
  // Never -0, which a clock held under one running back would read.
  return { rate: rate === 0 ? 0 : rate, bent };
}
