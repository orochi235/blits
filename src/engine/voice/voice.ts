import type { Channel, FadeSpec, FitResult, Handle, OffLane, Patch } from '../../types.js';
import { type Curve, curve, lastStepOf } from '../../values/motion/easing/easing.js';
import { type Remapped, remapFor } from '../../values/motion/easing/remap.js';
import { motionOf } from '../../values/motion/motion.js';
import type { Loan, Motions } from '../../values/motion/motions.js';
import {
  type Built,
  builtFor,
  channelLerpCall,
  intosOf,
  type Scratch,
} from '../../values/motion/patch.js';
import { warnOnce } from '../../warn.js';
import { isMean } from '../fold/mean.js';
import { type AxisWeights, axisWeights } from '../fold/vec/axes.js';
import { rotationsOf } from '../fold/vec/members.js';
import { begunEarly, type Cut, within } from '../history/seek/cut.js';
import type { SeekEffects } from '../history/seek/effects.js';
import type { Leavings } from '../history/seek/leavings.js';
import { Filled, Store } from '../history/seek/store.js';
import type { Seat } from '../lanes/crowd/seat.js';
import type { Arc } from '../marks/arcs.js';
import type { Blend } from '../mix/signals/blend.js';
import type { Bound } from '../mix/signals/bound.js';
import { turnExitAt } from '../mix/turn-exit.js';
import type { Named } from '../subject/named.js';
import type { Parting, Snap, Subject } from '../subject/subject.js';
import type { Cued } from '../time/anchor.js';
import {
  backsWith,
  type Clock,
  elapsedWith,
  passesOf,
  rateWith,
  rebaseWith,
  spanOf,
} from '../time/clock.js';
import { boundsCue } from '../time/cue-layer.js';
import type { Claim } from '../time/fit.js';
import { lastRunBack, nextReach } from '../time/map.js';
import { type Earlier, stintsGiven } from '../time/old-clocks.js';
import { hasStarted } from '../time/origin.js';
import {
  childPlayed,
  Holding,
  heading,
  keeps,
  ownedElapsed,
  ownerPatch,
  ownerReading,
  plays,
  starts,
  turnedBack,
} from '../time/owner.js';
import type { ReducedSwitches } from '../time/reduced.js';
import type { NextAnnouncement, NextReading, ResolvedTime, Source } from '../time/resolve.js';
import type { Bounds, BoundsChange } from '../time/span-staggers.js';
import { type Fitting, lingers } from '../time/spans.js';
import type { Stalls } from '../time/stalls.js';
import { forgetStart } from '../time/started.js';
import { type Ran, ranOn, type Stint, stintCount, stintsBy, undozed } from '../time/stints.js';
import { type StopChange, stopChanged } from '../time/stops.js';
import type { Woke } from '../time/transport/doze.js';
import type { DrivePoint } from '../time/transport/drive.js';
import type { Group } from './gone/filed.js';
import { PartedSubjects } from './parted.js';
import type { Early } from './records/early.js';
import { Ref } from './ref.js';
import { VoiceSetting } from './setting.js';
import type { Asked } from './stagger/asked.js';
import type { Staggers } from './stagger/staggers.js';
import { writesChannel } from './writes.js';

export const none: readonly string[] = Object.freeze([]);

/** A voice's clock, weight and fade from one mix time on, kept under `history`. */
export interface Controls extends Clock {
  dropOrder?: number;
  /** `rebuilds` when its clock was made; absent from a store written before it was kept. */
  clockRebuilds?: number;
  /** Absent with no rebuild, and from a store written before it was kept. */
  rebuiltAt?: number;
  rateWritten?: boolean;
  skipped?: boolean;
  opensBack?: boolean;
  pendingSeek?: boolean;
  openingElapsed?: number;
  pendingKeep?: boolean;
  at: number;
  /** The frame it was made in. */
  seq: number;
  weight: number;
  out: Ramp | null;
  back: Rise | null;
  stalls?: Stalls | null;
  /** Where its anchors had placed it then: start, and the start of an anchored fade out. */
  start: number;
  startFloor?: number;
  /**
   * What its anchored `earliest` answered at its span's last fit, null where it had no answer.
   * Absent without one, and from a store written before a voice kept it.
   */
  floorSeen?: number | null;
  floorSeenAt?: number;
  fitBounds?: Bounds;
  fitLimit?: Claim['limit'];
  outAt: number;
  /** A fade the host set for `outAt`: its ramp, NaN for the voice's own `fade.out`. */
  outOver: number;
  outSet: boolean;
  outOnDrive?: DrivePoint;
  rebuilds: number;
  /** An arc's hold. */
  hold: number;
  /** Absent for one its arc never holds, and from a store written before a voice kept it. */
  stopsAt?: number;
  stopChanges?: readonly StopChange[];
  /** Absent with no release, and from a store written before an arc kept it. */
  released?: Release | null;
  /** Absent with motion never reduced, and from a store written before an arc kept it. */
  stilled?: ReducedSwitches | null;
  /** Made in a sleep: the anchor the wake moves to the next sync, and how many stints and rebuilds came before it. */
  dozedAt?: number;
  dozedStints?: number;
  dozedRebuilds?: number;
  /** The frame a sleeping arc was released in. */
  releaseOnWake?: number;
  /** How many stints the voice had been given then, and which it ran on; absent from a store written before it kept them. */
  given?: number;
  stint?: number;
  /** What a list let go of since has lost of the stint it ran on; absent where its clock says it all. */
  ran?: Ran;
  /** In a store 2.0.0 or before wrote, how many clocks it had left, the clocks replaced, and those its owner ran back before. */
  past?: number;
  earlier?: Earlier | null;
  later?: Earlier | null;
  /** A span's end and how its fit came out; absent for any other voice. */
  /** Its `left` is absent from a store written before a span kept it. */
  fitted?: { end: number; report: FitResult; left?: number; waiting?: boolean } | null;
  /** A join's last answer by its path in the authored spec. Older snapshots omit it. */
  answers?: ReadonlyMap<string, number | ResolvedTime | NextAnnouncement | NextReading> | null;
  /** Whose marks its anchors answered with, by their paths. Absent for none, and from a store written before a voice kept them. */
  sources?: ReadonlyMap<string, Source>;
  /** Absent for a voice no span has laid after another, and from a store written before a voice kept it. */
  laid?: Laid;
  /** Shows in its own frame: made by a sync, or before anything read the mix that frame. */
  sync: boolean;
}

/** What a span's fit laid a child after, as it last placed the child still to start. */
export interface Laid {
  /** The id of the child before it in the fit's order. */
  readonly after: number;
  /** When that one lets it go, ms on the span's clock; NaN while the child waits unplaced. */
  readonly at: number;
  /** Whether the fit jumped it past that order. */
  readonly jumped: boolean;
}

const noSend = (): void => {};

/** Whether a span's fit waits on an anchor for where this voice may start. */
export const anchoredEarliest = (spec: { readonly earliest?: unknown }): boolean =>
  spec.earliest !== undefined && typeof spec.earliest !== 'number';

interface Writing {
  readonly slots: number[];
  readonly lerps: Channel<unknown>['lerp'][];
  readonly meanWrites: readonly { key: string; channel: Channel<unknown> }[] | undefined;
  readonly lerpCalls: Channel<unknown>['lerp'][];
}

/** By a mix's `slotOf`, the slots and lerps of a patch writing one channel, shared by its voices. */
const writings = new WeakMap<Map<string, number>, Map<string, Writing>>();

function writing(
  writes: readonly PropertyKey[],
  slotOf: Map<string, number>,
  channels: readonly Channel<unknown>[],
): Writing {
  if (writes.length !== 1) return written(writes, slotOf, channels);
  let known = writings.get(slotOf);
  if (known === undefined) {
    known = new Map();
    writings.set(slotOf, known);
  }
  const key = String(writes[0]);
  let found = known.get(key);
  if (found === undefined) {
    found = written(writes, slotOf, channels);
    known.set(key, found);
  }
  return found;
}

function written(
  writes: readonly PropertyKey[],
  slotOf: Map<string, number>,
  channels: readonly Channel<unknown>[],
): Writing {
  const slots = writes.map((k) => slotOf.get(String(k)) as number);
  const writtenChannels = slots.map((slot) => channels[slot] as Channel<unknown>);
  const meanWrites = [];
  for (let i = 0; i < slots.length; i++) {
    const channel = writtenChannels[i] as Channel<unknown>;
    if (isMean(channel)) meanWrites.push({ key: String(writes[i]), channel });
  }
  return {
    slots,
    lerps: writtenChannels.map((channel) => channel.lerp),
    lerpCalls: writtenChannels.map(channelLerpCall),
    meanWrites: meanWrites.length > 0 ? meanWrites : undefined,
  };
}

/** A release of an arc's hold: when it took effect, mix time, and whether the clock then read where the hold ends. */
export interface Release {
  readonly at: number;
  readonly past: boolean;
  /** An exit waits for a forward crossing if its arc was reversing at release. */
  readonly back?: true;
}

export interface Ramp {
  /** Begun by a host fade that superseded the authored exit anchor. */
  host?: boolean;
  /** A timed fade requested by its handle, whose span refits at the historical clock reading. */
  authored?: boolean;
  /** The owner's readings on the clock that dated this fade. */
  readings?: { at: number; endAt: number; out: number; end: number };
  from: number;
  at: number;
  over: number;
  rest: boolean;
  /** A drop or part removed the last subject this fade at rest was waiting for. */
  restEmptied?: boolean;
  /** The arc part this fade first interrupted, before later clock changes. */
  arcPart?: 0 | 1 | 2;
  /** Natural end of a plain owner retired by this fade, before it dropped its children. */
  ownerEnd?: number;
  /** Begun as its passes ran out, not by the host or its placement; absent from an older store. */
  ran?: boolean;
  /** Begun while the mix slept: a ramp from the next sync's time takes its place. See `Waking`. */
  waking?: boolean;
  /** As `Waking.woke`. */
  woke?: Woke;
  /** As `Waking.cut`. */
  cut?: boolean;
  deadline?: number;
  /** Begun where the voice ran back to its start, whose first frame it holds through the fade. */
  back?: boolean;
  /**
   * Begun where an owner's clock ran back to its start as its own clock ran on to its end: it
   * holds the frame it was cued at, its last, through the fade.
   */
  opening?: boolean;
  /**
   * Begun where the passes of a voice an owner holds under history ran out: faded, it stays live
   * and quiet with its owner, which brings it back by taking its clock back into its passes.
   */
  stays?: boolean;
  /** For one that `stays`, the least and longest stagger it ran out by: one met since is none it played. */
  soon?: number;
  late?: number;
}

/**
 * A climb back from a fade out that was turned around: from `from`, the place along the fade's
 * curve it had reached, at mix time `at`, rising at the whole curve per `over` ms.
 */
export interface Rise {
  from: number;
  /** Weight from a preceding rise, released over this rise. */
  gain?: number;
  at: number;
  over: number;
  /** As `Ramp.waking`. */
  waking?: boolean;
  /** As `Waking.woke`. */
  woke?: Woke;
  /** As `Waking.cut`. */
  cut?: boolean;
}

/** A subject that left a motion voice's `met` in frame `seq`, met first in frame `met`: -1 unknown. */
export interface MetRead<I> {
  readonly subject: I;
  readonly seq: number;
  met: number;
}

export class Voice<I, O> {
  state: 'pending' | 'live' | 'frozen' | 'fading' | 'done' = 'pending';
  rate: number;
  rateWritten = false;
  weight: number;
  /**
   * elapsed = anchorElapsed + the rate integrated from anchorNow, rebased on a rate change or a seek.
   * Without a ramp the rate is constant; with one it moves linearly from `from` to `to` over `over`
   * mix ms starting at the anchor, and holds `to` after.
   */
  anchorNow: number;
  anchorElapsed = 0;
  /** Where the voice opens, even if a fit has jumped its clock to its end. */
  openingElapsed = 0;
  ramp: Clock['ramp'] = null;
  out: Ramp | null = null;
  /** A fade out turned around, still climbing back; null once back in, or never turned. */
  back: Rise | null = null;
  /**
   * Where its fade in stood still under a fade out later turned around; null where it never did.
   * Replaced, never changed, so a noted copy stays good.
   */
  stalls: Stalls | null = null;
  subjects = new Store<I, Subject<unknown>>();
  /** The subjects its spec names, or null where it names none. */
  readonly named: Named<I> | null;
  /** The group the mix's `named` index files it in, where it names many subjects; see `Filed`. */
  group: Group<unknown> | null = null;
  /** The group the mix's index of gone voices files it in; see `Filed`. */
  goneGroup: Group<unknown> | null = null;
  /** Kit slot of each channel the patch writes, in `writes` order. */
  readonly slots: number[];
  /** Mean inputs that need an owned value when the role fold stages reads. */
  readonly meanWrites: Writing['meanWrites'];
  /** By kit slot, the spec's `axes`: the weight it gives each axis of a `vec`; null with none. */
  readonly axes: AxisWeights | null;
  /** The stops built ahead of time, for a `keys` patch. */
  readonly built: Built | null;
  /** The kit's `lerp` for each channel the patch writes, which keyed stops interpolate through. */
  readonly lerps: Channel<unknown>['lerp'][];
  readonly lerpCalls: Channel<unknown>['lerp'][];
  /** Per keyed channel, the in-place form of the lerp its stops take, where it has one. */
  readonly intos: ReturnType<typeof intosOf> | undefined;
  /** Per keyed channel of a retarget, the first axis of each rotation it holds. */
  readonly rotations: (readonly number[])[] | undefined;
  /**
   * The arrays keyed reads interpolate into: one set for the voice, not one per subject, since 10k
   * subjects' worth of long-lived arrays costs more in cache misses than allocating them did.
   */
  scratch: Scratch = [];
  /** The record whose delta holds `scratch`'s arrays; any other's must be read again to be handed out. */
  holder: Subject<unknown> | null = null;
  /** Whether its channels run as lanes this frame, so the general fold passes it by. */
  laned = false;
  /** Why qualification left it off lanes, for the general path. */
  offLane: OffLane | undefined = undefined;
  /** The last qualification reported by `describe`, even when the lane has been cleared. */
  laneDecision: true | OffLane | undefined = undefined;
  /** Its crowd row, while its channels run in a crowd. */
  seat: Seat<I, O> | null = null;
  /**
   * How many times it has been sought or touched, so a delta read before either is not handed out
   * after it.
   */
  seeks = 0;
  /** The lifetime seek count when this voice most recently entered at its cue. */
  cueSeeks = 0;
  /** Whether the host has written to its handle, so it no longer plays as it was cued. */
  written = false;
  /**
   * How many of `seeks` were the mix's `touch`, which moves no clock, or a span's fit placing the
   * voice before it has played, which jumps nothing it showed.
   */
  touches = 0;
  /** How many times its clock has jumped, which a booker counts hits again from. */
  get jumps(): number {
    return this.seeks - this.touches;
  }
  /** `jumps` as the mix's latest seek back left it, which a record it puts back later is marked with. */
  seekJumps = 0;
  /** Seeks that rebuild state; a record stamped with fewer makes its state again before stepping. */
  rebuilds = 0;
  /**
   * `rebuilds` when the clock it runs on was made. Below `rebuilds`, an owner running back put it
   * back on a clock from before the seek that rebuilt its records, which ran none of them.
   */
  clockRebuilds = 0;
  /** The mix time of the last of `rebuilds`; -Infinity for none. */
  rebuiltAt = Number.NEGATIVE_INFINITY;
  /** A handle seek while waiting also sets the frame held before starting. */
  pendingSeek = false;
  pendingKeep = false;
  clockSince: number | undefined;
  lastWay = 1;
  /** Whether its span's last fit jumped it to its end, which leaves it no time in that fit. */
  skipped = false;
  /** What its `earliest` answered at its span's last fit, span ms; NaN while unknown or absent. */
  floorSeen = Number.NaN;
  floorSeenAt = -Infinity;
  /** The next return into its passes while quiet, predicted by its clocks from this time. */
  returnFrom = Infinity;
  returnsAt = Infinity;
  /** Whether its patch has kept state on a record through `setting.keep`, which makes it stateful. */
  keeping = false;
  /** `calls` for it, which never changes: undefined until first asked. */
  callsLane: boolean | undefined = undefined;
  /** Subjects fading out of this voice alone, by the ramp each started; null while none are. */
  parts: Map<I, Parting> | null = null;
  /**
   * Subjects faded out of this voice, by the mix time and frame each left at, and the ramp that
   * took it out, which a seek or a read back into it puts back; null while none have.
   */
  parted: PartedSubjects<I> | null = null;
  /**
   * Under history, the records of subjects that left this voice, by the mix time and frame each
   * left at, while a seek or a read back may reach them; null while none have.
   */
  left: Leavings<I> | null = null;
  readonly ease: Curve | undefined;
  /** How long the fade in can change weight before the curve's final plateau. */
  readonly fadeInMoving: number;
  /** How many passes its `loop` plays, worked out once. */
  readonly passes: number;
  /** Ms one pass lasts on its clock: its patch's, or its remap's length. */
  readonly duration: number;
  /**
   * What its clock runs through: for a voice, from a pass's phase to the time its patch is read at;
   * for an owner, from its own clock to the one its children run on. Null for none.
   */
  readonly remap: Remapped | null;
  /** Voice ms its passes last, Infinity for a patch with no passes or a loop for good. */
  readonly span: number;
  /** The state behind a motion patch, undefined for any other. */
  readonly motion: Motions<I> | undefined;
  /** The starting velocities lent by a replacement replayed only in this projection. */
  motionLoan: Loan<I> | undefined;
  /**
   * Whether it has no first pass: cued backward with no end to start from, it plays from 0 into
   * the pass before, so no time on its clock is before its start. Never a motion, whose stretches
   * begin at 0.
   */
  beginless = false;
  opensBack = false;
  /** Its `freeze`, for a patch it applies to: motion keeps its target already. */
  readonly freezesBefore: boolean;
  readonly freezesAfter: boolean;
  /** The mix time it first showed: when it was cued, or the first sync after. */
  opened = Number.NaN;
  /** An owner’s direction can change or pause within the frame being visited. */
  bendsClock = false;
  /** Whether it opened with its start still ahead, showing before it: its fade in counts from `opened`. */
  waitedShown = false;
  startFloor = -Infinity;
  /** Whether no delta its patch's `at` returned has been checked against `writes` yet. */
  unchecked = true;
  /** What the due queue's heap and the mark index hold it by: see `Ref`. */
  ref: Ref<Voice<I, O>> = new Ref<Voice<I, O>>(this);
  /** Which of its entries in the mix's due queue is current; older ones are skipped when popped. */
  dueToken = 0;
  /** Heap entries still referencing this voice, including entries superseded by schedule. */
  dueEntries = 0;
  /** Which of its entries in the mix's mark index are current; older ones are skipped. */
  markToken = 0;
  /** How many entries it has at `markToken`. */
  markCount = 0;
  /** Whether it waits in the mark index's list of voices to work out again. */
  markDirty = -1;
  /** The mark index's epoch while it is in the mix's lists, -1 once it has left them. */
  marksIn = -1;
  /** Its records whose origin was still ahead when last worked out; null while none are. */
  early: Early | null = null;
  /**
   * A motion voice's subjects met inside their stagger and not yet found read since it ran out,
   * which `still` asks after. Unlike `early` it outlives a seek back, whose records come back only
   * as something reads them, their reads forgotten; null while none are.
   */
  met: Set<I> | null = null;
  /** Under history, those `still` found read, with the frame it did, for a seek back before it. */
  metRead: MetRead<I>[] | null = null;
  /**
   * Under history, an owner's seeks forward after frame `seq`, with the voices under it that were
   * yet to start, which the next frame passes in order: a seek back to that frame does so again.
   */
  leaps: { seq: number; at: number; pending: Voice<I, O>[] }[] | null = null;
  /** The clocks it has been given, less those let go of, in the order they were written; null until one is replaced. */
  stints: Stint[] | null = null;
  /** Which of them it runs on, by its `n`. */
  stint = 0;
  /** Its `setting` once a read calls for it; null from the cue until then. */
  settingMade: VoiceSetting<I, O> | null = null;
  /** The `host` its setting gives. */
  settingHost: unknown;
  /** What its setting's `send` calls. */
  settingSend: (event: unknown) => void;
  /** Every subject this voice has been asked about, so a handover knows when it is finished. */
  seen = 0;
  /** How many records it has made, which unlike `seen` no record let go of takes back. */
  made = 0;
  /** The longest stagger of any subject seen, so a finite loop waits for the last of them. */
  latest = 0;
  /** The least stagger of any subject seen, 0 or below, which a voice running back ends at. */
  soonest = 0;
  /** Every growth of this child's known stagger bounds, shared immutably with copies. */
  boundsHistory: readonly BoundsChange[] | null = null;
  /** Bounds used in its span's last successful fit. */
  fitBounds: Bounds | null = null;
  fitLimit: Claim['limit'];
  restedCount = 0;
  followersMoving = 0;
  followersRebuilt = 0;
  /** Counts resets of rest flags within a read ahead, including when no record has been filled yet. */
  restEpoch = 0;
  restedRecords: Set<Subject<unknown>> | null = null;
  /** Whether a seek back to before its cue has it out of the mix, until the mix plays the cue again. */
  parked = false;
  /** The mix time it was cued at; -Infinity before the first sync. */
  cuedAt = Number.NEGATIVE_INFINITY;
  /** Where this cue first ran on the host clock of a drive. */
  cuedOnDrive: DrivePoint | undefined;
  /** The owner's child clock when this voice was cued. */
  cueOwnerTime: number | undefined;
  /** The order of the last clock written before it was cued: see `Stint.order`. Absent from an older store. */
  cuedAfter: number | undefined;
  /** Its start had arrived by the time its cue was placed. */
  joinedPlaying = false;
  /** The frame it was cued in. */
  cuedSeq = Number.NEGATIVE_INFINITY;
  cuedDrop = 0;
  /**
   * The frame it last went live in, Infinity while pending: a seek of an owner back before its
   * start leaves it live, which a read back by its clock alone would take for still to start.
   */
  begunSeq = Number.POSITIVE_INFINITY;
  /** The mix time it left at, which a fade or seek given a time already passed puts behind now. */
  doneAt = Number.POSITIVE_INFINITY;
  doneReading: number | undefined;
  /** The frame its leaving was decided in, which a seek or read back partitions by. */
  doneSeq = Number.POSITIVE_INFINITY;
  doneDrop = 0;
  /** The mix time of that frame, later than `doneAt` for a leaving put behind now. */
  decidedAt = Number.NEGATIVE_INFINITY;

  /**
   * The mix's own clock that ran up to `doneAt`, which a rate set since does not change, and without
   * history the mix lets go of. Null until it leaves, and for one put back from a history store.
   */
  leftOn: Clock | null = null;

  /** The latest mix time a seek or read back to finds it still playing. */
  get reachedTo(): number {
    return this.doneAt > this.decidedAt ? this.doneAt : this.decidedAt;
  }
  /** Under `history`, its controls after each change, oldest first. */
  log: Controls[] | null = null;
  /** Under `history`, its controls as `cue` left them, which a voice parked by a seek takes back. */
  first: Controls | null = null;
  /** Where an anchored `out` or `end` puts its fade's start, mix time; Infinity until known. */
  outAt = Number.POSITIVE_INFINITY;
  /** The ramp of a fade the host set for `outAt` with `fade({ at })`; NaN for the voice's own. */
  outOver = Number.NaN;
  /** Whether the host set `outAt` with `fade({ at })`, which no anchor moves. */
  outSet = false;
  outOnDrive: DrivePoint | undefined;
  /** The host time a pinned start was given at, NaN for none: a seek back pins it again. */
  pinned = Number.NaN;
  /** The mix's offset when it was cued: a timestamp in its anchor converts at this one. */
  offset = 0;
  /** Numeric anchor edges, converted once from timestamps at the cue. */
  hostStart?: number;
  hostOut?: number;
  /** Cued with no start while its mix slept, so the next sync sets its start. */
  waking = false;
  /** The recorded sleep a cue without an explicit start waits for. */
  sleep: Woke | undefined;
  /** Changed while its mix slept, in what is marked `waking` or its anchor. */
  dozed = false;
  /** The frame a sleeping arc was released in, pending its wake. */
  releaseOnWake: number | undefined;
  /** The anchor a rate change or seek in a sleep set, NaN for none. */
  dozedAt = Number.NaN;
  /** The frame that change was made in. */
  dozedSeq = 0;
  /** How many stints it had been given as the first change of that sleep was made: those after are the sleep's. */
  dozedStints = 0;
  /** Its `rebuilds` as that change was made: a rebuild after is the sleep's. -1 where a store kept none. */
  dozedRebuilds = -1;
  /** Whether its start is still to be fixed by an anchor, so it waits pending. */
  placing = false;
  /** What each member of a join last answered, kept for once its target has left. */
  answers: Map<string, number | ResolvedTime | NextAnnouncement | NextReading> | null = null;
  /** Whose mark each of its anchors last answered with, by path: once a slot settles, what placed it. */
  sources: Map<string, Source> | null = null;
  /** What its span's fit last laid it after; null for none. */
  laid: Laid | null = null;
  /** What each of its anchors' queries has read of each mix's gone voices (`place.ts`'s `Fold`). */
  folds: Map<unknown, WeakMap<object, unknown>> | null = null;
  /** The record `setting.keep` writes to: the one its patch or signal is being called for. */
  keepOn: Subject<unknown> | null = null;
  /** What `setting.keep` holds when called before any record is. */
  ownKept: Map<object, unknown> | null = null;
  /** The blend it is a member of, and which. */
  blend: { of: Blend<I, O>; i: number } | null = null;
  /**
   * Copies the latest seek back cut from its records' lists that no other list holds, for the
   * copies its probes keep next to be written over; null until a seek cuts one.
   */
  spares: Snap<unknown>[] | null = null;
  /** Its `stagger` and `target` answers as a gpu side keeps them; null without one. `park` keeps it. */
  asked: Asked<I> | null = null;
  /** Under history, its `stagger` answers for a seek back to give again; null until it asks one. `park` keeps it. */
  staggers: Staggers<I> | null = null;
  /** The one record of every subject it does not reach. */
  unreached: Subject<unknown> | null = null;
  /** By subject number, a bit set where `unreached` stands for the subject; null until one is. */
  unreachedBits: Uint32Array | null = null;
  /** Whether one record stands for every subject: see `shares` in `everyone.ts`. */
  sharing = false;
  /** Where its signal is declared 0, its cue's `within`, so it is not read there: see `bound.ts`. */
  bound: Bound<I, O> | null = null;
  /** The frames it has played sharing it. */
  shared = 0;
  /** That record, null until a chain first asks and once the voice shares no more. */
  everyone: Subject<unknown> | null = null;
  /** While sharing, by subject number: a bit where a chain has asked about the subject. */
  sighted: Uint32Array | null = null;
  /** While sharing, by subject number: the weight last given the subject on the general path. */
  weights: Float64Array | null = null;
  /**
   * While sharing a patch that is called, by subject number: when it was last called for the
   * subject and at what `seeks`, side by side, and the delta that call gave.
   */
  stamps: Float64Array | null = null;
  deltas: (Record<string, unknown> | null)[] | null = null;
  /** The handle `cue` returned, which `voices` hands back too. */
  handle: Handle<I> | null = null;
  /** With a history store, the key of every subject it has a record of; null without one. */
  keyed: Set<string | number | undefined> | null = null;
  /** For an owner, the voices it holds; null for any other voice. */
  holding: Holding<Voice<I, O>> | null;
  /** The last of `Mixer.ownerMarks` to reach this owner from a voice it holds: see `laneOwnerWeights`. */
  ownerMark = 0;
  /** For a span, its budget and how its children were last fitted; null for any other voice. */
  fitting: Fitting | null = null;
  /** For an arc, how its parts are laid out; null for any other voice. */
  arc: Arc | null = null;
  /** For an arc, how long its hold lasts, ms on its clock: Infinity while open. */
  hold = 0;
  /** For an arc, the release that last ended its hold; null for none. */
  released: Release | null = null;
  /**
   * For an arc, the mix times the frames it played through found motion reduced after, then not, and so
   * on in turn: what a part's blend already over went by. Null while none has.
   */
  stilled: ReducedSwitches | null = null;
  /**
   * For an arc's enter standing in for an active it lacks, where its arc's clock stops it to hold its pose,
   * the enter's end; Infinity for every other voice, and while a fade begun in the enter plays it on.
   */
  stopsAt = Number.POSITIVE_INFINITY;
  stopChanges: readonly StopChange[] | null = null;
  /** For a voice an arc holds, which part it plays: 0 enter, 1 active, 2 exit; -1 for any other. */
  part = -1;
  /**
   * `done` and `played`, made when first asked for, already settled if the voice is: most hosts
   * never await either, and a mix may hold tens of thousands of voices.
   */
  private finished = false;
  private donePending = false;
  private playedPending = false;
  private playedAs: boolean | undefined = undefined;
  /** The mix time `played` was settled at. */
  private playedAt = Number.NaN;
  /** The frame `played` was settled in, so a seek back to before it can open it again. */
  private playedSeq = Number.NaN;
  private donePromise: Promise<void> | null = null;
  private doneSettle: (() => void) | null = null;
  private playedPromise: Promise<boolean> | null = null;
  private playedSettle: ((played: boolean) => void) | null = null;
  /** A projection's copy, which settles nothing. */
  private quiet = false;

  get done(): Promise<void> {
    if (this.donePromise === null)
      this.donePromise =
        this.finished && !this.donePending
          ? Promise.resolve()
          : new Promise((r) => {
              this.doneSettle = r;
            });
    return this.donePromise;
  }

  get played(): Promise<boolean> {
    if (this.playedPromise === null) {
      const as = this.playedAs;
      this.playedPromise =
        as !== undefined && !this.playedPending
          ? Promise.resolve(as)
          : new Promise((r) => {
              this.playedSettle = r;
            });
    }
    return this.playedPromise;
  }

  /** The voice has left: `done` resolves. */
  resolve(effects: SeekEffects | null = null): void {
    if (this.quiet || this.finished) return;
    this.finished = true;
    if (effects === null) this.doneSettle?.();
    else {
      this.donePending = true;
      const clear = () => {
        this.donePending = false;
      };
      effects.defer(() => {
        clear();
        if (this.finished) this.doneSettle?.();
      }, clear);
    }
  }

  /**
   * Its finite loop ended (true) or it left first (false), whichever comes first, noticed at mix
   * time `at`: `played` resolves.
   */
  play(played: boolean, at: number, seq: number, effects: SeekEffects | null = null): void {
    if (this.playedAs !== undefined) return;
    this.playedAs = played;
    this.playedAt = at;
    this.playedSeq = seq;
    if (!this.quiet && effects === null) this.playedSettle?.(played);
    else if (!this.quiet && effects !== null) {
      this.playedPending = true;
      const clear = () => {
        this.playedPending = false;
      };
      effects.defer(() => {
        clear();
        if (this.playedSeq === seq && this.playedAs === played) this.playedSettle?.(played);
      }, clear);
    }
    if (played && this.owner !== null && !this.cueBoundary)
      childPlayed(this.owner, at, seq, effects);
  }

  /** How `played` settled, and the mix time and frame it did; undefined while it has not. */
  get settled(): { played: boolean | undefined; at: number; seq: number } {
    return { played: this.playedAs, at: this.playedAt, seq: this.playedSeq };
  }

  /** Whether `played` settled true, which its owner counted. */
  get passed(): boolean {
    return this.playedAs === true;
  }

  /** Whether `played` settled false: it left before its last pass ended. */
  get unplayed(): boolean {
    return this.playedAs === false;
  }

  /**
   * A seek back to frame `seq`: `done` and `played`, where they settled after it, start over with
   * fresh promises. True where `played` had settled true, which its owner counted.
   */
  reopen(seq: number, dropOrder = Infinity): boolean {
    let unplayed = false;
    if (this.playedAs !== undefined && !(this.playedSeq <= seq)) {
      unplayed = this.playedAs && !this.cueBoundary;
      this.playedAs = undefined;
      if (!this.playedPending) {
        this.playedPromise = null;
        this.playedSettle = null;
      }
    }
    if (
      this.finished &&
      (this.doneSeq > seq || (this.doneSeq === seq && this.doneDrop > dropOrder))
    ) {
      this.finished = false;
      if (!this.donePending) {
        this.donePromise = null;
        this.doneSettle = null;
      }
    }
    return unplayed;
  }

  /**
   * Takes on a set of controls: its clock, weight, fades and where its anchors put it. `log` is the
   * one they are from, which dates the clocks an old store's list.
   */
  take(c: Omit<Controls, 'at' | 'seq' | 'sync'>, log = this.log): void {
    forgetStart(this);
    this.returnFrom = Infinity;
    this.returnsAt = Infinity;
    this.anchorNow = c.anchorNow;
    this.clockSince = c.clockSince;
    this.lastWay = c.lastWay ?? (backsWith(c) ? -1 : 1);
    this.clockRebuilds = c.clockRebuilds ?? c.rebuilds;
    this.anchorElapsed = c.anchorElapsed;
    this.openingElapsed = c.openingElapsed ?? this.openingFor(c);
    this.opensBack = c.opensBack ?? (this.spec.rate ?? 1) < 0;
    this.beginless = this.opensBack && !Number.isFinite(this.span) && this.motion === undefined;
    this.pendingSeek = c.pendingSeek ?? false;
    this.pendingKeep = c.pendingKeep ?? false;
    this.rate = c.rate;
    this.rateWritten = c.rateWritten ?? false;
    const skipped = c.skipped ?? false;
    if (this.skipped !== skipped) this.seeks++;
    this.skipped = skipped;
    this.ramp = c.ramp;
    this.weight = c.weight;
    this.out = c.out;
    this.back = c.back;
    this.stalls = c.stalls ?? null;
    this.start = c.start;
    this.startFloor = c.startFloor ?? -Infinity;
    // With none recorded, a child placed by then had the answer it has now, and one waiting had none.
    if (c.floorSeen !== undefined) this.floorSeen = c.floorSeen ?? Number.NaN;
    else if (c.start === Number.POSITIVE_INFINITY) this.floorSeen = Number.NaN;
    this.floorSeenAt = c.floorSeenAt ?? -Infinity;
    this.outAt = c.outAt;
    this.outOver = c.outOver;
    this.outSet = c.outSet;
    this.outOnDrive = c.outOnDrive;
    this.answers = c.answers == null ? null : new Map(c.answers);
    this.sources = c.sources === undefined ? null : new Map(c.sources);
    this.laid = c.laid ?? null;
    this.rebuilds = c.rebuilds;
    this.rebuiltAt = c.rebuiltAt ?? Number.NEGATIVE_INFINITY;
    this.hold = c.hold;
    if (this.stopChanges !== (c.stopChanges ?? null)) stopChanged();
    this.stopChanges = c.stopChanges ?? null;
    this.fitBounds = c.fitBounds ?? null;
    this.fitLimit = c.fitLimit;
    this.stopsAt = c.stopsAt ?? Number.POSITIVE_INFINITY;
    this.released = c.released ?? null;
    this.stilled = c.stilled ?? null;
    this.dozedAt = c.dozedAt ?? Number.NaN;
    this.dozedStints = c.dozedStints ?? 0;
    this.dozedRebuilds = c.dozedRebuilds ?? -1;
    this.releaseOnWake = c.releaseOnWake;
    if (c.given === undefined) {
      const old = stintsGiven(c, this.owner === null ? this.stints : null, log);
      this.stints = old?.stints ?? null;
      this.stint = old?.stint ?? 0;
      if (old !== null) this.rebuiltAt = old.rebuiltAt;
    } else {
      if (this.stints !== null) this.stints = stintsBy(this.stints, c);
      this.stint = c.stint ?? 0;
    }
    if (c.dozedAt !== undefined && this.stints !== null) undozed(this);
    const fitted = c.fitted;
    if (fitted && this.fitting !== null) {
      this.fitting.end = fitted.end;
      this.fitting.report = fitted.report;
      this.fitting.waiting = fitted.waiting ?? false;
      this.fitting.left = fitted.left ?? Number.NEGATIVE_INFINITY;
    }
  }

  /** Whether its promises have settled as a voice's that has left. */
  get over(): boolean {
    return this.finished;
  }

  /** Parked, and never cued again: `done` resolves, and `played` resolves false. */
  lapse(): void {
    this.play(false, this.doneAt, this.doneSeq);
    this.resolve();
  }

  /**
   * Clears what it played, for `park` in `phase.ts`: it is as `cue` left it, and `done` and
   * `played` start over where they had settled.
   */
  park(): void {
    this.reopen(Number.NEGATIVE_INFINITY);
    this.take(this.first as Controls);
    this.log = null;
    this.subjects = new Store();
    this.keyed = null;
    this.scratch = [];
    this.holder = null;
    this.laned = false;
    this.offLane = undefined;
    this.laneDecision = undefined;
    this.seeks++;
    this.keeping = false;
    this.parts = null;
    this.parted = null;
    this.left = null;
    this.opened = Number.NaN;
    this.waitedShown = false;
    this.startFloor = -Infinity;
    this.floorSeenAt = -Infinity;
    this.returnFrom = Infinity;
    this.returnsAt = Infinity;
    this.dueToken++;
    this.early = null;
    this.met = null;
    this.metRead = null;
    this.leaps = null;
    this.seen = 0;
    this.made = 0;
    // `latest` and `soonest` stay: the staggers it met live end it on replay, read or not.
    this.restedCount = 0;
    this.followersMoving = 0;
    this.followersRebuilt = this.rebuilds;
    this.restedRecords = null;
    this.cuedAt = Number.NEGATIVE_INFINITY;
    this.cueOwnerTime = undefined;
    this.cuedAfter = undefined;
    this.joinedPlaying = false;
    this.cuedSeq = Number.NEGATIVE_INFINITY;
    this.cuedDrop = 0;
    this.begunSeq = Number.POSITIVE_INFINITY;
    this.doneAt = Number.POSITIVE_INFINITY;
    this.doneReading = undefined;
    this.doneSeq = Number.POSITIVE_INFINITY;
    this.doneDrop = 0;
    this.placing = false;
    this.answers = null;
    this.sources = null;
    this.laid = null;
    this.folds = null;
    this.keepOn = null;
    this.ownKept = null;
    this.settingMade = null;
    this.unreached = null;
    this.unreachedBits = null;
    this.sharing = false;
    this.everyone = null;
    this.sighted = null;
    this.weights = null;
    this.stamps = null;
    this.deltas = null;
    if (this.holding !== null) this.holding = new Holding();
  }

  readonly cueBoundary: boolean;
  /** Whether the folds leave out what it gives, though its patch runs. */
  readonly muted: boolean;

  constructor(
    readonly id: number,
    readonly spec: Cued<I, O>,
    readonly patch: Patch<I, O, unknown>,
    readonly fade: FadeSpec,
    now: number,
    public start: number,
    slotOf: Map<string, number>,
    channels: readonly Channel<unknown>[],
    host: unknown,
    send: (event: unknown) => void,
    /** The owner whose clock it runs on, its start included; null for one on the mix clock. */
    public owner: Voice<I, O> | null,
    /** The subjects its spec names, their `stagger` asked; null for one over every subject. */
    named: Named<I> | null,
  ) {
    this.named = named;
    this.cueBoundary = boundsCue(this);
    this.muted = spec.muted === true;
    this.holding = patch === ownerPatch ? new Holding() : null;
    const wrote = writing(patch.writes, slotOf, channels);
    this.slots = wrote.slots;
    this.meanWrites = wrote.meanWrites;
    this.axes = axisWeights(
      spec.axes as Record<string, readonly number[] | undefined> | undefined,
      patch.writes,
      slotOf,
      channels,
    );
    // Every subject's stagger is known at cue, so a finite loop ends by them all, read or not.
    this.latest = this.named?.latest ?? 0;
    this.soonest = this.named?.soonest ?? 0;
    this.built = patch.form === 'keys' && patch.keys ? builtFor(patch, slotOf, channels) : null;
    this.lerps = wrote.lerps;
    this.lerpCalls = wrote.lerpCalls;
    this.intos = this.built
      ? intosOf(
          this.built,
          this.slots.map((slot) => channels[slot] as Channel<unknown>),
        )
      : undefined;
    this.rotations =
      this.built !== null && spec.from === 'current'
        ? this.slots.map((slot) => rotationsOf(channels[slot] as Channel<unknown>))
        : undefined;
    this.ease = fade.ease === undefined ? undefined : curve(fade.ease);
    this.fadeInMoving = (fade.in ?? 0) * lastStepOf(this.ease);
    this.passes = passesOf(spec.loop);
    const owns = patch === ownerPatch;
    this.remap = spec.remap === undefined ? null : remapFor(spec.remap, patch.duration, owns);
    // A remapped voice's passes are the remap's; an owner's remap reaches only its children.
    this.duration = this.remap === null || owns ? patch.duration : this.remap.length;
    this.span = spanOf(this.duration, this.passes);
    this.motion = motionOf<I>(patch);
    const freezes = this.motion === undefined ? spec.freeze : undefined;
    // A voice with no freeze of its own takes its owner's.
    const inherits = freezes === undefined && this.motion === undefined && owner !== null;
    this.freezesBefore =
      owner?.arc != null && this.motion !== undefined
        ? true
        : inherits
          ? owner.freezesBefore
          : freezes === 'before' || freezes === 'both';
    this.freezesAfter = inherits ? owner.freezesAfter : freezes === 'after' || freezes === 'both';
    this.settingHost = host;
    this.settingSend = send;
    this.rate = spec.rate ?? 1;
    this.weight = typeof spec.weight === 'number' ? spec.weight : 1;
    this.anchorNow = start;
    this.openingElapsed = this.anchorElapsed = spec.seek ?? 0;
    this.pendingSeek = spec.seek !== undefined;
    this.poseOpening(true);
    if (now >= start) this.state = 'live';
  }

  /**
   * Reused for every call this voice makes, so it is valid only during the call. Made on first
   * read, so a cue, or a copy for a projection, that nothing probes never pays for its accessors.
   */
  get setting(): VoiceSetting<I, O> {
    this.settingMade ??= new VoiceSetting(this.settingHost, this.settingSend, this);
    return this.settingMade;
  }

  /** Has its setting give another host, as a read back does with the host it kept. */
  takeHost(host: unknown): void {
    this.settingHost = host;
    if (this.settingMade !== null) this.settingMade.host = host;
  }

  /** Recovers the opening from controls or stints written before it had its own field. */
  openingFor(c: {
    skipped?: boolean;
    rate: number;
    ramp: Clock['ramp'];
    anchorElapsed: number;
  }): number {
    if (!c.skipped) return c.anchorElapsed;
    return this.spec.seek ?? this.openingAtRate(c.ramp?.from ?? c.rate);
  }

  /** The default opening before any explicit seek. */
  openingAtRate(rate: number): number {
    return rate < 0 && Number.isFinite(this.span) ? this.span : 0;
  }

  /** Sets the opening of an unstarted voice and poses it there if a fit has not skipped it. */
  poseOpening(cue = false): boolean {
    const rate = this.ramp?.from ?? this.rate;
    const { opensBack, anchorElapsed } = this;
    this.opensBack = rate < 0;
    this.beginless = this.opensBack && !Number.isFinite(this.span) && this.motion === undefined;
    if (!this.pendingSeek) this.openingElapsed = this.openingAtRate(rate);
    if (!this.skipped) this.anchorElapsed = this.openingElapsed;
    if ((!this.pendingSeek && !this.skipped) || cue || rate !== 0)
      this.lastWay = Math.sign(rate) || 1;
    return this.opensBack !== opensBack || this.anchorElapsed !== anchorElapsed;
  }

  /** A seek at mix time `now` has its records made again. */
  rebuild(now: number): void {
    this.clockRebuilds = ++this.rebuilds;
    this.rebuiltAt = Number.isNaN(now) ? Number.NEGATIVE_INFINITY : now;
  }

  /** What its clock reads at mix time `now`, through its owners' clocks. */
  elapsedAt(now: number): number {
    return this.owner === null ? elapsedWith(this, now) : ownedElapsed(this, this.owner, now);
  }

  /** The mix time its clock reads `elapsed`, inverting `elapsedAt`; Infinity where it never will. */
  timeAt(elapsed: number): number {
    return nextReach(this, elapsed);
  }

  /** Whether its clock runs back by its controls: see `backsWith`. */
  get backs(): boolean {
    return this.ramp === null && this.rate === 0 ? this.lastWay < 0 : backsWith(this);
  }

  /** Whether its ramp takes its rate through 0, which turns its clock around partway. */
  get turns(): boolean {
    const r = this.ramp;
    return r !== null && r.from * r.to < 0;
  }

  /**
   * The mix time its passes run out by its controls now: its last pass's end running forward, its
   * first pass's start running back. A reversing ramp gives the edge its first leg reaches,
   * or Infinity where it turns before reaching one.
   */
  endsAt(now: number): number {
    if (this.turns) return turnExitAt(this, now);
    const backward = this.backs !== (this.owner !== null && turnedBack(this));
    const to = this.edge(backward);
    if (!Number.isFinite(to)) return Number.POSITIVE_INFINITY;
    // A stopped clock is due where it stopped once it stands at or past the edge, and never short
    // of it, whichever way it last ran.
    if (this.rate === 0 && this.ramp === null) {
      if (!this.spent(this.anchorElapsed, backward)) return Number.POSITIVE_INFINITY;
      return nextReach(this, to, backward);
    }
    return this.reaches(to);
  }

  /**
   * What its clock reads as its passes run out: its last pass's end, or running back its first pass's
   * start, by the subjects staggered furthest that way. Infinite where they never do.
   */
  edge(back: boolean): number {
    if (back) return this.beginless ? Number.NEGATIVE_INFINITY : this.soonest;
    return this.span + this.latest;
  }

  /** Whether its passes have run out with its clock reading `elapsed`, running `back` or forward. */
  spent(elapsed: number, back: boolean): boolean {
    const to = this.edge(back);
    return Number.isFinite(to) && (back ? elapsed <= to : elapsed >= to);
  }

  /** The mix time its clock reads `elapsed`, by its controls now, through every owner above it. */
  reaches(elapsed: number): number {
    return nextReach(this, elapsed, this.backs);
  }

  /**
   * Its state at mix time `t`, from its clock and fade, once every clock above it is back where it
   * was: a fade begins at once, even one whose ramp starts later, at the voice's start, and one
   * from where an owner under history keeps it ends with it quiet and live. With `cut`, one that
   * had started by then is live, though an owner's seek has put its clock back before its start.
   */
  stateAt(t: number, cut?: Cut): Voice<I, O>['state'] {
    const out = this.out;
    if (out !== null) return out.stays && t >= out.at + out.over ? 'live' : 'fading';
    if (
      !starts(this, this.owner === null ? t : ownerReading(this.owner, t), t) &&
      !(cut !== undefined && within(cut, this.begunSeq, begunEarly(this)))
    )
      return 'pending';
    const elapsed = this.elapsedAt(t);
    if (this.directionAt(t) < 0) {
      if (
        this.freezesBefore &&
        !this.beginless &&
        elapsed <= this.soonest &&
        (this.holding === null || !keeps(this, t))
      )
        return 'frozen';
    } else if (this.freezesAfter && elapsed >= this.span + this.latest) return 'frozen';
    return 'live';
  }

  /**
   * Whether it is kept quiet past its passes at mix time `now`: its passes ran out while an owner
   * held it under history, and its clock has not come back into them. At their very edge it is
   * quiet unless its clock runs into them.
   */
  quietAt(now: number): boolean {
    const out = this.out;
    if (this.state !== 'live' || out?.stays !== true) return false;
    // An owner kept quiet while its children were, rather than run back to its start.
    if (this.holding !== null && out.back !== true) return !plays(this, now) && !lingers(this, now);
    // A fit that skipped it put it at its end at its start, so before its start it plays nothing.
    if (this.skipped && ownerReading(this.owner as Voice<I, O>, now) < this.start) return true;
    const at = this.elapsedAt(now);
    const end = this.span + (out.late ?? this.latest);
    const soon = out.soon ?? this.soonest;
    const way = heading(this, now);
    if (at > end || (at === end && way >= 0)) return true;
    if (this.beginless) return at === Number.NEGATIVE_INFINITY;
    return at < soon || (at === soon && way <= 0);
  }

  /**
   * The mix time its clock last ran back to `elapsed` by `now`, by its controls now or a clock it
   * left since: where a subject `elapsed` into it reached its start. NaN where it has not, and for
   * an owned voice where the stepping interval does not contain the crossing.
   */
  ranBackTo(elapsed: number, now: number, from: number): number {
    return this.beginless ? Number.NaN : lastRunBack(this, elapsed, from, now);
  }

  /**
   * Whether it has yet to start at mix time `now`: pending, or fading out from before its start. One
   * that had begun fades on where it plays, though its owner's clock runs back past its start.
   */
  unstarted(now: number): boolean {
    const state = this.state;
    if (state === 'pending') return true;
    if (state !== 'fading' || this.begunSeq !== Number.POSITIVE_INFINITY) return false;
    return !hasStarted(this, this.owner === null ? now : ownerReading(this.owner, now), now);
  }

  /**
   * A subject's voice time at mix time `now`, `delay` into the voice, before its freezes apply. A
   * voice yet to start reads where it will: its clock is anchored there, and read at any time
   * before would have a voice sought ahead, or running back, play before its start.
   */
  rawAt(now: number, delay: number): number {
    return (this.unstarted(now) ? this.anchorElapsed : this.elapsedAt(now)) - delay;
  }

  /**
   * Whether a subject at `raw` is before its start at mix time `now`: it shows nothing, or its
   * first frame frozen.
   */
  before(raw: number, now: number): boolean {
    // Not `raw < 0`: see `frozenTime` for the clock that reads NaN before its start.
    return (!(raw >= 0) && !this.beginless) || this.unstarted(now);
  }

  /** Whether its subjects' chains link it: it plays, or waits for its start showing its first frame. */
  get linked(): boolean {
    const state = this.state;
    return state !== 'done' && (state !== 'pending' || this.freezesBefore);
  }

  /**
   * Whether a subject before its start shows its first frame: the voice freezes before, or is
   * fading out from where it, or its owner, ran back to its start, as one fading from its end
   * shows its last.
   */
  get holdsFirst(): boolean {
    const out = this.out;
    return this.freezesBefore || (out !== null && (out.back === true || out.opening === true));
  }

  /** While waiting, a seek or a reverse opening holds its starting frame. */
  get readsHeldClock(): boolean {
    return (
      this.pendingSeek ||
      this.out?.opening === true ||
      (this.opensBack &&
        !this.skipped &&
        (this.state === 'pending' ||
          (this.state === 'fading' && this.begunSeq === Number.POSITIVE_INFINITY)))
    );
  }

  /** The direction of travel, retaining the clock's direction while it is held. */
  directionAt(now: number): number {
    return heading(this, now, false, true);
  }

  /** The actual direction of a ramp at this frame decides whether the last pass is still ahead. */
  hidesPastAt(now: number): boolean {
    if (this.freezesAfter) return false;
    return this.directionAt(now) < 0;
  }

  /**
   * Whether a subject before its start shows its first frame at mix time `now`: as `holdsFirst`
   * says, or, once the voice has started, where its clock runs back, so the subject has played its
   * passes and holds their first frame while the voice waits for the others, the mirror of a
   * subject past its end running forward.
   */
  holdsFirstAt(now: number): boolean {
    if (this.holdsFirst) return true;
    return !this.unstarted(now) && this.directionAt(now) < 0;
  }

  /** A subject's voice time at `raw` once the voice's freezes apply; NaN where it shows nothing. */
  shownAt(raw: number, now: number): number {
    // No first pass, but no time at all either while an owner's owner is back before its start.
    if (this.beginless) return raw === Number.NEGATIVE_INFINITY ? Number.NaN : raw;
    if (raw > this.span) return this.hidesPastAt(now) ? Number.NaN : this.span;
    // Asked only before its start: the call boxes `now`, 16 B a subject a frame (`rated`, 2026-12-16).
    if (!(raw >= 0)) return this.holdsFirstAt(now) ? 0 : Number.NaN;
    return raw;
  }

  /** The time a subject at voice time `raw` shows, `early` as `before` says; NaN where it shows nothing. */
  shownTime(raw: number, early: boolean, now: number): number {
    if (!early) return this.shownAt(raw, now);
    if (!this.holdsFirstAt(now)) return Number.NaN;
    return this.readsHeldClock ? this.shownAt(raw, now) : 0;
  }

  /** Records this voice's controls as they stand, from mix time `at` in frame `seq`. */
  note(at: number, seq: number, sync = false, dropOrder = 0): void {
    if (this.log === null) return;
    const ran = ranOn(this, at);
    this.log.push({
      at,
      seq,
      sync,
      dropOrder,
      anchorNow: this.anchorNow,
      clockSince: this.clockSince,
      lastWay: this.lastWay,
      opensBack: this.opensBack,
      clockRebuilds: this.clockRebuilds,
      anchorElapsed: this.anchorElapsed,
      rate: this.rate,
      rateWritten: this.rateWritten,
      skipped: this.skipped,
      pendingSeek: this.pendingSeek,
      openingElapsed: this.openingElapsed,
      pendingKeep: this.pendingKeep,
      ramp: this.ramp,
      weight: this.weight,
      out: this.out,
      back: this.back,
      stalls: this.stalls,
      start: this.start,
      ...(this.startFloor > -Infinity ? { startFloor: this.startFloor } : {}),
      ...(anchoredEarliest(this.spec)
        ? { floorSeen: Number.isNaN(this.floorSeen) ? null : this.floorSeen }
        : {}),
      ...(this.floorSeenAt > -Infinity ? { floorSeenAt: this.floorSeenAt } : {}),
      outAt: this.outAt,
      outOver: this.outOver,
      outSet: this.outSet,
      ...(this.outOnDrive === undefined ? {} : { outOnDrive: this.outOnDrive }),
      ...(this.answers !== null ? { answers: new Map(this.answers) } : {}),
      ...(this.sources !== null ? { sources: new Map(this.sources) } : {}),
      ...(this.laid !== null ? { laid: this.laid } : {}),
      rebuilds: this.rebuilds,
      ...(this.rebuiltAt > -Infinity ? { rebuiltAt: this.rebuiltAt } : {}),
      hold: this.hold,
      ...(this.stopsAt < Infinity ? { stopsAt: this.stopsAt } : {}),
      ...(this.stopChanges === null ? {} : { stopChanges: this.stopChanges }),
      ...(this.fitBounds === null ? {} : { fitBounds: this.fitBounds }),
      ...(this.fitLimit === undefined ? {} : { fitLimit: this.fitLimit }),
      ...(this.released === null ? {} : { released: this.released }),
      ...(this.stilled === null ? {} : { stilled: this.stilled }),
      ...(Number.isNaN(this.dozedAt)
        ? {}
        : {
            dozedAt: this.dozedAt,
            dozedStints: this.dozedStints,
            dozedRebuilds: this.dozedRebuilds,
          }),
      ...(this.releaseOnWake === undefined ? {} : { releaseOnWake: this.releaseOnWake }),
      given: stintCount(this.stints),
      stint: this.stint,
      ...(ran === undefined ? {} : { ran }),
      fitted:
        this.fitting === null
          ? null
          : {
              end: this.fitting.end,
              report: this.fitting.report,
              left: this.fitting.left,
              waiting: this.fitting.waiting,
            },
    });
  }

  /**
   * A copy for a projection: its own setting, which sends nothing, and its own per-subject records,
   * filled from `fill`, or `fill` itself where it is a store. With `controls` it takes those, as the voice stood at an earlier time. With
   * `share`, a voice keeping one record for every subject gives its copy a copy of that one, which
   * a read ahead starts every subject from; `fill` then serves only a copy that shares no more.
   */
  copy(
    fill: ((subject: I) => Subject<unknown> | undefined) | Store<I, Subject<unknown>>,
    controls?: Controls,
    share = false,
  ): Voice<I, O> {
    // A literal keeps the copy in fast mode, where `Object.assign` left it a dictionary that every
    // read in a projection looked up by name.
    const v = { __proto__: Voice.prototype, ...this } as unknown as Voice<I, O>;
    const w = v as unknown as Record<string, unknown>;
    w.subjects = typeof fill === 'function' ? new Filled<I, Subject<unknown>>(fill) : fill;
    v.settingSend = noSend;
    v.settingMade = null;
    if (this.settingMade !== null) v.setting.copyFrom(this.settingMade);
    w.ref = new Ref(v);
    v.keepOn = null;
    v.dueEntries = 0;
    v.ownKept = null;
    v.scratch = [];
    if (v.parts !== null) {
      v.parts = new Map(v.parts);
      for (const [subject, ramp] of v.parts) if (ramp.waking) v.parts.set(subject, { ...ramp });
    }
    if (v.parted !== null) v.parted = new PartedSubjects(v.parted);
    v.holder = null;
    v.bendsClock = false;
    v.laned = false;
    v.seat = null;
    v.log = null;
    if (v.first !== null) v.first = { ...v.first };
    v.staggers = null;
    v.early = null;
    v.restedRecords = null;
    v.followersMoving = 0;
    v.followersRebuilt = 0;
    v.met = null;
    v.metRead = null;
    v.leaps = null;
    v.group = null;
    v.goneGroup = null;
    // A span's fit writes its own, which a read ahead's must not write through to the live span.
    if (this.fitting !== null) v.fitting = { ...this.fitting };
    if (controls) v.take(controls, this.log);
    else {
      if (v.answers !== null) v.answers = new Map(v.answers);
      if (v.sources !== null) v.sources = new Map(v.sources);
    }
    if (v.stints === this.stints && v.stints !== null) v.stints = v.stints.slice();
    v.returnFrom = Infinity;
    v.returnsAt = Infinity;
    v.quiet = true;
    v.unreached = null;
    v.unreachedBits = null;
    const all = share && this.sharing ? this.everyone : null;
    v.sharing = all !== null;
    // Its delta is the live voice's to write into, and a keys voice's is in the live scratch.
    v.everyone =
      all === null ? null : { ...all, delta: null, probed: Number.NaN, from: all.stepped };
    v.sighted = null;
    v.weights = null;
    v.stamps = null;
    v.deltas = null;
    return v;
  }

  rateAt(now: number): number {
    return rateWith(this, now);
  }

  /** Moves the anchor to `now`, carrying what is left of a ramp. */
  rebase(now: number): void {
    rebaseWith(this, now);
  }
}

/**
 * Warns, once a patch outside production, of a key the first delta `voice` read returns outside its
 * patch's `writes`, which the mix drops.
 */
export function checkWrites<I, O>(voice: Voice<I, O>, delta: object | null): void {
  voice.unchecked = false;
  if (delta === null || typeof delta !== 'object') return;
  const { writes } = voice.patch;
  const check = (key: PropertyKey): void => {
    if (!writesChannel(writes, key))
      warnOnce(
        voice.patch,
        `${voice.spec.name ?? `voice ${voice.id}`}'s patch returns ${String(key)} from at(), which is not in its writes, so the mix drops it`,
        'unlisted write',
      );
  };
  for (const key in delta) check(key);
  for (const key of Object.getOwnPropertySymbols(delta))
    if (Object.prototype.propertyIsEnumerable.call(delta, key)) check(key);
}
