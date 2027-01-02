import type { Setting, Signal } from '../../types.js';
import { copyState, recordEntry, recordInput, remember } from '../history/history.js';
import { sampledIndex } from '../history/sorted.js';
import { Arg, Per } from '../lanes/lane.js';
import type { Lanes } from '../lanes/lanes.js';
import type { Mixer } from '../mix/mixer.js';
import { inputsUnder, type Split } from '../mix/signals/around.js';
import { blendedAhead, selectorAside } from '../mix/signals/blend.js';
import { inBound } from '../mix/signals/bound.js';
import { reading } from '../mix/signals/reading.js';
import { heard, inputChangedSince, quiet } from '../mix/signals/signals.js';
import {
  enterTaps,
  giveTaps,
  leaveTaps,
  type Reads,
  readRest,
  replaying,
  takeTaps,
  tapping,
} from '../mix/signals/taps.js';
import { absent } from '../subject/numbers.js';
import type { InputEntry, Subject } from '../subject/subject.js';
import { voiceEnvelope, weighed } from '../time/clock.js';
import { leastRead } from '../time/history-range.js';
import { nowFor } from '../time/now.js';
import { elapsedAt } from '../time/origin.js';
import { ownersWeight, ownWeight } from '../time/owner.js';
import { slotOf } from '../voice/records/chain.js';
import { heldBack, meet } from '../voice/records/held.js';
import { keepAside, SampleSetting, stateFrom, unsent } from '../voice/sample-setting.js';
import type { VoiceSetting } from '../voice/setting.js';
import { delayAhead } from '../voice/stagger/delay.js';
import type { Voice } from '../voice/voice.js';

/** A signal read a lane's fill took, which first kept state on the record. */
interface LaneBase {
  frame: number;
  at: number;
  /** `Lanes.probes` at the fill: a probe numbered after it read what the fill made. */
  probes: number;
  seeks: number;
  value: number;
  inputs: number;
}

const laneBases = new WeakMap<Subject<unknown>, LaneBase>();

/**
 * Drops the state a fill, `read`, first kept on a record where no probe took that read: the subject has yet
 * to be read with it, and its next read makes it afresh. Its time does not say so alone, as at rate 0 the
 * frame before the fill is at the same one.
 */
function unlessRead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  { at, probes }: LaneBase,
): void {
  const slot = slotOf(mix, subject);
  if (slot < 0) return;
  const per = mix.lanes?.per;
  const o = slot * Per.SLOT;
  if (per?.[o + Per.LANE_TIME] === at && (per[o + Per.LANE_PROBE] as number) > probes) return;
  if (voice.followersRebuilt === voice.rebuilds) voice.followersMoving -= held.followersMoving ?? 0;
  held.kept = null;
  held.followersMoving = 0;
  held.unkept = undefined;
  held.keepSpans = undefined;
  held.unkeptSpans = undefined;
  if (held.snaps?.at(-1)?.at === at) held.snaps.pop();
}

/**
 * Takes off `copy`, a read ahead's record made from `live`, what a fill first kept on `live` for a subject no
 * probe has read since. `live` keeps it, as a probe later in the fill's frame reads by it.
 */
export function copyRead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  live: Subject<unknown>,
  copy: Subject<unknown>,
): void {
  const read = voice.keeping ? laneBases.get(live) : undefined;
  if (read !== undefined) unlessRead(mix, voice, subject, copy, read);
}

/** Keeps a successful lane signal read for the general fold that replaces its invalidated fill. */
export function carryLaneBase(
  held: Subject<unknown>,
  frame: number,
  at: number,
  probes: number,
  seeks: number,
  value: number,
  inputs: number,
): void {
  laneBases.set(held, { frame, at, probes, seeks, value, inputs });
}

/**
 * Where `prime` reads its numbers in `Mixer.primed`: as arguments, each would be boxed wherever V8
 * does not inline the call, which turns on the order its compiles ran (bench/frame.mjs `glow`,
 * 2026-10-20).
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package
export const enum Primed {
  NOW = 0,
  ELAPSED = 1,
  PASS = 2,
  SIZE = 3,
}

/** On a first read ahead of the subject's `since`, counts it from `now` where `heldBack` says. */
function countHeld<I, O>(voice: Voice<I, O>, held: Subject<unknown>, now: number): void {
  if (heldBack(voice, held.stepped, now)) held.stepped = now;
}

/** What `readTime` asks of a record, or of the stamps standing in for one. */
type ReadClock = Pick<Subject<unknown>, 'probed' | 'stepped' | 'provisional' | 'delay' | 'rebuilt'>;

/**
 * When the lanes last read the subject at `slot` before `now` with `voice`'s bound leaving it out, so nothing
 * visited its record: the read the voice would have had without its bound. NaN where the record's own is as
 * late, or where a seek has rebuilt the record since.
 */
function passedAt<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: ReadClock,
  slot: number,
  now: number,
): number {
  const { lanes } = mix;
  if (lanes === null || slot < 0 || voice.patch.step !== undefined) return Number.NaN;
  const o = slot * Per.SLOT;
  const last = lanes.per[o + Per.LANE_TIME] as number;
  // Read outside already at this time, and moved inside since, it counts from the read before.
  const at = last < now ? last : (lanes.per[o + Per.LANE_BEFORE] as number);
  if (!(at < now)) return Number.NaN;
  const { probed, stepped, delay } = held;
  // A seek back leaves a read still ahead, which is no read yet.
  const passed = !(probed <= now)
    ? at > stepped &&
      // The first read after a handle seek counts from the start the seek gave; one outside at this
      // time was that read, and leaves a record with no state counting from the read before it.
      !(
        voice.rebuilds > 0 &&
        at <= voice.rebuiltAt &&
        (last < now || held.rebuilt === voice.rebuilds)
      )
    : at > (held.provisional && last !== probed ? stepped : probed);
  // A subject still waiting for its start then was not read, by the clock from before a seek made after it.
  return passed &&
    (voice.beginless ||
      voice.freezesBefore ||
      elapsedAt(voice, at, at === voice.rebuiltAt) >= delay)
    ? at
    : Number.NaN;
}

/** Leaves a bounded voice's record as last read when its subject was, though its bound left it out then. */
export function catchPassed<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  slot: number,
  now = mix.sampled,
): void {
  const at = passedAt(mix, voice, held, slot, now);
  if (Number.isNaN(at)) return;
  held.probed = at;
  held.provisional = false;
  held.delta = null;
}

/**
 * Before a seek back lets the lanes go, counts on each bounded voice's records the reads its bound left them
 * out of, so what is put back stands where the same voice's would unbounded.
 */
export function settlePassed<I, O>(mix: Mixer<I, O>, voices: readonly Voice<I, O>[]): void {
  const { lanes } = mix;
  if (lanes === null) return;
  for (const voice of voices) {
    if (voice.bound === null || voice.patch.step !== undefined) continue;
    const size = Math.min(lanes.numbers.size, lanes.cap);
    for (let slot = 0; slot < size; slot++) {
      const last = lanes.per[slot * Per.SLOT + Per.LANE_TIME] as number;
      // Unread since the last seek, its record may not have been put back from that one yet.
      if (Number.isNaN(last) || last > voice.doneAt) continue;
      const subject = lanes.numbers.subject(slot);
      if (subject === absent) continue;
      const held = voice.subjects.get(subject);
      // One with copies kept is put back from those.
      if (held === undefined || !held.reaches || held.snaps !== undefined) continue;
      if (Number.isNaN(passedAt(mix, voice, held, slot, Number.POSITIVE_INFINITY))) continue;
      countRead(mix, voice, held, subject, last);
      held.probed = last;
      held.provisional = false;
      held.delta = null;
    }
  }
}

/** Counts a subject its voice's bound leaves out as read at `now`, as a silent read would leave it. */
export function passOver<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  now: number,
): void {
  if (held.probed === now) return;
  const read = voice.keeping ? laneBases.get(held) : undefined;
  if (read !== undefined && read.frame !== mix.frame) {
    laneBases.delete(held);
    unlessRead(mix, voice, subject, held, read);
  }
  countRead(mix, voice, held, subject, now);
  held.probed = now;
  held.provisional = false;
  held.delta = null;
  held.seeks = voice.seeks;
  if (mix.opts.history !== undefined) remember(mix, voice, subject, held);
}

/** Moves the time a read at `now` counts from up to the read before it. */
function countRead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  subject: I,
  now: number,
): void {
  if (voice.bound !== null && held.probed !== now)
    catchPassed(mix, voice, held, slotOf(mix, subject), now);
  // With no step to move it, `stepped` follows the call before this frame's.
  if (voice.patch.step === undefined) {
    if (held.probed < now)
      held.stepped = held.provisional ? readTime(mix, voice, held, subject, now) : held.probed;
    else if (held.stepped > now) countHeld(voice, held, now);
  } else if (held.steppedFromAt !== now || held.steppedFromSeq !== mix.transport.seq) {
    if (held.stepped > now) countHeld(voice, held, now);
    held.steppedFrom = held.stepped;
    held.steppedFromAt = now;
    held.steppedFromSeq = mix.transport.seq;
  }
}

/** Fills a voice's setting for a call to its patch, the weight aside, from `primed`. */
export function prime<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  subject: I,
): void {
  countRead(this, voice, held, subject, this.primed[Primed.NOW] as number);
  placeSetting(this, voice, held, subject);
}

/** Fill a patch setting from the prepared clock without moving the record’s clock. */
export function placeSetting<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  subject: I,
): void {
  const now = mix.primed[Primed.NOW] as number;
  const setting = voice.setting;
  setting.timestamp = now;
  setting.dt = mix.capped(frameGap(held, now, mix.transport.seq));
  setting.setTimes(mix.primed[Primed.ELAPSED] as number, mix.primed[Primed.PASS] as number);
  setting.weight = 0;
  setting.state = held.state;
  setting.mark = 0;
  setting.callFor(held);
  if (mix.hostFor !== null) setting.host = mix.hostFor(subject);
}

/**
 * `prime` for a lane's call, from `arg`: the per-lane fields only where the setting was not
 * already filled under `Arg.MARK`, since nothing but the engine writes a setting.
 */
export function primeLaned<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  arg: Float64Array,
): void {
  const now = this.sampled;
  const setting = voice.setting;
  if (setting.mark !== arg[Arg.MARK]) markSetting(setting, now, arg);
  if (held.probed < now) {
    if (!held.provisional && voice.patch.step === undefined) held.stepped = held.probed;
  } else if (held.stepped > now) countHeld(voice, held, now);
  setting.dt = this.capped(now - held.stepped);
  setting.weight = 0;
  setting.state = held.state;
  setting.callFor(held);
}

/** The last sampled time a probe actually read the subject, or one before `before` where `voice`'s bound left it out. */
export function readTime<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: ReadClock,
  subject: I,
  before: number,
): number {
  if (voice.bound !== null) {
    const at = passedAt(mix, voice, held, slotOf(mix, subject), before);
    if (!Number.isNaN(at)) return at;
  }
  if (!held.provisional) return held.probed;
  return confirmedAt(mix, slotOf(mix, subject), held.probed, held.stepped);
}

/** A provisional lane stamp counts only when the subject actually read that frame. */
export function confirmedAt<I, O>(
  mix: Mixer<I, O>,
  slot: number,
  probed: number,
  stepped: number,
): number {
  return mix.lanes?.per[slot * Per.SLOT + Per.LANE_TIME] === probed ? probed : stepped;
}

/**
 * `primeLaned`'s once-a-lane fields, kept out of it so it fits `one`'s inlining budget beside
 * `signalled`, which otherwise took its place (`glow^` 4.5% faster, 2026-10-28).
 */
function markSetting<I, O>(setting: VoiceSetting<I, O>, now: number, arg: Float64Array): void {
  setting.timestamp = now;
  setting.setTimes(arg[Arg.ELAPSED] as number, arg[Arg.PASS] as number);
  setting.mark = arg[Arg.MARK] as number;
}

/** The catch-up gap of this frame, also used for a cached delta. */
function frameGap(held: Subject<unknown>, now: number, seq: number): number {
  return now - (openedAt(held, now, seq) ?? held.stepped);
}

/** The step origin opened for this frame, if a read has already opened it. */
function openedAt(held: Subject<unknown>, now: number, seq: number): number | undefined {
  return held.steppedFromAt === now && held.steppedFromSeq === seq ? held.steppedFrom : undefined;
}

/** Where this frame's weight signal counts from before an isolated read. */
function probeFrom<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
  now: number,
  since: number,
): number {
  if (held === undefined) {
    const clock = { since, stepped: since, ticks: 0 };
    meet(mix, voice, clock, now);
    return clock.stepped;
  }
  if (voice.patch.step === undefined && held.probed !== now) {
    const at = readTime(mix, voice, held, subject, now);
    if (at < now) return at;
  }
  return (
    openedAt(held, now, mix.transport.seq) ??
    (held.stepped > now && heldBack(voice, held.stepped, now) ? now : held.stepped)
  );
}

/** A gap as a `dt`: Infinity under reduced motion, and no more than `maxDt`. */
export function capped<I, O>(this: Mixer<I, O>, gap: number): number {
  const cap = this.opts.maxDt;
  return this.reducedNow ? Number.POSITIVE_INFINITY : cap !== undefined && gap > cap ? cap : gap;
}

/** The earliest voice time a read may still ask for, for a subject delayed `delay`. */
export function horizonFor<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  delay: number,
  now: number,
): number {
  const history = this.opts.history;
  return history === undefined
    ? Number.POSITIVE_INFINITY
    : leastRead(voice, now - history.ms, now, this.frame) - delay;
}

/** The ramp a voice's own fade envelope applies this frame, 0..1. */
export function fadeOf<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  now: number,
  since: number,
): number {
  return voiceEnvelope(voice, this.reducedNow, now, since);
}

/** What every owner above a voice multiplies into its weight for a subject this frame. */
export function ownedBy<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  return ownersWeight(
    voice,
    this.sampled,
    this.reducedNow,
    (o) => this.ownerBase(o, subject),
    (o, weight) => {
      this.held(o, subject, -1).weight = weight;
    },
  );
}

/**
 * Records numeric owner weights for a subject whose children a lane just read. Goes up from the voices
 * lanes may hold for the subject, found as `meet` finds them: asking every voice under an owner, or every
 * lane, cost each probe a walk of the whole mix.
 */
export function laneOwnerWeights<I, O>(mix: Mixer<I, O>, subject: I, slot: number): void {
  const lanes = mix.lanes;
  if (lanes === null || slot < 0 || mix.owners === null || !lanes.servedLast(slot)) return;
  const mark = ++mix.ownerMarks;
  const { dense, placed } = lanes;
  for (const lane of dense) markOwners(mix, lanes, lane.voice, subject, slot, mark);
  if (lanes.lanes.length > dense.length) {
    // Some lane may name its subjects, and those naming this one take in its crowd voices.
    const naming = lanes.host.naming(subject);
    if (naming !== undefined)
      for (const voice of naming) markOwners(mix, lanes, voice, subject, slot, mark);
    return;
  }
  const one = placed.any(slot);
  if (one === undefined) return;
  markOwners(mix, lanes, one, subject, slot, mark);
  const others = placed.others(slot);
  if (others !== undefined)
    for (const voice of others) markOwners(mix, lanes, voice, subject, slot, mark);
}

/** Records the weight of each owner above `voice` that `mark` has not reached, if a lane read the voice. */
function markOwners<I, O>(
  mix: Mixer<I, O>,
  lanes: Lanes<I, O>,
  voice: Voice<I, O>,
  subject: I,
  slot: number,
  mark: number,
): void {
  if (voice.owner === null || lanes.weightOf(voice.id, slot) === undefined) return;
  for (let o: Voice<I, O> | null = voice.owner; o !== null; o = o.owner) {
    // Whatever marked it went on to the owners above it.
    if (o.ownerMark === mark) return;
    o.ownerMark = mark;
    if (typeof o.spec.weight !== 'function')
      mix.held(o, subject, -1).weight = ownWeight(o, mix.sampled, mix.reducedNow, () => 1);
  }
}

const ownerInputs = new WeakMap<Subject<unknown>, number>();
const ownerFrames = new WeakMap<Subject<unknown>, number>();

/** The revision of a reusable phase, null if it needs no revision, or undefined if stale. */
function currentOwnerInputs(
  held: Subject<unknown>,
  frame: number,
  signal: object | false,
): number | null | undefined {
  if (held.probed !== frame) return undefined;
  if (signal === false) return null;
  const past = ownerInputs.get(held);
  return past !== undefined && (past === reading.inputs || !inputChangedSince(signal, past))
    ? past
    : undefined;
}

function ownerSteppedHere<I, O>(mix: Mixer<I, O>, held: Subject<unknown>, now: number): boolean {
  return ownerFrames.get(held) === mix.transport.seq && held.stepped === now;
}

/**
 * An owner's signal read for a subject, once a frame or reported input change: kept on its record, which
 * no fold links, in `phase`, with the frame it was read in `probed`.
 */
export function ownerBase<I, O>(this: Mixer<I, O>, owner: Voice<I, O>, subject: I): number {
  const now = this.sampled;
  const held = this.held(owner, subject, -1);
  if (held.rebuilt !== owner.rebuilds) {
    held.rebuilt = owner.rebuilds;
    held.kept = null;
    held.followersMoving = 0;
    held.unkept = undefined;
    held.keepSpans = undefined;
    held.unkeptSpans = undefined;
    held.probed = Number.NaN;
  }
  const signal = owner.spec.weight;
  const reports = typeof signal === 'function' && heard(signal);
  const inputs = reading.inputs;
  const past = currentOwnerInputs(held, this.frame, reports && signal);
  if (past !== undefined) {
    if (past !== null && past !== inputs) ownerInputs.set(held, inputs);
    return held.phase;
  }
  const kept = reading.kept;
  // An owner's record keeps a frame in `probed`, not a time, so `prime` leaves its `stepped` be.
  held.probed = Number.NaN;
  const primed = this.primed;
  primed[Primed.NOW] = now;
  primed[Primed.ELAPSED] = owner.elapsedAt(now);
  primed[Primed.PASS] = 0;
  this.prime(owner, held, subject);
  const seq = this.transport.seq;
  if (ownerSteppedHere(this, held, now))
    owner.setting.dt = this.capped(now - (held.steppedFrom ?? now));
  else held.steppedFrom = held.stepped;
  let base: number;
  try {
    base = this.base(owner, subject, now, held);
  } finally {
    if (reading.kept !== kept) owner.keeping = true;
    reading.kept = kept;
  }
  held.stepped = now;
  ownerFrames.set(held, seq);
  held.probed = this.frame;
  held.phase = base;
  if (reports) ownerInputs.set(held, inputs);
  remember(this, owner, subject, held);
  return base;
}

/** The weight a voice gives a subject this frame, with the setting already filled in. */
export function weigh<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): number {
  if (voice.owner !== null) return this.weighOwned(voice, subject, now, held);
  const base = this.base(voice, subject, now, held) * voice.weight;
  const fade = this.envelope(voice, now, held.shown);
  return (
    weighed(base, fade, voice.parts === null ? 1 : this.parting(voice, subject, now)) * this.gained
  );
}

/** `weigh` for a voice an owner holds, its owners' weight folded into its fade. */
export function weighOwned<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): number {
  // Its owners first, since a signal on one takes over the setting `base` leaves for the patch.
  const owned = this.ownedBy(voice, subject);
  const base = this.base(voice, subject, now, held) * voice.weight;
  const fade = this.envelope(voice, now, held.shown) * owned;
  return (
    weighed(base, fade, voice.parts === null ? 1 : this.parting(voice, subject, now)) * this.gained
  );
}

/** No read to take. Not `undefined`, which a host's weight can return: that is a read, and not one to make again. */
const NO_READ = Symbol('no read');

/** The signal read a fill carried over to the general path for this frame, if it still holds. */
function carriedBase<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  signal: Signal<I>,
): number | typeof NO_READ {
  const read = laneBases.get(held);
  if (read === undefined) return NO_READ;
  laneBases.delete(held);
  if (read.frame !== mix.frame) unlessRead(mix, voice, subject, held, read);
  return read.frame === mix.frame &&
    read.seeks === voice.seeks &&
    (read.inputs === reading.inputs || !inputChangedSince(signal, read.inputs))
    ? read.value
    : NO_READ;
}

/**
 * What a voice's own weight is multiplied by for a subject, before its fade and ramp: its signal's
 * read, or 1 where its weight is a number. `slot` is the subject's number when lanes ask.
 *
 * Kept under V8's 460 bytes of bytecode, past which it is never inlined and `now` and the weight are
 * boxed each call, 32 B a subject and voice: a path few reads take goes in a function of its own.
 */
export function base<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
  slot = -1,
): number {
  this.sending.voice = voice;
  this.sending.subject = subject;
  const signal = typeof voice.spec.weight === 'function' ? voice.spec.weight : null;
  if (signal === null) return 1;
  if (slot < 0 && voice.keeping) {
    const carried = carriedBase(this, voice, subject, held, signal);
    if (carried !== NO_READ) return carried;
  }
  const steadyStep = voice.patch.step !== undefined && !signal.input && voice.blend === null;
  if (steadyStep && held.stepWeightAt === now && held.probed === now && held.seeks === voice.seeks)
    return held.stepWeight;
  if (held.replay !== undefined || (this.keepsInputs && signal.input === true)) {
    const recorded = recordedBase(this, voice, subject, now, held, slot, signal);
    if (recorded !== NO_READ) return recorded;
  }
  let base: number;
  const outer = reading.weight;
  reading.weight = this.aside ? null : (voice as unknown as Voice<unknown, unknown>);
  try {
    base =
      voice.blend === null
        ? signal(subject, voice.setting as Setting)
        : this.blended(voice, subject, held, slot);
  } finally {
    reading.weight = outer;
  }
  if (steadyStep) {
    held.stepWeightAt = now;
    held.stepWeight = base;
  }
  // Callers multiply the voice's weight in: a product returned from here is a fresh heap number
  // each read, 16 B (bench `signal` row, 2026-11-09).
  return base;
}

/**
 * `base` for a lane's fill, whose subject is numbered `slot`, left in `arg` at `Arg.BASE`. No double crosses
 * the call: V8 inlines `base` into a fill or not by what else it inlined first, and where it did not, `now`
 * and the weight were boxed, 32 B a subject and voice. Each branch writes its own read, as one local picked
 * between them was boxed too, 16 B. A change to `base` past its carried read belongs here too.
 */
export function laneBase<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  slot: number,
  arg: Float64Array,
): void {
  const now = mix.sampled;
  mix.sending.voice = voice;
  mix.sending.subject = subject;
  const signal = voice.spec.weight as Signal<I>;
  const steadyStep = voice.patch.step !== undefined && !signal.input && voice.blend === null;
  if (
    steadyStep &&
    held.stepWeightAt === now &&
    held.probed === now &&
    held.seeks === voice.seeks
  ) {
    arg[Arg.BASE] = held.stepWeight;
    return;
  }
  if (held.replay !== undefined || (mix.keepsInputs && signal.input === true)) {
    const recorded = recordedBase(mix, voice, subject, now, held, slot, signal);
    if (recorded !== NO_READ) {
      arg[Arg.BASE] = recorded;
      return;
    }
  }
  const outer = reading.weight;
  reading.weight = mix.aside ? null : (voice as unknown as Voice<unknown, unknown>);
  try {
    if (voice.blend === null) arg[Arg.BASE] = signal(subject, voice.setting as Setting);
    else arg[Arg.BASE] = mix.blended(voice, subject, held, slot);
  } finally {
    reading.weight = outer;
  }
  if (steadyStep) {
    held.stepWeightAt = now;
    held.stepWeight = arg[Arg.BASE] as number;
  }
}

/**
 * `base` for a weight read back from what was recorded, or read live and recorded. `NO_READ` where neither
 * applies: nothing recorded by `now` for a signal that records nothing, or a record the signal can't replay.
 */
function recordedBase<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
  slot: number,
  signal: Signal<I>,
): number | typeof NO_READ {
  const was = held.replay?.[sampledIndex(held.replay, now)];
  if (was && typeof was.value === 'number') return was.value;
  if (!was && !(mix.keepsInputs && signal.input === true)) return NO_READ;
  const split = inputsUnder(signal);
  if (was && split === null) return NO_READ;
  let base: number;
  const outer = reading.weight;
  reading.weight = mix.aside ? null : (voice as unknown as Voice<unknown, unknown>);
  try {
    if (split !== null)
      return splitBase(mix, voice, subject, held, slot, split, was?.value as Reads | undefined);
    base =
      voice.blend === null
        ? signal(subject, voice.setting as Setting)
        : mix.blended(voice, subject, held, slot);
  } finally {
    reading.weight = outer;
  }
  recordInput(mix, voice, subject, held, base);
  return base;
}

/** `base` for a weight whose inputs are recorded apart: `was` is what they read then, on a read back. */
function splitBase<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  slot: number,
  split: Split,
  was: Reads | undefined,
): number {
  const signal = voice.spec.weight as Signal<I>;
  const { inputs } = split;
  if (was !== undefined)
    return tapping(replaying(inputs, subject, was), () =>
      voice.blend === null
        ? signal(subject, voice.setting as Setting)
        : mix.blended(voice, subject, held, slot),
    );
  if (split.levels && voice.blend === null) {
    const { inputs: heard } = reading;
    const outer = enterTaps(null);
    let base: number;
    try {
      base = signal(subject, voice.setting as Setting);
    } finally {
      leaveTaps(outer);
    }
    if (mix.projecting) return base;
    // The host's code set a level as it was read, so what the weight took of it is not known.
    if (reading.inputs !== heard) recordInput(mix, voice, subject, held, base);
    else recordEntry(mix, voice, subject, held, levelsNow(mix, split));
    return base;
  }
  const taps = takeTaps(inputs, subject);
  try {
    let base: number;
    const outer = enterTaps(taps);
    try {
      base =
        voice.blend === null
          ? signal(subject, voice.setting as Setting)
          : mix.blended(voice, subject, held, slot);
    } finally {
      leaveTaps(outer);
    }
    if (mix.projecting) return base;
    // A blend's selector is read once for every member, and each records what that read took.
    const cell = voice.blend?.of.reads.get(subject);
    const taken = cell?.taken;
    if (taken !== undefined)
      recordInput(mix, voice, subject, held, taken === 'whole' ? base : taken);
    else if (taps.foreign) {
      if (cell !== undefined) cell.taken = 'whole';
      recordInput(mix, voice, subject, held, base);
    } else {
      readUnread(mix, voice, subject, held, inputs, taps.reads);
      if (cell !== undefined) cell.taken = taps.reads.slice();
      recordInput(mix, voice, subject, held, taps.reads);
    }
    return base;
  } finally {
    giveTaps(taps);
  }
}

/** What the levels under a weight read this frame, one entry for every subject until one is set. */
function levelsNow<I, O>(mix: Mixer<I, O>, split: Split): InputEntry {
  const at = mix.sampled;
  const { seq } = mix.transport;
  const e = split.entry;
  if (e !== undefined && split.heard === reading.inputs && e.seq === seq && e.at === at) return e;
  const outer = enterTaps(null);
  try {
    const value = split.inputs.map((level) => (level as () => number)());
    const made = { at, seq, value };
    split.entry = made;
    split.heard = reading.inputs;
    return made;
  } finally {
    leaveTaps(outer);
  }
}

/** Reads the inputs a weight left unread, where asking them runs none of the host's code. */
function readUnread<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  inputs: readonly object[],
  reads: Reads,
): void {
  if (!reads.includes(null)) return;
  readRest(inputs, reads, subject, quiet, () => {
    const from = voice.setting;
    const setting = new SampleSetting(from.host, keepAside(held.kept), unsent);
    setting.timestamp = from.timestamp;
    setting.dt = from.dt;
    return voice.blend === null
      ? (setting as Setting)
      : selectorAside(mix, voice, subject, setting);
  });
}

/** Records what an input weight reads for a subject its bound leaves out: 0, or its inputs' own reads. */
export function recordOutside<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
): void {
  if (mix.projecting) return;
  const split = inputsUnder(voice.spec.weight);
  if (split === null) {
    recordInput(mix, voice, subject, held, 0);
    return;
  }
  if (split.levels) {
    recordEntry(mix, voice, subject, held, levelsNow(mix, split));
    return;
  }
  const { inputs } = split;
  const taps = takeTaps(inputs, subject);
  try {
    readUnread(mix, voice, subject, held, inputs, taps.reads);
    recordInput(mix, voice, subject, held, taps.reads);
  } finally {
    giveTaps(taps);
  }
}

/**
 * Whether the voice's bound leaves `subject` out, where its signal reads 0 unread. A weight read back
 * whole says so itself; one whose inputs alone were recorded reads the bound where it is now, as its ball.
 */
export function outsideBound<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
): boolean {
  return (
    voice.bound !== null &&
    (held?.replay === undefined || inputsUnder(voice.spec.weight) !== null) &&
    !inBound(mix, voice.bound, subject)
  );
}

/**
 * The weight a probe of `subject` at the latest frame would give it in `voice`, which has sampled it
 * in none, worked out as `weigh` does but leaving nothing behind: no record, input or weight. Its
 * signals are called with settings of their own, the voice's keeping state through `keep` and given
 * the patch's by `state`.
 */
export function weightAhead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  delay: number,
  keep: Setting['keep'],
  state: () => unknown,
): number {
  const now = nowFor(mix, voice);
  const held = voice.subjects.get(subject);
  const raw = voice.rawAt(now, delay);
  const elapsed = voice.shownTime(raw, voice.before(raw, now), now);
  if (Number.isNaN(elapsed) || outsideBound(mix, voice, subject, held)) return 0;
  const since = held?.since ?? mix.sinceOf(voice, delay);
  const setting = settingAhead(voice, now, elapsed, delay, keep, state);
  const owned = ownersWeight(voice, now, mix.reducedNow, (o) =>
    ownerBaseAhead(mix, o, subject, now),
  );
  const base =
    baseAhead(
      mix,
      voice,
      subject,
      held,
      setting,
      probeFrom(mix, voice, subject, held, now, since),
    ) * voice.weight;
  const shown = held?.shown ?? mix.shownOf(voice, since);
  const fade = mix.envelope(voice, now, shown) * owned;
  return weighed(base, fade, mix.parting(voice, subject, now, shown)) * mix.gained;
}

function settingAhead<I, O>(
  voice: Voice<I, O>,
  now: number,
  elapsed: number,
  delay: number,
  keep: Setting['keep'],
  state: () => unknown,
): SampleSetting {
  const setting = new SampleSetting(voice.setting.host, keep, unsent);
  setting.timestamp = now;
  setting.lag = delay;
  stateFrom(setting, state);
  setting.place(voice, elapsed);
  return setting;
}

/** The isolated base read for a reachable subject before applying its spatial cutoff. */
export function diagnosticWeight<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  const held = voice.subjects.get(subject);
  if (!(held?.reaches ?? mix.aims(voice, subject))) return 0;
  const delay = held?.delay ?? delayAhead(mix, voice, subject, false);
  const now = nowFor(mix, voice);
  const raw = voice.rawAt(now, delay);
  const elapsed = voice.shownTime(raw, voice.before(raw, now), now);
  if (Number.isNaN(elapsed)) return 0;
  let read = false;
  let state: unknown;
  const setting = settingAhead(voice, now, elapsed, delay, keepAside(held?.kept), () => {
    if (!read) {
      state = held === undefined ? voice.patch.state?.(subject) : copyState(voice, held.state);
      read = true;
    }
    return state;
  });
  const since = held?.since ?? mix.sinceOf(voice, delay);
  return baseAhead(
    mix,
    voice,
    subject,
    held,
    setting,
    probeFrom(mix, voice, subject, held, now, since),
  );
}

/** `ownerBase` without a record made or stepped: this frame's read where there is one. */
function ownerBaseAhead<I, O>(
  mix: Mixer<I, O>,
  owner: Voice<I, O>,
  subject: I,
  now: number,
): number {
  const held = owner.subjects.get(subject);
  const kept = held?.rebuilt === owner.rebuilds ? held : undefined;
  const signal = owner.spec.weight;
  const reports = typeof signal === 'function' && heard(signal);
  if (kept !== undefined && currentOwnerInputs(kept, mix.frame, reports && signal) !== undefined)
    return kept.phase;
  const setting = new SampleSetting(owner.setting.host, keepAside(kept?.kept), unsent);
  setting.timestamp = now;
  setting.elapsed = owner.elapsedAt(now);
  const from =
    kept === undefined
      ? mix.sinceOf(owner, 0)
      : ownerSteppedHere(mix, kept, now)
        ? (kept.steppedFrom ?? now)
        : kept.stepped;
  return baseAhead(mix, owner, subject, kept, setting, from);
}

/** `base` through a setting of its own, its clock's place already set, recording nothing. */
function baseAhead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
  setting: SampleSetting,
  from: number,
): number {
  const signal = voice.spec.weight;
  if (typeof signal !== 'function') return 1;
  const now = setting.timestamp;
  const was = held?.replay?.[sampledIndex(held.replay, now)];
  if (was && typeof was.value === 'number') return was.value;
  setting.dt = mix.capped(Math.max(0, now - from));
  const read = () =>
    voice.blend === null
      ? signal(subject, setting as never)
      : blendedAhead(mix, voice, subject, setting);
  const split = was ? inputsUnder(signal) : null;
  const { quietMix, quietDepth } = reading;
  reading.quietMix = reading.mix;
  reading.quietDepth = reading.mix?.readDepth ?? 0;
  try {
    return split === null
      ? read()
      : tapping(replaying(split.inputs, subject, was?.value as Reads), read);
  } finally {
    reading.quietMix = quietMix;
    reading.quietDepth = quietDepth;
  }
}
