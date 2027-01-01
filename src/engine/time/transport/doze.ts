import { childTimeFor } from '../../../values/motion/easing/remap.js';
import {
  type Change,
  type MotionSleep,
  type Slept,
  stampEvent,
} from '../../../values/motion/laws/stretch.js';
import type { Motions } from '../../../values/motion/motions.js';
import { replayWake } from '../../history/seek/cut.js';
import { reachedWake, WakeHistory } from '../../history/tape/wakes.js';
import { release } from '../../marks/arcs.js';
import { rememberFade } from '../../marks/readings.js';
import { scoreTouched } from '../../marks/scored.js';
import type { Mixer } from '../../mix/mixer.js';
import { schedule } from '../../voice/due.js';
import { reorigin } from '../../voice/records/held.js';
import { cuedById } from '../../voice/stagger/strays.js';
import type { Voice } from '../../voice/voice.js';
import { elapsedWith } from '../clock.js';
import { clockAt, heldAt, localAt, ownerReadingAt } from '../origin.js';
import { descendants } from '../owner.js';
import { forgetStart } from '../started.js';
import { type Before, orderOf, restate, wokeStints } from '../stints.js';
import type { Transport } from './transport.js';

/** When the sync that ended a sleep read, for the calls the tape kept during it. */
export interface Woke {
  at: number;
  /** The mix time it slept at. */
  readonly from: number;
  /** The frame it slept in, which rate 0 can leave at the mix time it woke at. */
  readonly seq: number;
  history?: WakeHistory<number>;
}

/**
 * What a fade begun in a sleep keeps, on the ramp the saved controls hold as well as the voice. A seek
 * back to before the wake finds it waiting again. While the calls recorded from there play on, it wakes
 * when it did, at the `at` its wake gave it; once a new call replaces them, at the next sync.
 */
export interface Waking {
  at: number;
  waking?: boolean;
  /** The sleep it was begun in, once that has ended; the calls the tape kept in it hold the same one. */
  woke?: Woke;
}

/** The ramps of a voice waiting for a wake. */
function waitingOf<I, O>(voice: Voice<I, O>): Waking[] {
  const all: (Waking | null)[] = [voice.out, voice.back, ...(voice.parts?.values() ?? [])];
  return all.filter((r): r is Waking => r?.waking === true);
}

export function sleepOf<I, O>(mix: Mixer<I, O>): Woke {
  mix.woke ??= { at: Number.NaN, from: mix.sampled, seq: mix.transport.seq };
  return mix.woke;
}

export function wakeAt<I, O>(mix: Mixer<I, O>, woke: Woke): number {
  if (woke.history === undefined) return woke.at;
  return woke.history.on(mix.transport)?.value ?? Number.NaN;
}

export function noteWake<I, O>(mix: Mixer<I, O>, woke: Woke, at: number): void {
  if (mix.tape === undefined) woke.at = at;
  else {
    woke.history ??= new WakeHistory();
    woke.history.keep(mix.transport, at);
  }
}

/** A motion change made while the mix slept, counted from the next sync. */
export interface Dozed<I> {
  id: number;
  motion: Motions<I>;
  subject: I;
  change: Change;
  /** The voice's elapsed when it was made. */
  elapsed: number;
}

/** Read the waking time on the owner's clocks in effect when the sleeping write was made. */
function ownerOnWake<I, O>(owner: Voice<I, O>, wrote: number, before: Before, now: number): number {
  const above = owner.owner;
  const then = above === null ? wrote : ownerReadingAt(above, wrote, before);
  const at = above === null ? now : ownerOnWake(above, wrote, before, now);
  return childTimeFor(owner, elapsedWith(clockAt(owner, then, wrote, before), at));
}

/** Whether a change made now counts from the next sync: a host's, with the mix read as inert. */
export function dozing<I, O>(mix: Mixer<I, O>): boolean {
  return mix.asleep && !mix.moving && !mix.syncing && !mix.projecting && !mix.replaying;
}

/**
 * After a change to a voice that counts from mix time now, having marked what it stamped `waking`:
 * made while the mix sleeps, it counts from the next sync; played again by the tape, from the sync
 * it counted from then.
 */
export function doze<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const recorded = replayWake(mix);
  if (recorded !== undefined) {
    for (const r of waitingOf(voice)) r.woke ??= recorded;
    const at = wakeAt(mix, recorded);
    if (!Number.isNaN(at)) {
      wakeVoice(mix, voice, at, mix.sampled);
      return;
    }
  }
  if (recorded !== undefined || dozing(mix)) {
    voice.dozed = true;
    mix.waking = true;
  }
}

/** Whether a change made now is to be stamped `waking`. */
export function dozes<I, O>(mix: Mixer<I, O>): boolean {
  return dozing(mix) || replayWake(mix) !== undefined;
}

/** Whether a voice holds a change made in a sleep, which `wakeVoice` is still to count. */
export function changedAsleep<I, O>(voice: Voice<I, O>): boolean {
  if (!Number.isNaN(voice.dozedAt) || voice.releaseOnWake !== undefined) return true;
  if (voice.out?.waking === true || voice.back?.waking === true) return true;
  if (voice.parts !== null) for (const r of voice.parts.values()) if (r.waking) return true;
  return false;
}

/**
 * Moves a rebuild a voice's change in a sleep made at mix time `from`, of it and what it holds, to
 * `to`. One made then before the sleep's first change stays.
 */
export function redated<I, O>(voice: Voice<I, O>, from: number, to: number): void {
  const rebuilt = voice.rebuilds > voice.dozedRebuilds;
  const move = (v: Voice<I, O>): void => {
    if (rebuilt && v.rebuiltAt === from) v.rebuiltAt = to;
    // It may have started at the seek that rebuilt it.
    forgetStart(v);
  };
  move(voice);
  if (voice.holding !== null) descendants(voice, move);
}

/**
 * Counts what a voice was changed by in a sleep from mix time `now`, with the mix standing at `stands`.
 * A fade a seek back put before its recorded wake waits on until the mix is there.
 */
export function wakeVoice<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  now: number,
  stands = now,
): void {
  voice.dozed = false;
  let woken = false;
  // The ramp that waited is left as it was, since the controls saved before the wake hold it.
  const moved = <R extends Waking>(r: R): R => {
    const wake = r.woke;
    const entry = wake?.history?.on(mix.transport);
    const recorded = entry?.value ?? wake?.at ?? Number.NaN;
    const { seq } = mix.transport;
    if (
      entry !== undefined
        ? !reachedWake(mix.transport, entry.place.t, entry.place.u)
        : !Number.isNaN(recorded) &&
          (stands < recorded || (stands === recorded && wake !== undefined && seq <= wake.seq))
    ) {
      voice.dozed = true;
      mix.waking = true;
      // It runs from the wake this path has, so a frame on the way there does not find it over.
      if (r.at === recorded) return r;
      if (mix.projecting) return { ...r, at: recorded };
      r.at = recorded;
      return r;
    }
    woken = true;
    const at = Number.isNaN(recorded) ? now : recorded;
    if (!mix.projecting && Number.isNaN(recorded)) {
      if (r.woke === undefined) r.at = at;
      r.woke ??= mix.woke ?? { at, from: at, seq: seq - 1 };
      noteWake(mix, r.woke, at);
    }
    const to = { ...r, at, waking: false };
    delete to.woke;
    return to;
  };
  if (voice.out?.waking) {
    voice.out = moved(voice.out);
    if (!voice.out.waking) rememberFade(mix, voice, voice.out, true);
  }
  if (voice.back?.waking) voice.back = moved(voice.back);
  if (voice.parts !== null)
    for (const [subject, r] of voice.parts)
      if (r.waking) {
        const to = moved(r);
        if (to === r) continue;
        if (!mix.projecting) to.asked = { ramp: r, seq: mix.transport.seq };
        voice.parts.set(subject, to);
      }
  // Only fades, all still waiting.
  if (voice.dozed && !woken && Number.isNaN(voice.dozedAt) && voice.releaseOnWake === undefined)
    return;
  const was = voice.dozedAt;
  if (!Number.isNaN(was)) {
    voice.dozedAt = Number.NaN;
    const anchored = voice.anchorNow === was;
    const lastStint = voice.stints?.at(-1);
    if (
      !anchored &&
      voice.owner !== null &&
      lastStint !== undefined &&
      lastStint.n >= voice.dozedStints
    ) {
      // A seek can restore an older clock while the sleep's write is still waiting to be dated.
      const at = heldAt(voice, ownerOnWake(voice.owner, lastStint.since, orderOf(lastStint), now));
      const asleep = wokeStints(voice, was, at, now);
      redated(voice, asleep, now);
      if (voice.log !== null && !mix.projecting) voice.note(now, mix.transport.seq, true);
      reorigin(mix, voice, mix.sampled);
      mix.markIx.clockMoved(mix, voice);
    }
    if (anchored) {
      const at = localAt(voice, now);
      voice.anchorNow = at;
      if (voice.clockSince === was) voice.clockSince = at;
      const log = voice.log;
      const seq = mix.transport.seq;
      const asleep = wokeStints(voice, was, at, now);
      redated(voice, asleep, now);
      const { dozedRebuilds } = voice;
      if (log !== null && !mix.projecting) {
        if (seq > voice.dozedSeq) voice.note(now, seq, true);
        // Tape replay may know the wake time while still playing the original frame.
        else
          for (let i = log.length - 1; i >= 0; i--) {
            const e = log[i];
            if (e === undefined || e.anchorNow !== was) break;
            if (e.seq >= voice.dozedSeq) {
              e.anchorNow = at;
              if (e.clockSince === was) e.clockSince = at;
              if (e.rebuilds > dozedRebuilds && e.rebuiltAt === asleep) e.rebuiltAt = now;
              e.dozedAt = undefined;
              restate(voice, e);
            }
          }
      }
      reorigin(mix, voice, mix.sampled);
      // What an owner holds reads its clock, whether it plays on or has left.
      if (voice.holding !== null)
        descendants(voice, (v) => {
          if (voice.rebuilds > dozedRebuilds && v.rebuiltAt === now && !mix.projecting) {
            if (seq > voice.dozedSeq) v.note(now, seq, true);
            else
              for (const e of v.log ?? [])
                if (e.seq >= voice.dozedSeq && e.rebuiltAt === asleep) e.rebuiltAt = now;
          }
          reorigin(mix, v, mix.sampled);
        });
      mix.markIx.clockMoved(mix, voice);
    }
  }
  const last = voice.log?.at(-1);
  if (
    last !== undefined &&
    !mix.projecting &&
    (last.out !== voice.out || last.back !== voice.back)
  ) {
    const { seq } = mix.transport;
    voice.note(now, seq, last.seq === seq ? last.sync : true);
  }
  if (voice.releaseOnWake !== undefined) {
    voice.releaseOnWake = undefined;
    release(mix, voice, now);
  }
  if (!mix.projecting) {
    scoreTouched(mix, voice);
    schedule(mix, voice);
  }
  mix.stir();
  mix.lanes?.refill();
}

/** The subject time a sleeping change takes when the voice wakes. */
export function motionWakeAt<I, O>(
  d: Pick<Dozed<I>, 'change' | 'elapsed'>,
  voice: Voice<I, O>,
  now: number,
): number | undefined {
  const shift = voice.elapsedAt(now) - d.elapsed;
  if (d.change.at !== undefined) return d.change.at + shift;
  const first = d.change.firstUnclamped;
  if (first !== undefined) return Math.max(0, first + shift);
  return d.change.firstAt === undefined ? undefined : d.change.firstAt + shift;
}

const motionWakes = new WeakMap<MotionSleep, WakeHistory<Slept>>();

/** Whether a sleeping motion has reached its wake, including changes from older archives. */
export function reachedMotionWake(clock: Transport, wake: Slept, at: number): boolean {
  return reachedWake(
    clock,
    wake.wakeTime ?? wake.woke,
    wake.wakeHost ?? Number.NEGATIVE_INFINITY,
    at,
  );
}

/** Where this tape path woke a motion change, including one loaded from an older archive. */
export function motionWake<I, O>(mix: Mixer<I, O>, change: Change): Slept | undefined {
  const wakes = change.sleep === undefined ? undefined : motionWakes.get(change.sleep);
  return wakes === undefined ? change.slept : wakes.on(mix.transport)?.value;
}

type ProjectedWakes<I, O> = ((mix: Mixer<I, O>, at: number) => void)[];
const projectedWakes = new WeakMap<object, unknown>();

/** Makes an unrecorded wake on the first frame the projection moves this mix through. */
export function awaitProjectedWake<I, O>(
  mix: Mixer<I, O>,
  land: (mix: Mixer<I, O>, at: number) => void,
): void {
  const waiting = projectedWakes.get(mix) as ProjectedWakes<I, O> | undefined;
  if (waiting === undefined) projectedWakes.set(mix, [land]);
  else waiting.push(land);
  mix.waking = true;
}

export function carryProjectedWakes<I, O>(from: Mixer<I, O>, to: Mixer<I, O>): void {
  const waiting = projectedWakes.get(from);
  if (waiting !== undefined) {
    projectedWakes.set(to, waiting);
    projectedWakes.delete(from);
  }
}

export function wakeProjectedMotions<I, O>(mix: Mixer<I, O>, at: number): void {
  const waiting = projectedWakes.get(mix) as ProjectedWakes<I, O> | undefined;
  if (waiting === undefined) return;
  projectedWakes.delete(mix);
  for (const land of waiting) land(mix, at);
}

/** Counts the motion changes made in a sleep from the mix's time now, and tells the tape's calls. */
export function wakeMotions<I, O>(mix: Mixer<I, O>): void {
  const woke = mix.woke;
  if (woke !== null) {
    // A seek back can end the sleep before what was changed in it, which then counts from where it was.
    noteWake(mix, woke, Math.max(woke.from, mix.sampled));
    mix.woke = null;
  }
  const list = mix.dozed;
  if (list === null) return;
  mix.dozed = null;
  const { seq } = mix.transport;
  for (const d of list) {
    const c = d.change;
    // A seek goes over what was played, so the wake is where it was; a sync is a wake of its own.
    const again = mix.syncing ? undefined : motionWake(mix, c);
    if (again !== undefined && !reachedMotionWake(mix.transport, again, mix.now)) {
      mix.dozed ??= [];
      mix.dozed.push(d);
      mix.waking = true;
      continue;
    }
    const v = cuedById(mix, d.id);
    const at = again?.lands ?? (v === undefined ? undefined : motionWakeAt(d, v, mix.sampled));
    const { taped } = c;
    c.wokeSeq = seq;
    if (at !== undefined) {
      const sleep = c.sleep ?? { id: d.id, elapsed: d.elapsed, at: c.at };
      const slept = again ?? {
        ...sleep,
        woke: mix.sampled,
        lands: at,
        wakeTime: mix.now,
        wakeHost: mix.transport.u,
      };
      stampEvent(slept);
      c.slept = slept;
      if (again === undefined && mix.tape !== undefined) {
        let wakes = motionWakes.get(sleep);
        if (wakes === undefined) {
          wakes = new WakeHistory();
          motionWakes.set(sleep, wakes);
        }
        wakes.keep(mix.transport, slept);
      }
      // The tape's fallback is the first run's answer. The branch journal owns later answers.
      if (taped !== undefined && taped.slept === undefined) {
        taped.wokeSeq = (taped.seq ?? seq) + (seq - (c.seq ?? seq));
        taped.slept = slept;
      }
    }
    if (at === undefined) c.dozing = false;
    else d.motion.retime(d.subject, c, at);
  }
}
