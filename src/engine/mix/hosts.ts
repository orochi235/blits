import type { Booker, BookOptions, Channel, Doubt, Handle, OffLane } from '../../types.js';
import { remapped } from '../../values/motion/easing/remap.js';
import { readOf } from '../../values/motion/easing/velocity.js';
import { numericOf } from '../fold/channels.js';
import { carryLaneBase, catchPassed } from '../fold/weigh.js';
import { noteControls, noted, recordBands, remember } from '../history/history.js';
import { leap } from '../history/seek/leaps.js';
import { fixedSteps } from '../history/tape/doubt.js';
import { beforeVoiceBand } from '../history/tape/outstanding.js';
import { record, taping } from '../history/tape/tape.js';
import { Arg, Per } from '../lanes/lane.js';
import type { LaneHost, Lanes } from '../lanes/lanes.js';
import { release } from '../marks/arcs.js';
import { listed } from '../marks/listed.js';
import { markOf, readingAt } from '../marks/marks.js';
import { markDrivePoint, stampOf } from '../marks/stamp.js';
import { absent } from '../subject/numbers.js';
import type { Subject } from '../subject/subject.js';
import { rampTurn } from '../time/clock.js';
import { nowFor } from '../time/now.js';
import { heldAt, ownerReadingAt } from '../time/origin.js';
import {
  descendants,
  heldByInput,
  keeps as ownerKeeps,
  ownerReading,
  ownersWeight,
  signalled,
  starts,
} from '../time/owner.js';
import { localNow } from '../time/resolve.js';
import { unfit as restoreFitClock } from '../time/span-clock.js';
import { lingers } from '../time/spans.js';
import { shifts, stintCount, undozed } from '../time/stints.js';
import { Book, type BookHost } from '../time/transport/book.js';
import { doze, dozes, redated } from '../time/transport/doze.js';
import { schedule } from '../voice/due.js';
import { beginRise, fadeAsks, fadeVoice, release as releaseOwner, retire } from '../voice/fade.js';
import { goneIndex } from '../voice/gone/gone.js';
import { type HandleHost, OwnerVoiceHandle, VoiceHandle } from '../voice/handle.js';
import { settleParked } from '../voice/phase.js';
import { slotOf } from '../voice/records/chain.js';
import { begin, patchKeeps, reorigin, voiceKeeps } from '../voice/records/held.js';
import { unreach } from '../voice/records/unreached.js';
import { cuedById } from '../voice/stagger/strays.js';
import type { Voice } from '../voice/voice.js';
import type { Mixer } from './mixer.js';
import { nextFrame } from './move.js';
import { refuseInRead } from './refuse.js';
import { UNREAD } from './signals/blend.js';
import { reading, readLive } from './signals/reading.js';
import { landed, landsIn } from './signals/rests.js';
import { heard } from './signals/signals.js';

export function book<I, O>(mix: Mixer<I, O>, opts: BookOptions<unknown, I>): Booker {
  if (mix.projecting) throw new Error('blits: a projection books nothing');
  if (!(opts.ahead >= 0 && opts.ahead < Infinity))
    throw new RangeError(`blits: ahead is a finite number of ms, not ${opts.ahead}`);
  const host: BookHost<I, O> = {
    get voices() {
      return mix.cued;
    },
    get retired() {
      return mix.unbooked;
    },
    unretire: () => {
      mix.unbooked = [];
    },
    get timestamp() {
      return mix.last;
    },
    get edits() {
      return mix.transport.edits;
    },
    get offset() {
      return mix.offset;
    },
    get now() {
      return mix.sampled;
    },
    get seekTime() {
      return mix.now;
    },
    get nextId() {
      return mix.nextId;
    },
    hostOf: (t) => stampOf(mix, t),
    readingAt: (timestamp) => readingAt(mix, mix.clock.hostAt(timestamp)),
    reachesThrough: (timestamp) => {
      const clock = mix.clock;
      const drive = clock.drive;
      if (drive === null) return readingAt(mix, clock.hostAt(timestamp));
      let furthest = Math.max(clock.now, clock.time(timestamp));
      const ramp = drive.clock.ramp;
      if (ramp !== null && ramp.from > 0 && ramp.to < 0) {
        const turn = clock.last + (rampTurn(drive.clock, ramp) - drive.wall);
        if (turn > clock.last && turn < timestamp) furthest = Math.max(furthest, clock.time(turn));
      }
      return furthest;
    },
    endOf: (voice) => markOf(mix, voice, 'end'),
    refuseCancel: () => refuseInRead(mix, 'cancel a booker'),
    marks: (from, to) => listed(mix, from, to, true),
    voiceOf: (id) => cuedById(mix, id) ?? mix.unbooked.find((v) => v.id === id) ?? null,
    markAt: (voice, mark) => {
      const t = markOf(mix, voice, mark);
      return t === undefined
        ? Number.POSITIVE_INFINITY
        : stampOf(mix, t, undefined, markDrivePoint(voice, mark));
    },
    unhook: (b) => {
      const left = (mix.bookers ?? []).filter((x) => x !== b);
      mix.bookers = left.length === 0 ? null : left;
      if (left.length === 0) mix.unbooked.length = 0;
    },
  };
  const b = new Book(host, opts);
  mix.bookers = [...(mix.bookers ?? []), b];
  mix.stir(false);
  return b;
}

export function laneHost<I, O>(mix: Mixer<I, O>): LaneHost<I, O> {
  return {
    get voices() {
      return mix.cued;
    },
    channels: mix.channels,
    names: mix.names,
    arrayNames: mix.arrayNames,
    arrayRests: mix.arrayRests,
    get anyCalls() {
      return mix.anyCalls;
    },
    get projecting() {
      return mix.projecting;
    },
    clock: mix,
    unfit: (voice) => unfit(mix, voice),
    meet: (voice, subject, head, slot) => {
      for (let held = head; held !== null; held = held.next) if (held.voice === voice) return held;
      return mix.held(voice, subject, slot);
    },
    forgot: (slot) => {
      mix.places?.forgot(slot);
      // Only a voice over every subject keeps bits, and one gone may still be read back.
      for (const voice of mix.general) {
        unreach(voice, slot, false);
        if (voice.sighted !== null) mix.share?.unsight(voice, slot);
      }
      for (const voice of goneIndex(mix).general) unreach(voice, slot, false);
    },
    passes: (was, w) => mix.passes(was, w),
    beforeBand: (held) => beforeVoiceBand(mix, held),
    banded: (held, slot) => {
      if (mix.opts.history === undefined || mix.projecting) return;
      const subject = (mix.lanes as Lanes<I, O>).subjectAt(slot);
      if (subject !== absent) recordBands(mix, subject, held);
    },
    naming: (subject) => (mix.naming === 0 ? undefined : mix.named.get(subject)),
    slotOf: (subject) => slotOf(mix, subject),
    envelope: (voice, since) =>
      voice.owner === null
        ? mix.envelope(voice, mix.sampled, since)
        : mix.envelope(voice, mix.sampled, since) *
          ownersWeight(voice, mix.sampled, mix.reducedNow, (o) => mix.ownerBase(o, undefined as I)),
    gain: () => mix.gained,
    parting: (voice, subject) => mix.parting(voice, subject, mix.sampled),
    ready: (voice, subject, held) => {
      const arg = (mix.lanes as Lanes<I, O>).arg;
      mix.primeLaned(voice, held, arg);
      voice.setting.weight = arg[Arg.WEIGHT] as number;
      mix.sending.voice = voice;
      mix.sending.subject = subject;
    },
    signal: (voice, subject, held, slot) => {
      const lanes = mix.lanes as Lanes<I, O>;
      const arg = lanes.arg;
      // A blend member after the first takes the read already made, with no setting to fill.
      const read = voice.blend === null ? UNREAD : mix.laneRead(voice, slot);
      if (read !== UNREAD) {
        // Its patch is still handed a `dt`.
        if (voice.bound !== null) catchPassed(mix, voice, held, slot);
        arg[Arg.WEIGHT] = read * voice.weight;
        return;
      }
      confirmSample(lanes, held, slot);
      if (voice.bound !== null) catchPassed(mix, voice, held, slot);
      mix.primeLaned(voice, held, arg);
      const kept = reading.kept;
      const inputs = reading.inputs;
      // A number and a flag, not `number | undefined`: that boxed each read, 16 B a subject and voice.
      let base = 0;
      let based = false;
      try {
        base = mix.base(voice, subject, mix.sampled, held, slot);
        based = true;
        arg[Arg.WEIGHT] = base * voice.weight;
      } finally {
        if (reading.kept !== kept) {
          laneKept(mix, voice, subject, held);
          if (based)
            carryLaneBase(held, mix.frame, mix.sampled, lanes.probes, voice.seeks, base, inputs);
          remember(mix, voice, subject, held);
        }
      }
    },
    horizon: (voice, delay) => {
      if (voice.motion !== undefined) reading.horizon = mix.horizonFor(voice, delay, mix.sampled);
    },
    keeps: mix.opts.history !== undefined,
    after: (voice, subject, held) => remember(mix, voice, subject, held),
    kept: (voice, subject, held) => laneKept(mix, voice, subject, held),
  };
}

/** A subject read the sample its lane made before its next callback. */
function confirmSample<I, O>(lanes: Lanes<I, O>, held: Subject<unknown>, slot: number): void {
  if (held.provisional && lanes.per[slot * Per.SLOT + Per.LANE_TIME] === held.probed)
    held.provisional = false;
}

/**
 * Whether a laned voice belongs in a crowd: one naming a single subject, which shares nothing
 * across subjects for a lane to save. A motion voice writes one channel; a keys or fn voice may
 * write several, and joins the crowd of voices writing those same channels.
 */
export function crowdable<I, O>(v: Voice<I, O>): boolean {
  return (
    v.named !== null &&
    v.named.size === 1 &&
    v.spec.role === undefined &&
    (v.slots.length === 1 || v.motion === undefined)
  );
}

/**
 * Why a voice's patch and spec cannot run on a lane, its channels aside; undefined where they
 * can. A voice whose patch has kept state on a record through `setting.keep` is stateful from
 * then on, and leaves its lane; one that starts keeping partway through may advance that state
 * once for one subject probed the frame before it starts and not on that frame, which declaring
 * `state` avoids.
 */
export function unfit<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): OffLane | undefined {
  const spec = voice.spec;
  const patch = voice.patch;
  if (voice.keeping) return 'state';
  // A lane reads a clock that runs straight; a remap bends it, here or in an owner above.
  if (remapped(voice)) return 'remap';
  // Waiting to start, a voice shows the frame it will start on, which no fill reads its clock for.
  if ((voice.freezesBefore || voice.state === 'fading') && voice.unstarted(mix.sampled))
    return 'wait';
  // A fill takes a time before 0 as before a subject's start, which no time is for this voice.
  if (voice.beginless || voice.out?.back === true) return 'back';
  // A fill weighs a voice's owners once for every subject, which a signal on one would not be.
  if (voice.owner !== null && signalled(voice)) return 'owner';
  // What can change between two probes without `Lanes.current` hearing of it keeps a voice off:
  // an input signal that does not report its changes, one that history records per probe, and a
  // host field.
  const w = spec.weight;
  if (typeof w === 'function' && w.input && (mix.opts.history?.inputs || !heard(w))) return 'input';
  if (patch.reads !== undefined && patch.reads.length > 0) return 'reads';
  // A role on lanes gathers keys and fn members; a motion member keeps it on the general path.
  if (spec.role !== undefined && voice.motion !== undefined) return 'role';
  if (spec.from === 'current') return 'from';
  // A lane folds every axis of a channel at one weight.
  if (voice.axes !== null) return 'axes';
  // A rest-less channel's band is read on the record `one` folds; crowds, motions and roles fold elsewhere.
  if (
    (voice.motion !== undefined || spec.role !== undefined || crowdable(voice)) &&
    voice.slots.some((s) => numericOf(mix.channels[s] as Channel<unknown>)?.op === 'last')
  )
    return 'last';
  if (voice.out?.rest) return 'rest';
  if (patchKeeps(patch)) return 'state';
  if (voice.built?.tracks.some((t, i) => t.lerp !== undefined && t.lerp !== voice.lerps[i]))
    return 'lerp';
  if (voice.built?.tracks.some((t) => t.path !== null)) return 'path';
  return undefined;
}

const RANK = { exact: 0, stepped: 1, held: 2 } as const;

/** How sure a seek leaves a voice's state: kept is held; rebuilt is exact only on a fixed step. */
function seekDoubt<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, rebuild: boolean): Doubt {
  const patch = voice.patch;
  const weight = voice.spec.weight;
  if (
    (patch.reads !== undefined && patch.reads.length > 0) ||
    (typeof weight === 'function' && weight.input) ||
    heldByInput(voice)
  )
    return 'held';
  if (!voiceKeeps(voice)) return 'exact';
  if (!rebuild) return 'held';
  if (voice.keeping) return 'stepped';
  if (patch.step === undefined) return 'exact';
  return fixedSteps(mix, voice) ? 'exact' : 'stepped';
}

/** A voice's patch kept state on a record: it is stateful from now on. */
export function stateful<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): void {
  if (!voice.keeping) keeps(mix, voice, subject);
  // Made before anything was kept on it, the record counts from where a voice with no state does. A
  // later look for a seek back would take the difference for one, and start its state again.
  const held = voice.sharing ? undefined : voice.subjects.get(subject);
  if (held?.reaches) held.since = mix.sinceOf(voice, held.delay);
}

/**
 * `stateful` for a call a lane made. A handle seek leaves a record with no state on its lane as it is, so
 * what it first keeps is newer than the seek, and the general path must not rebuild it away.
 */
function laneKept<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
): void {
  stateful(mix, voice, subject);
  held.rebuilt = voice.rebuilds;
}

function keeps<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): void {
  voice.keeping = true;
  if (voice.sharing) mix.share?.unshare(mix, voice, true, subject);
  mix.lanes?.invalidate();
}

export function handle<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): Handle<I> {
  mix.handles ??= handleHost(mix);
  return voice.holding === null
    ? new VoiceHandle(voice, mix.handles)
    : new OwnerVoiceHandle(voice, mix.handles);
}

export function readHandle<I, O, T>(mix: Mixer<I, O>, read: () => T): T {
  const outer = reading.mix;
  const kept = reading.kept;
  const resume = reading.copies !== null && !mix.projecting ? readLive() : null;
  reading.mix = mix;
  mix.readDepth++;
  try {
    return read();
  } finally {
    resume?.();
    reading.mix = outer;
    reading.kept = kept;
    mix.endRead();
  }
}

function handleHost<I, O>(mix: Mixer<I, O>): HandleHost<I, O> {
  const slept = new WeakMap<
    Voice<I, O>,
    { frame: number; wake: number; anchor: number; moved: number }
  >();
  const restoreClock = (voice: Voice<I, O>): void => {
    if (shifts(voice)) restoreFitClock(mix, voice, mix.sampled);
  };
  return {
    mixNow: () => mix.sampled,
    settleParked: (voice) => {
      if (settleParked(mix.transport, voice)) mix.gpuRetired?.(voice);
    },
    restoreClock,
    prepareClock: (voice) => {
      const sleep = slept.get(voice);
      slept.delete(voice);
      if (
        sleep !== undefined &&
        mix.sampled === sleep.frame &&
        mix.wokeTo === sleep.wake &&
        voice.anchorNow === sleep.moved
      ) {
        // Another write in this sleep reads the clock before the wake moved its anchor.
        voice.anchorNow = sleep.anchor;
        if (voice.clockSince === sleep.moved) voice.clockSince = sleep.anchor;
        undozed(voice);
        redated(voice, sleep.wake, sleep.frame);
        voice.dozedAt = sleep.anchor;
      }
      restoreClock(voice);
    },
    nowFor: (voice) => {
      if (Number.isNaN(mix.sampled)) return voice.start;
      // One that has left stands where it left, on a clock that runs on without it.
      const left = voice.state === 'done';
      const local = !left
        ? localNow(mix, voice)
        : voice.owner === null
          ? voice.doneAt
          : heldAt(voice, voice.doneReading ?? ownerReadingAt(voice.owner, voice.doneAt));
      return Number.isFinite(local) ? local : voice.start;
    },
    anchored: (voice, at) => {
      if (!dozes(mix)) return;
      // The first change in a sleep: the stints written and rebuilds made from here on are the sleep's.
      if (Number.isNaN(voice.dozedAt)) {
        voice.dozedStints = stintCount(voice.stints);
        voice.dozedRebuilds = voice.rebuilds;
      }
      voice.dozedAt = at;
      voice.dozedSeq = mix.transport.seq;
    },
    settled: (voice) => {
      const anchor = voice.dozedAt;
      if (Number.isNaN(anchor)) return;
      const anchored = voice.anchorNow === anchor;
      doze(mix, voice);
      if (anchored && !Number.isNaN(mix.wokeTo) && voice.anchorNow !== anchor)
        slept.set(voice, { frame: mix.sampled, wake: mix.wokeTo, anchor, moved: voice.anchorNow });
    },
    changed: (voice, clock = false) => {
      mix.frame = nextFrame();
      if (clock) voice.returnFrom = Infinity;
      reorigin(mix, voice, mix.sampled);
      // Its children's marks read its clock, so they move with it.
      if (voice.holding !== null)
        descendants(voice, (v) => {
          if (clock) v.returnFrom = Infinity;
          reorigin(mix, v, mix.sampled);
        });
      mix.markIx.clockMoved(mix, voice);
      noted(mix, voice);
      // A write before it starts can leave it no first pass, or give it one, which a lane judges by.
      if (clock && voice.holding === null && voice.beginless !== (voice.offLane === 'back'))
        mix.lanes?.invalidate();
      mix.lanes?.refill();
      if (!clock) return;
      for (let owner: Voice<I, O> | null = voice; owner !== null; owner = owner.owner)
        if (
          owner.state === 'live' &&
          owner.holding?.returning &&
          !ownerKeeps(owner, mix.sampled) &&
          !lingers(owner, mix.sampled)
        )
          releaseOwner(mix, owner, mix.sampled);
    },
    // A delta read before an owner's seek, or a hit booked, is not taken as standing after it.
    sought: (voice, rebuild, ahead) => {
      if (ahead && voice.holding !== null) {
        mix.leapt ??= new Set();
        if (!mix.leapt.has(voice) && mix.opts.history !== undefined) leap(mix, voice);
        mix.leapt.add(voice);
      }
      if (rebuild) voice.rebuild(mix.sampled);
      let doubt = seekDoubt(mix, voice, rebuild);
      if (voice.holding !== null)
        descendants(voice, (v) => {
          if (shifts(v)) restoreFitClock(mix, v, mix.sampled);
          v.seeks++;
          if (rebuild) {
            v.rebuild(mix.sampled);
            // A seek back puts the count back, and with it which clocks the records step from.
            noteControls(mix, v);
          }
          const d = seekDoubt(mix, v, rebuild);
          if (RANK[d] > RANK[doubt]) doubt = d;
          // A part the seek took its owner to starts now, as a voice cued at its start does,
          // where it would wait for a frame that moves the clock; a read back finds it started.
          const owner = v.owner as Voice<I, O>;
          if (
            v.state === 'pending' &&
            !Number.isNaN(mix.sampled) &&
            owner.fitting === null &&
            starts(v, ownerReading(owner, mix.sampled), mix.sampled)
          )
            begin(mix, v, mix.sampled);
          schedule(mix, v);
        });
      return doubt;
    },
    fadeAsks: (voice, fade) => fadeAsks(mix, voice, fade),
    fade: (voice, opts) => fadeVoice(mix, voice, opts),
    rise: (voice, opts) => beginRise(mix, voice, opts ?? {}),
    cutQuiet: (voice) => {
      if (!voice.quietAt(nowFor(mix, voice))) return false;
      retire(mix, voice);
      return true;
    },
    release: (voice) => release(mix, voice),
    weightOf: (voice, subject) => subjectWeight(mix, voice, subject),
    landed: (voice) => readHandle(mix, () => landed(mix, voice, mix.sampled)),
    landsIn: (voice) => readHandle(mix, () => landsIn(mix, voice, mix.sampled)),
    read: (voice, subject, at) =>
      readHandle(mix, () => {
        if (voice.motion !== undefined && !mix.aims(voice, subject)) return undefined;
        return readOf(mix, voice, subject, voice.patch.writes[0] as never, at);
      }),
    taping: () => taping(mix),
    writable: (what) => {
      refuseInRead(mix, what);
      mix.attached();
    },
    hush: () => {
      mix.transport.hushed++;
    },
    unhush: () => mix.transport.unhush(),
    beginCall: (asks) => mix.beginCall(asks),
    endCall: (was) => mix.endCall(was),
    record: (h, label, again) =>
      record(mix, label, (stage) => {
        const to = stage.mix(mix);
        if (to === mix) {
          // A voice cued inside `Mix.call` is made again, under its id, as the call plays again.
          const v = VoiceHandle.voiceOf(h);
          const now = v === null ? undefined : cuedById(mix, h.id);
          again(now === undefined || now === v ? h : (handle(mix, now) as VoiceHandle<I, O>));
        } else if (to !== undefined) {
          const voice = cuedById(to, h.id);
          if (voice !== undefined) again(handle(to, voice) as VoiceHandle<I, O>);
        }
      }),
  };
}

/** The weight a live or projected fold kept for this voice and subject. */
export function subjectWeight<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): number {
  if (voice.state === 'done') return 0;
  if (voice.holding !== null) return voice.subjects.get(subject)?.weight ?? 0;
  const slot = mix.lanes === null ? -1 : slotOf(mix, subject);
  if (voice.laned && mix.lanes !== null) {
    const w = mix.lanes.weightOf(voice.id, slot);
    if (w !== undefined) return w;
  }
  const held = voice.sharing
    ? undefined
    : (voice.subjects.get(subject) as Subject<unknown> | undefined);
  // A voice that stopped sharing makes a subject's record at its next read, from what it kept.
  if (held !== undefined) return held.weight;
  return mix.share === null ? 0 : mix.share.weightAt(voice, slot);
}
