import { childTimeFor } from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';
import { type Clock, elapsedWith } from './clock.js';
import type { MarkClock } from './pick.js';
import { type Before, inForce } from './stints.js';

/** Read a selected mark on its owner clock, extending that clock for sibling starts. */
export function selectedReading<I, O>(
  owner: Voice<I, O>,
  at: number,
  now: number,
  clock: MarkClock,
  start: boolean,
): number {
  if (typeof clock === 'number') return clock;
  const ran = clock === 'mix' || clock === 'played';
  const local = ran && at < now ? ownerReadingAt(owner, at) : ownerReading(owner, at);
  return local === -Infinity && !ran && start ? ownerAnchor(owner, at) : local;
}

/**
 * Whether a voice has started, its owner's clock reading `t` at mix time `now`: that clock at its start,
 * and the mix time come that an anchor gave it where that clock stood still.
 */
export function hasStarted<I, O>(voice: Voice<I, O>, t: number, now: number): boolean {
  return t >= voice.start && now >= voice.startFloor;
}

/**
 * What an owner's clock reads at mix time `now`, through every owner above it: -Infinity before it
 * starts, where its children show nothing.
 */
export function ownerReading<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerReading(owner.owner, now);
  return hasStarted(owner, t, now)
    ? childTimeFor(owner, elapsedWith(owner, t))
    : Number.NEGATIVE_INFINITY;
}

/**
 * Where a voice stands on its owner's clock, that clock reading `t`: no further than where its arc has it hold
 * its pose. Every read of a voice's own time goes through here.
 */
export function heldAt(voice: { readonly stopsAt: number }, t: number): number {
  return t > voice.stopsAt ? voice.stopsAt : t;
}

/** The time a voice's clock runs on at mix time `now`: the mix's, or its owner's clock as `heldAt` has it. */
export function localAt<I, O>(voice: Voice<I, O>, now: number): number {
  return voice.owner === null ? now : heldAt(voice, ownerReading(voice.owner, now));
}

/** Reads an owner's clock for an anchor, whose mark may precede the owner's opening. */
export function ownerAnchor<I, O>(owner: Voice<I, O>, now: number): number {
  const t = owner.owner === null ? now : ownerAnchor(owner.owner, now);
  return childTimeFor(owner, elapsedWith(owner, t));
}

/**
 * The clock a voice ran on at its local time `t`, by mix time `by`, less the writes made then that
 * `before` leaves out.
 */
export function clockAt<I, O>(
  voice: Voice<I, O>,
  t: number,
  by = Number.POSITIVE_INFINITY,
  before: Before = false,
): Clock {
  if (voice.stints === null) return voice;
  const s = inForce(voice.stints, t, by, before);
  return s.n === voice.stint ? voice : s;
}

/** Reads the clock an owner ran at mix time `now`, through every owner above it. */
export function ownerReadingAt<I, O>(
  owner: Voice<I, O>,
  now: number,
  before: Before = false,
): number {
  const t = owner.owner === null ? now : ownerReadingAt(owner.owner, now, before);
  return hasStarted(owner, t, now)
    ? childTimeFor(owner, elapsedWith(clockAt(owner, t, now, before), t))
    : Number.NEGATIVE_INFINITY;
}

/** What the voice clock read at an earlier mix time, less the writes made then that `before` leaves out. */
export function elapsedAt<I, O>(voice: Voice<I, O>, now: number, before: Before = false): number {
  const t = voice.owner === null ? now : heldAt(voice, ownerReadingAt(voice.owner, now, before));
  return t === Number.NEGATIVE_INFINITY ? t : elapsedWith(clockAt(voice, t, now, before), t);
}
