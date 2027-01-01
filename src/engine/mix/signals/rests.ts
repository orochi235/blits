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
import { awaitsArc } from '../../marks/arcs.js';
import type { Subject } from '../../subject/subject.js';
import { envelopeClimbs } from '../../time/clock.js';
import { localAt } from '../../time/origin.js';
import { isUnread, metLeft, unearly, unmeet } from '../../voice/records/held.js';
import { frameOf, timeIn, unmet } from '../../voice/stagger/strays.js';
import type { Voice } from '../../voice/voice.js';
import { enter, leave, saveRead } from '../aside.js';
import type { Mixer } from '../mixer.js';
import { reading, readLive, roleCopy } from './reading.js';
import { collectReporters, followed, steadyAt } from './signals.js';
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
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.kept = kept;
    reading.mix = outer;
    // As in `probe`: `endRead` only with a wake to give.
    if (this.readDepth === 1 && this.unwoken) this.endRead();
    else this.readDepth--;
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

export function restful<I, O>(this: Mixer<I, O>, forecastGpu = true): boolean {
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
    return this.cued.every((v) => this.still(v, this.sampled, forecastGpu));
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
export function still<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  now: number,
  forecastGpu = true,
): boolean {
  if (voice.state === 'done') return true;
  if (voice.state !== 'frozen' && voice.state !== 'live') return false;
  // A fade booked for later begins only at a frame, which a sleeping ticker would never run.
  if (!steadyWeight(this, voice) || voice.parts !== null || Number.isFinite(voice.outAt))
    return false;
  const fadeIn = voice.fadeInMoving;
  if (!this.reducedNow && (fadeIn > 0 || voice.back !== null)) {
    const since = fadeIn > 0 ? this.sinceOf(voice, voice.latest) : now;
    const shown = fadeIn > 0 ? Math.max(since, this.shownOf(voice, since)) : since;
    if (envelopeClimbs(fadeIn, shown, now, voice.back, voice.stalls)) return false;
  }
  if (voice.holding !== null)
    return voice.arc === null ? !awaitsCoast(voice, now) : !awaitsArc(this, voice, now);
  if (voice.state === 'frozen') return !leavesEdge(voice, now);
  if (voice.motion === undefined) return false;
  const ways = clockWays(voice, now);
  return (
    ways === 0 ||
    (ways === FORWARD &&
      voice.elapsedAt(now) >= voice.latest &&
      landed(this, voice, now, true, forecastGpu))
  );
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

const FORWARD = 1;
const BACKWARD = 2;

function directions(rate: number, to: number): number {
  return (rate > 0 || to > 0 ? FORWARD : 0) | (rate < 0 || to < 0 ? BACKWARD : 0);
}

/** Whether the voice's chain of clocks can move it in the given direction. */
function runs<I, O>(voice: Voice<I, O>, now: number, dir: 1 | -1): boolean {
  return (clockWays(voice, now) & (dir === 1 ? FORWARD : BACKWARD)) !== 0;
}

/** All directions reachable along the chain of clocks as mix time advances. */
function clockWays<I, O>(voice: Voice<I, O>, now: number): number {
  const { owner, ramp } = voice;
  const parent = owner === null ? FORWARD : clockWays(owner, now);
  if (parent === 0) return 0;
  const rate = voice.rateAt(localAt(voice, now));
  // Each ramp's signs are possible independently. When turning ramps overlap, that can keep a
  // clock awake until one ends, including where their endpoint products would both be zero.
  const forward = parent & FORWARD ? directions(rate, ramp?.to ?? rate) : 0;
  if (!(parent & BACKWARD)) return forward;
  const back = directions(rate, ramp?.opening?.ramp?.from ?? ramp?.from ?? rate);
  return forward | ((back & FORWARD) << 1) | ((back & BACKWARD) >> 1);
}

/**
 * Whether every subject a motion voice reaches sits where it heads at the latest frame, with no
 * change waiting: false for a voice playing no motion patch, or not yet started or done.
 */
export function landed<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  now: number,
  permanent = false,
  forecastGpu = true,
): boolean {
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
        if (freshLanded(motion, subject, frameOf(mix, voice, subject), permanent)) continue;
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
      (subject) => motionTime(mix, voice, subject, forecastGpu),
      (subject) => mix.aims(voice, subject),
      permanent,
    ) && foldedLanded(mix, voice, motion, permanent, forecastGpu)
  );
}

/**
 * Whether every subject only the GPU has folded sits where it heads. The motion has not numbered
 * one, so `motionLanded` passes it over; it plays the stretch its first CPU read would start.
 */
function foldedLanded<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  motion: Motions<I>,
  permanent: boolean,
  forecastGpu: boolean,
): boolean {
  for (const subject of mix.folds?.() ?? []) {
    const t = foldedTime(mix, voice, motion, subject, forecastGpu);
    if (t !== undefined && !freshLanded(motion, subject, t, permanent)) return false;
  }
  return true;
}

/** Confirmed time if available, otherwise the time a registered GPU subject would fold at. */
function motionTime<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  forecastGpu = true,
): number {
  const t = frameOf(mix, voice, subject);
  if (!Number.isNaN(t) || !forecastGpu) return t;
  const delay = mix.foldDelay?.(voice, subject);
  return delay === undefined ? t : timeIn(mix, voice, delay);
}

function foldedTime<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  motion: Motions<I>,
  subject: I,
  forecastGpu = true,
): number | undefined {
  if (motion.known(subject) !== undefined) return undefined;
  const delay = mix.foldDelay?.(voice, subject);
  if (delay === undefined) return undefined;
  return forecastGpu ? timeIn(mix, voice, delay) : frameOf(mix, voice, subject);
}

/**
 * The fewest ms of voice time after the latest frame before `landed` can turn true: 0 where it is
 * true, may turn true at the next frame or cannot be told, Infinity where it never can.
 */
export function landsIn<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): number {
  const motion = voice.motion;
  if (motion === undefined || voice.state === 'done') return Number.POSITIVE_INFINITY;
  if (voice.state === 'pending' || Number.isNaN(now)) return 0;
  unearly(voice, now);
  let most = 0;
  // A subject met and not read since counts by the stretch its first read starts.
  const met = voice.met;
  if (met !== null)
    for (const subject of met) {
      const h = voice.subjects.get(subject);
      if (!h?.reaches || unmet(h)) continue;
      if (h.since > now) return 0;
      if (!isUnread(h)) {
        unmeet(mix, voice, subject, h);
        continue;
      }
      if (motion.known(subject) !== undefined) continue;
      const left = freshLandsIn(motion, subject, frameOf(mix, voice, subject));
      if (Number.isNaN(left)) return 0;
      most = Math.max(most, left);
    }
  for (const subject of mix.folds?.() ?? []) {
    const t = foldedTime(mix, voice, motion, subject);
    if (t === undefined) continue;
    const left = freshLandsIn(motion, subject, t);
    if (Number.isNaN(left)) return 0;
    most = Math.max(most, left);
  }
  const rest = motionLandsIn(
    motion,
    (subject) => motionTime(mix, voice, subject),
    (subject) => mix.aims(voice, subject),
  );
  return Number.isNaN(rest) ? 0 : Math.max(most, rest);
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
    if (v.state !== 'done' && typeof w === 'function') collectReporters(w, inputs);
  }
  if (inputs.size > 0) awaitInputs(ref, inputs);
}
