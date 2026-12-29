import type { Channel } from '../../../types.js';
import {
  freshLanded,
  freshLandsIn,
  motionLanded,
  motionLandsIn,
} from '../../../values/motion/landing.js';
import type { Motions } from '../../../values/motion/motions.js';
import { lanedRead, restsAt } from '../../fold/fold.js';
import { hasRestEquals } from '../../fold/vec/members.js';
import { Store } from '../../history/seek/store.js';
import type { Lanes } from '../../lanes/lanes.js';
import type { Subject } from '../../subject/subject.js';
import { localAt } from '../../time/origin.js';
import { isUnread, metLeft, unearly } from '../../voice/records/held.js';
import { frameOf, unmet } from '../../voice/stagger/strays.js';
import type { Voice } from '../../voice/voice.js';
import { enter, leave, saveRead } from '../aside.js';
import type { Mixer } from '../mixer.js';
import { reading, readLive, roleCopy } from './reading.js';
import { followed, reporters, steadyAt } from './signals.js';
import { awaitInputs } from './sleepers.js';

export function atRest<I, O>(this: Mixer<I, O>, subject: I): boolean {
  const copy = roleCopy(this);
  if (copy !== undefined) return copy.atRest(subject);
  // A probe this frame answers for the pose it gave the host, before the lanes' latest fill.
  // Asked before the read's context is set up, which a subject probed this frame never needs;
  // linking it changes nothing `restsKey` reads.
  const stamps = this.restStamps;
  if (stamps !== null && this.restsStamped === this.restsKey()) {
    const since = (stamps.get(subject) ?? Number.NaN) - 2 * this.restsStamped;
    if (since >= 0) return since === 1;
  }
  const outer = reading.mix;
  const kept = reading.kept;
  const sentVoice = this.sending.voice;
  const sentSubject = this.sending.subject;
  const resume = reading.copies !== null && !this.projecting ? readLive() : null;
  reading.mix = this;
  const aside = this.aside;
  const restore = saveRead(this);
  this.aside = restore !== undefined && enter(this, subject);
  this.readDepth++;
  try {
    return restsNow(this, subject);
  } finally {
    this.aside = aside;
    if (restore !== undefined) {
      leave(this);
      restore();
    }
    if (resume !== null) resume();
    // As in `probe`: `endRead` only with a wake to give.
    if (this.readDepth === 1 && this.unwoken) this.endRead();
    else this.readDepth--;
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.kept = kept;
    reading.mix = outer;
  }
}

function restsNow<I, O>(mix: Mixer<I, O>, subject: I): boolean {
  mix.restStamps ??= new Store<I, number>();
  const head = mix.linked(subject);
  const laned = mix.linkedLaned;
  const lanes = mix.lanes as Lanes<I, O>;
  // No voice off lanes reaching it and nothing to clamp: the pose a fold would make is the lanes' values.
  if (laned) {
    const slot = (head as Subject<unknown>).slot;
    if (mix.restsLaned(slot) && !lanes.owes(slot)) {
      lanedRead(mix, slot, null);
      return lanes.rests(slot);
    }
  }
  // Taken while it folds, so an `atRest` a patch asks mid-fold folds into a pose of its own.
  const scratch = mix.restScratch ?? mix.pose();
  mix.restScratch = undefined;
  try {
    const pose = mix.foldWith(subject, scratch, head, laned, true) as Record<string, unknown>;
    return mix.rests((mix.bounded.length === 0 ? pose : mix.clamp(pose)) as O);
  } finally {
    mix.restScratch = scratch;
  }
}

export function stampRest<I, O>(mix: Mixer<I, O>, subject: I, pose: O): void {
  if (mix.restStamps === null) return;
  stampRested(mix, subject, mix.rests(pose));
}

/** Keeps the resting status of a pose delivered from already-folded lane values. */
export function stampRested<I, O>(mix: Mixer<I, O>, subject: I, rested: boolean): void {
  const stamps = mix.restStamps;
  if (stamps === null) return;
  const key = mix.restsKey();
  stamps.set(subject, 2 * key + (rested ? 1 : 0));
  mix.restsStamped = key;
}

export function rests<I, O>(this: Mixer<I, O>, pose: O): boolean {
  for (let i = 0; i < this.names.length; i++) {
    const channel = this.channels[i] as Channel<unknown>;
    if (!restsAt(channel, (pose as Record<string, unknown>)[this.names[i] as string])) return false;
  }
  return true;
}

export function restful<I, O>(this: Mixer<I, O>): boolean {
  if (this.transport.replayNeedsFrames) return false;
  // A drive moves the clock while the pace under it stands still. None moves a dropped mix.
  if (!this.dropped && this.transport.driveMoves) return false;
  const unseen = this.unseen;
  if (unseen !== null && this.cued.some(unseen)) return false;
  // A read: whether a motion landed can run its parameters' callbacks.
  this.readDepth++;
  try {
    if (this.bookers?.some((booker) => booker.pending())) return false;
    // Standing still, a voice changes no pose but by its weight signal, or by an anchor or start
    // that host time may yet reach. A drive here stands: the pace is the one recorded beneath it.
    if (this.clock.heldStill || this.clock.drive !== null || this.pace?.stopped(this.u))
      return this.cued.every(
        (v) =>
          v.state === 'done' ||
          (v.state !== 'pending' && steadyWeight(this, v) && v.spec.anchor === undefined),
      );
    return this.cued.every((v) => this.still(v, this.sampled));
  } finally {
    this.endRead();
  }
}

/**
 * Whether a voice's weight changes only by a call the mix hears of: a number, or a signal whose
 * inputs report their changes, have reported none since the last sync, and whose followers have landed. Under `history` no follower counts:
 * a replay steps it through the time a sleeping loop skipped.
 */
export function steadyWeight<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): boolean {
  const w = voice.spec.weight;
  return (
    typeof w !== 'function' ||
    ((voice.followersRebuilt !== voice.rebuilds || voice.followersMoving === 0) &&
      (voice.blend?.of.followersMoving ?? 0) === 0 &&
      steadyAt(w, mix.frame, mix, mix.inputs) &&
      (mix.opts.history === undefined || !followed(w)))
  );
}

/** Whether a voice will change no pose from `now` on, short of a change made to it. */
export function still<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, now: number): boolean {
  if (voice.state === 'done') return true;
  if (voice.state !== 'frozen' && voice.state !== 'live') return false;
  // A fade booked for later begins only at a frame, which a sleeping ticker would never run.
  if (!steadyWeight(this, voice) || voice.parts !== null || Number.isFinite(voice.outAt))
    return false;
  const fadeIn = this.reducedNow ? 0 : (voice.fade.in ?? 0);
  if (fadeIn > 0) {
    const since = this.sinceOf(voice, voice.latest);
    if (now - Math.max(since, this.shownOf(voice, since)) < fadeIn) return false;
  }
  if (voice.holding !== null) return !awaitsCoast(voice, now);
  if (voice.state === 'frozen') return !leavesEdge(voice, now);
  if (voice.motion === undefined || !(voice.elapsedAt(now) >= voice.latest)) return false;
  return !runs(voice, now, -1) && landed(this, voice, now);
}

/**
 * Whether a span every child of which has played runs on to its own coast. It plays and leaves only at
 * a frame there, which a ticker sleeping since its last child came to rest would never run.
 */
function awaitsCoast<I, O>(voice: Voice<I, O>, now: number): boolean {
  const h = voice.holding;
  return (
    h !== null &&
    voice.fitting !== null &&
    voice.settled.played === undefined &&
    h.kids > 0 &&
    h.played === h.kids &&
    runs(voice, now, 1)
  );
}

/** Whether a voice frozen at its end runs back off it, or one frozen at its start runs on. */
function leavesEdge<I, O>(voice: Voice<I, O>, now: number): boolean {
  const atEnd = voice.freezesAfter && voice.elapsedAt(now) >= voice.span + voice.latest;
  return runs(voice, now, atEnd ? -1 : 1);
}

/** Whether a voice's clock runs the way `dir` signs at `now`, or a ramp on it or on an owner will turn it. */
function runs<I, O>(voice: Voice<I, O>, now: number, dir: 1 | -1): boolean {
  let way = 1;
  let then = 1;
  let turns = false;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const rate = v.rateAt(localAt(v, now));
    const to = v.ramp?.to ?? rate;
    // Nothing under a clock that stands still moves, whatever ramps wait on it.
    if (rate === 0 && to === 0) return false;
    turns ||= rate * to < 0;
    way *= rate;
    then *= to;
  }
  return turns || way * dir > 0 || then * dir > 0;
}

/**
 * Whether every subject a motion voice reaches sits where it heads at the latest frame, with no
 * change waiting: false for a voice playing no motion patch, or not yet started or done.
 */
export function landed<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): boolean {
  const motion = voice.motion;
  if (motion === undefined || Number.isNaN(now)) return false;
  if (voice.state === 'pending' || voice.state === 'done') return false;
  // A subject met inside its stagger and not read since has no run yet, and moves once it is. A
  // drop takes it out of `met`, and its record, listed in `early`, goes once its origin passes.
  // Past its origin, it counts as landed where the stretch its first read starts would be.
  unearly(voice, now);
  const met = voice.met;
  if (met !== null) {
    const history = mix.opts.history !== undefined;
    let waiting = false;
    for (const subject of met) {
      const h = voice.subjects.get(subject);
      // One a seek back put back from after the frame sought is not met yet.
      if (!h?.reaches || unmet(h)) continue;
      if (h.since > now) {
        waiting = true;
        break;
      }
      if (isUnread(h)) {
        // A subject the motion numbered plays its run, which `motionLanded` asks after.
        if (motion.known(subject) !== undefined) continue;
        if (freshLanded(motion, subject, frameOf(mix, voice, subject))) continue;
        waiting = true;
        break;
      }
      met.delete(subject);
      if (history) metLeft(mix, voice, subject, h);
    }
    if (met.size === 0) voice.met = null;
    if (waiting) return false;
  }
  return (
    motionLanded(
      motion,
      (subject) => frameOf(mix, voice, subject),
      (subject) => mix.aims(voice, subject),
    ) && foldedLanded(mix, voice, motion)
  );
}

/**
 * Whether every subject only the GPU has folded sits where it heads. The motion has not numbered
 * one, so `motionLanded` passes it over; it plays the stretch its first CPU read would start.
 */
function foldedLanded<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, motion: Motions<I>): boolean {
  for (const subject of mix.folds?.() ?? [])
    if (
      onlyFolded(mix, voice, motion, subject) &&
      !freshLanded(motion, subject, frameOf(mix, voice, subject))
    )
      return false;
  return true;
}

function onlyFolded<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  motion: Motions<I>,
  subject: I,
): boolean {
  return motion.known(subject) === undefined && mix.unheld?.(voice, subject) !== undefined;
}

/**
 * The fewest ms of voice time after the latest frame before `landed` can turn true: 0 where it is
 * true, may turn true at the next frame or cannot be told, Infinity where it never can.
 */
export function landsIn<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): number {
  const motion = voice.motion;
  if (motion === undefined || voice.state === 'done') return Number.POSITIVE_INFINITY;
  if (landed(mix, voice, now) || voice.state === 'pending') return 0;
  let most = 0;
  // A subject met and not read since counts by the stretch its first read starts.
  const met = voice.met;
  if (met !== null)
    for (const subject of met) {
      const h = voice.subjects.get(subject);
      if (!h?.reaches || unmet(h)) continue;
      if (h.since > now) return 0;
      if (!isUnread(h) || motion.known(subject) !== undefined) continue;
      const left = freshLandsIn(motion, subject, frameOf(mix, voice, subject));
      if (left === 0) return 0;
      most = Math.max(most, left);
    }
  for (const subject of mix.folds?.() ?? []) {
    if (!onlyFolded(mix, voice, motion, subject)) continue;
    const t = frameOf(mix, voice, subject);
    if (freshLanded(motion, subject, t)) continue;
    const left = freshLandsIn(motion, subject, t);
    if (left === 0) return 0;
    most = Math.max(most, left);
  }
  const rest = motionLandsIn(
    motion,
    (subject) => frameOf(mix, voice, subject),
    (subject) => mix.aims(voice, subject),
  );
  return rest === 0 && most === 0 ? 0 : Math.max(most, rest);
}

/** Whether the lanes' values alone say if the subject at `slot` rests: see `Lanes.alone`. */
export function restsLaned<I, O>(this: Mixer<I, O>, slot: number): boolean {
  return !laneRestNeedsPose(this) && (this.lanes as Lanes<I, O>).alone(slot);
}

/** Whether numeric lane values alone omit a channel's rest comparison or bound. */
export function laneRestNeedsPose<I, O>(mix: Mixer<I, O>): boolean {
  return mix.bounded.length > 0 || mix.channels.some(hasRestEquals);
}

export function restsKey<I, O>(this: Mixer<I, O>): number {
  if (
    this.frame !== this.restsFrame ||
    this.version !== this.restsVersion ||
    this.relinks !== this.restsRelinks ||
    this.stirs !== this.restsStirs
  ) {
    this.restsEpoch++;
    this.restsFrame = this.frame;
    this.restsVersion = this.version;
    this.restsRelinks = this.relinks;
    this.restsStirs = this.stirs;
  }
  return this.restsEpoch;
}

/** Has the mix behind `ref` wake at the next change reported by an input under a weight it plays. */
export function sleepOn<I, O>(mix: Mixer<I, O>, ref: WeakRef<Mixer<I, O>>): void {
  const inputs = new Set<object>();
  for (const v of mix.cued) {
    const w = v.spec.weight;
    if (v.state !== 'done' && typeof w === 'function') for (const s of reporters(w)) inputs.add(s);
  }
  if (inputs.size > 0) awaitInputs(ref, inputs);
}
