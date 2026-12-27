import type { Change } from '../../../values/motion/laws/stretch.js';
import type { Motions } from '../../../values/motion/motions.js';
import { release } from '../../marks/arcs.js';
import { scoreTouched } from '../../marks/scored.js';
import type { Mixer } from '../../mix/mixer.js';
import { schedule } from '../../voice/due.js';
import { reorigin } from '../../voice/records/held.js';
import { cuedById } from '../../voice/stagger/strays.js';
import type { Voice } from '../../voice/voice.js';
import { localAt } from '../origin.js';
import { descendants } from '../owner.js';
import { forgetStart } from '../started.js';
import { restate, wokeStints } from '../stints.js';

/** When the sync that ended a sleep read, for the calls the tape kept during it. */
export interface Woke {
  at: number;
  /** The mix time it slept at. */
  readonly from: number;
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
  if (!Number.isNaN(mix.wokeTo)) wakeVoice(mix, voice, mix.wokeTo);
  else if (dozing(mix)) {
    voice.dozed = true;
    mix.waking = true;
  }
}

/** Whether a change made now is to be stamped `waking`. */
export function dozes<I, O>(mix: Mixer<I, O>): boolean {
  return dozing(mix) || !Number.isNaN(mix.wokeTo);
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

/** Counts what a voice was changed by in a sleep from mix time `now`. */
export function wakeVoice<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): void {
  voice.dozed = false;
  // A projection's copy holds the live voice's ramps.
  const moved = <R extends { at: number; waking?: boolean }>(r: R): R => {
    const to = mix.projecting ? { ...r } : r;
    to.at = now;
    to.waking = false;
    return to;
  };
  if (voice.out?.waking) voice.out = moved(voice.out);
  if (voice.back?.waking) voice.back = moved(voice.back);
  if (voice.parts !== null)
    for (const [subject, r] of voice.parts) if (r.waking) voice.parts.set(subject, moved(r));
  const was = voice.dozedAt;
  if (!Number.isNaN(was)) {
    voice.dozedAt = Number.NaN;
    if (voice.anchorNow === was) {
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
  d: Dozed<I>,
  voice: Voice<I, O>,
  now: number,
): number | undefined {
  const shift = voice.elapsedAt(now) - d.elapsed;
  if (d.change.at !== undefined) return d.change.at + shift;
  const first = d.change.firstUnclamped;
  if (first !== undefined) return Math.max(0, first + shift);
  return d.change.firstAt === undefined ? undefined : d.change.firstAt + shift;
}

/** Counts the motion changes made in a sleep from the mix's time now, and tells the tape's calls. */
export function wakeMotions<I, O>(mix: Mixer<I, O>): void {
  const woke = mix.woke;
  if (woke !== null) {
    // A seek back can end the sleep before what was changed in it, which then counts from where it was.
    woke.at = Math.max(woke.from, mix.sampled);
    mix.woke = null;
  }
  const list = mix.dozed;
  if (list === null) return;
  mix.dozed = null;
  const { seq } = mix.transport;
  for (const d of list) {
    const c = d.change;
    // A seek goes over what was played, so the wake is where it was; a sync is a wake of its own.
    const again = mix.syncing ? undefined : c.slept;
    if (again !== undefined && mix.sampled < again.woke) {
      mix.dozed ??= [];
      mix.dozed.push(d);
      mix.waking = true;
      continue;
    }
    const v = cuedById(mix, d.id);
    const at = again?.lands ?? (v === undefined ? undefined : motionWakeAt(d, v, mix.sampled));
    const { taped } = c;
    c.wokeSeq = seq;
    if (again === undefined) {
      if (at !== undefined)
        c.slept = { id: d.id, elapsed: d.elapsed, at: c.at, woke: mix.sampled, lands: at };
      // The tape's copy keeps the numbers of the frames it was made in.
      if (taped !== undefined) {
        taped.wokeSeq = (taped.seq ?? seq) + (seq - (c.seq ?? seq));
        if (c.slept !== undefined) taped.slept = c.slept;
      }
    }
    if (at === undefined) c.dozing = false;
    else d.motion.retime(d.subject, c, at);
  }
}
