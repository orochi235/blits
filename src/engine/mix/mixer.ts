import type {
  ArcHandle,
  ArcSpec,
  BlendMember,
  BlendSpec,
  Booker,
  BookOptions,
  Channel,
  Engine,
  Handle,
  Kit,
  Marked,
  Mix,
  MixOptions,
  MuteOptions,
  Outline,
  OwnerHandle,
  OwnerSpec,
  Patch,
  Projection,
  Sent,
  Signal,
  Sought,
  SpanHandle,
  SpanSpec,
  Tape,
  Timing,
  TimingOptions,
  Trace,
  TraceOptions,
  Value,
  VelocityQuery,
  VoiceSpec,
  Waits,
} from '../../types.js';
import { type Coverage, coverageOf } from '../../values/color/coverage.js';
import { channelUnder, rateOf, velocityUnder } from '../../values/motion/easing/velocity.js';
import type { MotionOwner } from '../../values/motion/laws/stretch.js';
import type { Motions } from '../../values/motion/motions.js';
import { blanks, createExclusive, type Exclusive } from '../fold/blank.js';
import { checkedCatchUp } from '../fold/catch-up.js';
import {
  cacheScalar,
  type LerpInto,
  lerpInto,
  namesOf,
  numericOf,
  Reuse,
  reusesHeld,
  STOCK_BAND,
  type StockScalar,
} from '../fold/channels.js';
import {
  baseFor,
  contribution,
  isRest,
  keyed,
  read,
  slopeFor,
  tick,
} from '../fold/contribution.js';
import {
  apply,
  clamp,
  fold,
  foldDetour,
  folded,
  foldWith,
  type Key,
  linked,
  owedBy,
  passes,
  shared,
} from '../fold/fold.js';
import { type RoleTravel, roleTravelOf } from '../fold/roles/first.js';
import { foldRole, type RoleScratch } from '../fold/roles/role.js';
import { foldRoles } from '../fold/roles/roles.js';
import type { StepBatches } from '../fold/step-batches.js';
import type { SendLog } from '../fold/step-sends.js';
import { turnOf } from '../fold/vec/axes.js';
import { customVecLerp, hasLastMembers, isWide, membersOf } from '../fold/vec/members.js';
import {
  base,
  capped,
  fadeOf,
  horizonFor,
  ownedBy,
  ownerBase,
  Primed,
  prime,
  primeLaned,
  weigh,
  weighOwned,
} from '../fold/weigh.js';
import type { HostLogged, HostTouchFrame } from '../history/host-touches.js';
import { Keys } from '../history/paging.js';
import { replayWake } from '../history/seek/cut.js';
import { seek } from '../history/seek/entry.js';
import type { Places } from '../history/seek/places.js';
import { Store } from '../history/seek/store.js';
import { call, listen, onSeek } from '../history/tape/onseek.js';
import { projectAll, projectStopped } from '../history/tape/project.js';
import { record } from '../history/tape/tape.js';
import { Lanes } from '../lanes/lanes.js';
import type { ColumnLayout } from '../lanes/pull/layout.js';
import { keep } from '../lanes/pull/pull.js';
import type { Probes, Trail } from '../lanes/pull/trail.js';
import { cueArc } from '../marks/arc-cue.js';
import { listed } from '../marks/listed.js';
import { MarkIndex } from '../marks/marked.js';
import { hostOf } from '../marks/marks.js';
import { ScoreIndex } from '../marks/scored.js';
import { timingOf } from '../marks/timing.js';
import { waitsOf } from '../marks/waits.js';
import { Recent } from '../subject/named.js';
import type { Subject } from '../subject/subject.js';
import type { Cued } from '../time/anchor.js';
import { type GridLine, gridOf, gridRevision, sampleOf } from '../time/grid.js';
import { joinGrid, nextFrameAt, tickerNext } from '../time/grid-set.js';
import { PlayedSteps } from '../time/played.js';
import { Fitting } from '../time/spans.js';
import { type Announced, announce } from '../time/transport/announce.js';
import type { Book } from '../time/transport/book.js';
import { type Dozed, type Woke, wakeAt } from '../time/transport/doze.js';
import type { Pace } from '../time/transport/pace.js';
import { throwLater, tickerAdd } from '../time/transport/ticker.js';
import { Transport } from '../time/transport/transport.js';
import { traceMix } from '../trace/trace.js';
import {
  asMember,
  checkCue,
  checkFitted,
  checkPlaced,
  cue,
  cueBlend,
  namedOf,
  ownerOf,
  ownerVoice,
} from '../voice/cue.js';
import { drop, dropIn, releaseIn } from '../voice/drop.js';
import { DueQueue } from '../voice/due.js';
import { fadeAsks, fadeVoice, parting } from '../voice/fade.js';
import { muteFade } from '../voice/fade-options.js';
import { DepartedIndex } from '../voice/gone/departed.js';
import { Filed } from '../voice/gone/filed.js';
import { GoneIndex } from '../voice/gone/gone.js';
import { Outs } from '../voice/gone/revive.js';
import type { HandleHost, VoiceHandle } from '../voice/handle.js';
import { aims, chain, linkable, relink } from '../voice/records/chain.js';
import type { Share } from '../voice/records/everyone.js';
import { held, shownOf, sinceOf, unreachedOf } from '../voice/records/held.js';
import { IdleSweep } from '../voice/records/idle.js';
import { Steps } from '../voice/records/relink.js';
import type { Staggers } from '../voice/stagger/staggers.js';
import { StrayMotions } from '../voice/stagger/stray-motions.js';
import { StraySubjects } from '../voice/stagger/stray-subjects.js';
import { PlayedMotions } from '../voice/stagger/strays.js';
import { none, type Voice } from '../voice/voice.js';
import type { Watching } from './debug/tap.js';
import { gave, historyFor, register, unregister } from './debug/watch.js';
import { describe } from './describe.js';
import { setGain } from './gain.js';
import type { HeldPoses } from './held-poses.js';
import { book, laneHost, readHandle } from './hosts.js';
import { nextFrame } from './move.js';
import { moved, place, plot, put } from './plot.js';
import { probe, pull } from './probe.js';
import { refuseInAnyRead, refuseInRead } from './refuse.js';
import { noteSent, sift } from './sent-frames.js';
import { around } from './signals/around.js';
import { blended, blendOf, laneRead, type RoleKey, shareKept } from './signals/blend.js';
import type { Bound } from './signals/bound.js';
import { roleCopy } from './signals/reading.js';
import { atRest, restful, rests, restsKey, restsLaned, sleepOn, still } from './signals/rests.js';
import { wokenAt } from './signals/signals.js';
import { stopWaiting } from './signals/sleepers.js';
import { touch } from './touch.js';

/**
 * What a mix takes where its options say nothing. Not exported from the package: the suite turns
 * `lanes` off to run every test on the general path, which is what makes each one an equivalence check,
 * and turns `checkMarks` on, so every `marks` answer from the index is checked against a visit to
 * every voice.
 */
export const defaults = { lanes: true, checkMarks: false };

/** The fields of a spec a blend sets for its members or cannot give them, and what to say of each. */
const BLEND_REFUSES = [
  ['patch', 'takes its patches as members, and no patch in its spec'],
  ['weight', 'splits its signal into the weights, and takes no weight in its spec'],
  ['role', 'makes a role of its own, and takes no role'],
  ['within', 'gives no member a bound, and takes no within'],
  ['replaces', 'has members that are alternatives, and replace no voice'],
  ['as', 'does not page and takes no as descriptor'],
] as const satisfies readonly (readonly [keyof BlendSpec<unknown, unknown>, string])[];

// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: every member of `Methods` is installed below
export class Mixer<I, O> implements Mix<I, O> {
  cued: Voice<I, O>[] = [];
  /** Under `history`, voices that have left but that a read back may still reach. */
  gone: Voice<I, O>[] = [];
  goneIx = new GoneIndex<I, O>();
  /** Every voice's marks by the mix time each falls at, which `marks` searches. */
  markIx = new MarkIndex<I, O>();
  scored = new ScoreIndex<I, O>();
  /** Set on a projection's own mixer: it sends nothing, keeps no history, and reads without committing. */
  projecting = false;
  /**
   * Whether an owner keeps a child whose passes ran out with it, quiet, rather than let it leave:
   * under history, and on a projection's copy of a mix under it, which keeps none of its own.
   */
  holdsQuiet = false;
  /** Set on a projection reading back: a subject it has nothing on starts from its voice's start. */
  backward = false;
  /** On a read ahead's copy: the live mix's role band state for a subject, which its chain starts from. */
  rolesAhead: ((subject: I) => ReadonlyMap<RoleKey, Uint8Array> | null | undefined) | null = null;
  /**
   * Set on a read ahead's copy at a known event on the way that was not a frame, as a mark, or a
   * call made after its frame's read: a subject resting there has not met a resting frame, so no
   * `fade({ at: 'rest' })` takes it out there.
   */
  stop = false;
  /** True during a sync, so a control change it makes is recorded as showing in that frame. */
  moving = false;
  /** Whether the frame this mix last moved in brought it to a new mix time. */
  arriving = false;
  /**
   * Whether a probe or pull has read the mix since its clock last moved. A control change made
   * before that shows in this frame live, so it is recorded as showing in it.
   */
  looked = false;
  /** As `Mix.played`: what syncs have played, each capped by `maxDt`. */
  played = 0;
  /** The steps `played` counted last, for `playedSince`. */
  readonly playedSteps = new PlayedSteps();
  /**
   * Under `history` with `inputs`, the host fields patches read, copied each frame they changed. In
   * a projection reading back, the copy in force then.
   */
  hostLog: HostLogged[] = [];
  /** The frame `hostLog` is up to date with; -1 for none, as after a touch of the whole mix. */
  hostRead = -1;
  hostTouches = new Map<number, HostTouchFrame<I>>();
  hostFor: ((subject: I) => unknown) | null = null;
  /** Changes to host fields the GPU buffers use, which may outlast one mix frame. */
  fieldRevision = 0;
  hostThen: { fields: Record<string, unknown> } | undefined;
  /** Each subject's last two poses and when they were probed, for `from: 'current'`. */
  sampleOrder = 0;
  lastPoses = new Store<
    I,
    {
      pose: O;
      at: number;
      order?: number;
      seq?: number;
      prev: O | undefined;
      prevAt: number;
      prevOrder?: number;
      prevSeq?: number;
    }
  >();
  /** The clock this mix plays on, which also holds its tape and the marks announced on it. */
  readonly transport: Transport;
  /** Its place among the mixes on its transport, in the order they joined. */
  slot = -1;
  /**
   * The clock it reads its time by: its transport, or, taken off it, a copy stopped at the drop.
   * Every read of the time, rate, grid, or announced marks goes through this one, so a dropped mix
   * answers as it stood. `detach` and `attach` alone set it.
   */
  clock: Transport;
  readonly name: string | undefined;
  /**
   * This mix's frame among every mix's: moved by a sync or seek, and by a control change, drop,
   * or touch within one.
   */
  frame = nextFrame();
  /** Pending voices whose start the host gave, by its host time, kept where the rate puts it. */
  pins: Map<Voice<I, O>, number> | null = null;
  /** The bounds of voices within a ball, and the frame `takeBalls` last read them in. */
  readonly balls: Bound<I, O>[] = [];
  ballsAt = Number.NaN;
  wantsPose = false;
  /** `opts.retargets`, read once: a probe into the host's object keeps its pose in `probes`. */
  readonly retargets: boolean;
  /** The pose `pull` folds a subject into where it cannot read straight from the lanes. */
  scratch: O | undefined;
  /** Live voices by the earliest mix time `moveTo` would change each, a binary heap. */
  due = new DueQueue<I, O>();
  /** Voices retired since `moveTo` last pruned them, in the order they retired. */
  retired: Voice<I, O>[] = [];
  /** Visit every voice each sync, as before the due queue; for tests that compare the two. */
  walkAll = false;
  /** Owners sought forward since the last frame, which passes what each seek went past in order. */
  leapt: Set<Voice<I, O>> | null = null;
  /** The last array `pull` read, by position, with each subject's chain head, to skip the lookup. */
  pulled: I[] = [];
  /** The subjects the pull under way was handed, apart from the host's array, which a patch may change. */
  pulling: I[] = [];
  pullDepth = 0;
  pulledHeads: (Subject<unknown> | undefined)[] = [];
  /**
   * Each remembered head's lane slot, -1 at a position with none, and the `version` and `relinks`
   * they were all current at.
   */
  pulledSlots = new Int32Array(0);
  pulledVersion = Number.NaN;
  pulledRelinks = -1;
  /** What `pull` knows of each channel it has written, by name; none until the first pull. */
  pullColumns: Map<string, ColumnLayout> | null = null;
  /** What `pull` wrote in its last two frames before a retarget was cued; see `Trail`. */
  pullTrail: Trail<I> | null = null;
  /** The two latest frames in which a pull wrote poses, across all subjects. */
  pullAt = Number.NaN;
  prevPullAt = Number.NaN;
  /** The poses a host probing into its own object leaves, before a retarget asks for them; see `Probes`. */
  probes: Probes | null = null;
  /** The mix whose kept frames a retarget reads: this one, or the live mix a projection reads ahead of. */
  poseHost: Mixer<I, O> = this;
  /** Counts chains made stale one subject at a time, which `version` does not. */
  relinks = 0;
  /**
   * Read once a sync, before anything moves, so a `reduce` function is not called per voice per
   * subject, and one that throws leaves the move to make again.
   */
  reducedNow = false;
  /** Changes in the frame-sampled reduction setting for catch-up reads. */
  reducedFrames: import('../history/history.js').ReducedFrame[] | null = null;
  /** The mix time its last frame sampled at; -Infinity before the first. */
  movedTo = Number.NEGATIVE_INFINITY;
  /** A committed frame whose voice visit has yet to finish. */
  moveOwed = false;
  /** Something was changed since the last sync, so the next frame may differ from this one. */
  stirred = false;
  /** What `gain` reads: the host's multiplier on every voice's weight, never taped. */
  gained = 1;
  /** What a debugger has the host's reads handed to, by `tap`; null while none watches. */
  watching: Watching<I> | null = null;
  /** Restores GPU sampling state when the tape restores this mix. */
  gpuBack: ((at: number, seq: number) => void) | null = null;
  /** The gpu side's: whether it holds a `target` or `stagger` answer for the subject. */
  gpuAnswered: ((voice: Voice<I, O>, subject: I) => boolean) | null = null;

  /** The gpu side's: told at each `reorigin`, with its `now`. Null with no gpu engine attached. */
  reorigined: ((voice: Voice<I, O>, now: number) => void) | null = null;
  /**
   * The gpu side's: a subject's delay where it folded `voice` in an earlier frame, which the CPU,
   * holding no record of the subject, times a change by. Null with no gpu engine attached.
   */
  unheld: ((voice: Voice<I, O>, subject: I) => number | undefined) | null = null;
  /** The GPU's last committed signal sample when a CPU record first takes over. */
  gpuSample:
    | ((voice: Voice<I, O>, subject: I) => { stepped: number; probed: number } | undefined)
    | null = null;
  /** The GPU side closes here once the mix's close refusal checks have passed. */
  closing: (() => void) | null = null;

  /**
   * The gpu side's: handed each voice cued with a named stagger, to work out its delays' levels
   * ahead of the frame it starts. Null with no gpu engine attached.
   */
  delayed: ((voice: Voice<I, O>) => void) | null = null;
  /** Releases staged GPU timing data when a voice leaves or a tape branch passes it over. */
  gpuRetired: ((voice?: Voice<I, O>) => void) | null = null;
  /**
   * The gpu side's: whether a voice may still move where `restful` cannot see it, a motion the GPU
   * alone folds having met no subject on the CPU. Null with no gpu engine attached.
   */
  unseen: ((voice: Voice<I, O>) => boolean) | null = null;
  /**
   * The gpu side's: the subjects it folds, which a motion may not have numbered, so `landed` asks
   * after them. Null with no gpu engine attached.
   */
  folds: (() => readonly I[]) | null = null;
  /** A registered subject's delay for a GPU fold, including before its first dispatch. */
  foldDelay: ((voice: Voice<I, O>, subject: I) => number | undefined) | null = null;
  /** The gpu side's: told of each subject `drop` lets go of. Null with no gpu engine attached. */
  unmet: ((subject: I) => void) | null = null;
  /** Whether history records each input signal's reads, which `record` keeps. */
  readonly keepsInputs: boolean;
  /**
   * The gpu side's: told where a voice lets go of a subject by a drop or a bringing back, after
   * which the CPU asks its `target` and `stagger` afresh. Null with no gpu engine attached.
   */
  forgot: ((voice: Voice<I, O>, subject: I) => void) | null = null;
  /**
   * The host read `inert` as true since the last sync, so its frame loop may be asleep until a
   * change wakes it; a host that never asks keeps no loop asleep on it.
   */
  asleep = false;
  /** `reading.inputs` at the last sync, so a change reported since shows. */
  inputs = Number.NaN;
  private self: WeakRef<Mixer<I, O>> | null = null;

  /** A signal's input reported a change while the mix slept. */
  nudge(): void {
    this.queueWake();
  }

  /** Stops waiting for an input to report a change. */
  unwait(): void {
    if (this.self !== null) stopWaiting(this.self);
  }

  /** Counts the time slept off every follower on a weight, and stops waiting for an input. */
  roused(): void {
    this.unwait();
    for (const v of this.cued)
      if (typeof v.spec.weight === 'function') wokenAt(v.spec.weight, this.sampled, this);
  }

  /** Something a host call changed while the mix slept waits for the next sync to count from. */
  waking = false;
  /** The motion changes made in this sleep. */
  dozed: Dozed<I>[] | null = null;
  /** Told when the sleep this mix is in ends, for the calls the tape keeps. */
  woke: Woke | null = null;
  /** While the tape plays a call made in a sleep again: the mix time that sleep ended at. */
  get wokeTo(): number {
    const woke = replayWake(this);
    return woke === undefined ? Number.NaN : wakeAt(this, woke);
  }
  /** That sleep, for a fade the call begins to wait on; null otherwise. */
  get wokeBy(): Woke | null {
    return replayWake(this) ?? null;
  }
  /** Counts new CPU subject records, so a GPU fold can detect meetings made by callbacks. */
  cpuMeetings = 0;

  /** Counts the changes `stir` records, which a frame's record of a probe is current only before. */
  stirs = 0;

  syncing = false;
  /**
   * Records a motion change reached after a probe read them this frame at the time the clock stands
   * at, whose delta the next frame lets go of, though a held clock leaves it at that time.
   */
  unshown: Set<Subject<unknown>> | null = null;
  stirFns: (() => void)[] | null = null;

  /** Records a change to the mix's voices or controls. */
  stir(settles = true): void {
    this.stirs++;
    // A change a sync makes follows from the clock; one a host makes does not.
    if (settles && !this.moving) this.transport.settle();
    this.queueWake();
  }

  private queueWake(): void {
    if (this.stirred) return;
    this.stirred = true;
    if (this.syncing) return;
    if (this.transport.hushed > 0 || this.readDepth > 0) this.unwoken = true;
    else this.wake();
  }

  /** Stirred during a host call, whose `onWake` listeners wait for it to finish. */
  unwoken = false;

  /** Ends a read; a change made inside it, as a patch retargeting its motion, wakes the mix now. */
  endRead(): void {
    if (--this.readDepth === 0 && this.unwoken) this.wakeAfterRead();
  }

  /** Gives the wake after the read's ambient context and bookkeeping have been restored. */
  wakeAfterRead(): void {
    if (this.transport.hushed > 0) return;
    this.unwoken = false;
    if (!this.syncing) this.wake();
  }

  /** Tells the `onWake` listeners, and the transport's, that the mix was changed. */
  wake(): void {
    if (this.transport.syncing) return;
    const fns = this.stirFns;
    if (fns === null) {
      this.transport.woke();
      return;
    }
    // Taken first: one of the mix's adding a listener to the transport adds it for the next wake.
    const above = [...this.transport.wakeFns];
    const outer = this.transport.waking;
    this.transport.waking = outer ?? above;
    try {
      for (const fn of [...fns]) {
        if (this.dropped) break;
        try {
          fn();
        } catch (err) {
          throwLater(err);
        }
      }
    } finally {
      this.transport.waking = outer;
    }
    this.transport.woke(above);
  }

  onWake(fn: () => void): () => void {
    refuseInRead(this, 'listen for a wake');
    this.attached();
    this.stirFns ??= [];
    return listen(this.stirFns, fn);
  }
  /** Who `onSeek` tells; null until someone subscribes. */
  seekFns: ((s: Sought) => void)[] | null = null;
  /**
   * Per subject, the first record of the chain through every live voice that reaches it, or a stub
   * where none does. Relinked when `version` moves, or when a voice naming the subject marks its
   * head stale: see `changed` in `chain.ts`.
   */
  chains = new Store<I, Subject<unknown>>();
  /** Weakly enumerates object subjects when the mix has no lane numbering. */
  unnumbered: StraySubjects<I> | null = null;

  numberUnlaned(subject: I): void {
    this.unnumbered ??= new StraySubjects();
    if (!this.unnumbered.has(subject)) this.unnumbered.add(subject);
  }
  /** Where it is in taking voices let go of out of the chains of subjects no longer read. */
  readonly idleSweep = new IdleSweep<I>();
  /** How many subjects `chains` holds a chain for. */
  chained = 0;
  /** The heads `relink` is linking now, innermost last, so a callback probing one gets it as it stands. */
  readonly linking: Subject<unknown>[] = [];
  /**
   * Scratch for `relink`: the records and voices a chain is being linked from, from `linkTop` down
   * to where the call began. A relink nested in a callback works above its caller's entries.
   */
  readonly linkHeld: (Subject<unknown> | null)[] = [];
  readonly linkVoices: (Voice<I, O> | null)[] = [];
  linkTop = 0;
  /**
   * A first record `relink` published for a new subject and replaced unseen, kept for the next new
   * subject: a projection links every subject afresh. `linkLent` counts records a callback was
   * handed while they were linking, which are never kept.
   */
  linkSpare: Subject<unknown> | null = null;
  linkLent = 0;
  version = 0;
  /** The positions `plot` gave, which a voice's `within` reads: see `bound.ts`. */
  places: Places<I> | null = null;
  placeRevision = 0;
  /** What `prime` reads its clock, voice time and pass from: see `Primed`. */
  readonly primed = new Float64Array(Primed.SIZE);
  readonly steps = new Steps<Voice<I, O>, I>();
  /** Per subject, the voices whose `subjects` name it, in voice order. */
  named = new Filed<I, Voice<I, O>>();
  /** Voices a subject has been faded out of, which `drop` looks in besides those that reach it. */
  readonly parters = new Set<Voice<I, O>>();
  /** What an anchor can still find of voices that left without history, or past its reach. */
  readonly departed = new DepartedIndex();
  staggerJournals = new Map<number, Staggers<I>>();
  playedBy: MotionOwner | null = null;
  /** Patches with releases still to expire, including after their voices leave. */
  readonly releasedMotions = new Set<Motions<I>>();
  readonly playing = new Map<Motions<I>, number>();
  /** The motion patches it has played, whose runs can outlive their voices. */
  playedMotions = new PlayedMotions<I>(this.playing);
  /** Those of them that may hold state no voice's drop would find. */
  readonly strays = new StrayMotions<I>();
  /** Whether a voice cued here ever `calls` its patch on lanes; never cleared, so never wrong. */
  anyCalls = false;
  /** How many voices in the list carry `subjects`. */
  naming = 0;
  /** The voices in the list that name no subjects, in voice order. */
  general: Voice<I, O>[] = [];
  /** Those of `general` that keep one record for every subject, in voice order: see `everyone.ts`. */
  sharers: Voice<I, O>[] = [];
  /**
   * Whether a voice stopped sharing this frame: a probe or pull under way then holds chains linked
   * before it joined them, and takes each again.
   */
  unshared = false;
  /** Whether it has yet to move, which a sync another mix cuts short can leave it after the clock has. */
  unmoved = true;
  /** 0 where a fold is a walk of the chain: see `detour` in `everyone.ts`. */
  detours = 0;
  /** How many voices in the list carry a role; with none, a fold allocates nothing. */
  roleVoices = 0;
  /** The tags the mix's options declare roles. */
  readonly roleTags: readonly string[] | undefined;
  /** What every motion patch it plays asks for its voice's time, holding this mix weakly. */
  owner: MotionOwner | null = null;
  /** How many voices in the list are anchored, so a sync with none skips placing them. */
  anchored = 0;
  /** Events sent since the last drain, and who is being probed, so `send` knows whose they are. */
  sent: Sent<I, unknown>[] = [];
  sending: { voice: Voice<I, O> | null; subject: I } = {
    voice: null,
    subject: undefined as I,
  };
  /** Positive inside a step, negative once that step sent, and zero outside a step. */
  stepScope = 0;
  private nextStepScope = 0;
  private stepSends: WeakMap<Sent<I, unknown>, number> | null = null;

  runStep(voice: Voice<I, O>, subject: I, held: Subject<unknown>, dt: number): boolean {
    const outer = this.stepScope;
    const scope = ++this.nextStepScope;
    this.stepScope = scope;
    const patch = voice.patch;
    const step = patch.step as NonNullable<Patch<I, O, unknown>['step']>;
    held.stepping = true;
    try {
      step.call(patch, held.state, dt, subject, voice.setting as never);
      return this.stepScope < 0;
    } catch (error) {
      if (this.stepScope < 0) {
        const scopes = this.stepSends;
        sift(this.sent, this.sentIn, (event) => scopes?.get(event) !== scope);
      }
      throw error;
    } finally {
      held.stepping = false;
      this.stepScope = outer;
    }
  }

  readonly send = (event: unknown): void => {
    const { voice, subject } = this.sending;
    if (voice === null || this.projecting || voice.setting.timestamp <= this.heldTo) return;
    noteSent(this.sentIn, this.sent.length, this.resends);
    const sent = {
      timestamp: voice.setting.timestamp,
      subject,
      voice: voice.id,
      tags: voice.spec.tags ?? none,
      event,
    };
    this.sent.push(sent);
    if (this.stepScope !== 0) {
      const scope = Math.abs(this.stepScope);
      this.stepSends ??= new WeakMap();
      this.stepSends.set(sent, scope);
      this.stepScope = -scope;
    }
  };
  /**
   * For each of `sent`, the frame it was sent in where playing that frame again after a seek back
   * sends it again, whatever its stamp; 0 where a seek holds it back by its stamp. Kept as the runs
   * `noteSent` makes.
   */
  sentIn: number[] = [];
  /** What `sentIn` takes for an event sent now: the frame a step under way is taken in, else 0. */
  resends = 0;
  /** The moment a seek went back to: what a record it put back steps again up to it was sent. */
  sentTo = Number.NEGATIVE_INFINITY;
  /**
   * The records a seek put back, each with the count of its `stepMs` steps play had taken by the
   * last frame it sent in by the moment sought, NaN where history no longer knows it: those steps,
   * and else its steps up to `sentTo`, were sent the first time.
   */
  resent: WeakMap<Subject<unknown>, number> | null = null;
  /** Last step a frame-based read had reached by the sought frame. */
  frameResent: WeakMap<Subject<unknown>, number> | null = null;
  /**
   * The records a seek put back from a copy kept before play rebuilt them by the moment sought: the
   * rebuild their first read makes is play's again, so `resent`'s count stands through it; by the
   * voice's `jumps` as that seek left them, as a handle seek before that read makes the rebuild its own.
   */
  redone: WeakMap<Subject<unknown>, number> | null = null;
  /**
   * Under history, by record, each frame its `stepMs` steps sent in, as that frame's number, its
   * mix time and the count of steps taken by its end, oldest first, and each rebuild, as a
   * `rebuildMark`: what a seek reads `resent`'s counts and `redone` from.
   */
  sends: WeakMap<Subject<unknown>, SendLog> | null = null;
  stepBatches: WeakMap<Subject<unknown>, StepBatches[]> | null = null;
  /** Stamps at or before this send nothing: `sentTo`, or while a record steps, its own horizon. */
  heldTo = Number.NEGATIVE_INFINITY;
  /** The weight `contribution` found besides the delta, read by the caller at once. */
  w = 0;

  readonly names: Key<O>[];
  readonly channels: Channel<unknown>[];
  /** Slots of the channels that declare bounds, clamped after every fold. */
  readonly bounded: number[];
  /** By slot, a stock array channel's in-place `lerp`. */
  readonly lerpsInto: (LerpInto | undefined)[];
  /** By slot, how many numbers a wide `vec` stores, its members' axes together; undefined for any other. */
  readonly roleStoredWidths: (number | undefined)[];
  /** By slot, how a role takes its members where the channel's `lerp` alone would not do. */
  readonly roleTravels: (RoleTravel | undefined)[];
  /** By slot, whether a fold resets the array `out` holds to rest rather than copying rest; null for never. */
  readonly reuses: (Reuse | null)[];
  /** The channels whose rest is an array, the only ones a probe writes into an array `out` holds. */
  readonly arrayNames: readonly string[];
  readonly arrayRests: ReadonlySet<unknown>;
  /** `exclusiveArray` over `arrayNames`. */
  readonly exclusive: Exclusive;
  /** By slot, a stock scalar channel's arithmetic, which a fold applies without calling the channel. */
  readonly scalars: (StockScalar | undefined)[];
  /** By slot, where a motion on the channel moves colors with coverage; null for none. */
  readonly coverages: (Coverage | null)[];
  /** By slot, the full turn of an angle channel or a `vec` of angles, and 0 for any other. */
  readonly turns: number[];
  /** By slot, whether a role folds the channel member by member: an angle, or a `vec` with a `last` member. */
  readonly roleByMember: boolean[];
  /** What a fold with a role in play gathers into, one per depth of folds under way. */
  readonly roleScratch: RoleScratch<I, O>[] = [];
  roleDepth = 0;
  readonly slotOf = new Map<string, number>();
  /** The long lists this mix's voices named last, for one naming the same to share. */
  readonly recent = new Recent<I>();
  lanes: Lanes<I, O> | null;
  /** The sharing hooks of the lanes this entry was built with, which a projection's copy keeps. */
  share: Share | null;
  handles: HandleHost<I, O> | null = null;
  /** What `book` made, still booking; null while there is none. */
  bookers: Book<I, O>[] | null = null;
  /** Voices pruned since its bookers last synced, which they look at once more. */
  unbooked: Voice<I, O>[] = [];
  /** Every owner still in the mix, null until one is cued. */
  owners: Voice<I, O>[] | null = null;
  /** How many reads have marked the owners above what they read: see `laneOwnerWeights`. */
  ownerMarks = 0;
  owesFit = false;
  staggerFits: Set<Voice<I, O>> | null = null;
  endFits: Set<Voice<I, O>> | null = null;
  private readonly pausedSample = { at: 0, seq: 0, before: 0 };

  /** The current paused run on this mix's sampling clock, bounded by retained frame numbers. */
  sampledPause(at = this.sampled): Readonly<typeof this.pausedSample> | undefined {
    const frame = this.transport.pausedFrame();
    if (frame === undefined) return undefined;
    const paused = this.pausedSample;
    paused.at = at;
    paused.seq = frame.seq;
    paused.before = this.transport.frames.beforeRun;
    return paused;
  }
  /** With a history store, the key each subject is paged under; null without one. */
  keys: Keys | null = null;
  /** With a history store, the voices it paged out whose handles are still held; null without one. */
  outs: Outs | null = null;

  readonly pose: () => O;

  constructor(
    readonly kit: Kit<O>,
    readonly opts: MixOptions,
    /** The lanes an entry was built with; null in one that leaves them out. */
    readonly lanesOf: typeof Lanes | null,
  ) {
    this.retargets = opts.retargets === true;
    this.names = namesOf(kit) as Key<O>[];
    this.channels = this.names.map((k) => kit[k] as Channel<unknown>);
    this.bounded = this.channels.flatMap((c, i) => (c.bounds ? [i] : []));
    this.lerpsInto = this.channels.map((c) => lerpInto(c));
    this.roleStoredWidths = this.channels.map((channel) => {
      const last = isWide(channel) ? membersOf(channel)?.at(-1) : undefined;
      return last === undefined ? undefined : last.at + last.axes;
    });
    this.roleTravels = this.channels.map(roleTravelOf);
    this.reuses = this.channels.map((c) => (reusesHeld(c) ? new Reuse(c) : null));
    this.arrayRests = new Set(this.channels.map((c) => c.rest).filter(Array.isArray));
    this.arrayNames = this.names.filter((_, i) => {
      const c = this.channels[i] as Channel<unknown>;
      // Any other channel's value may be an array, whatever its rest is.
      return !(typeof c.rest === 'number' && numericOf(c)?.axes === 1);
    }) as string[];
    this.exclusive = createExclusive(this.arrayNames, this.arrayRests);
    this.pose = blanks(this.names as string[], this.channels);
    this.scalars = this.channels.map(cacheScalar);
    this.coverages = this.channels.map(coverageOf);
    this.turns = this.channels.map((c) => turnOf(c));
    this.roleByMember = this.channels.map(
      (c, slot) => !customVecLerp(c) && ((this.turns[slot] as number) > 0 || hasLastMembers(c)),
    );
    this.names.forEach((k, i) => {
      this.slotOf.set(k, i);
    });
    if (lanesOf === null && opts.lanes === true)
      throw new Error("blits: '@msb235/blits/lean' has no lanes; take mix from '@msb235/blits'");
    this.share = lanesOf?.share ?? null;
    this.name = opts.name;
    this.roleTags = opts.roles;
    const shared = opts.transport as Transport | undefined;
    if (shared !== undefined) {
      if (opts.history !== undefined)
        throw new Error(
          'blits: a mix on a transport keeps the history the transport keeps, not its own',
        );
      this.transport = shared;
    } else this.transport = new Transport(opts.history, false);
    this.opts = {
      ...opts,
      history: this.transport.history,
      // A projection's copy reads the live transport's frames, and was checked as the live mix was made.
      catchUp:
        checkedCatchUp(
          opts.catchUp,
          this.transport.past !== null || this.transport.history !== undefined,
        ) ?? this.transport.catchUp,
    };
    this.clock = this.transport;
    this.lanes =
      lanesOf !== null && (opts.lanes ?? defaults.lanes) ? new lanesOf<I, O>(laneHost(this)) : null;
    this.keepsInputs = this.opts.history?.inputs === true;
    this.holdsQuiet = this.opts.history !== undefined;
    if (this.transport.pager !== null) {
      this.keys = new Keys(opts.keyOf);
      this.outs = new Outs();
      if (shared !== undefined) named(shared, opts.name);
    }
    joinGrid(this as unknown as Mixer<unknown, unknown>, opts.grid);
    this.transport.join(this as unknown as Mixer<unknown, unknown>);
  }

  /** Throws where the clock is a shared transport's, which only the transport moves. */
  private own(what: string): Transport {
    this.attached();
    if (this.transport.shared)
      throw new Error(
        `blits: ${this.name ?? 'this mix'} plays on a transport, so ${what} goes to the transport`,
      );
    return this.transport;
  }

  // The transport's clock, read and written as the mix's own by every module that moves it.
  get now(): number {
    return this.clock.now;
  }
  /** Taken off its transport, so it takes no more calls until a seek puts it back. */
  get dropped(): boolean {
    return this.clock !== this.transport;
  }
  /** Stops its clock where its transport stands, the host time there being `timestamp`. */
  detach(timestamp: number): void {
    this.clock = this.transport.stopped(this as unknown as Mixer<unknown, unknown>, timestamp);
    this.returnGrids = this.grids;
    this.grids = this.grids?.copy() ?? null;
    this.sampledFor = Number.NaN;
  }
  /** Puts it back on its transport's clock. */
  attach(): void {
    this.clock = this.transport;
    this.grids = this.returnGrids;
    this.returnGrids = null;
    this.sampledFor = Number.NaN;
  }
  /**
   * This mix's own grid settings, read where its transport has none on; null until it has one. Off
   * its transport, a copy as they stood, which nothing done there reaches.
   */
  grids: GridLine | null = null;
  /** Off its transport, the settings a seek back puts it back with, or reads it by; null while on. */
  returnGrids: GridLine | null = null;
  private sampledFor = Number.NaN;
  // Begun as null so V8 keeps the field tagged: a double field hands out a fresh box on every
  // read the getter isn't inlined into, 16 B a probe (`bench/runs/2026-12-11-grid-alloc.txt`).
  private sampledIs: number | null = null;
  private sampledRev = -1;
  /**
   * The time every sampling read takes: the clock rounded down onto the grid in force, and the
   * clock itself with none. Moving the voices, folds, steps, signals and the records history keeps
   * of them all read this; `now` stays the exact clock, which the host and the transport read.
   * Short so that V8 inlines it into every probe: a call that answers a double boxes it.
   */
  get sampled(): number {
    return this.grids === null && this.clock.grids === null ? this.clock.now : this.rounded();
  }
  private rounded(): number {
    const t = this.clock.now;
    const rev = gridRevision();
    if (t === this.sampledFor && rev === this.sampledRev) return this.sampledIs as number;
    const at = sampleOf(this, t);
    this.sampledFor = t;
    this.sampledIs = at;
    this.sampledRev = rev;
    return at;
  }
  get gain(): number {
    return this.gained;
  }
  set gain(g: number) {
    setGain(this, g);
  }
  get grid(): number {
    return gridOf(this);
  }
  set grid(g: number) {
    refuseInRead(this, 'set the grid');
    this.attached();
    const t = this.transport;
    t.setGrid(g, t.shared ? (this as unknown as Mixer<unknown, unknown>) : null);
  }
  get historyMs(): number {
    return this.transport.historyMs;
  }
  set historyMs(ms: number) {
    refuseInRead(this, 'set the history length');
    this.own('historyMs').historyMs = ms;
  }
  next(timestamp: number): number {
    return nextFrameAt(this as unknown as Mixer<unknown, unknown>, timestamp);
  }

  [tickerAdd](): void {
    this.own('ticker.add');
  }

  [tickerNext](timestamp: number): number {
    return nextFrameAt(this as unknown as Mixer<unknown, unknown>, timestamp, true);
  }
  set now(v: number) {
    this.transport.now = v;
  }
  get u(): number {
    return this.clock.u;
  }
  set u(v: number) {
    this.transport.u = v;
  }
  get offset(): number {
    return this.clock.offset;
  }
  set offset(v: number) {
    this.transport.offset = v;
  }
  get pace(): Pace | null {
    return this.clock.pace;
  }
  set pace(v: Pace | null) {
    this.transport.pace = v;
  }
  get announced(): Announced[] {
    return this.clock.announced;
  }
  set announced(v: Announced[]) {
    this.transport.announced = v;
  }
  get nextId(): number {
    return this.transport.nextId;
  }
  set nextId(v: number) {
    this.transport.nextId = v;
  }
  get timestamp(): number {
    return this.clock.last;
  }
  get seq(): number {
    return this.clock.seq;
  }
  get last(): number {
    return this.clock.last;
  }
  get tape(): Tape | undefined {
    return this.transport.tape;
  }
  get replaying(): boolean {
    return this.transport.replaying;
  }

  /** What a host call under way was answered before it changed anything; null outside one. */
  private reducedHeld: boolean | null = null;
  private reducing = false;

  /** The reduction a copy created during the host callback can safely read. */
  get reductionInRead(): boolean | undefined {
    return this.reducing ? this.reducedNow : undefined;
  }

  /**
   * Whether motion is reduced: what the host answers now, and all through a move or a cue, what it
   * answered as that began.
   */
  get reduced(): boolean {
    return this.moving ? this.reducedNow : (this.reducedHeld ?? this.askReduced());
  }

  /**
   * Asks whether motion is reduced, for a host call to hold until `freeReduced` is given back what this
   * answers. A copy is given `now`, what the mix it copies holds.
   */
  holdReduced(now = this.reduced): boolean | null {
    const was = this.reducedHeld;
    this.reducedHeld = now;
    return was;
  }

  /** Puts back what `holdReduced` gave. */
  freeReduced(was: boolean | null): void {
    this.reducedHeld = was;
  }

  /**
   * Begins a host call that asks `reduce`: asked once, before anything changes, so one that throws
   * leaves nothing behind, and held for the whole call, its `onWake` listeners told after it. Give
   * what this answers to `endCall`. One made inside another keeps the outer one's answer. A call
   * with no fade lengths to resolve, including for departure marks, can go through without asking.
   */
  beginCall(asks = true): boolean | null {
    const was = asks ? this.holdReduced() : this.reducedHeld;
    this.transport.hushed++;
    return was;
  }

  /** Ends what `beginCall` began. The answer goes first: a listener reads what the host says now. */
  endCall(was: boolean | null): void {
    this.freeReduced(was);
    this.transport.unhush();
  }

  /** Asks the host whether motion is reduced. */
  askReduced(): boolean {
    const r = this.opts.reduce;
    if (typeof r !== 'function') return r === true;
    if (this.reducing) return this.reducedNow;
    const held = this.holdReduced(this.reducedNow);
    this.reducing = true;
    const apart = this.apart;
    if (this.readDepth === 0) this.apart = true;
    this.readDepth++;
    try {
      return r();
    } finally {
      this.reducing = false;
      this.freeReduced(held);
      this.apart = apart;
      this.endRead();
    }
  }

  get band(): { on: number; off: number } {
    return this.opts.band ?? STOCK_BAND;
  }

  cue(spec: VoiceSpec<I, O>): Handle<I> {
    refuseInRead(this, 'cue');
    this.attached();
    return cue(this, spec);
  }

  blend(
    members: readonly (Patch<I, O, unknown> | BlendMember<I, O>)[],
    by: Signal<I>,
    spec: BlendSpec<I, O> = {},
  ): Handle<I>[] {
    refuseInRead(this, 'blend');
    this.attached();
    for (const [field, why] of BLEND_REFUSES)
      if (spec[field] !== undefined) throw new Error(`blits: a blend ${why}`);
    const role = `blend:${this.nextId}`;
    const owns = members.map((member) => {
      const own: VoiceSpec<I, O> = {
        ...spec,
        patch: member as Patch<I, O, unknown>,
        weight: by,
        role,
      };
      if ('patch' in member) {
        own.patch = member.patch;
        if (member.name !== undefined) own.name = member.name;
        if (member.tags !== undefined) own.tags = member.tags;
        if (member.hits !== undefined) own.hits = member.hits;
        if (member.track !== undefined) own.track = member.track;
        if (member.muted !== undefined) own.muted = member.muted;
      }
      return own;
    });
    // Every member is checked before any is cued, so a refused one leaves none playing.
    const checked: Cued<I, O>[] = [];
    for (const [i, own] of owns.entries())
      asMember(i, own.name, () => {
        const spec = checkCue(this, own, true);
        checkFitted(this, spec);
        checkPlaced(this, spec, checked);
        checked.push(spec);
      });
    if (spec.owner !== undefined) {
      const fitting = ownerOf(this, spec.owner).fitting;
      if (fitting !== null && fitting.claim.order !== 'together')
        throw new Error(
          "blits: a blend needs its members together; use a span with order 'together'",
        );
    }
    const named = checked.map((own, i) => asMember(i, own.name, () => namedOf(this, own)));
    // Its first member's id, read once no callback of theirs is left to cue another voice before it.
    const of = blendOf<I, O>(this.nextId, by, checked.length - 1);
    const blends = checked.map((_, i) => ({ of, i }));
    return cueBlend(this, checked, named, blends);
  }

  owns(spec: OwnerSpec<I>): OwnerHandle<I> {
    refuseInRead(this, 'cue an owner');
    return this.cueOwner(spec);
  }

  private cueOwner(spec: OwnerSpec<I>, fitting?: Fitting): VoiceHandle<I, O> & OwnerHandle<I> {
    this.attached();
    return cue(
      this,
      ownerVoice<I, O>(spec),
      fitting === undefined ? undefined : { fitting },
    ) as VoiceHandle<I, O> & OwnerHandle<I>;
  }

  span(spec: SpanSpec<I>): SpanHandle<I> {
    refuseInRead(this, 'cue a span');
    if ((spec.rate ?? 1) < 0)
      throw new Error(
        'blits: a span lays out its children forward from its start, so it is not cued backward',
      );
    if (spec.remap !== undefined)
      throw new Error(
        'blits: a span lays its children out on its own clock, so it takes no remap; remap a child',
      );
    this.transport.hushed++;
    try {
      return this.cueOwner(spec, new Fitting(spec as SpanSpec<unknown>)) as SpanHandle<I>;
    } finally {
      this.transport.unhush();
    }
  }

  arc(spec: ArcSpec<I, O>): ArcHandle<I> {
    refuseInRead(this, 'cue an arc');
    this.attached();
    const reduced = this.beginCall();
    try {
      return cueArc(this, spec);
    } finally {
      this.endCall(reduced);
    }
  }

  sync(timestamp: number): void {
    this.own('sync').sync(timestamp);
  }

  book<E = unknown>(opts: BookOptions<E, I>): Booker {
    refuseInRead(this, 'book');
    this.attached();
    return book(this, opts as BookOptions<unknown, I>);
  }

  seek(to: number | { readonly frame: number }): void {
    refuseInRead(this, 'seek');
    if (this.projecting) throw new Error('blits: a projection does not seek');
    seek(this.own('seek'), to);
  }

  get horizon(): number {
    // A bare transport seeks anywhere; a mix with no history, dropped from it or not, goes nowhere back.
    const t = this.transport;
    return t.history === undefined ? Number.NaN : t.horizon;
  }

  playedSince(total: number): readonly number[] {
    return this.playedSteps.since(total);
  }

  prepare(time: number | { readonly frame: number }): Promise<void> {
    return this.own('prepare').prepare(time);
  }

  project(at: number | { readonly frame: number }): Projection<I, O> {
    // At its own time it reads as `probe` does, whatever left the transport in this frame.
    if (at === this.now)
      return this.dropped
        ? projectStopped(this)
        : projectAll(this.transport, at, undefined, undefined, undefined, 'host').of<I, O, unknown>(
            this,
          );
    return projectAll(this.transport, at).of<I, O, unknown>(this);
  }

  trace(from: number, to: number, opts?: TraceOptions): Trace<I, O> {
    return traceMix(this, from, to, opts);
  }

  time(timestamp: number): number {
    const clock = this.clock;
    if (this.dropped && (timestamp >= clock.last || Number.isNaN(clock.now))) return clock.now;
    return clock.time(timestamp);
  }

  when(time: number): number {
    if (!this.dropped) return this.transport.when(time);
    const clock = this.clock;
    if (Number.isNaN(clock.now)) return Number.POSITIVE_INFINITY;
    // It may have stood at a later time before it ran back; one it never reached stays unreached.
    const timestamp = hostOf(clock, time);
    return timestamp <= clock.last ? timestamp : time === clock.now ? clock.last : Infinity;
  }

  announce(
    name: string,
    opts: { at?: number; score?: string; tags?: readonly string[] } = {},
  ): void {
    refuseInRead(this, 'announce');
    this.attached();
    announce(this.transport, name, opts, this.slot, this.name);
  }

  /** Throws for a patch the mix's engine does not run. */
  checkEngine(patch: Patch<I, O, unknown>): void {
    const engine = this.opts.engine;
    if (engine !== undefined && !engine.runs.has(patch.form))
      throw new Error(`blits: engine ${engine.name} does not run ${patch.form} patches`);
  }

  /** Throws for a mix taken off its transport. */
  attached(): void {
    if (this.dropped)
      throw new Error(`blits: ${this.name ?? 'this mix'} was dropped from its transport`);
  }

  marks(from: number, to: number): Marked[] {
    return listed(this, from, to).map(({ order: _, ...m }) => m);
  }

  timing(voice: Handle<I>, opts?: TimingOptions<I>): Timing<I> {
    return timingOf(this, voice, opts);
  }

  waits(voice: Handle<I>): Waits {
    return waitsOf(this, voice);
  }

  rebase(): void {
    this.own('rebase').rebase();
  }

  voices(tag?: string): Handle<I>[] {
    const out: Handle<I>[] = [];
    for (const voice of this.cued)
      if (voice.state !== 'done' && (tag === undefined || voice.spec.tags?.includes(tag)))
        out.push(voice.handle as Handle<I>);
    return out;
  }

  velocity(subject: I, query: VelocityQuery<O>): Value | undefined {
    const copy = roleCopy(this);
    if (copy !== undefined) return copy.velocity(subject, query);
    return readHandle(this, () => {
      const { tag } = query;
      const one = query.channel === undefined ? channelUnder(this, subject, tag) : undefined;
      const channel = query.channel ?? one?.channel;
      if (channel === undefined) return undefined;
      const under = velocityUnder(this, subject, tag, channel, one?.made);
      if (under === undefined) return undefined;
      return under.scalar ? (under.sum[0] as number) : rateOf(under);
    });
  }

  describe(): Outline {
    return describe(this);
  }

  get live(): boolean {
    return this.cued.some((v) => v.state !== 'done');
  }

  get inert(): boolean {
    // No frame reaches a dropped mix, so none would change it.
    if (this.dropped) return true;
    if (this.stirred) return false;
    const inert = this.restful();
    if (inert && !Number.isNaN(this.now)) {
      this.asleep = true;
      this.self ??= new WeakRef(this);
      sleepOn(this, this.self);
    }
    return inert;
  }

  get rate(): number {
    return this.clock.rate;
  }

  set rate(r: number) {
    refuseInRead(this, 'set the rate');
    this.own('rate').ramp(r, 0);
  }

  get ramping(): { to: number; left: number } | null {
    return this.clock.ramping;
  }

  ramp(rate: number, over: number): void {
    this.own('ramp').ramp(rate, over);
  }

  close(): void {
    refuseInRead(this, 'close');
    unregister(this as unknown as Mixer<unknown, unknown>);
  }

  mute(opts?: MuteOptions): void {
    refuseInRead(this, 'mute');
    this.attached();
    this.muteAs(muteFade(opts));
  }

  private muteAs(fade: ReturnType<typeof muteFade>): void {
    const owners: typeof fade = fade.kind === 'rest' ? { kind: 'voice', over: fade.over } : fade;
    const reduced = this.beginCall(
      this.cued.some((v) => fadeAsks(this, v, v.holding === null ? fade : owners)),
    );
    try {
      for (const voice of this.cued) {
        fadeVoice(this, voice, voice.holding === null ? fade : owners);
      }
      record(this, 'mute', (stage) => stage.mix(this)?.muteAs(fade));
    } finally {
      this.endCall(reduced);
    }
  }

  touch(...subjects: [] | [subject: I]): void {
    refuseInRead(this, 'touch');
    this.attached();
    this.transport.hushed++;
    try {
      touch(this, subjects);
      record(this, 'touch', (stage) => stage.mix(this)?.touch(...subjects));
    } finally {
      this.transport.unhush();
    }
  }

  drain<E = unknown>(tag?: string): Sent<I, E>[] {
    // Before the empty queue answers: what a step under way sent goes with the step where it throws.
    refuseInRead(this, 'drain');
    const all = this.sent;
    if (all.length === 0) return [];
    let out = all;
    if (tag === undefined) {
      this.sent = [];
      this.sentIn = [];
    } else {
      out = [];
      const taken = out;
      sift(all, this.sentIn, (e) => {
        if (!e.tags.includes(tag)) return true;
        taken.push(e);
        return false;
      });
    }
    out.sort((a, b) => a.timestamp - b.timestamp);
    if (out.length > 0) this.watching?.drained(out);
    return out as Sent<I, E>[];
  }

  /**
   * How many reads of this mix are under way: a probe, pull, `atRest`, `velocity` or projection, or
   * a `target`, `stagger` or `reduce` asked. A call that changes the mix throws while it is above 0.
   */
  readDepth = 0;

  /** Whether the read under way is an aside, which keeps nothing a later read would leave from: see `enter`. */
  aside = false;
  /** Whether a host call, and no read, is asking its callbacks. */
  apart = false;
  /** Per callback's read under way, outermost first, the subject whose callback made it. */
  readonly asking: I[] = [];

  /**
   * By voice id, the subjects whose stop 0 is mid-computation, so a fold for one cannot re-enter
   * itself. By subject too: a callback in that fold may read another, whose own stop 0 it can take.
   */
  readonly folding = new Map<number, Set<I>>();

  linkedLaned = false;
  /**
   * Per subject, twice `restsKey` at its last probe plus 1 if the pose rested; null until `atRest`
   * is first asked, when probes start writing it.
   */
  restStamps: Store<I, number> | null = null;
  /** What a probe's record of rest is good for: moved by a new frame, version, relink, or stir. */
  restsEpoch = 0;
  /** The `restsEpoch` of the latest stamp: before then, `atRest` has no stamp to look up. */
  restsStamped = -1;
  restsFrame = Number.NaN;
  restsVersion = Number.NaN;
  restsRelinks = -1;
  restsStirs = -1;
  /** The pose `atRest` folds into where no probe this frame answers. */
  restScratch: O | undefined;
  /** On a gridded mix, each subject's last probed pose, which a frame the grid holds hands back. */
  heldPoses: HeldPoses | null = null;
}

// The probe's hot path is methods, installed here from the modules that own them: as functions
// called directly they made probes and fills up to 9% slower (bench/ab.sh on teitou, 2026-10-05).
const methods = {
  fold,
  folded,
  linked,
  foldWith,
  owedBy,
  foldRoles,
  foldDetour,
  shared,
  read,
  contribution,
  keyed,
  tick,
  apply,
  clamp,
  passes,
  isRest,
  baseFor,
  slopeFor,
  prime,
  primeLaned,
  capped,
  horizonFor,
  weigh,
  weighOwned,
  base,
  envelope: fadeOf,
  ownedBy,
  ownerBase,
  blended,
  laneRead,
  shareKept,
  parting,
  chain,
  relink,
  linkable,
  aims,
  held,
  unreachedOf,
  sinceOf,
  shownOf,
  keep,
  probe,
  pull,
  foldRole,
  atRest,
  rests,
  restful,
  still,
  restsLaned,
  restsKey,
  plot,
  place,
  moved,
  put,
  around,
  drop,
  dropIn,
  releaseIn,
  onSeek,
  call,
};
type Methods = typeof methods;
// biome-ignore lint/correctness/noUnusedVariables: merging needs the class's type parameters
export interface Mixer<I, O> extends Methods {}
for (const [name, value] of Object.entries(methods))
  Object.defineProperty(Mixer.prototype, name, { value, writable: true, configurable: true });

/** Refuses a mix joining a transport with a store unnamed, or under a name history still keys records by. */
function named(transport: Transport, name: string | undefined): void {
  if (name === undefined)
    throw new Error(
      'blits: a mix on a transport whose history has a store needs a name, which its records are keyed by',
    );
  const taken = [...transport.members, ...transport.dropped.map((d) => d.mix)];
  if (taken.some((m) => m.name === name))
    throw new Error(
      `blits: a mix named ${name} is already on this transport, or a seek could bring it back`,
    );
}

/** Makes a mix the host asked for, with the registry's history where it names none, and lists it there. */
export function made<I, O, H>(
  kit: Kit<O>,
  opts: MixOptions<H, I>,
  lanes: typeof Lanes | null,
  initialize?: (mix: Mixer<I, O>) => void,
): Mix<I, O, H> {
  // Joining changes the transport's roster and score, as dropping a mix from it does. Asked here and
  // not as a mix joins: a read makes copies, and a seek puts a mix back.
  const on = opts.transport as Transport | undefined;
  if (on !== undefined) refuseInAnyRead(on.members, 'make a mix on its transport');
  const { history, added } = historyFor(opts);
  const m = new Mixer<I, O>(kit, added ? { ...opts, history } : opts, lanes);
  initialize?.(m);
  if (added) gave(m.transport);
  if (opts.listed !== false) register(m as unknown as Mixer<unknown, unknown>);
  return m as unknown as Mix<I, O, H>;
}

/**
 * The engine every mix runs on unless its options name another. It works out poses in JavaScript,
 * and only when asked: a subject's pose is computed when the host calls `probe` or `pull` for it,
 * not ahead of time for every subject. It plays every kind of patch: `patch`, `keys`, and the
 * motions `spring`, `glide`, and `tween`.
 *
 * @category engine
 */
export const mixer: Engine = {
  name: 'mixer',
  runs: new Set<'fn' | 'keys' | 'motion'>(['fn', 'keys', 'motion']),
  create<I, O, H = unknown>(kit: Kit<O>, opts: MixOptions<H, I>): Mix<I, O, H> {
    return made<I, O, H>(kit, opts, Lanes);
  },
};

/**
 * Makes a mix over a kit. It runs on the engine the options name, or the stock one.
 *
 * @category mix
 */
export function mix<I, O, H = unknown>(kit: Kit<O>, opts: MixOptions<H, I> = {}): Mix<I, O, H> {
  return (opts.engine ?? mixer).create<I, O, H>(kit, opts);
}
