import type { Channel, Signal } from '../../types.js';
import type { Coverage } from '../../values/color/coverage.js';
import { nearly } from '../../values/geometry/nearly.js';
import { shortWay } from '../../values/geometry/turns.js';
import { ownTime, remapSlope, sourceOf, sourcePhase } from '../../values/motion/easing/remap.js';
import type { DelayedSlope, KeyLeaving } from '../../values/motion/key-bend.js';
import { type Built, readKeys } from '../../values/motion/patch.js';
import { warnOnce } from '../../warn.js';
import { apart, copyState, recordHost, remember } from '../history/history.js';
import { moved } from '../lanes/keys/moved.js';
import { trackedRead } from '../lanes/off.js';
import type { Sample } from '../lanes/pull/trail.js';
import { copySample } from '../mix/debug/clone.js';
import { stateful } from '../mix/hosts.js';
import type { Mixer } from '../mix/mixer.js';
import { reading } from '../mix/signals/reading.js';
import type { Subject } from '../subject/subject.js';
import { passAt, phaseOf, silent, stepOf } from '../time/clock.js';
import { firstSince } from '../time/map.js';
import { clockSpeed } from '../time/owner.js';
import { sampledAt } from '../time/sample-clock.js';
import { slotOf } from '../voice/records/chain.js';
import { originate, patchKeeps, voiceKeeps, waits } from '../voice/records/held.js';
import { isRested } from '../voice/records/record.js';
import { checkWrites, type Voice } from '../voice/voice.js';
import { catchUpOf, framesBetween, missedTarget, reducedAt, stepTarget } from './catch-up.js';
import { endsKept, numericGeometry } from './channels.js';
import { type Key, restsAt } from './fold.js';
import {
  BATCH_WIDTH,
  Batch,
  batchesOf,
  batchPosition,
  beginBatches,
  noteBatch,
  type StepBatches,
} from './step-batches.js';
import { sameStepClock, stepClockOf } from './step-clock.js';
import { logSend, rebuildMark, trimSendLog } from './step-sends.js';
import { memberTurns, rotationsOf } from './vec/members.js';
import {
  catchPassed,
  outsideBound,
  Primed,
  passOver,
  placeSetting,
  readTime,
  recordOutside,
} from './weigh.js';

/**
 * A record after a seek that rebuilds: fresh state, stepped again from where the voice's clock now
 * puts this subject's start, which under `stepMs` lands where a voice cued fresh would.
 */
function rebuild<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): void {
  const patch = voice.patch;
  const keeps = patchKeeps(patch) || held.kept !== null;
  const state = keeps ? patch.state?.(subject) : undefined;
  held.rebuilt = voice.rebuilds;
  // Stepped afresh, it sends what it sends again: nothing of it was sent the first time. Put back
  // from a copy kept before play's own rebuild by the moment sought, its steps up to play's count
  // by then were, unless a handle seek since made this rebuild its own.
  const redone = mix.redone?.get(held);
  if (redone !== undefined) (mix.redone as WeakMap<Subject<unknown>, number>).delete(held);
  const again = redone === voice.jumps;
  if (!again) {
    mix.resent?.delete(held);
    mix.frameResent?.delete(held);
  }
  if (!keeps) return;
  held.state = state;
  held.kept = null;
  held.followersMoving = 0;
  held.unkept = undefined;
  held.keepSpans = undefined;
  held.unkeptSpans = undefined;
  originate(mix, voice, held);
  held.ticks = 0;
  held.stepped = held.since < now ? held.since : now;
  held.steppedFromAt = Number.NaN;
  held.probed = Number.NaN;
  held.provisional = false;
  // Its steps count from 0 again, so a seek back to here holds back none of them, or those it holds.
  if (mix.opts.history !== undefined && !mix.projecting) {
    const sent = again ? (mix.resent?.get(held) ?? 0) : 0;
    const reached = again ? mix.frameResent?.get(held) : undefined;
    const through = Number.isFinite(reached) ? reached : undefined;
    const restored = through === undefined ? sent : Infinity;
    logSend(mix, voice, subject, held, rebuildMark(voice.rebuilds), restored, through);
  }
}

/** Whether a seek since its last read moved a stateful record's origin, as one back before it does. */
function sentBack<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, held: Subject<unknown>): boolean {
  // One that has only been touched has nowhere to have been sent back from.
  if (voice.jumps === 0 || !voiceKeeps(voice)) return false;
  return mix.sinceOf(voice, held.delay) !== held.since;
}

const NOTHING: Record<string, unknown> = Object.freeze({});
const none: readonly number[] = [];

/**
 * One live voice's delta for one subject this frame, through its record for the subject, or null
 * when it does not reach. Its weight is left in `w`.
 */
export function contribution<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): Record<string, unknown> | null {
  if (held.stepping) return duringStep(this, voice, subject, now, held);
  if (!held.reaches) {
    held.weight = 0;
    this.w = 0;
    return null;
  }
  // Outside its bound the signal reads 0 unread. What a read at weight 0 still does is done there:
  // a patch that steps steps, a `from: 'current'` voice takes its base, an input is recorded, and the
  // next read counts its `dt` from this one.
  // A read back of recorded inputs reads them, not the bound as it stands now.
  const outside = outsideBound(this, voice, subject, held);
  if (outside && voice.bound?.finding) {
    this.w = 0;
    return voice.spec.role === undefined ? null : NOTHING;
  }
  held.weight = 0;
  const recorded =
    outside && (voice.spec.weight as Signal<I>).input === true && !!this.opts.history?.inputs;
  if (voice.out?.rest && isRested(held)) {
    this.w = 0;
    return null;
  }
  const skip =
    outside && !recorded && voice.patch.step === undefined && voice.spec.from !== 'current';
  let afresh = false;
  // A seek rebuilt it, or sent it back before its start: it starts afresh, whatever state it kept,
  // and waits for its start where that is still ahead.
  if (
    held.rebuilt !== voice.rebuilds ||
    (held.seeks !== voice.seeks && sentBack(this, voice, held))
  ) {
    // A record with nothing to rebuild keeps the reads made before the seek.
    if (voice.bound !== null) catchPassed(this, voice, held, slotOf(this, subject));
    rebuild(this, voice, subject, now, held);
    waits(this, voice, subject, held, now);
    afresh = true;
  }

  const raw = voice.rawAt(now, held.delay);
  const early = voice.before(raw, now);
  const elapsed = voice.shownTime(raw, early, now);
  if (Number.isNaN(elapsed)) {
    // Kept as made, so a seek back into its wait puts it back rather than meeting it again later.
    if (held.snaps === undefined && this.opts.history !== undefined)
      remember(this, voice, subject, held);
    this.w = 0;
    return null;
  }
  if (skip) {
    passOver(this, voice, subject, held, now);
    if (voice.out?.rest && !this.stop) return settleAtRest(this, voice, held, now, this.seq);
    this.w = 0;
    return voice.spec.role === undefined ? null : NOTHING;
  }
  const duration = voice.duration;
  const pass = passAt(elapsed, duration, voice.passes);
  const remap = voice.remap;
  const source =
    remap === null ? elapsed : sourceOf(remap, phaseOf(elapsed, duration, voice.passes));

  const sample = this.gpuSample?.(voice, subject);
  if (
    sample !== undefined &&
    sample.stepped <= now &&
    !(sample.probed > now) &&
    (Number.isNaN(held.stepped) ||
      sampledAt(sample.stepped, sample.probed) >
        sampledAt(held.stepped, readTime(this, voice, held, subject, now)))
  ) {
    held.stepped = sample.stepped;
    held.probed = sample.probed;
    held.provisional = false;
    held.steppedFrom = Number.NaN;
    held.steppedFromAt = Number.NaN;
    held.delta = null;
  }

  const primed = this.primed;
  primed[Primed.NOW] = now;
  primed[Primed.ELAPSED] = source;
  primed[Primed.PASS] = pass;
  this.prime(voice, held, subject);
  const setting = voice.setting;
  // Outside its bound nothing weighs it, which is where a send learns whose it is otherwise.
  this.sending.voice = voice;
  this.sending.subject = subject;

  // A signal that keeps state makes its voice stateful, as a patch that does: a lane would call
  // it for subjects no probe asked about.
  const weight = outside ? 0 : weighKeeping(this, voice, subject, now, held);
  if (recorded) recordOutside(this, voice, subject, held);
  setting.weight = weight;
  held.weight = weight;
  if (voice.bound !== null && !Object.is(weight, 0)) noteRead(this, voice, subject);

  const sendLog = this.projecting ? undefined : this.sends?.get(held);
  if (sendLog !== undefined) trimSendLog(this, voice, subject, held, sendLog);

  if (
    held.probed === now &&
    held.delta &&
    held.seeks === voice.seeks &&
    sameDeltaWeight(voice, held, weight)
  ) {
    // Read by its own weight signal, it came to rest there.
    if (voice.out?.rest && isRested(held)) {
      held.weight = 0;
      this.w = 0;
      return null;
    }
    if (voice.holder !== held && voice.scratch.length > 0) this.keyed(voice, subject, held);
    held.provisional = false;
    this.w = weight;
    return held.delta;
  }

  let keptBefore = reading.kept;
  const history = this.opts.history;
  // Read aside, or inside the fold that finds this very base, what the subject leaves from may lack a
  // voice still being read under it.
  const provisional =
    voice.spec.from === 'current' &&
    held.base === undefined &&
    (this.aside || this.folding.get(voice.id)?.has(subject) === true);
  if (history?.inputs && voice.patch.reads !== undefined && !this.projecting)
    recordHost(this, subject, now);

  if (voice.patch.step && held.probed !== now) {
    const still = early ? -1 : raw > elapsed ? 1 : 0;
    // Held after, it steps once more to where its last pass ended, and no further; run back
    // past its start, to where it reached it. Before a start it has yet to reach, it does not step.
    // An edge is looked for from where it last stepped, or from where it started if that is later,
    // as for a record put back from a copy made while it waited, so a start crossed since counts.
    const from =
      held.stepped < held.since && Number.isFinite(held.since) ? held.since : held.stepped;
    const to = stepTarget(voice, held, now, raw, elapsed, early, from);
    // Never probed, it may be a record a seek put back, sharing its copy's state until it steps.
    const snaps = held.snaps;
    const sought = Number.isNaN(held.probed) && snaps !== undefined;
    // NaN where there is no edge to step to, and later than now for one its clock has yet to reach.
    if (to <= now) {
      // Where its clock, running back, never reaches the start, it counts from this read, as in `meet`.
      if (held.stepped < held.since && (still !== 0 || held.since !== Number.POSITIVE_INFINITY)) {
        held.stepped = held.since;
        setting.dt = this.capped(now - held.since);
      }
      const tick = stepOf(this, voice);
      const frames = catchUpOf(this, voice) === 'frames';
      const interval = voice.spec.stepMs ?? this.opts.stepMs;
      const frameSends =
        frames &&
        !(interval !== undefined && interval > 0) &&
        history !== undefined &&
        !this.projecting;
      const ticksBefore = held.ticks;
      const steppedBefore = held.stepped;
      try {
        if (tick !== undefined && sought) ahead(this, voice, subject, held, snaps, tick, to);
        if (sought) own(voice, held);
        const lastRead = Number.isNaN(held.probed) ? snaps?.at(-1)?.at : held.probed;
        const missed = frames
          ? framesBetween(this, Math.max(held.stepped, lastRead ?? -Infinity), now)
          : none;
        if (
          tick === undefined &&
          interval !== undefined &&
          interval > 0 &&
          (sought || missed.length > 0)
        )
          this.tick(voice, subject, held, interval, to, true, missed);
        const reducedBatch =
          tick === undefined &&
          interval !== undefined &&
          interval > 0 &&
          history !== undefined &&
          !this.projecting
            ? beginBatches(this, held)
            : undefined;
        if (tick === undefined && !(interval !== undefined && interval > 0) && missed.length > 0)
          stepMissed(this, voice, subject, held, missed);
        if (tick === undefined && missed.length > 0) {
          setting.dt = this.capped(to - held.stepped);
          held.steppedFrom = held.stepped;
        }
        if (tick !== undefined) {
          this.tick(voice, subject, held, tick, to, false, missed);
          if (missed.length > 0) setting.dt = this.capped(now - (held.steppedFrom ?? held.since));
        } else if (still === 0 ? now !== held.stepped : to > held.stepped) {
          if (still !== 0) setting.dt = this.capped(to - held.stepped);
          const outerHeldTo = this.heldTo;
          this.heldTo = heldToFor(this, held);
          // Met or begun afresh in this frame, it steps again when the frame is played again.
          const { seq } = this.transport;
          const outer = this.resends;
          this.resends = frameSends || afresh || held.metSeq === seq ? seq : 0;
          try {
            this.runStep(voice, subject, held, setting.dt);
          } finally {
            this.heldTo = outerHeldTo;
            this.resends = outer;
          }
          held.stepped = to;
          if (interval !== undefined && interval > 0) {
            held.ticks = Math.max(held.ticks, dueBy(held, interval, to));
            if (reducedBatch !== undefined)
              noteBatch(this, reducedBatch, to, held.ticks, weight, 1);
          }
        }
      } catch (error) {
        if (
          history !== undefined &&
          !this.projecting &&
          (held.ticks !== ticksBefore || held.stepped !== steppedBefore)
        ) {
          try {
            if (frameSends && held.stepped !== steppedBefore)
              logSend(this, voice, subject, held, Infinity, 0, held.stepped);
            remember(this, voice, subject, held);
          } catch {
            // The step's failure belongs to this read.
          }
        }
        throw error;
      }
      if (frameSends && held.stepped !== steppedBefore)
        logSend(this, voice, subject, held, Infinity, 0, held.stepped);
    } else if (sought) own(voice, held);
  }

  let delta: Record<string, unknown> | null = null;
  // A voice in a role is a member at weight 0 too, and the role folds at its first member's
  // place. A keys member reads; any other is not asked, and contributes nothing.
  let member = false;
  if (silent(voice, weight) && (voice.built === null || voice.spec.role === undefined)) {
    member = voice.spec.role !== undefined;
    // A `from: 'current'` voice takes its base on its first read, silent or not.
    if (voice.built && voice.spec.from === 'current' && held.base === undefined && !provisional) {
      leaveFrom(this, voice, subject, held, now);
    }
  } else if (voice.built) {
    held.phase =
      remap === null
        ? phaseOf(elapsed, duration, voice.passes)
        : sourcePhase(source, voice.patch.duration);
    try {
      delta = this.keyed(voice, subject, held);
    } finally {
      // The next read of its own takes the subject's base, and its delta from there.
      if (provisional) {
        held.base = undefined;
        held.slope = undefined;
        held.keyLeaving = undefined;
        held.delta = null;
      }
    }
  } else if (voice.motion !== undefined) {
    const outer = reading.horizon;
    reading.horizon = this.horizonFor(voice, held.delay, now);
    try {
      delta = moved(
        voice.motion,
        voice.patch.writes[0] as string,
        subject,
        setting,
        held,
        voice.motionLoan,
        this.coverages[voice.slots[0] as number] as Coverage | null,
      );
    } finally {
      reading.horizon = outer;
    }
  } else {
    const phase =
      remap === null
        ? phaseOf(elapsed, duration, voice.passes)
        : sourcePhase(source, voice.patch.duration);
    try {
      delta = functionDelta(this, voice, subject, phase, keptBefore);
    } catch (error) {
      if (!provisional && history !== undefined && voice.patch.step !== undefined)
        remember(this, voice, subject, held);
      throw error;
    }
    keptBefore = reading.kept;
    held.deltaWeight = weight;
  }
  if (!provisional) {
    held.delta = delta;
    held.probed = now;
    held.provisional = false;
    held.seeks = voice.seeks;
    if (history !== undefined) remember(this, voice, subject, held);
  }
  if (reading.kept !== keptBefore) stateful(this, voice, subject);
  if (delta === null) {
    if (outside && voice.out?.rest && !this.stop)
      return settleAtRest(this, voice, held, now, this.seq);
    if (!member) {
      this.w = 0;
      return null;
    }
    this.w = weight;
    return NOTHING;
  }

  if (
    voice.out?.rest &&
    !this.stop &&
    this.isRest(delta, voice.patch.writes as readonly (keyof O)[])
  )
    return settleAtRest(this, voice, held, now, this.seq);
  this.w = weight;
  return delta;
}

function settleAtRest<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  held: Subject<unknown>,
  now: number,
  seq: number,
): null {
  held.weight = 0;
  mix.w = 0;
  // Its own patch read it to rest first: counted once, or the voice leaves before its other subjects.
  if (isRested(held)) return null;
  held.restedAt = now;
  held.restedSeq = seq;
  voice.restedCount++;
  voice.restedRecords ??= new Set();
  voice.restedRecords.add(held);
  return null;
}

/**
 * Takes where a `from: 'current'` voice leaves a subject from, and how fast. Both are worked out
 * before either is kept: finding the speed runs a remap's curve, which can throw, or read the subject.
 */
function leaveFrom<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  now: number,
): void {
  const base = mix.baseFor(voice, subject);
  const slope = mix.slopeFor(voice, subject, now);
  held.base = base;
  held.slope = slope;
}

/** Reads a keys voice's stops at `held.phase` into the subject's delta, through the voice's scratch. */
export function keyed<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
): Record<string, unknown> {
  let base: Record<string, unknown> | undefined;
  if (voice.spec.from === 'current') {
    if (held.base === undefined) {
      leaveFrom(this, voice, subject, held, this.primed[Primed.NOW] as number);
    }
    base = held.base;
  }
  const slope = voice.setting.pass === 0 ? held.slope : undefined;
  let leaving = held.keyLeaving;
  const built = voice.built as Built;
  if (base !== undefined && leaving?.base !== base && (slope !== undefined || built.paths))
    leaving = held.keyLeaving = {
      base,
      starts: [],
      paths: [],
      delayed: slope === undefined ? undefined : delayedSlopes(voice),
    };
  const nested = this.readDepth > 1;
  const scratch = nested ? [] : voice.scratch;
  // Its arrays are written as the stops are read, so an easing that throws leaves them no record's.
  if (!nested) voice.holder = null;
  const delta = readKeys(
    built,
    held.phase,
    nested ? {} : (held.delta ?? {}),
    base,
    voice.lerpCalls as never,
    // Only its first pass leaves the subject; a loop's later ones start on their own curve.
    slope,
    voice.intos,
    scratch,
    leaving,
    voice.rotations,
  );
  held.delta = delta;
  if (!nested && scratch.length > 0) voice.holder = held;
  return delta;
}

/** Converts to voice-clock units at the first departure and holds that conversion. */
function delayedSlopes<I, O>(voice: Voice<I, O>): NonNullable<KeyLeaving['delayed']> {
  const cached: (DelayedSlope['speed'] | null | undefined)[] = [];
  return ({ at, elapsed, speed }, index) => {
    let value = cached[index];
    if (value === undefined) {
      const leaves = firstSince(voice, elapsed, at);
      if (!(leaves <= voice.setting.timestamp)) return undefined;
      const rate = clockSpeed(voice, leaves);
      value =
        rate > 0 && Number.isFinite(rate)
          ? typeof speed === 'number'
            ? speed / rate
            : speed.map((v) => (typeof v === 'number' ? v / rate : undefined))
          : null;
      cached[index] = value;
    }
    return value ?? undefined;
  };
}

/**
 * Steps a subject once at each time in `missed`, frames it went unread in, by the gap since the one
 * before, as reads in those frames would have. The setting's times are each frame's own; its weight
 * is the frame's that reads.
 */
function stepMissed<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  missed: readonly number[],
): void {
  const setting = voice.setting;
  const { timestamp, elapsed, pass } = setting;
  const outerHeldTo = mix.heldTo;
  const outer = mix.resends;
  mix.heldTo = heldToFor(mix, held);
  mix.resends = mix.transport.seq;
  try {
    for (const at of missed) {
      const to = missedTarget(voice, held, at, held.stepped);
      if (!(to > held.stepped)) continue;
      const dt = reducedAt(mix, at)
        ? Infinity
        : Math.min(to - held.stepped, mix.opts.maxDt ?? Infinity);
      setting.timestamp = at;
      setting.dt = dt;
      setting.defer(at, held.delay);
      mix.runStep(voice, subject, held, dt);
      held.stepped = to;
    }
  } finally {
    setting.timestamp = timestamp;
    setting.setTimes(elapsed, pass);
    mix.heldTo = outerHeldTo;
    mix.resends = outer;
  }
}

/** How many whole intervals of `tick` a subject's step grid holds by mix time `to`. */
function dueBy(held: Subject<unknown>, tick: number, to: number): number {
  return wholeTicks(to - held.since, tick);
}

function wholeTicks(interval: number, tick: number): number {
  // The epsilon keeps an interval like 1000 / 120 from landing a hair short of a whole count.
  return Math.floor(interval / tick + 1e-9);
}

/**
 * The first step of a record a seek put back from a copy: takes up the furthest state stepped on
 * from that copy that the steps due now run past, the one the record the seek replaced reached or
 * the one the copy was last stepped ahead to, and otherwise keeps the copy's stepped ahead to the
 * moment sought, so a mix sought back time after time does not step from the copy each time, nor a
 * mix sought back and returned step again to where it was. Only where the same steps give the same
 * state: a fixed interval, no `maxDt`, no host field read.
 */
function ahead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  snaps: NonNullable<Subject<unknown>['snaps']>,
  tick: number,
  to: number,
): void {
  const from = snaps[snaps.length - 1];
  const got = from?.ahead;
  if (from === undefined || got === undefined || got.put !== held) return;
  got.put = null;
  const reads = voice.patch.reads;
  if (
    batchesOf(mix, held)?.weight === null ||
    voice.keeping ||
    held.kept !== null ||
    (reads !== undefined && reads.length > 0)
  )
    return;
  // Stepped, rebuilt or placed anew since it was put back, its steps are no longer the copy's.
  const was = from.held;
  if (held.ticks !== was.ticks || held.since !== got.since || held.rebuilt !== was.rebuilt) return;
  const at = got.sought;
  const due = dueBy(held, tick, to);
  // Steps play sent after the moment sought send again, so a state stepped past them is not taken.
  const sent = mix.resent?.get(held) ?? Number.NaN;
  const known = (n: number) => Number.isNaN(sent) || n <= sent;
  const usable =
    got.state !== undefined &&
    got.at <= at &&
    got.ticks <= due &&
    known(got.sentTicks) &&
    sameStepClock(got.stateClock, voice, from.at, held.since + got.ticks * tick);
  if (
    got.left !== undefined &&
    (got.leftWeight === undefined || got.leftWeight === voice.setting.weight) &&
    got.leftTicks <= due &&
    (mix.opts.maxDt === undefined || got.leftTicks <= dueBy(held, tick, at)) &&
    known(got.leftSent) &&
    !(usable && got.ticks > got.leftTicks) &&
    sameStepClock(got.leftClock, voice, from.at, held.since + got.leftTicks * tick)
  ) {
    // Taken, not copied: the next seek back keeps the state this record steps on to in its place.
    held.state = got.left;
    got.left = undefined;
    got.leftClock = undefined;
    voice.setting.state = held.state;
    held.ticks = got.leftTicks;
    return;
  }
  if (mix.opts.maxDt !== undefined) return;
  if (usable) {
    held.state = copyState(voice, got.state);
    voice.setting.state = held.state;
    held.ticks = got.ticks;
  }
  const last = usable ? got.at : from.at;
  if (!(at < to) || at - last < apart(mix.opts.history as { every?: number })) return;
  own(voice, held);
  const sentDuring = mix.tick(voice, subject, held, tick, at, true);
  got.state = copyState(voice, held.state);
  got.stateClock = stepClockOf(voice);
  got.sentTicks = sentDuring || (usable ? got.sentTicks : 0);
  got.ticks = held.ticks;
  got.at = at;
}

/**
 * A record a seek put back shares the state of the copy it was made from, which no read changes,
 * until its first probe: before it steps, it takes a copy of its own.
 */
function own<I, O>(voice: Voice<I, O>, held: Subject<unknown>): void {
  const snaps = held.snaps as NonNullable<Subject<unknown>['snaps']>;
  const from = snaps[snaps.length - 1];
  if (from !== undefined && held.state !== undefined && held.state === from.held.state) {
    held.state = copyState(voice, held.state);
    voice.setting.state = held.state;
  }
}

/**
 * Runs `step` once per whole interval between where this subject last stopped and now, on a grid
 * counted from when its delay ran out, and leaves the remainder for the next sample. Counting
 * rather than adding keeps the grid where it is however many samples it is reached through.
 */
export function tick<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
  tick: number,
  to: number,
  reconstructing = false,
  missed: readonly number[] = none,
): number {
  const now = this.sampled;
  const setting = voice.setting;
  const frameDt = setting.dt;
  const frameElapsed = setting.elapsed;
  const framePass = setting.pass;
  const frameWeight = setting.weight;
  const due = dueBy(held, tick, to);
  const most = wholeTicks(this.opts.maxDt ?? Number.POSITIVE_INFINITY, tick);
  const restore = Number.isNaN(held.probed) && this.resent?.has(held) === true;
  const recorded = restore ? batchesOf(this, held) : undefined;
  // Restore reads up to the seek, then cap new steps separately. A read at the sought time
  // can itself be new, if the subject was not sampled there the first time.
  const past = this.sentTo;
  let uncappedTo = held.ticks;
  let ends: number[] | undefined;
  if (
    recorded === undefined &&
    !reconstructing &&
    restore &&
    now === this.sentTo &&
    due - held.ticks > most
  ) {
    ends = [];
    const frames = this.transport.frames;
    const first = frames.first;
    if (first === undefined || first.at > held.stepped) {
      warnOnce(
        this,
        'history lost frame times needed to restore fixed steps with maxDt',
        'fixed steps',
      );
      uncappedTo = first === undefined ? due : Math.min(due, dueBy(held, tick, first.at));
    }
    if (uncappedTo > held.ticks) ends.push(uncappedTo);
    for (const frame of frames.all()) {
      if (frame.at >= to) break;
      const end = dueBy(held, tick, frame.at);
      if (end > (ends[ends.length - 1] ?? uncappedTo)) ends.push(end);
    }
  }
  setting.dt = tick;
  // Put back by a seek, its steps up to the count play had sent from were sent the first time,
  // whatever they stamp: a clock turned back or a start moved since can stamp a later one earlier.
  // Where history no longer knows the count, those stamped up to the moment sought were.
  const sent = this.resent?.get(held) ?? Number.NaN;
  const counted = !Number.isNaN(sent);
  const outerHeldTo = this.heldTo;
  this.heldTo = counted ? Number.NEGATIVE_INFINITY : heldToFor(this, held);
  const logs = this.opts.history !== undefined && !this.projecting;
  const outer = this.resends;
  this.resends = this.transport.seq;
  let sentDuring = 0;
  let batch: StepBatches | undefined;
  let firstNew = 0;
  let reducedTo = held.stepped;
  // Counted step by step, so a step that throws leaves those before it taken.
  try {
    const rows = recorded?.rows;
    // The same journal can receive new batches while replaying its old ones.
    const recordedEnd = rows?.length ?? 0;
    const checkpoint = held.snaps?.at(-1);
    const copied = checkpoint?.seq ?? -Infinity;
    const position = batchPosition(checkpoint?.held);
    let row = recorded?.head ?? 0;
    let frame = 0;
    let readThrough = Number.NEGATIVE_INFINITY;
    let miss = 0;
    let missedRead = false;
    while (true) {
      let end: number;
      let first: number;
      let reduced = false;
      let reducedEnd = reducedTo;
      let stamp = now;
      let fromMiss = false;
      if (rows !== undefined && row < recordedEnd && (rows[row + Batch.At] as number) <= past) {
        end = rows[row + Batch.Last] as number;
        if (end > due) {
          row = recordedEnd;
          continue;
        }
        const start = rows[row + Batch.First] as number;
        stamp = rows[row + Batch.At] as number;
        readThrough = stamp;
        const seq = rows[row + Batch.Seq] as number;
        const mode = rows[row + Batch.Reduced];
        const order = rows[row + Batch.Order] as number;
        reduced = mode !== 0;
        if (reduced) stamp = rows[row + Batch.Stamp] as number;
        setting.weight =
          start === 0 && !reduced ? frameWeight : (rows[row + Batch.Weight] as number);
        row += BATCH_WIDTH;
        const covered = position === undefined || order === 0 ? seq <= copied : order <= position;
        if (end < held.ticks || (reduced && (covered || start <= reducedTo))) continue;
        if (reduced) reducedEnd = start;
        first =
          start === 0 ? Math.max(held.ticks + 1, end - most + 1) : Math.max(held.ticks + 1, start);
      } else {
        while (miss < missed.length && (missed[miss] as number) <= readThrough) miss++;
        const boundary = ends?.[frame++];
        const skipped = boundary === undefined && miss < missed.length ? missed[miss++] : undefined;
        if (skipped === undefined && reconstructing && (recorded !== undefined || this.reducedNow))
          break;
        batch ??=
          logs && (!reconstructing || skipped !== undefined) ? beginBatches(this, held) : undefined;
        setting.weight = frameWeight;
        let target = to;
        if (skipped !== undefined) {
          const cursor = Math.max(reducedTo, held.since + held.ticks * tick);
          target = missedTarget(voice, held, skipped, cursor);
          if (!(target > cursor)) continue;
          fromMiss = true;
          missedRead = true;
          held.steppedFrom = cursor;
          reduced = reducedAt(this, skipped);
          if (reduced) {
            stamp = skipped;
            reducedEnd = target;
          }
        } else if (missedRead)
          held.steppedFrom = Math.max(reducedTo, held.since + held.ticks * tick);
        end = boundary ?? dueBy(held, tick, target);
        if (reduced) end = Math.max(held.ticks, end);
        first = end <= uncappedTo ? held.ticks + 1 : Math.max(held.ticks + 1, end - most + 1);
        firstNew = first;
      }
      if (reduced) {
        setting.dt = Number.POSITIVE_INFINITY;
        setting.timestamp = stamp;
        setting.defer(stamp, held.delay);
        if (fromMiss) firstNew = 0;
        this.heldTo = fromMiss ? heldToFor(this, held) : Infinity;
        this.runStep(voice, subject, held, setting.dt);
        if (fromMiss && batch !== undefined)
          noteBatch(this, batch, reducedEnd, end, frameWeight, 2, stamp);
        reducedTo = reducedEnd;
        held.ticks = end;
      } else {
        setting.dt = tick;
        if (!counted) this.heldTo = heldToFor(this, held);
        for (let n = first; n <= end; n++) {
          const at = held.since + n * tick;
          setting.timestamp = at;
          setting.defer(at, held.delay);
          if (counted)
            this.heldTo = n <= sent ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
          const sentNow = this.runStep(voice, subject, held, tick);
          held.ticks = n;
          if (sentNow) {
            sentDuring = n;
            if (logs) logSend(this, voice, subject, held, n);
          }
        }
      }
      if (firstNew !== 0) {
        if (!reduced && batch !== undefined && held.ticks >= firstNew)
          noteBatch(this, batch, firstNew, held.ticks, frameWeight);
        firstNew = 0;
        if (!fromMiss && end >= due) break;
      }
    }
    if (counted && held.ticks > sent) this.resent?.delete(held);
  } finally {
    held.stepped = Math.max(reducedTo, held.since + held.ticks * tick);
    setting.timestamp = now;
    setting.dt = frameDt;
    setting.weight = frameWeight;
    setting.setTimes(frameElapsed, framePass);
    this.heldTo = outerHeldTo;
    this.resends = outer;
    if (batch !== undefined && firstNew !== 0 && held.ticks >= firstNew)
      noteBatch(this, batch, firstNew, held.ticks, frameWeight);
  }
  return sentDuring;
}

/**
 * Up to when what a record's steps send was sent the first time: the moment sought for one a seek
 * put back, and never for one made since, whose steps before that moment were first made after it.
 */
function heldToFor<I, O>(mix: Mixer<I, O>, held: Subject<unknown>): number {
  return (
    mix.frameResent?.get(held) ??
    (mix.resent?.has(held) === true ? mix.sentTo : Number.NEGATIVE_INFINITY)
  );
}

/**
 * Stop 0 for a retargeting voice: the subject's pose in the latest frame before this voice
 * contributes, as its probes kept it or a `pull` wrote it. A channel with none — a voice cued
 * before the subject was ever read, or one a `pull` was not handed — takes this frame's pose with
 * every other voice folded in.
 */
export function baseFor<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
): Record<string, unknown> {
  const latest = samplesOf(this, subject)[0];
  let folded: Record<string, unknown> | undefined;
  const fold = () => {
    if (folded !== undefined) return folded;
    let subjects = this.folding.get(voice.id);
    if (subjects?.has(subject)) return folded;
    if (subjects === undefined) {
      subjects = new Set();
      this.folding.set(voice.id, subjects);
    }
    subjects.add(subject);
    try {
      folded = this.fold(subject, undefined, false, voice.id) as Record<string, unknown>;
    } finally {
      subjects.delete(subject);
      if (subjects.size === 0) this.folding.delete(voice.id);
    }
    return folded;
  };
  const base = Object.create(null) as Record<string, unknown>;
  for (const key of voice.patch.writes as Key<O>[]) {
    const channel = this.kit[key] as Channel<unknown>;
    const value =
      latest === undefined
        ? fold()?.[key]
        : latest.whole
          ? latest.pose[key]
          : Object.hasOwn(latest.pose, key)
            ? latest.pose[key]
            : fold()?.[key];
    const fallback = channel.rest;
    if (value !== undefined) base[key] = copySample(value);
    else if (fallback !== undefined) base[key] = copySample(fallback);
  }
  return base;
}

/**
 * Every frame of the subject on record, latest first, one a frame: those the mix kept, else those
 * its probes noted on its chain head, else those a `pull` wrote it in.
 */
function samplesOf<I, O>(mix: Mixer<I, O>, subject: I, speed = false): Sample[] {
  const host = mix.poseHost;
  const through = mix.backward ? mix.seq : Infinity;
  const all: Sample[] = [];
  // Each store keeps its last two frames alone, so one whose later frames are past `through` has let
  // go of what came before its oldest left. Nothing read before that is the frame before it.
  let known = Number.NEGATIVE_INFINITY;
  const hid = (from: number): void => {
    let oldest = Number.POSITIVE_INFINITY;
    for (let i = from; i < all.length; i++) oldest = Math.min(oldest, readOrder(all[i] as Sample));
    known = Math.max(known, oldest);
  };
  const rec = mix.lastPoses.get(subject);
  if (rec !== undefined) {
    const shows = (rec.seq ?? -1) <= through;
    if (shows)
      all.push({
        at: rec.at,
        pose: rec.pose as Record<string, unknown>,
        whole: true,
        order: rec.order ?? 0,
      });
    if (rec.prev !== undefined && (rec.prevSeq ?? -1) <= through)
      all.push({
        at: rec.prevAt,
        pose: rec.prev as Record<string, unknown>,
        whole: true,
        order: rec.prevOrder ?? 0,
      });
    if (!shows && rec.prev !== undefined) hid(0);
  }
  const probed = all.length;
  if (host.probes?.samples(host.chains.get(subject), all, through) === true) hid(probed);
  if (host.pullTrail !== null) {
    const pulled = all.length;
    for (const f of host.pullTrail.frames(subject, true, through)) all.push({ ...f, whole: false });
    if (through < Infinity && host.pullTrail.hides(subject, through)) hid(pulled);
  }
  if (speed) {
    // What only a pull read gives a speed where the subject was read in both of the latest pull
    // frames, by a pull or a probe. What a probe read stands whichever of the two came last.
    // Neither changes the retarget's base.
    for (const key of mix.names) {
      const pulled = (sample: Sample): boolean =>
        sample.whole ? sample.pullOnly?.has(key) === true : Object.hasOwn(sample.pose, key);
      const hasValue = (at: number) =>
        all.some((sample) => {
          if (sample.at !== at) return false;
          const value = sample.pose[key];
          return typeof value === 'number' || Array.isArray(value);
        });
      const current = hasValue(host.pullAt);
      const previous = hasValue(host.prevPullAt);
      for (const sample of all)
        if (
          pulled(sample) &&
          (!current || !previous || (sample.at !== host.pullAt && sample.at !== host.prevPullAt))
        )
          delete sample.pose[key];
    }
  }
  const frames = new Map<number, Sample[]>();
  for (const sample of all) {
    if (!Number.isFinite(sample.at)) continue;
    const same = frames.get(sample.at);
    if (same === undefined) frames.set(sample.at, [sample]);
    else same.push(sample);
  }
  const one: Sample[] = [];
  for (const [at, samples] of frames) {
    if (samples.length === 1) {
      one.push(samples[0] as Sample);
      continue;
    }
    const pose = Object.create(null) as Record<string, unknown>;
    let whole = false;
    let latestOrder = 0;
    for (const key of mix.names) {
      let order = -Infinity;
      for (const sample of samples) {
        if (!sample.whole && !Object.hasOwn(sample.pose, key)) continue;
        whole ||= sample.whole;
        const read = sample.orders?.get(key) ?? sample.order ?? 0;
        if (read <= order) continue;
        order = read;
        latestOrder = Math.max(latestOrder, read);
        pose[key] = sample.pose[key];
      }
    }
    one.push({ at, pose, whole, latestOrder });
  }
  const kept = known > -Infinity ? one.filter((sample) => readOrder(sample) >= known) : one;
  return kept.sort((a, b) => readOrder(b) - readOrder(a));
}

function readOrder(sample: Sample): number {
  return sample.latestOrder ?? sample.order ?? 0;
}

/** Whether a value read in two frames stayed put, to within rounding. */
const still = (a: number, b: number) => nearly(a, b, 1e-12);

/**
 * By axis, the sign that takes each rotation `channel` holds in `a` to the side of the sphere
 * nearer `b`: -1 across a quaternion whose two readings point apart. Undefined where it holds none.
 */
function signsFor(channel: Channel<unknown>, a: unknown[], b: unknown[]): number[] | undefined {
  const at = rotationsOf(channel);
  if (at.length === 0) return undefined;
  const signs = new Array<number>(b.length).fill(1);
  for (const o of at) {
    let dot = 0;
    for (let i = o; i < o + 4; i++) dot += (a[i] as number) * (b[i] as number);
    if (dot < 0) for (let i = o; i < o + 4; i++) signs[i] = -1;
  }
  return signs;
}

/**
 * How fast each numeric channel this voice writes was moving, from the subject's last two probed
 * poses. An angle takes the short way round and a quaternion aligns the earlier sign to the later.
 * A track that is already leaving converts to its own clock now. One still waiting keeps the
 * measured rates (adjusted for remap) until its clock actually reaches the delay.
 */
export function slopeFor<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  at: number,
): Record<string, unknown> | undefined {
  const samples = samplesOf(this, subject, true);
  if (samples.length < 2) return undefined;
  const remap = voice.remap;
  const duration = voice.duration;
  const lag = voice.subjects.get(subject)?.delay ?? 0;
  const raw = voice.rawAt(at, lag);
  const phase = phaseOf(voice.shownTime(raw, voice.before(raw, at), at), duration, voice.passes);
  const localSpeed = clockSpeed(voice, at);
  const slope: Record<string, unknown> = {};
  let moving = false;
  for (const key of voice.patch.writes as Key<O>[]) {
    const delay = voice.built?.tracks.find((track) => track.channel === key)?.delay ?? 0;
    const waiting =
      raw < 0 || (delay > 0 && delay > (remap === null ? raw : sourceOf(remap, phase)));
    const elapsed = waiting ? (remap === null ? delay : ownTime(remap, delay)) : undefined;
    const leaves = elapsed === undefined ? phase : elapsed / duration;
    const sourceSpeed =
      remap === null ? 1 : duration > 0 ? remapSlope(remap, leaves) / duration : 0;
    const speed = waiting ? sourceSpeed : localSpeed * sourceSpeed;
    if (!(speed > 0 && Number.isFinite(speed))) continue;
    const readings = samples.filter((s) => {
      const value = s.pose[key];
      return typeof value === 'number' || Array.isArray(value);
    });
    const [latest, earlier] = readings;
    if (latest === undefined || earlier === undefined) continue;
    const dt = (latest.at - earlier.at) * speed;
    if (dt === 0) continue;
    const a = earlier.pose[key];
    const b = latest.pose[key];
    if (typeof a === 'number' && typeof b === 'number') {
      const d = stepBetween(this.kit[key] as Channel<unknown>, a, b);
      if (still(a, a + d)) continue;
      const value = d / dt;
      slope[key] = elapsed === undefined ? value : { at, elapsed: elapsed + lag, speed: value };
      moving = true;
    } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
      const ch = this.kit[key] as Channel<unknown>;
      const turns = numericGeometry(ch)?.turns ?? memberTurns(ch);
      const signs = signsFor(ch, a, b);
      let moved = false;
      const axes = b.map((v, i) => {
        const was = a[i];
        if (typeof v !== 'number' || typeof was !== 'number') return undefined;
        const turn = turns?.[i] ?? 0;
        const sign = signs?.[i] ?? 1;
        const d = turn > 0 ? shortWay(v - was, turn) : v - sign * was;
        if (turn > 0 ? still(was + d, was) : still(sign * was, v)) return undefined;
        moved = true;
        return d / dt;
      });
      if (!moved) continue;
      slope[key] = elapsed === undefined ? axes : { at, elapsed: elapsed + lag, speed: axes };
      moving = true;
    }
  }
  return moving ? slope : undefined;
}

/**
 * How far a number channel moved from `a` to `b`: the short way round on one vouched with a turn,
 * and on any other with a lerp of its own, as far as that lerp goes, so a copied angle's goes the
 * short way too.
 */
function stepBetween(channel: Channel<unknown>, a: number, b: number): number {
  const turn = numericGeometry(channel)?.turn;
  if (turn !== undefined) return shortWay(b - a, turn);
  const lerp = channel.lerp;
  if (lerp === undefined || endsKept(lerp)) return b - a;
  const far = lerp.call(channel, a, b, 1);
  return typeof far === 'number' && Number.isFinite(far) ? far - a : b - a;
}

export function isRest<I, O>(
  this: Mixer<I, O>,
  delta: Record<string, unknown>,
  writes: readonly (keyof O)[],
): boolean {
  for (const key of writes as readonly Key<O>[]) {
    const value = delta[key];
    if (value !== undefined && !restsAt(this.kit[key] as Channel<unknown>, value, true))
      return false;
  }
  return true;
}

/** Notes the number of a subject a bounded voice off lanes gave a nonzero weight. */
function noteRead<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): void {
  const b = voice.bound;
  if (b === null || b.reads === null || mix.projecting) return;
  const slot = slotOf(mix, subject);
  // A record of a subject with no number cannot be marked: every subject reads it from now on.
  if (slot < 0) {
    b.reads = null;
    return;
  }
  const reads = b.reads;
  const lanes = mix.lanes;
  if (lanes !== null && reads.size >= 2 * b.sweptReads + 64) {
    for (const number of reads) if (!trackedRead(lanes, voice, number)) reads.delete(number);
    b.sweptReads = reads.size;
  }
  // The caller just read a nonzero contribution, even if the record still holds its old weight.
  reads.add(slot);
}

function sameDeltaWeight<I, O>(
  voice: Voice<I, O>,
  held: Subject<unknown>,
  weight: number,
): boolean {
  return voice.built !== null || voice.motion !== undefined || held.deltaWeight === weight;
}

function weighKeeping<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): number {
  const kept = reading.kept;
  try {
    return mix.weigh(voice, subject, now, held);
  } finally {
    if (reading.kept !== kept) stateful(mix, voice, subject);
  }
}

function functionDelta<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  phase: number,
  kept = reading.kept,
): Record<string, unknown> {
  try {
    const delta = voice.patch.at(phase, subject, voice.setting as never) as Record<string, unknown>;
    if (voice.unchecked) checkWrites(voice, delta);
    return delta;
  } finally {
    if (reading.kept !== kept) stateful(mix, voice, subject);
  }
}

/** Samples the active callback's state without publishing anything to its record. */
function duringStep<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  held: Subject<unknown>,
): Record<string, unknown> | null {
  const weight = held.weight;
  mix.w = 0;
  if (silent(voice, weight)) return voice.spec.role === undefined ? null : NOTHING;
  const raw = voice.rawAt(now, held.delay);
  const elapsed = voice.shownTime(raw, voice.before(raw, now), now);
  if (Number.isNaN(elapsed)) return null;
  const phase = phaseOf(elapsed, voice.duration, voice.passes);
  const source = voice.remap === null ? elapsed : sourceOf(voice.remap, phase);
  mix.primed[Primed.NOW] = now;
  mix.primed[Primed.ELAPSED] = source;
  mix.primed[Primed.PASS] = passAt(elapsed, voice.duration, voice.passes);
  placeSetting(mix, voice, held, subject);
  voice.setting.weight = weight;
  mix.sending.voice = voice;
  mix.sending.subject = subject;
  const delta = functionDelta(
    mix,
    voice,
    subject,
    voice.remap === null ? phase : sourcePhase(source, voice.patch.duration),
  );
  mix.w = weight;
  return delta;
}

/** `contribution`, or for a dry fold a subject already probed this frame, without advancing it. */
export function read<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  dry: boolean,
  held: Subject<unknown>,
): Record<string, unknown> | null {
  if (dry) {
    if (voice.out?.rest && isRested(held)) {
      this.w = 0;
      return null;
    }
    if (held.reaches && held.probed === now && held.delta && held.seeks === voice.seeks) {
      // Reading rest does not publish a new weight for the already probed subject.
      const raw = voice.rawAt(now, held.delay);
      const elapsed = voice.shownTime(raw, voice.before(raw, now), now);
      const phase = phaseOf(elapsed, voice.duration, voice.passes);
      const source = voice.remap === null ? elapsed : sourceOf(voice.remap, phase);
      const primed = this.primed;
      primed[Primed.NOW] = now;
      primed[Primed.ELAPSED] = source;
      primed[Primed.PASS] = passAt(elapsed, voice.duration, voice.passes);
      placeSetting(this, voice, held, subject);
      const weight = outsideBound(this, voice, subject, held)
        ? 0
        : weighKeeping(this, voice, subject, now, held);
      if (voice.bound !== null && !Object.is(weight, 0)) noteRead(this, voice, subject);
      if (!sameDeltaWeight(voice, held, weight)) {
        if (silent(voice, weight)) {
          this.w = 0;
          return voice.spec.role === undefined ? null : NOTHING;
        }
        voice.setting.weight = weight;
        this.sending.voice = voice;
        this.sending.subject = subject;
        const delta = functionDelta(
          this,
          voice,
          subject,
          voice.remap === null ? phase : sourcePhase(source, voice.patch.duration),
        );
        this.w = weight;
        return delta;
      }
      if (voice.holder !== held && voice.scratch.length > 0) this.keyed(voice, subject, held);
      this.w = weight;
      return held.delta;
    }
  }
  return this.contribution(voice, subject, now, held);
}
