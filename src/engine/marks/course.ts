import {
  childSpeed,
  childStands,
  childTimeFor,
  insideRemap,
} from '../../values/motion/easing/remap.js';
import type { Mixer } from '../mix/mixer.js';
import { type Clock, elapsedWith, rampTurn, rateWith, turnsAround } from '../time/clock.js';
import { ownerReads, runsThrough } from '../time/map.js';
import { inForce, type Stint } from '../time/stints.js';
import type { StopChange } from '../time/stops.js';
import { pacedAt, paceUpTo } from '../time/transport/pace.js';
import type { Voice } from '../voice/voice.js';
import { partStop } from './arcs.js';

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
  const turned = turnsAround(ramp);
  const turn = turned ? rampTurn(clock, ramp) : done;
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
  const end = elapsedWith(clock, done) + by;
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

/**
 * The mix time a stage that moves reads `e`, or would were it to run on past its ends. With `leaves`,
 * where an owner's remap holds it there, as it moves on.
 */
export function reachStage<I, O>(s: Stage<I, O>, e: number, leaves = false): number {
  const local = reachLeg(s.leg, e);
  return s.under === null ? local : reachChild(s.under, s.owner as Voice<I, O>, local, leaves);
}

/**
 * The mix time the children of `owner`, on stage `s`, read `t`: where a remap holds `t` over a
 * stretch of the owner's clock, the edge the stage comes to first, by the way it runs, or with
 * `leaves` the one it moves on from, as each owner above does.
 */
function reachChild<I, O>(s: Stage<I, O>, owner: Voice<I, O>, t: number, leaves = false): number {
  return reachStage(s, ownerReads(owner, t, s.turn < 0, leaves), leaves);
}

/**
 * The mix time stage `s` takes the children of `owner` past the time `bound` that something of theirs
 * applies from: as they get there running forward, and running back as they leave it, since it
 * applies at `bound` itself.
 */
function crossBound<I, O>(s: Stage<I, O>, owner: Voice<I, O>, bound: number): number {
  return reachChild(s, owner, bound, s.way < 0);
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

/** How much further on than it stands a clock `by` moves is read: none from the first seek on. */
export const movedBy = (stint: Stint | undefined, by: number): number =>
  stint === undefined || stint.soughtBy === Number.NEGATIVE_INFINITY ? by : 0;

/**
 * The course of `voice`'s clock through mix time: as it ran, and as it will from now on as every
 * clock stands. It runs on both before its owner opens and after, for a caller to cut. `own` puts
 * another clock in its place, and `by` reads the one it started on that much further on, with each it
 * ran on to from there: a seek put any after it where the host said.
 */
export function courseOf<I, O>(
  voice: Voice<I, O>,
  own?: Leg,
  by = 0,
  mix?: Mixer<I, O>,
  pastStopsFrom?: number,
): Course<I, O> {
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
        const was = stints[i - 1] as Stint;
        if (until > from) run(legsOf(was, from, until, movedBy(was, by)));
        from = Math.max(from, until);
      }
      run(legsOf(voice, from, Infinity, movedBy(stints[stints.length - 1], by)));
    }
    return { voice, stages, above: null };
  }
  const owner = voice.owner;
  const above = courseOf(owner, undefined, 0, mix, pastStopsFrom);
  const stop = mix === undefined ? voice.stopsAt : partStop(mix, voice);
  const stages: Stage<I, O>[] = [];
  const stints = own === undefined ? voice.stints : null;
  const changes =
    pastStopsFrom === undefined || (voice.stopChanges?.at(-1)?.at ?? -Infinity) < pastStopsFrom
      ? null
      : voice.stopChanges;
  if (stints === null) {
    const legs = own === undefined ? legsOf(voice, -Infinity, Infinity, by) : [own];
    for (const s of above.stages) {
      if (changes !== null || (pastStopsFrom !== undefined && s.from === s.to))
        alongStops(stages, s, voice, stop, legs, s.from, s.to, changes);
      else along(stages, s, voice, stop, legs, s.from, s.to);
    }
    return { voice, stages, above };
  }
  // Every clock it was given stays in force where its owner's clock reads past where it applies from,
  // from the mix time it was written: cut where each was written and where each applies from.
  const legs = new Map<Stint, Leg[]>();
  for (const s of above.stages) {
    if (pastStopsFrom !== undefined && s.from === s.to) {
      const st = inForce(stints, childTime(s, owner, s.from), s.from);
      const on = legsOf(st.n === voice.stint ? voice : st, -Infinity, Infinity, movedBy(st, by));
      alongStops(stages, s, voice, stop, on, s.from, s.to, changes);
      continue;
    }
    const cuts = [s.from, s.to];
    for (const st of stints) {
      if (st.since > s.from && st.since < s.to) cuts.push(st.since);
      if (s.way !== 0 && Number.isFinite(st.from)) {
        const t = crossBound(s, owner, st.from);
        if (t > s.from && t < s.to) cuts.push(t);
      }
    }
    cuts.sort((x, y) => x - y);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1] as number;
      const b = cuts[i] as number;
      if (!(b > a)) continue;
      const mid =
        a === -Infinity ? (b === Infinity ? 0 : b - 1) : b === Infinity ? a + 1 : (a + b) / 2;
      const st = inForce(stints, childTime(s, owner, mid), mid);
      let on = legs.get(st);
      if (on === undefined) {
        on = legsOf(st.n === voice.stint ? voice : st, -Infinity, Infinity, movedBy(st, by));
        legs.set(st, on);
      }
      if (changes === null) along(stages, s, voice, stop, on, a, b);
      else alongStops(stages, s, voice, stop, on, a, b, changes);
    }
  }
  return { voice, stages, above };
}

/** Split a stint at hold changes, keeping each stop at a shared instant. */
function alongStops<I, O>(
  out: Stage<I, O>[],
  stage: Stage<I, O>,
  voice: Voice<I, O>,
  stop: number,
  legs: readonly Leg[],
  from: number,
  to: number,
  changes: readonly StopChange[] | null,
): void {
  const point = (at: number, limit: number): void => {
    const local = Math.min(limit, childTime(stage, voice.owner as Voice<I, O>, at));
    const on = legs.find((leg) => local < leg.to) ?? (legs[legs.length - 1] as Leg);
    const leg = straight(local, readLeg(on, local), 0, on.turn);
    out.push({
      from: at,
      to: at,
      leg,
      owner: voice.owner,
      under: stage,
      way: 0,
      turn: stage.turn * leg.turn,
    });
  };
  let start = from;
  for (const change of changes ?? []) {
    if (change.at < from) continue;
    const old = change.stop ?? Infinity;
    if (start < Math.min(change.at, to))
      along(out, stage, voice, old, legs, start, Math.min(change.at, to));
    if (change.at > to) {
      if (from === to) point(from, old);
      return;
    }
    point(change.at, old);
    start = change.at;
  }
  if (start < to) along(out, stage, voice, stop, legs, start, to);
  else point(to, stop);
}

/**
 * Adds a child's stages over its owner's stage `s` from `a` to `b`, on a clock of `legs`, which stands still
 * where its arc has it hold its pose.
 */
function along<I, O>(
  out: Stage<I, O>[],
  s: Stage<I, O>,
  voice: Voice<I, O>,
  stopsAt: number,
  legs: readonly Leg[],
  a: number,
  b: number,
): void {
  const owner = voice.owner as Voice<I, O>;
  if (stopsAt < Number.POSITIVE_INFINITY) {
    const on = legs.find((leg) => stopsAt < leg.to) ?? (legs[legs.length - 1] as Leg);
    const held = { ...straight(stopsAt, readLeg(on, stopsAt), 0, on.turn) };
    const at = s.way === 0 ? Number.NaN : reachChild(s, owner, stopsAt);
    const holds = (from: number, to: number): void => {
      if (to > from)
        out.push({ from, to, leg: held, owner, under: s, way: 0, turn: held.turn * s.turn });
    };
    if (s.way === 0 && childTime(s, owner, a === -Infinity ? b : a) >= stopsAt) {
      holds(a, b);
      return;
    }
    if (s.way < 0) {
      holds(a, Math.min(b, at));
      if (!(b > at)) return;
      a = Math.max(a, at);
    } else if (s.way > 0 && at < b) {
      if (at > a) runLegs(out, s, owner, legs, a, at);
      holds(Math.max(a, at), b);
      return;
    }
  }
  runLegs(out, s, owner, legs, a, b);
}

function runLegs<I, O>(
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
      const t = crossBound(s, above.voice, voice.start);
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
  // One still waiting comes through its owner's clock running back past 0 wherever that turns and gets
  // to its start, as `leftUnstarted` has it. One gone without starting left there, but under history,
  // where it waits on while something else keeps that owner.
  const left =
    voice.state === 'done' &&
    !Number.isFinite(voice.begunSeq) &&
    !(mix.holdsQuiet && (above.above !== null || (above.voice.holding?.children.length ?? 0) > 1));
  for (const s of above.stages)
    for (const [lo, hi] of on ?? [ALWAYS]) {
      const a = Math.max(s.from, lo, least);
      const b = Math.min(s.to, hi);
      if (!(b > a)) continue;
      const local = childTime(s, above.voice, a);
      if (local > start || (local === start && opensOn(s, above.voice, start, a))) return a;
      if (s.way > 0) {
        const t = reachChild(s, above.voice, start);
        // It can get there just as the stage ends, where a ramp turns it back.
        if (t < b || (t === b && childTime(s, above.voice, b) >= start)) return Math.max(a, t);
      } else if (s.way < 0 && left && readStage(s, b) <= 0) return Infinity;
    }
  return Infinity;
}

/**
 * Whether a child starts at mix time `t`, its owner's stage reading its very start then: as `startsOn`
 * has it, on a clock not running back, or one held there a while before it does.
 */
function opensOn<I, O>(s: Stage<I, O>, owner: Voice<I, O>, start: number, t: number): boolean {
  return s.way >= 0 || standsAt(s, owner, t) || reachChild(s, owner, start, true) > t + 1e-6;
}

/** Whether what the children of `owner`, on stage `s`, read stands still at mix time `t`: as a ramp turns, or on a remap's plateau. */
function standsAt<I, O>(s: Stage<I, O>, owner: Voice<I, O>, t: number): boolean {
  let voice = owner;
  for (let on: Stage<I, O> | null = s; on !== null; on = on.under) {
    if (voice.remap !== null && childStands(voice.remap, readStage(on, t), on.turn < 0))
      return true;
    const { curve, rate } = on.leg;
    if (curve === null) {
      if (rate === 0) return true;
    } else {
      // Rounding can leave the turn a hair off 0.
      const { from, to } = curve.ramp ?? { from: rate, to: rate };
      if (
        Math.abs(rateWith(curve, localAt(on, t))) <=
        1e-12 * Math.max(Math.abs(from), Math.abs(to))
      )
        return true;
    }
    if (on.owner !== null) voice = on.owner;
  }
  return false;
}

const ALWAYS: Span = [-Infinity, Infinity];

/** Whether the mix clock runs back, or last did where it stands: only a drive runs it so. */
function backs<I, O>({ clock }: Mixer<I, O>): boolean {
  const { rate, drive } = clock;
  return rate === 0
    ? drive !== null && (drive.clock.ramp?.to || drive.clock.lastWay || 1) < 0
    : rate < 0;
}

/**
 * How fast the voice's clock runs at mix time `t`, per host ms, and whether a ramp or a remap bends it
 * from there on. One that has `left` by `t` is read on every clock as it ran up to then, the mix's
 * own included.
 */
export function paceAt<I, O>(
  mix: Mixer<I, O>,
  course: Course<I, O>,
  t: number,
  left: boolean,
): { rate: number; bent: boolean } {
  const ahead = left ? undefined : mix.clock.paceAhead(t);
  let { rate, bent } = left
    ? pacedAt(course.voice.leftOn ?? paceUpTo(mix.pace, t), t)
    : (ahead ?? { rate: mix.clock.rate, bent: mix.clock.ramping !== null });
  let held = rate === 0 && !bent;
  const back = !left && (ahead?.back ?? backs(mix));
  // Each stage's leg is what its clock did over that stretch; the voice's live clock may since differ.
  // Where two meet, one that has left is on the one it came by, and one run back on the one it goes to.
  const at = left || back ? course.stages.find((s) => t <= s.to) : stageAt(course.stages, t);
  for (let s: Stage<I, O> | null = at ?? null; s !== null; s = s.under) {
    const { leg } = s;
    if (leg.curve !== null) bent = true;
    else if (leg.rate === 0) held = true;
    rate *= leg.curve === null ? leg.rate : rateWith(leg.curve, localAt(s, t));
    if (s.owner === null || s.under === null) break;
    const voice = s.owner;
    if (voice.remap === null) continue;
    const reads = readStage(s.under, t);
    const behind = s.under.turn < 0 !== back;
    // One that has left is read on the side it came from.
    const down = behind !== left;
    const { curve, length } = voice.remap;
    // Past the window the remap runs straight, and a clock moving away from it meets the curve no more.
    if (
      curve !== null &&
      (left ? insideRemap(voice.remap, reads, down) : behind ? reads > 0 : reads < length)
    )
      bent = true;
    rate *= childSpeed(voice.remap, reads, down);
  }
  // Never -0, which a clock held under one running back would read.
  return { rate: held || rate === 0 ? 0 : rate, bent: !held && bent };
}
