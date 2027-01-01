import type { Cut } from '../history/seek/cut.js';
import type { SeekEffects } from '../history/seek/effects.js';
import { arcShare } from '../marks/arcs.js';
import { shownFrom } from '../voice/records/held.js';
import { clampWeight, elapsedWith, voiceEnvelope } from './clock.js';
import { comesTo, lastRunBack, nextForward, passReturn } from './map.js';
import { hasStarted, heldAt, ownerReading } from './origin.js';
import { startedAt } from './started.js';

export { ownerReading };

import type { Patch } from '../../types.js';
import { childSpeed, childStands } from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';

/** What an owner is cued with in place of a patch: it writes nothing, so no fold ever meets it. */
export const ownerPatch: Patch<unknown, unknown, unknown> = Object.freeze({
  form: 'fn',
  duration: 0,
  writes: [],
  at: () => ({}),
});

/** What an owner keeps of the voices it holds. */
export class Holding<V> {
  /** Its children still in the mix, in cue order. */
  children: V[] = [];
  /** How many it has held, a layered cue's boundary aside, and how many of those finished their passes. */
  kids = 0;
  played = 0;
  /** The owner has stayed while a quiet child was due to return. */
  returning = false;
  /** The furthest landed end reading among children leaving together this frame. */
  lastExit: { seq: number; at: number; read: number } | undefined;
  /**
   * When the children that left coast, as pairs of the frame one left in and the latest coast so
   * far, mix time: a pair only where the latest grew, so a seek back cuts it to a prefix.
   */
  coasts: number[] = [];
  /** The frame the first child to leave before its passes ended left in; Infinity for none. */
  cutSeq = Number.POSITIVE_INFINITY;
  cutEarly = true;

  /** The latest coast of a child that left; -Infinity for none. */
  get coast(): number {
    const n = this.coasts.length;
    return n === 0 ? Number.NEGATIVE_INFINITY : (this.coasts[n - 1] as number);
  }

  /** A child left in frame `seq`, coasting at `coast`, or before its passes ended for undefined. */
  left(coast: number | undefined, seq: number, early: boolean): void {
    if (coast === undefined) {
      if (seq < this.cutSeq || (seq === this.cutSeq && early)) {
        this.cutSeq = seq;
        this.cutEarly = early;
      }
    } else if (coast > this.coast) this.coasts.push(seq, coast);
  }

  /**
   * Lets go of the pairs before the newest one from frame `floor` or earlier: no seek or read back
   * goes behind `floor`, so none of them can be the latest again.
   */
  trim(floor: number): void {
    const c = this.coasts;
    let i = c.length - 2;
    while (i >= 0 && (c[i] as number) > floor) i -= 2;
    if (i > 0) c.splice(0, i);
  }

  /** Forgets the children that left after frame `seq`, for a seek or read back to it. */
  back(seq: number, strict = false): void {
    if (this.lastExit !== undefined && this.lastExit.seq >= seq) this.lastExit = undefined;
    const c = this.coasts;
    while (c.length > 0 && (c[c.length - 2] as number) > seq) c.length -= 2;
    if (this.cutSeq > seq || (strict && this.cutSeq === seq && !this.cutEarly)) {
      this.cutSeq = Number.POSITIVE_INFINITY;
      this.cutEarly = true;
    }
  }
}

/** How many ms a voice's clock runs in a mix ms at mix time `now`, through its owners' clocks. */
export function clockSpeed<I, O>(voice: Voice<I, O>, now: number): number {
  const owner = voice.owner;
  if (owner === null) return voice.rateAt(now);
  const r = owner.remap;
  const ownSpeed = clockSpeed(owner, now);
  const speed =
    r === null ? ownSpeed : childSpeed(r, owner.elapsedAt(now), ownSpeed < 0) * ownSpeed;
  const t = ownerReading(owner, now);
  return holdsAt(voice, t, speed) ? 0 : voice.rateAt(t) * speed;
}

/** Whether a voice's arc holds its pose where its owner's clock reads `t`, running `way`: running back from there it plays. */
function holdsAt<I, O>(voice: Voice<I, O>, t: number, way: number): boolean {
  return t > voice.stopsAt || (t === voice.stopsAt && way >= 0);
}

/** What a voice an owner holds reads at mix time `now`: -Infinity before the owner starts. */
export function ownedElapsed<I, O>(voice: Voice<I, O>, owner: Voice<I, O>, now: number): number {
  const t = heldAt(voice, ownerReading(owner, now));
  return t === Number.NEGATIVE_INFINITY ? t : elapsedWith(voice, t);
}

/** Whether an odd number of the owners above a voice run back, which turns its clock around. */
export function turnedBack<I, O>(voice: Voice<I, O>): boolean {
  let back = false;
  for (let o = voice.owner; o !== null; o = o.owner) if (o.backs) back = !back;
  return back;
}

/** Takes a child into its owner. */
export function adopt<I, O>(owner: Voice<I, O>, child: Voice<I, O>): void {
  const h = owner.holding as Holding<Voice<I, O>>;
  h.children.push(child);
  if (!child.cueBoundary) h.kids++;
}

/**
 * A child left at mix time `now`: its owner, where that was its last child still playing and it
 * should leave too.
 */
export function orphan<I, O>(child: Voice<I, O>, now: number): Voice<I, O> | null {
  const owner = child.owner as Voice<I, O>;
  const h = owner.holding as Holding<Voice<I, O>>;
  const i = h.children.indexOf(child);
  if (i >= 0) h.children.splice(i, 1);
  return !keeps(owner, now) && owner.state !== 'done' ? owner : null;
}

/**
 * Whether an owner holds a child at mix time `now` that is not kept quiet past its passes, nor
 * waits for a start its owner's clock, running back from at or before it, never turns to reach.
 */
export function plays<I, O>(owner: Voice<I, O>, now: number, except?: Voice<I, O>): boolean {
  // Where its owner's clock runs back from; Infinity for one that does not run back.
  let back = Number.NaN;
  for (const child of (owner.holding as Holding<Voice<I, O>>).children) {
    if (child === except) continue;
    if (child.state === 'pending') {
      if (Number.isNaN(back))
        back =
          owner.state !== 'pending' && heading(owner, now) < 0
            ? ownerReading(owner, now)
            : Infinity;
      // Ahead of a clock running on, however long it waits: one on an anchor with no answer yet has
      // no start to compare.
      if (back === Infinity || !(back <= child.start)) return true;
      if (child.placing && child.start === Infinity) {
        if (owner.elapsedAt(now) > 0 || returnsToOpening(owner, now)) return true;
        continue;
      }
      // Held at its start by the owner's remap, it can start there: the clock it sees stands still.
      if (startsOn(owner, child.start, back, now) || comesTo(owner, child.start, now)) return true;
    } else if (!child.quietAt(now)) return true;
  }
  return false;
}

/**
 * Whether an owner stays at mix time `now`: it holds a child that plays, or one kept quiet past
 * its passes whose clock runs back toward its end, which comes back as it reaches it, the mirror
 * of a child waiting ahead of a clock running forward.
 */
export function keeps<I, O>(owner: Voice<I, O>, now: number, except?: Voice<I, O>): boolean {
  return plays(owner, now, except) || behind(owner, now);
}

/** Whether an owner holds a quiet child that will return, at any depth. */
function behind<I, O>(owner: Voice<I, O>, now: number): boolean {
  const holding = owner.holding as Holding<Voice<I, O>>;
  for (const child of holding.children) {
    if (child.state !== 'live' || child.out?.stays !== true) continue;
    if (child.holding !== null) {
      if (!behind(child, now)) continue;
    } else {
      if (child.skipped) continue;
      if (!(child.returnFrom <= now && now <= child.returnsAt)) {
        child.returnFrom = now;
        child.returnsAt = passReturn(child, now);
      }
      if (child.returnsAt === Infinity) continue;
    }
    holding.returning = true;
    return true;
  }
  return false;
}

/** Whether a backward clock is scheduled to open again for an anchored start without a time. */
function returnsToOpening<I, O>(owner: Voice<I, O>, now: number): boolean {
  return nextForward(owner, 0, now) < Infinity;
}

/**
 * The mix time a child still to start leaves at, where its owner runs back to its own opening
 * by `now`. NaN where it still waits, as it
 * does while a ramp has yet to turn that clock toward its start.
 */
export function leftUnstarted<I, O>(child: Voice<I, O>, t: number, now: number): number {
  const owner = child.owner;
  if (
    owner === null ||
    owner.state === 'pending' ||
    child.state !== 'pending' ||
    owner.elapsedAt(now) > 0 ||
    heading(owner, now) >= 0 ||
    startsOn(owner, child.start, t, now) ||
    (child.placing && child.start === Infinity
      ? returnsToOpening(owner, now)
      : comesTo(owner, child.start, now))
  )
    return Number.NaN;
  const at = lastRunBack(owner, 0, child.cuedAt, now);
  return Math.max(child.cuedAt, Number.isNaN(at) ? now : at);
}

/**
 * A child finished its passes: a plain owner has played once every child it held so far has. A
 * span settles where its fit ends instead, since its budget can still take a late child.
 */
export function childPlayed<I, O>(
  owner: Voice<I, O>,
  at: number,
  seq: number,
  effects: SeekEffects | null,
): void {
  const h = owner.holding as Holding<Voice<I, O>>;
  // A span settles played as it closes, and an arc at its own end, not as their children do.
  if (++h.played === h.kids && owner.fitting === null && owner.arc === null)
    owner.play(true, at, seq, effects);
}

/** Every voice an owner holds, its children's children included. */
export function descendants<I, O>(owner: Voice<I, O>, visit: (v: Voice<I, O>) => void): void {
  for (const child of (owner.holding as Holding<Voice<I, O>>).children) {
    visit(child);
    if (child.holding !== null) descendants(child, visit);
  }
}

/** Whether any owner above a voice reads a signal for its weight, which lanes cannot fill. */
export function signalled<I, O>(voice: Voice<I, O>): boolean {
  for (let o = voice.owner; o !== null; o = o.owner)
    if (typeof o.spec.weight === 'function') return true;
  return false;
}

/** Whether any owner above a voice weighs it by input from outside the clock. */
export function heldByInput<I, O>(voice: Voice<I, O>): boolean {
  for (let o = voice.owner; o !== null; o = o.owner) {
    const w = o.spec.weight;
    if (typeof w === 'function' && w.input) return true;
  }
  return false;
}

/**
 * What one owner multiplies into its children's weight for a subject at mix time `now`: its weight,
 * times its signal's read by `base` where it has one, times its own fade, held to 0..1. Its fade in counts from when it
 * started, or from when it first showed where it freezes before.
 */
export function ownWeight<I, O>(
  owner: Voice<I, O>,
  now: number,
  reduced: boolean,
  base: (owner: Voice<I, O>) => number,
): number {
  const b = typeof owner.spec.weight === 'function' ? base(owner) * owner.weight : owner.weight;
  const start = startedAt(owner, now);
  return clampWeight(b * voiceEnvelope(owner, reduced, now, shownFrom(owner, start, start)));
}

/** What every owner above a voice multiplies into its weight. */
export function ownersWeight<I, O>(
  voice: Voice<I, O>,
  now: number,
  reduced: boolean,
  base: (owner: Voice<I, O>) => number,
  used?: (owner: Voice<I, O>, weight: number) => void,
): number {
  let w = 1;
  let child = voice;
  for (let o = voice.owner; o !== null; child = o, o = o.owner) {
    const weight = ownWeight(o, now, reduced, base);
    used?.(o, weight);
    w *= weight;
    if (o.arc !== null) w *= arcShare(o, child, now, reduced);
  }
  return w;
}

/**
 * Points a projection's copies at each other's owners, each owner holding only copies; for a read
 * back to frame `seq`, as its children that had left by then left it.
 */
export function rewire<I, O>(copies: readonly Voice<I, O>[], cut?: Cut): void {
  if (!copies.some((voice) => voice.owner !== null || voice.holding !== null)) return;
  const byId = new Map<number, Voice<I, O>>();
  for (const v of copies) {
    byId.set(v.id, v);
    if (v.holding !== null) {
      const h = new Holding<Voice<I, O>>();
      h.kids = v.holding.kids;
      h.played = v.holding.played;
      h.returning = v.holding.returning;
      h.lastExit = v.holding.lastExit;
      h.coasts = v.holding.coasts.slice();
      h.cutSeq = v.holding.cutSeq;
      h.cutEarly = v.holding.cutEarly;
      if (cut !== undefined) h.back(cut.seq, cut.strict);
      v.holding = h;
    }
  }
  for (const v of copies) {
    const o = v.owner === null ? undefined : byId.get(v.owner.id);
    if (o === undefined) continue;
    v.owner = o;
    (o.holding as Holding<Voice<I, O>>).children.push(v);
  }
}

/**
 * Whether a pending voice starts with its owner's clock at `t`: at its very start only on a clock
 * not running back, where it would leave as it starts, as one passed between frames never starts.
 */
export function starts<I, O>(voice: Voice<I, O>, t: number, now: number): boolean {
  return (
    hasStarted(voice, t, now) &&
    ownerBegun(voice.owner, now) &&
    startsOn(voice.owner, voice.start, t, now)
  );
}

/**
 * Whether an owner, and each above it, has begun or begins at mix time `now`. One waiting at its very start
 * under a clock running back still reads a time for that frame, which starts nothing it holds.
 */
export function ownerBegun<I, O>(owner: Voice<I, O> | null, now: number): boolean {
  if (owner === null || owner.state !== 'pending') return true;
  return starts(owner, owner.owner === null ? now : ownerReading(owner.owner, now), now);
}

export function startsOn<I, O>(
  owner: Voice<I, O> | null,
  start: number,
  t: number,
  now: number,
): boolean {
  return t > start || (t === start && (owner === null || heading(owner, now, true) >= 0));
}

/**
 * Which way a voice's clock is running at mix time `now`, through every owner above it: above 0
 * forward, below 0 back, 0 standing still. With `children`, read its remapped clock for its children.
 * For a completion edge, a paused clock keeps its previous direction. The mix's own clock, null, runs forward.
 */
export function heading<I, O>(
  voice: Voice<I, O> | null,
  now: number,
  children = false,
  pausedWay = false,
): number {
  if (voice === null) return 1;
  const owner = voice.owner;
  const above = heading(owner, now, true, pausedWay);
  if (above === 0) return 0;
  const t = owner === null ? now : ownerReading(owner, now);
  if (holdsAt(voice, t, above)) return 0;
  const way = above * (Math.sign(voice.rateAt(t)) || (pausedWay ? (voice.backs ? -1 : 1) : 0));
  const stands =
    children && voice.remap !== null && childStands(voice.remap, elapsedWith(voice, t), way < 0);
  return stands ? 0 : way;
}
