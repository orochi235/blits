import { catchUpOf } from '../../fold/catch-up.js';
import { isObjectSubject, type Key } from '../../history/page-records.js';
import { pageOut } from '../../history/paging.js';
import { beforeRead, noteBegun } from '../../history/seek/cut.js';
import { scoreTouched } from '../../marks/scored.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Subject } from '../../subject/subject.js';
import { fixedStepOf } from '../../time/clock.js';
import { originOf } from '../../time/map.js';
import { metAtCue } from '../../time/span-staggers.js';
import { startedAt } from '../../time/started.js';

import { refile, schedule } from '../due.js';
import { delayOf, staggerMet } from '../stagger/delay.js';
import type { MetRead, Voice } from '../voice.js';
import { aimsAt, changed } from './chain.js';
import { Early } from './early.js';
import type { Share } from './everyone.js';
import { wholeRecord } from './record.js';
import { unreach, unreached } from './unreached.js';

/** The record a voice gives every subject it does not reach. */
export function unreachedOf<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  now: number,
): Subject<unknown> {
  const none = blankOf(this, voice, false, this.sinceOf(voice, 0));
  none.stepped = now;
  voice.unreached = none;
  return none;
}

/** A record of `subject` built afresh for `voice`, with its patch's state where the voice reaches it. */
export function freshOf<I, O>(voice: Voice<I, O>, subject: I, reaches: boolean): Subject<unknown> {
  const held = wholeRecord(
    voice,
    reaches,
    reaches && voice.patch.state ? (voice.patch.state(subject) as unknown) : (undefined as unknown),
  );
  held.rebuilt = voice.rebuilds;
  return held;
}

/** A record standing for many subjects at once, with no state, counting from `since`. */
export function blankOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  reaches: boolean,
  since: number,
): Subject<unknown> {
  const held = wholeRecord(voice, reaches, undefined);
  held.rebuilt = voice.rebuilds;
  startFrom(mix, voice, held, since);
  return held;
}

/** Sets where a record's clock counts from, and so where its fade in does. */
export function startFrom<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  since: number,
): void {
  held.since = since;
  held.shown = mix.shownOf(voice, since);
}

/**
 * Counts a record from where the voice's clock now first reads its delay: Infinity where its clock
 * will never read it, so the record waits for a clock that will.
 */
export function originate<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
): void {
  startFrom(mix, voice, held, mix.sinceOf(voice, held.delay));
}

/** What a read inside a host's callback has met the subject as, while the voice was asking it. */
function standing<I, O>(
  voice: Voice<I, O>,
  subject: I,
  slot: number,
): Subject<unknown> | undefined {
  if (unreached(voice, slot)) return voice.unreached as Subject<unknown>;
  return voice.subjects.get(subject) as Subject<unknown> | undefined;
}

/**
 * What this voice holds for this subject, made on first sight with `target` and `stagger` asked
 * once; `guess` is a record it may be, from the subject's chain as last linked.
 */
export function held<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  slot: number,
  guess: Subject<unknown> | null = null,
): Subject<unknown> {
  if (voice.sharing) {
    const all = (this.share as Share).everyoneOf(this, voice);
    if (all !== null) return all;
  }
  if (unreached(voice, slot)) return voice.unreached as Subject<unknown>;
  let held = (guess === null ? voice.subjects.get(subject) : voice.subjects.find(subject, guess)) as
    | Subject<unknown>
    | undefined;
  if (held !== undefined) return held;
  const now = this.sampled;
  const { spec } = voice;
  const keys = this.keys;
  // The host is asked all it is asked first, and nothing is written down until it has answered: one
  // that throws leaves the meeting still to make. A read inside it may meet the subject, and that
  // meeting stands, so each answer is followed by a look for it.
  const reaches = aimsAt(this, voice, subject, now);
  if (spec.target !== undefined) held = standing(voice, subject, slot);
  if (held !== undefined) return held;
  if (!reaches) {
    // Nothing is kept for a subject the voice does not reach, so one record stands for them all:
    // a voice per subject reached by `target` held one per subject it was asked about. Where lanes
    // number the subject, a bit by its number says so, where a map entry each grew with voices
    // times subjects.
    const none = voice.unreached ?? this.unreachedOf(voice, now);
    // A target answer stands through seek. A departure only refuses at cuts after it.
    if (this.opts.history !== undefined) {
      const key = keys?.key(subject);
      if (keys !== null) held = standing(voice, subject, slot);
      if (held !== undefined) return held;
      const left = voice.parted?.get(subject);
      const metSeq = left !== undefined && !(now < left.at) ? -1 : this.transport.seq;
      const rejected = { ...none, metSeq };
      voice.subjects.set(subject, rejected);
      this.cpuMeetings++;
      if (keys !== null) rememberKey(voice, subject, key);
      return rejected;
    }
    if (slot >= 0 && voice.named === null) unreach(voice, slot, true);
    else voice.subjects.set(subject, none);
    this.cpuMeetings++;
    return none;
  }
  const delay = delayOf(this, voice, subject);
  if (spec.stagger !== undefined) held = standing(voice, subject, slot);
  if (held !== undefined) return held;
  const made = freshOf(voice, subject, true);
  if (voice.patch.state !== undefined) held = standing(voice, subject, slot);
  if (held !== undefined) return held;
  const key = keys?.key(subject);
  if (keys !== null) held = standing(voice, subject, slot);
  if (held !== undefined) return held;
  held = made;
  staggerMet(this, voice, subject, delay);
  held.metSeq = this.transport.seq;
  const pager = this.transport.pager;
  if (pager !== null && !this.projecting) held.lifeOrder = ++pager.order;
  held.delay = delay;
  originate(this, voice, held);
  const fresh = meet(this, voice, held, now);
  const sample = this.gpuSample?.(voice, subject);
  if (sample !== undefined && sample.stepped <= now && !(sample.probed > now)) {
    held.stepped = sample.stepped;
    held.probed = sample.probed;
  }
  if (this.projecting) {
    held.from = held.stepped;
    held.unknown = (this.backward && voice.spec.from === 'current') || fresh;
  }
  voice.subjects.set(subject, held);
  this.cpuMeetings++;
  if (keys !== null) rememberKey(voice, subject, key);
  waits(this, voice, subject, held, now);
  voice.made++;
  // Transfer any earlier shared sighting to the real record.
  if (this.share?.hasSample(voice, slot)) this.share.inherit(voice, held, slot);
  voice.seen++;
  if (voice.cuedSeq === this.transport.seq && voice.owner?.fitting && !this.projecting)
    metAtCue(voice, delay);
  // A voice already fading out at its end keeps that end, so a seek back replays it unread.
  if (delay > voice.latest && !leaving(voice, now)) {
    voice.latest = delay;
    // A later end moves the marks an anchor on its score reads.
    scoreTouched(this, voice);
    // A later end can take a frozen voice live again.
    if (voice.state === 'frozen') schedule(this, voice);
  }
  if (delay < voice.soonest && !leaving(voice, now)) {
    voice.soonest = delay;
    scoreTouched(this, voice);
    // An earlier start moves where a voice running back ends.
    schedule(this, voice);
  }
  return held;
}

/** Whether the voice is fading out because its passes ran out by `now`, not by a handle's fade. */
function leaving<I, O>(voice: Voice<I, O>, now: number): boolean {
  if (voice.state !== 'fading' || voice.out?.stays === true) return false;
  return voice.endsAt(now) <= now;
}

/**
 * Notes, under history, that a subject left a motion voice's `met` in this frame, for a seek back
 * before it to put back; `held` is the record it was met with, where it had one. Only frames memory
 * still holds are kept; a store pages the rest.
 */
export function metLeft<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
): void {
  voice.metRead ??= [];
  const read = voice.metRead;
  const met = held?.metSeq ?? -1;
  read.push({ subject, seq: mix.transport.seq, met: Number.isFinite(met) ? met : -1 });
  // While the clock holds, frames leave from the middle and the oldest stays, so `trimMeetings`
  // never reaches these: a sweep at each doubling keeps them bounded by the frames a seek can land on.
  if (read.length >= (nextMetSweep.get(read) ?? 64)) sweepMeetings(mix, read);
}

/** The length at which a voice's `metRead` is next swept, by the array, so a new one starts over. */
const nextMetSweep = new WeakMap<object, number>();

/**
 * Lets go of the leavings from `met` no seek needs: one with no frame a seek can land on between its
 * meeting and it, and one a later leaving of the same subject stands for, with none between the two.
 */
function sweepMeetings<I, O>(mix: Mixer<I, O>, read: MetRead<I>[]): void {
  const frames = mix.transport.frames;
  const later = new Map<I, MetRead<I>>();
  let kept = read.length;
  for (let i = read.length - 1; i >= 0; i--) {
    const e = read[i] as (typeof read)[number];
    if (e.met >= 0 && !frames.landsBetween(e.met, e.seq)) continue;
    const next = later.get(e.subject);
    if (next !== undefined && !frames.landsBetween(e.seq, next.seq)) {
      // It answers from here on for the frames between this one's meeting and its leaving too.
      next.met = Math.min(next.met, e.met);
      continue;
    }
    later.set(e.subject, e);
    read[--kept] = e;
  }
  read.splice(0, kept);
  nextMetSweep.set(read, Math.max(64, read.length * 2));
}

/** Sweeps meeting removals after a batch of frames was cut inside the retained range. */
export function sweepCutMeetings<I, O>(mix: Mixer<I, O>, voices: readonly Voice<I, O>[]): void {
  for (const voice of voices) {
    const read = voice.metRead;
    if (read === null) continue;
    sweepMeetings(mix, read);
    if (read.length === 0) voice.metRead = null;
  }
}

/** Forgets expired meetings after their page has been accepted by the store. */
export function trimMeetings<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const read = voice.metRead;
  const first = mix.transport.frames.first;
  if (read === null || first === undefined || !(read[0] && read[0].seq <= first.seq)) return;
  let count = 1;
  while ((read[count]?.seq ?? Infinity) <= first.seq) count++;
  const keys = mix.transport.pager === null ? null : mix.keys;
  if (keys !== null) {
    // Filed at the oldest retained frame, so a seek before then can recover it.
    const bySubject = new Map<I, { at: number; seq: number }[]>();
    for (let i = 0; i < count; i++) {
      const e = read[i] as (typeof read)[number];
      const list = bySubject.get(e.subject);
      if (list === undefined) bySubject.set(e.subject, [{ at: first.at, seq: e.seq }]);
      else list.push({ at: first.at, seq: e.seq });
    }
    for (const [subject, out] of bySubject)
      pageOut(mix, 'met', voice.id, keys.key(subject), out, () => null, first.at);
  }
  if (count === read.length) voice.metRead = null;
  else read.splice(0, count);
}

/** Takes a subject let go of, with the record it had, out of a motion voice's `met`, noting it under history. */
export function unmeet<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
): void {
  const met = voice.met;
  if (met === null || !met.delete(subject)) return;
  if (met.size === 0) voice.met = null;
  if (mix.opts.history !== undefined && !mix.projecting) metLeft(mix, voice, subject, held);
}

interface WeakKeys {
  readonly refs: Map<Key, WeakRef<object>>;
  nextSweep: number;
}

const weakKeys = new WeakMap<object, WeakKeys>();

/** Registers a key only after its live record exists. Periodically forgets collected subjects. */
export function rememberKey<I, O>(voice: Voice<I, O>, subject: I, key: Key): void {
  const all = voice.keyed ?? new Set<Key>();
  voice.keyed = all;
  all.add(key);
  if (!isObjectSubject(subject)) return;
  let weak = weakKeys.get(voice);
  if (weak === undefined) {
    weak = { refs: new Map(), nextSweep: 64 };
    weakKeys.set(voice, weak);
  }
  weak.refs.set(key, new WeakRef(subject));
  if (weak.refs.size < weak.nextSweep) return;
  for (const [k, ref] of weak.refs)
    if (ref.deref() === undefined) {
      weak.refs.delete(k);
      all.delete(k);
    }
  weak.nextSweep = Math.max(64, weak.refs.size * 2);
}

/** Lets go of the key a store pages a subject's record in this voice under. */
export function unkey<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): void {
  if (voice.keyed === null || mix.keys === null) return;
  // As it was met: a host asked again may no longer know the subject.
  const key = mix.keys.known(subject);
  voice.keyed.delete(key);
  weakKeys.get(voice)?.refs.delete(key);
}

/**
 * Where a new record met at `now` starts stepping, and its first `dt` counts from: its `since`,
 * still ahead or not, or from `now` for one shown frozen before it, and for a voice that catches up
 * `fresh`, on the `stepMs` grid. True where that skipped steps, so the state depends on when the
 * subject was first probed.
 */
export function meet<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Pick<Subject<unknown>, 'since' | 'stepped' | 'ticks'>,
  now: number,
): boolean {
  const since = held.since;
  if (!(since < now)) {
    held.stepped = since > now && !voice.freezesBefore ? since : now;
    return false;
  }
  if (catchUpOf(mix, voice) !== 'fresh' || voice.patch.step === undefined) {
    held.stepped = since;
    return false;
  }
  const tick = fixedStepOf(mix, voice);
  if (tick === undefined) held.stepped = now;
  else {
    held.ticks = Math.floor((now - since) / tick + 1e-9);
    held.stepped = mix.reducedNow ? now : since + held.ticks * tick;
  }
  return held.stepped > since;
}

/**
 * Whether a subject first read at `now` before its `since` counts from that read: it holds its first
 * frame while the voice's clock runs back, or stands where it will never reach the subject's delay.
 */
export function heldBack<I, O>(voice: Voice<I, O>, since: number, now: number): boolean {
  return since === Number.POSITIVE_INFINITY || voice.directionAt(now) < 0;
}

/** Whether a patch keeps state of its own between reads, through `state` or `step`. */
export const patchKeeps = (patch: { state?: unknown; step?: unknown }): boolean =>
  patch.state !== undefined || patch.step !== undefined;

/** Whether a voice keeps state between reads: its patch does, or it took to through `setting.keep`. */
export const voiceKeeps = <I, O>(voice: Voice<I, O>): boolean =>
  patchKeeps(voice.patch) || voice.keeping;

/**
 * The mix time the voice clock first read `delay`, or will by its controls now. A stateful voice
 * counts from its last seek that rebuilt state, as its records do.
 */
export function sinceOf<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, delay: number): number {
  const keeps = voiceKeeps(voice);
  const at = originOf(voice, delay, keeps);
  return keeps && voice.cueOwnerTime === voice.start ? Math.max(at, voice.cuedAt) : at;
}

/**
 * The mix time a subject's fade in counts from: `since`, but no earlier than its voice starts,
 * where a voice sought ahead of its start has a subject's delay run out before it; and from when
 * the voice first showed, for one freezing before, wherever a seek or a fit moves a start still
 * ahead then. Its start is where its owners' clocks first
 * read it, as `since` is, not where they would by their controls now.
 */
export function shownOf<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, since: number): number {
  return shownFrom(voice, since, startedAt(voice, this.sampled));
}

/** As `shownOf`, for a caller with no mix at hand, or one that worked out `startedAt` already. */
export function shownFrom<I, O>(voice: Voice<I, O>, since: number, start: number): number {
  if (voice.waitedShown) return voice.opened;
  const from = since < start ? start : since;
  return voice.freezesBefore && voice.opened < from ? voice.opened : from;
}

/** Whether a subject's record has gone unread since its origin. */
export const isUnread = (held: Subject<unknown>): boolean => !(held.probed >= held.since);

/**
 * Lists a record whose origin is still ahead of `now`, for a later change to the clock to move, and for a motion voice, its subject in `met`, which `still`
 * asks after until it is read.
 */
export function waits<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  now: number,
): void {
  if (held.since <= now) return;
  if (voice.motion !== undefined) {
    voice.met ??= new Set();
    voice.met.add(subject);
  }
  // Prunes at each doubling, so a set records keep joining stays as long as those still early. A
  // voice waiting to start has passed none.
  if (voice.early?.full) pruneEarly(voice, voice.state === 'pending' ? Number.NaN : now);
  // The voice is visited once the last origin passes, and lets go of the set then.
  if (listEarly(voice, subject, held)) refile(mix, voice);
}

/** Lists a record whose origin is still ahead; true where the voice is due sooner by it. */
export function listEarly<I, O>(voice: Voice<I, O>, subject: I, held: Subject<unknown>): boolean {
  voice.early ??= new Early();
  return voice.early.add(held, isObjectSubject(subject));
}

/** Lets go of the listed records whose origin has passed by `now`. */
export function unearly<I, O>(voice: Voice<I, O>, now: number): void {
  if (voice.state !== 'pending') pruneEarly(voice, now);
}

function pruneEarly<I, O>(voice: Voice<I, O>, now: number): void {
  voice.early?.prune(now);
  if (voice.early?.size === 0) voice.early = null;
}

/**
 * A pending voice starts at `now`. Starting anywhere but 0 it was sought there, so a record made
 * while it waited is made again for where its clock is.
 */
export function begin<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): void {
  voice.state = 'live';
  voice.begunSeq = mix.transport.seq;
  // As `noteControls` has it: a host's seek of its owner after the frame's read starts it late.
  const early = beforeRead(mix);
  if (mix.opts.history !== undefined) noteBegun(voice, early);
  if (voice.anchorElapsed !== 0) {
    voice.seeks++;
    // From its start, whichever frame comes next.
    if (!voice.pendingKeep)
      voice.rebuild(Math.min(now, Math.max(voice.cuedAt, startedAt(voice, now))));
    // Kept with its controls, so a seek back to after this puts back the count its records hold.
    voice.note(now, mix.transport.seq, early, mix.transport.dropOrder);
  }
  if (voice.owner !== null && voice.holding !== null) startedAt(voice, now);
  reorigin(mix, voice, now);
  changed(mix, voice);
}

/** Counts a record whose `since` was still ahead from where its voice's clock now puts it. */
export function origin<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, held: Subject<unknown>): void {
  const was = held.since;
  originate(mix, voice, held);
  // A record of a voice still to start has passed none, wherever an earlier fit put it this frame.
  const stepped = voice.state !== 'pending' && (held.ticks > 0 || held.stepped > was);
  // Sent back before a start it had passed: its next read starts it afresh.
  if (held.since !== was && stepped) held.rebuilt = -1;
  // One that has not stepped since its `since` counts from where that moved to.
  if (!stepped && (held.stepped > held.since || held.stepped === was)) held.stepped = held.since;
}

/**
 * Settles, at the mix time a voice opens, whether it shows while its start is still ahead. Asked
 * again only by what moves its start at that same time, so it never turns on later, on a read, or
 * on what an earlier frame showed.
 */
export function openWaiting<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  voice.waitedShown =
    voice.freezesBefore &&
    voice.state === 'pending' &&
    !(Math.max(mix.sinceOf(voice, 0), startedAt(voice, mix.sampled)) <= voice.opened);
}

/**
 * A voice's start or clock moved, or it went live at `now`: the records whose `since` was still
 * ahead count from where its clock now puts them.
 */
export function reorigin<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): void {
  if (voice.opened === now && voice.freezesBefore) openWaiting(mix, voice);
  mix.reorigined?.(voice, now);
  const early = voice.early;
  if (early === null) return;
  // One waiting to start has reached nothing: a later fit can still move it.
  early.prune(voice.state === 'pending' ? Number.NaN : now, (held) => origin(mix, voice, held));
  if (early.size === 0) voice.early = null;
  mix.lanes?.reshown(voice.id);
}
