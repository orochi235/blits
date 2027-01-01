import { sameSpace } from '../../engine/fold/vec/memberspace.js';
import { Masked } from '../../engine/history/seek/masked.js';
import { Filled, Store } from '../../engine/history/seek/store.js';
import { lastIndex } from '../../engine/history/sorted.js';
import { stretchAhead, stretchThen } from '../../engine/history/then.js';
import { reading } from '../../engine/mix/signals/reading.js';
import { absent, Numbers } from '../../engine/subject/numbers.js';
import {
  made,
  outlived,
  pack,
  pausedStretch,
  prune,
  type Released,
  reclaim,
  release,
  restretch,
  retainedBefore,
  runAt,
  runThen,
  unpack,
  unrelease,
} from '../../engine/voice/gone/lives.js';
import type { Filing, StrayMotions } from '../../engine/voice/stagger/stray-motions.js';
import { Loans } from '../../nest.js';
import type { MotionSpec } from '../../types.js';
import { type Coverage, cover } from '../color/coverage.js';
import { rateAt } from '../geometry/spin.js';
import { shortWay } from '../geometry/turns.js';
import type { Curve } from './easing/easing.js';
import { backward, slope } from './easing/tweened.js';
import { releaseCutoff, releasing } from './laws/chain.js';
import {
  applied,
  change,
  commit,
  cut,
  dueTo,
  insert,
  peekStretch,
  queue,
  retime,
  rewind,
} from './laws/changes.js';
import { BOUND, COAST, closed, DRIFT, REFLECT, SPEED, velocityFor } from './laws/closed.js';
import type { SettleMeasure, Space } from './laws/spaces.js';
import {
  axes,
  type BorrowedVelocity,
  type Bounds,
  type Change,
  type MotionOwner,
  madeOnClock,
  numbers,
  type Paging,
  type Run,
  RunFlag,
  type Segment,
  type Shape,
  type Watcher,
} from './laws/stretch.js';

/**
 * A patch's law, `[form, settle, k1, k2, k3]`: which closed form its stretches follow, its `settle`,
 * and up to three constants that form reads. It heads the patch's `runs`, so `solve` finds them in
 * the buffer a sample already reads rather than in an object of their own.
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
export const enum Law {
  HEAD = 5,
}
const HEAD = Law.HEAD;

/** Each nested read keeps its own evaluation buffers until it returns. */
const readScratch = new Loans((n) => ({
  x: new Float64Array(Math.max(4, n)),
  v: new Float64Array(Math.max(4, n)),
}));

/**
 * Where each field of a subject's run sits from the run's start: its release time, its flags, a
 * tween's ms, then `x0`, with `v0` and `to` after it `n` and `2n` along.
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
export const enum RunField {
  AT = 0,
  FLAGS = 1,
  MS = 2,
  X0 = 3,
}

/** Where every patch's `sample` leaves a value on its way to the mix; none outlives its call. */
let shared = { xs: new Float64Array(4), vs: new Float64Array(4) };
/** What a patch's `xs` and `vs` are before its first subject sets its axes. */
const unsized = new Float64Array(0);

const SCALAR = RunFlag.SCALAR;
const PENDING = RunFlag.PENDING;
const OLDER = RunFlag.OLDER;
const LANDED = RunFlag.LANDED;

const wrongKind = (channel: string, holdsNumber: boolean): Error =>
  new Error(
    `blits: channel ${channel} holds ${holdsNumber ? 'a number' : 'an array'}, and this motion patch gives a subject ${holdsNumber ? 'an array' : 'a number'}`,
  );

const notIn = (channel: string, space: Space): Error =>
  new Error(`blits: channel ${channel} ${space.is}, and a motion on it moves ${space.values}`);

const differs = (channel: string): Error =>
  new Error(
    `blits: channel ${channel} has different turns or motion space from the patch’s existing runs`,
  );

function unwrapped(
  x: readonly number[],
  target: readonly number[],
  turns: readonly number[],
): number[] {
  return target.map((to, i) => {
    const from = x[i] as number;
    const turn = turns[i] ?? 0;
    return turn > 0 ? from + shortWay(to - from, turn) : to;
  });
}

/** A voice playing a patch: what stands for its mix, and its id there. */
export interface Player {
  readonly owner: MotionOwner;
  readonly id: number;
}

export interface Loan<I> {
  velocities: ReadonlyMap<I, number[]>;
  rotations: readonly number[];
}

/**
 * A motion patch's subjects: the stretch each is playing, in one flat array by a number the patch
 * gives it, with earlier stretches a read back may reach and changes not yet applied beside them.
 * The one copy, read by `at` and by a mix's lane alike.
 *
 * After the law, each subject's run of `stride` numbers is its release time, its flags, a tween's
 * ms for the stretch, then `x0`, `v0` and `to` per axis, and a reflecting glide's edges after
 * them, each axis's least then each axis's greatest. A live sample reads this one buffer and nothing else the patch owns: at
 * 10k springs of one subject each, a buffer per field, a map lookup per sample and the law in an
 * object of its own took a call from 130 ns to 490.
 */
// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: every member of `Methods` is installed below
export class Motions<I> {
  readonly numbers = new Numbers<I>(this);
  /** Numbers by subject once a second is numbered: till then the one subject is found by `numbers`. */
  readonly slots = new Store<I, number>();
  /** How many numbers have been given up, so a number kept elsewhere can tell it is stale. */
  freed = 0;
  /** Axes per subject; -1 until the first subject sets it. */
  n = -1;
  private cap = 0;
  /** Numbers in each subject's run; a run starts at `base`. Written only here. */
  stride = 0;
  /**
   * The law, then each subject's run; empty until the first subject, the law read from `shape`.
   * While a crowd row holds the patch's one run, the crowd's `hot`, the run at `origin`. Read
   * outside, at `base`, and written only here.
   */
  runs: Float64Array = unsized;
  /** Where subject 0's run starts in `runs`. */
  origin: number = HEAD;
  /** What the law is read from, its first `HEAD` numbers: `runs`, but while a crowd row holds the run. */
  lawBuf: Float64Array = unsized;
  /** The axes of the crowd row holding the run, while one does. */
  private lodgedAxes = -1;
  /**
   * Where `sample` leaves a subject's position and velocity, per axis. Shared by every patch, so
   * read it before the next sample.
   */
  xs = unsized;
  vs = unsized;
  /**
   * By subject number, changes not yet applied and earlier stretches a read back may reach: null
   * until a subject first has one, since many patches are never changed. Each starts with room for
   * one: an empty array written at 0 reserves 17, and most patches have one subject.
   */
  pending: (Change[] | undefined)[] | null = null;
  older: (Segment[] | undefined)[] | null = null;
  /** By subject number, the change that released the stretch it is playing; null until one has. */
  causes: (Change | undefined)[] | null = null;
  /** Changes to a committed run, so a release can detect a write by a nested sample. */
  // Room for one, as `Numbers.refs`: written at 0, an empty array reserves 17.
  revisions: number[] = [0];
  prior: (Segment['prior'] | undefined)[] | null = null;
  /**
   * The latest cued of the voices playing the patch, by its mix and id; null where none plays it. The id
   * stays once it retires, for `pagedBy`. Written only by `playOn`, `playAgain`, `playOff`, and `ownedBy`.
   */
  owner: MotionOwner | null = null;
  ownerId = -1;
  /**
   * The other voices playing it, on any mix, the latest cued last: null while one voice at most does,
   * as most patches have. A voice is added as it is cued or a seek brings it back, and leaves as it
   * retires or is parked. One whose mix was let go of leaves as a later cue finds it.
   */
  private others: Player[] | null = null;
  /** The clock of the first mix to play it, by `MotionOwner.clock`: a change made on any other is marked. */
  home: object | undefined = undefined;
  /**
   * Voices that left whose mix still has them in history, which a read or seek back can ask for
   * stretches on: null while there is none.
   */
  private past: Player[] | null = null;
  /** How many `others` there may be before a cue looks for those whose mix is gone. */
  private crowded = 8;
  /**
   * The mix of the voice that last played the patch, kept once it retires: what leaves memory after
   * that is still paged under `ownerId`, where it would otherwise be lost.
   */
  pagedBy: MotionOwner | null = null;
  /**
   * By subject and frame, the stretches paged where a stretch still kept may be in force by the
   * same frame, which a store keeps one record of: paged again with them. Null until one is.
   */
  paged: Store<I, Map<number, Paging>> | null = null;
  /**
   * Its place among the strays of the one mix that has played it: null while live voices of that mix
   * cover every subject it keeps state for, where it keeps none, and where it is `shared`.
   */
  filing: Filing<I> | null = null;
  private filedBy: MotionOwner | null = null;
  /** Whether more than one mix has played it. A drop on any can release it, so each asks it at every one. */
  private shared = false;
  /** Whether it is a debugger's copy, which no mix's drop reaches. */
  private detached = false;
  /** Whether the channel it was cued on holds a number; undefined where that does not say. */
  private holdsNumber: boolean | undefined = undefined;
  /** The channel it was last cued on; null until it is cued. */
  private channel: string | null = null;
  /**
   * The space the channel it was cued on keeps its values in, where that is no line, as round the
   * hue for `ink` or the sphere for `quat`: its stretches are solved there. Null for a line.
   */
  space: Space | null = null;
  /**
   * By axis, the full turn of each angle the channel it was cued on holds, 0 for a straight axis,
   * or null where it holds none: a stretch heading for a target heads the short way round on each
   * angle axis, its target kept within half a turn of where it starts there.
   */
  turns: readonly number[] | null = null;
  /** Where the channel it was cued on holds color with coverage, for a host calling `at` itself. */
  coverage: Coverage | null = null;

  /**
   * Records what the channel the patch is cued on holds, refusing a value of the other kind: at once
   * where every subject's value is one kind, else on the first sample of a subject whose value is not.
   * `holdsNumber` undefined for a channel that does not say, `space` for one whose values lie in one,
   * `turns` for one holding angles. One arithmetic serves every voice playing the patch, so one that
   * differs is refused while any plays it, on whichever mix, or it holds a run.
   */
  checkChannel(
    channel: string,
    holdsNumber: boolean | undefined,
    space: Space | null = null,
    turns: readonly number[] | null = null,
  ): void {
    const form = this.shape.law[0];
    if (space !== null && (form === BOUND || form === REFLECT))
      throw new Error(
        `blits: channel ${channel} ${space.is}, and a glide's bounds are a box on its raw numbers; glide it without bounds`,
      );
    if (space !== null && form === COAST && this.shape.law[3] === SPEED)
      throw new Error(
        `blits: channel ${channel} ${space.is}, and settleOn: 'speed' stops a coast on its raw numbers; coast it with the default settleOn`,
      );
    if (space !== null && this.n >= 0 && this.n !== space.axes) throw notIn(channel, space);
    const every = this.shape.scalarEvery();
    if (every !== undefined && holdsNumber !== undefined && every !== holdsNumber)
      throw wrongKind(channel, holdsNumber);
    const sameTurns =
      turns === this.turns ||
      (turns !== null &&
        this.turns !== null &&
        turns.length === this.turns.length &&
        turns.every((turn, i) => turn === this.turns?.[i]));
    const compatible = this.channel === null || (sameTurns && sameSpace(this.space, space));
    if (this.voices() > 0) {
      if (!compatible) throw differs(channel);
      const kind = this.holdsNumber;
      if (kind !== undefined && holdsNumber !== undefined && kind !== holdsNumber)
        throw wrongKind(channel, holdsNumber);
    }
    for (let s = 0; s < this.numbers.size; s++) {
      if (this.numbers.subject(s) === absent) continue;
      if (holdsNumber !== undefined) {
        const scalar = ((this.runs[this.base(s) + RunField.FLAGS] as number) & SCALAR) !== 0;
        if (scalar !== holdsNumber) throw wrongKind(channel, holdsNumber);
      }
      if (!compatible) throw differs(channel);
    }
  }

  /** Whether one voice at most plays the patch and none that left can still be read back. */
  get alone(): boolean {
    return this.others === null && this.past === null;
  }

  /** Notes a voice that left and that its mix's history still holds. */
  leftBehind(owner: MotionOwner, id: number): void {
    this.past ??= [];
    this.past.push({ owner, id });
  }

  /** Notes that history let go of a voice that left, or a seek took it back. */
  passOut(owner: MotionOwner, id: number): void {
    const past = this.past;
    const at = past?.findIndex((p) => p.owner === owner && p.id === id) ?? -1;
    if (at >= 0) past?.splice(at, 1);
    if (past?.length === 0) this.past = null;
  }

  /** The clock `change` was made on, as `MotionOwner.clock` gives it; older unmarked changes use `home`. */
  clockFor(change: Change): object | undefined {
    return madeOnClock.get(change) ?? this.home;
  }

  /** Whether `change` is known to be made on another clock than `clock`, whose frames do not place it. */
  madeApart(change: Change, clock: object | undefined): boolean {
    const on = this.clockFor(change);
    return on !== undefined && clock !== undefined && on !== clock;
  }

  /** The mix whose clock `change` was made on, of those that play the patch or can be read back to it. */
  madeOn(change: Change): MotionOwner | null {
    const latest = this.owner;
    if (this.alone) return latest;
    const on = this.clockFor(change);
    if (latest?.clock() === on) return latest;
    for (const list of [this.others, this.past])
      for (const { owner } of list ?? []) if (owner.clock() === on) return owner;
    return null;
  }

  /**
   * Whether every voice that may ask for subject `s` is past voice time `at`, where `change` took over
   * from the stretch before. Where the clocks stand at it, only one on the change's own clock is.
   */
  passage(s: number, hold = false): (at: number, change: Change | undefined) => boolean {
    const subject = this.numbers.subject(s);
    let least = Number.POSITIVE_INFINITY;
    let clock: object | undefined;
    let differentClocks = false;
    let seen = false;
    const include = (owner: MotionOwner, id: number) => {
      const t = owner.least(id, subject, hold);
      if (!seen || t < least || Number.isNaN(t)) {
        least = t;
        clock = owner.clock();
        differentClocks = false;
        seen = true;
      } else if (t === least && owner.clock() !== clock) differentClocks = true;
    };
    if (this.owner !== null) include(this.owner, this.ownerId);
    for (const { owner, id } of this.others ?? []) include(owner, id);
    for (const { owner, id } of this.past ?? []) include(owner, id);
    return (at, change) =>
      !seen ||
      at < least ||
      (at === least &&
        (change?.made === undefined ||
          Number.isNaN(change.made) ||
          (!differentClocks && clock === this.clockFor(change))));
  }

  /** Whether no read can still ask for how a stretch was before `change` rebuilt it. */
  outdated(change: Change): boolean {
    const { made } = change;
    if (made === undefined || Number.isNaN(made)) return true;
    const owner = this.alone ? (this.owner ?? this.pagedBy) : this.madeOn(change);
    // Made on a clock that cannot answer for the others, it goes with its stretch.
    const from = owner?.versionsFrom() ?? (this.alone ? Number.POSITIVE_INFINITY : Number.NaN);
    if (from === Number.POSITIVE_INFINITY && !this.alone) return !this.recalled();
    return made < from;
  }

  /** Whether a mix that plays the patch, or played it, keeps history. */
  private recalled(): boolean {
    if (this.past !== null || (this.owner?.versionsFrom() ?? Infinity) < Infinity) return true;
    return this.others?.some((p) => p.owner.versionsFrom() < Infinity) === true;
  }

  /** How many voices play the patch, on every mix. */
  private voices(): number {
    let n = this.owner !== null && this.owner.playing(this) > 0 ? 1 : 0;
    for (const { owner } of this.others ?? []) if (owner.playing(this) > 0) n++;
    return n;
  }

  /** Whether a voice cued with `replaces` plays the patch on `subject`, on any mix but `owner`'s. */
  replacedElsewhere(subject: I, owner: MotionOwner | null): boolean {
    const latest = this.owner;
    if (latest !== null && latest !== owner && latest.replaced(this, subject)) return true;
    return this.others?.some((p) => p.owner !== owner && p.owner.replaced(this, subject)) === true;
  }

  /** Applies the channel configuration once its cue has passed validation. */
  cuedOn(
    channel: string,
    holdsNumber: boolean | undefined,
    space: Space | null,
    turns: readonly number[] | null,
    coverage: Coverage | null,
  ): void {
    // A channel that does not say leaves what another voice's told.
    if (holdsNumber !== undefined || this.voices() <= 1) this.holdsNumber = holdsNumber;
    this.channel = channel;
    this.space = space;
    this.coverage = coverage;
    const previous = this.turns;
    this.turns = turns;
    if (turns !== null && turns !== previous && this.shortenTargets()) {
      for (let s = 0; s < this.numbers.size; s++) {
        if (this.numbers.subject(s) === absent) continue;
        const segment = this.latest(s);
        this.reaim(segment, turns);
        this.write(s, segment);
        for (const earlier of this.older?.[s] ?? []) this.reaim(earlier, turns);
      }
    }
  }

  /**
   * Where a stretch from `x` moving at `v` heads, as the shape aims it: for a channel of angles, a
   * target taken the short way round from `x`. A glide's rest is no target, and a fling may turn it
   * more than half a turn.
   */
  /**
   * The velocity a stretch starts with: for a drift, each axis within settle stopped, decided once
   * here in doubles, since the GPU reads the stretch in floats and must not decide it again.
   */
  moving(x: number[], v: number[]): number[] {
    const law = this.shape.law;
    if (law[0] === DRIFT && this.space?.releaseVelocity !== undefined)
      return this.space.releaseVelocity(law, x, v);
    return velocityFor(law, v);
  }

  private shortenTargets(): boolean {
    const form = this.shape.law[0];
    return form !== COAST && form !== BOUND && form !== REFLECT && form !== DRIFT;
  }

  private reaim(segment: Segment, turns: readonly number[]): void {
    segment.to = unwrapped(segment.x0, segment.to, turns);
  }

  aim(
    x: number[],
    v: number[],
    goal: number[],
    subject: I,
    put: boolean,
    box?: Bounds,
    stored = x,
  ): number[] {
    const prepare = this.space?.prepare;
    let stop = goal;
    if (prepare !== undefined) {
      if (goal === stored) goal = x;
      else {
        stop = goal.slice();
        goal = goal.slice();
        prepare(goal, 0, undefined, stop);
      }
    }
    let to = this.shape.aim(x, v, goal, subject, put, box);
    if (to === goal) to = stop;
    else this.space?.holdLayers?.(to, x, stored, 0);
    const turns = this.turns;
    if (turns === null) return to;
    return this.shortenTargets() ? unwrapped(x, to, turns) : to;
  }

  /**
   * The subject's voice time at the latest frame, by the latest cued voice playing the patch that has
   * met it, on any mix; NaN where none has.
   */
  frame(subject: I): number {
    const at = this.owner?.frame(this.ownerId, subject) ?? Number.NaN;
    if (!Number.isNaN(at)) return at;
    const others = this.others;
    if (others !== null)
      for (let i = others.length - 1; i >= 0; i--) {
        const { owner, id } = others[i] as Player;
        const t = owner.frame(id, subject);
        if (!Number.isNaN(t)) return t;
      }
    if (reading.copies !== null && this.past !== null) {
      for (let i = this.past.length - 1; i >= 0; i--) {
        const { owner, id } = this.past[i] as Player;
        const t = owner.frame(id, subject);
        if (!Number.isNaN(t)) return t;
      }
    }
    return Number.NaN;
  }

  /** Whether a voice other than the one parting still plays this subject. */
  playedElsewhere(subject: I, owner: MotionOwner | null, id: number): boolean {
    const latest = this.owner;
    if (
      latest !== null &&
      (latest !== owner || this.ownerId !== id) &&
      latest.reaches(this.ownerId, subject)
    )
      return true;
    const others = this.others;
    if (others !== null)
      for (const player of others)
        if (
          (player.owner !== owner || player.id !== id) &&
          player.owner.reaches(player.id, subject)
        )
          return true;
    return false;
  }

  /** Whether another mix still holds a meeting for this subject, including a waiting one. */
  heldOutside(subject: I, owner: MotionOwner | null): boolean {
    const latest = this.owner;
    if (
      latest !== null &&
      latest !== owner &&
      !Number.isNaN(latest.frame(this.ownerId, subject, true))
    )
      return true;
    if (this.others !== null)
      for (const player of this.others)
        if (player.owner !== owner && !Number.isNaN(player.owner.frame(player.id, subject, true)))
          return true;
    return false;
  }

  playedAwayFrom(subject: I, clock: object | undefined): boolean {
    const latest = this.owner;
    if (latest !== null && latest.clock() !== clock && latest.reaches(this.ownerId, subject))
      return true;
    if (this.others !== null)
      for (const { owner, id } of this.others)
        if (owner.clock() !== clock && owner.reaches(id, subject)) return true;
    return false;
  }

  /**
   * The voice whose clock `subject` is on: the one `frame` answers from, else the latest cued that
   * plays the patch on it, if yet to meet it. Undefined where none does.
   */
  playerOf(subject: I): Player | undefined {
    if (this.owner === null) return undefined;
    const latest: Player = { owner: this.owner, id: this.ownerId };
    const others = this.others;
    if (others !== null && Number.isNaN(latest.owner.frame(latest.id, subject)))
      for (let i = others.length - 1; i >= 0; i--) {
        const p = others[i] as Player;
        if (!Number.isNaN(p.owner.frame(p.id, subject))) return p;
      }
    if (latest.owner.reaches(latest.id, subject)) return latest;
    if (others !== null)
      for (let i = others.length - 1; i >= 0; i--) {
        const p = others[i] as Player;
        if (p.owner.reaches(p.id, subject)) return p;
      }
    return undefined;
  }

  /**
   * The voice a change to `subject` is made on: the latest where the subject faded out of it, which the
   * change brings back, else the one the subject is on. Where none plays it, one it faded out of, else
   * the latest, whose mix notes the change. Undefined where no voice plays the patch.
   */
  changedOn(subject: I): Player | undefined {
    if (this.owner === null) return undefined;
    const latest: Player = { owner: this.owner, id: this.ownerId };
    const others = this.others;
    if (others === null || latest.owner.parted(latest.id, subject)) return latest;
    const on = this.playerOf(subject);
    if (on !== undefined) return on;
    for (let i = others.length - 1; i >= 0; i--) {
      const p = others[i] as Player;
      if (p.owner.parted(p.id, subject)) return p;
    }
    return latest;
  }

  constructor(readonly shape: Shape<I>) {}

  /** The motion history a detached page can extend without writing into the live patch. */
  copyForHistory(withRuns = true): Motions<I> {
    const copy = new Motions(this.shape);
    copy.detached = withRuns;
    copy.channel = this.channel;
    copy.holdsNumber = this.holdsNumber;
    copy.turns = this.turns;
    copy.space = this.space;
    copy.coverage = this.coverage;
    if (!withRuns) return copy;
    copy.home = this.home;
    copy.owner = this.owner;
    copy.lent = this.lent === null ? null : new Masked(this.lent);
    copy.ownerId = this.ownerId;
    copy.released = this.released.map((run) => ({ ...run }));
    if (this.n >= 0) copy.size(this.n);
    if (this.firsts !== null) {
      const firsts = this.firsts;
      copy.firsts = new Filled((subject) => {
        const run = firsts.get(subject);
        return run === undefined
          ? undefined
          : { ...run, stretches: run.stretches.map((stretch) => ({ ...stretch })) };
      });
    }
    for (let slot = 0; slot < this.numbers.size; slot++) {
      const subject = this.numbers.subject(slot);
      if (subject === absent) continue;
      const run = this.runAt(slot);
      copy.unpack(subject, { ...run, stretches: run.stretches.map((stretch) => ({ ...stretch })) });
    }
    return copy;
  }

  /** The patch's number for `subject`, made with its first stretch on first ask. */
  slot(subject: I): number {
    return this.known(subject) ?? this.openSlot(subject);
  }

  /** Opens a run for a subject the caller has established has no slot. */
  openSlot(subject: I): number {
    const made = this.firstRun(subject) ?? this.fresh(subject);
    // Shape callbacks may have numbered this subject while initializing it.
    const inside = this.known(subject);
    if (inside !== undefined) return inside;
    const s = this.take(subject);
    this.runs[this.base(s) + RunField.FLAGS] = made.flags;
    this.write(s, made.stretches[0] as Segment);
    return s;
  }

  /**
   * The runs `freshRun` started for subjects the gpu side registered before the patch met them,
   * kept until a release, so a `from` or `velocity` that is not deterministic is asked once.
   */
  firsts: Store<I, Run> | null = null;
  private readonly firstTurns = new WeakMap<Run, readonly number[] | null>();

  /** The cached first stretch, with its angles aimed for the current channel. */
  private firstRun(subject: I): Run | undefined {
    const first = this.firsts?.get(subject);
    const turns = this.turns;
    if (first && turns !== null && this.firstTurns.get(first) !== turns && this.shortenTargets()) {
      for (const segment of first.stretches) this.reaim(segment, turns);
      this.firstTurns.set(first, turns);
    }
    return first;
  }

  /** The stretch a subject met afresh starts with, its axes and the law set up for it, numbering no one. */
  fresh(subject: I, loan?: Loan<I>): Run {
    const from = this.shape.from(subject);
    const x = axes(from);
    const prepare = this.space?.prepare;
    const start = typeof from === 'number' ? from : prepare === undefined ? x : x.slice();
    const stored = prepare === undefined ? x : x.slice();
    const given = this.shape.velocity(subject, x);
    prepare?.(x, 0, given, stored);
    const v = this.moving(x, this.withLent(subject, x, given, loan));
    const box = this.shape.bounds?.(x, subject);
    const target = this.shape.target(subject, start);
    const goal = Object.is(target, start) ? stored : axes(target);
    const to = this.aim(x, v, goal, subject, false, box, stored);
    const scalar = typeof target === 'number';
    const seg: Segment = { at: 0, ms: this.shape.ms?.(subject) ?? 0, x0: stored, v0: v, to };
    const edges = this.shape.edges?.(x, subject, false, box);
    if (edges !== undefined) seg.edges = edges;
    const n = this.n < 0 ? x.length : this.n;
    this.check(x, n);
    this.check(v, n);
    this.check(to, n);
    if (this.holdsNumber !== undefined && scalar !== this.holdsNumber)
      throw wrongKind(this.channel ?? '', this.holdsNumber);
    if (this.n < 0) this.size(n);
    this.grow(1);
    return { flags: scalar ? SCALAR : 0, stretches: [seg], pending: undefined };
  }

  /**
   * Velocity added, per subject, to the one a stretch met afresh starts with: what the voices a
   * `replaces` cue took out were moving at. Null until a cue lends any.
   */
  private lent: Store<I, BorrowedVelocity> | null = null;

  loanFor(subject: I): BorrowedVelocity | undefined {
    return this.lent?.get(subject);
  }

  /**
   * Adds `lent`'s velocity for each subject to the one its fresh stretch starts with. At each of
   * `rotations` it holds an angular velocity, turned into a quaternion's rate where the stretch starts.
   */
  lend(
    lent: Map<I, number[]>,
    rotations: readonly number[] = [],
    subjects: Iterable<I> = lent.keys(),
  ): void {
    if (lent.size !== 0) this.lent ??= new Store();
    for (const subject of subjects) {
      const velocity = lent.get(subject);
      if (velocity === undefined) this.lent?.delete(subject);
      else {
        this.lent?.set(subject, { velocity, rotations });
        this.keptApart(subject);
      }
      this.forgetFirst(subject);
    }
  }

  /** Invalidates an unnumbered run, including any row already prepared from it. */
  forgetFirst(subject: I): void {
    if (this.firsts?.has(subject) !== true) return;
    this.firsts.delete(subject);
    this.firstForgotten?.(subject);
  }

  /** A replacement's velocity belongs to the subject's first life. */
  unlend(subject: I): void {
    this.lent?.delete(subject);
  }

  /** `v` with what `lend` gave `subject` added, axis by axis, a rotation's at `x`'s rotation. */
  private withLent(subject: I, x: number[], v: number[], loan?: Loan<I>): number[] {
    const lent = loan === undefined ? this.lent?.get(subject) : undefined;
    const add = loan === undefined ? lent?.velocity : loan.velocities.get(subject);
    if (add === undefined) return v;
    if (add.length !== v.length)
      throw new Error('blits: the voices a voice replaces move its subjects on as many axes');
    const out = v.map((vi, i) => vi + (add[i] as number));
    const rotations = loan?.rotations ?? lent?.rotations;
    if (rotations !== undefined) for (const o of rotations) rateAt(x, o, add, v, out);
    return out;
  }

  /** Whether each run carries its bounds after `to`. */
  get hasEdges(): boolean {
    const form = this.shape.law[0];
    return form === REFLECT || form === BOUND;
  }

  /** The run a subject the patch has not met starts with, as plain data, made once until a release. */
  freshRun(subject: I, cache = true, loan?: Loan<I>): Run {
    if (loan !== undefined) return this.fresh(subject, loan);
    const had = this.firstRun(subject);
    if (had !== undefined) return had;
    const trace = cache ? null : reading.traceRuns;
    let sampled = trace?.get(this);
    const prior = sampled?.get(subject);
    if (prior !== undefined) return prior;
    const run = this.fresh(subject);
    if (trace !== null) {
      if (sampled === undefined) {
        sampled = new Store();
        trace.set(this, sampled);
      }
      sampled.set(subject, run);
    }
    if (cache) {
      this.firsts ??= new Store();
      this.firsts.set(subject, run);
      this.firstTurns.set(run, this.turns);
      this.keptApart(subject);
    }
    return run;
  }

  /** Sets the axes every subject moves on, at the first. */
  size(n: number): void {
    if (this.space !== null && n !== this.space.axes) throw notIn(this.channel ?? '', this.space);
    if (this.lawBuf !== this.runs && n !== this.lodgedAxes) this.unlodge();
    this.n = n;
    this.stride = RunField.X0 + (this.hasEdges ? 5 : 3) * n;
    if (shared.xs.length < n) shared = { xs: new Float64Array(n), vs: new Float64Array(n) };
    this.xs = shared.xs;
    this.vs = shared.vs;
  }

  /** Numbers `subject`, with room for its run. */
  take(subject: I): number {
    const s = this.numbers.take(subject);
    if (s === 1) {
      const first = this.numbers.subject(0);
      if (first !== absent) this.slots.set(first, 0);
    }
    if (this.numbers.size > 1) this.slots.set(subject, s);
    this.grow(s + 1);
    if (this.filing === null) this.uncovered(subject);
    else this.strays()?.opened(this.filing, subject);
    return s;
  }

  /** The patch's number for `subject`, undefined where it has none. */
  known(subject: I): number | undefined {
    if (this.numbers.size !== 1) return this.slots.get(subject);
    const only = this.numbers.subject(0);
    return only !== absent && (only === subject || Object.is(only, subject)) ? 0 : undefined;
  }

  /**
   * Subjects released at a mix time a rewind may still reach, with their run as it stood, so a
   * rewind before the release plays them on from there. Empty without history.
   */
  released: Released<I>[] = [];

  /** Whether the patch holds a run for `subject`. */
  holds(subject: I): boolean {
    return this.known(subject) !== undefined;
  }

  /** Whether a release of `subject` would let go of anything. */
  keeps(subject: I): boolean {
    return (
      this.known(subject) !== undefined ||
      this.firsts?.has(subject) === true ||
      this.lent?.has(subject) === true
    );
  }

  /** Whether it has a run, or may have a first stretch or a loan. */
  private get keepsAny(): boolean {
    return this.numbers.count > 0 || this.firsts !== null || this.lent !== null;
  }

  private strays(): StrayMotions<I> | undefined {
    return this.filedBy?.strays<I>();
  }

  /** Files it among the strays of `by`'s mix, unless it is there; `opaque` as `StrayMotions.file` takes it. */
  private stray(by: MotionOwner | null, opaque: boolean): void {
    if (this.detached || this.shared || this.filing !== null) return;
    this.filedBy = by;
    this.strays()?.file(this, opaque);
  }

  /** Files it where a run was opened, or a first stretch or loan made, for a subject the latest voice does not cover. */
  private uncovered(subject: I): void {
    const { owner } = this;
    if (owner === null ? this.pagedBy !== null : !owner.covers(this.ownerId, subject))
      this.stray(owner ?? this.pagedBy, false);
  }

  /** Notes a first stretch or loan, which cannot be listed later as a run can. */
  private keptApart(subject: I): void {
    if (this.filing === null) this.uncovered(subject);
    if (this.filing !== null) this.strays()?.add(this.filing, subject);
  }

  /** Notes a mix about to play it, which shares it with any that has. */
  joinedBy(owner: MotionOwner): void {
    if (this.detached) return;
    if (!this.shared) {
      const first = this.pagedBy;
      if (first === null || first === owner) return;
      this.shared = true;
      this.filing = null;
      this.filedBy = null;
      first.strays<I>()?.share(this);
    }
    owner.strays<I>()?.share(this);
  }

  /** Before a voice of `owner`'s mix is cued with it: files it where it keeps state from before. */
  cueing(owner: MotionOwner): void {
    this.joinedBy(owner);
    if (this.filing === null && this.keepsAny && this.owner === null)
      this.stray(owner, this.firsts !== null || this.lent !== null);
  }

  /** Lane representations on each mix, held weakly because the patch can outlive them. */
  private watchers: WeakRef<Watcher<I>>[] | null = null;

  watchLanes(watcher: Watcher<I>): void {
    this.unwatchLanes(watcher);
    this.watchers ??= [];
    this.watchers.push(new WeakRef(watcher));
  }

  unwatchLanes(watcher: Watcher<I>): void {
    const watching = this.watchers;
    if (watching === null) return;
    for (let i = watching.length - 1; i >= 0; i--) {
      const current = watching[i]?.deref();
      if (current === undefined || current === watcher) watching.splice(i, 1);
    }
    if (watching.length === 0) this.watchers = null;
  }

  private notifyLanes(s: number, freed = false): void {
    const watching = this.watchers;
    if (watching === null) return;
    for (const ref of watching) {
      const watcher = ref.deref();
      if (freed) watcher?.numberFreed(this, s);
      else watcher?.stretchChanged(this, s);
    }
    for (let i = watching.length - 1; i >= 0; i--)
      if (watching[i]?.deref() === undefined) watching.splice(i, 1);
  }

  /** What `watch` set; called only here and in `change`, and with a number given up, in `forget`. */
  listener: ((slot: number) => void) | null = null;
  firstForgotten: ((subject: I) => void) | null = null;

  /**
   * Calls `listener` with a subject's number whenever its run or what is pending for it changes, or
   * the number is given up, and `forgotten` when a cached first stretch is forgotten before numbering.
   * Null stops. Throws where another listener is attached: there is room for one.
   */
  watch(listener: ((slot: number) => void) | null, forgotten?: (subject: I) => void): void {
    if (listener !== null && this.listener !== null && this.listener !== listener)
      throw new Error('blits: this motion patch is already watched; stop that watch first');
    this.listener = listener;
    this.firstForgotten = listener === null ? null : (forgotten ?? null);
  }

  /** Notes a voice cued with the patch, the latest there is. */
  playOn(owner: MotionOwner, id: number): void {
    this.joinedBy(owner);
    if (this.owner !== null) {
      this.others ??= [];
      if (this.others.length >= this.crowded) {
        this.others = this.others.filter((p) => p.owner.playing(this) > 0);
        this.crowded = Math.max(8, 2 * this.others.length);
      }
      if (this.owner.playing(this) > 0) this.others.push({ owner: this.owner, id: this.ownerId });
      if (this.others.length === 0) this.others = null;
    }
    this.home ??= owner.clock();
    this.owner = owner;
    this.pagedBy = owner;
    this.ownerId = id;
  }

  /** Gives it to a voice a store brought back as it had left, where no voice plays it. */
  ownedBy(owner: MotionOwner, id: number): void {
    this.cueing(owner);
    this.pagedBy = owner;
    this.ownerId = id;
  }

  /** Notes a voice a seek has playing, in its place among its mix's where it had left. */
  playAgain(owner: MotionOwner, id: number): void {
    this.passOut(owner, id);
    if (this.owner === null) this.cueing(owner);
    if (this.owner === null || (this.owner === owner && this.ownerId < id)) {
      this.playOn(owner, id);
      return;
    }
    if (this.owner === owner && this.ownerId === id) return;
    const others = this.others ?? [];
    if (others.some((p) => p.owner === owner && p.id === id)) return;
    const after = others.findIndex((p) => p.owner === owner && p.id > id);
    if (after >= 0) others.splice(after, 0, { owner, id });
    else if (this.owner === owner) others.push({ owner, id });
    else {
      this.playOn(owner, id);
      return;
    }
    this.others = others;
  }

  /**
   * Notes a voice that no longer plays the patch, leaving its clock to the latest cued of the rest. What
   * it keeps for the subjects the voice `named`, null for every one, no longer has the voice to cover it.
   */
  playOff(owner: MotionOwner, id: number, named: readonly I[] | null): void {
    const others = this.others;
    if (this.owner !== owner || this.ownerId !== id) {
      const at = others?.findIndex((p) => p.owner === owner && p.id === id) ?? -1;
      if (at >= 0) others?.splice(at, 1);
    } else {
      let next = others?.pop();
      while (next !== undefined && next.owner.playing(this) === 0) next = others?.pop();
      this.owner = next?.owner ?? null;
      if (next !== undefined) {
        this.pagedBy = next.owner;
        this.ownerId = next.id;
      }
    }
    if (others?.length === 0) this.others = null;
    this.leftWith(named);
  }

  private leftWith(named: readonly I[] | null): void {
    if (this.filing === null && !this.keepsAny) return;
    const apart = this.firsts !== null || this.lent !== null;
    const moved = this.filing !== null;
    this.stray(this.owner ?? this.pagedBy, apart && moved);
    const { filing } = this;
    if (!apart || filing === null) return;
    const strays = this.strays();
    if (named === null) {
      // A loan is only ever made for a subject its voice names.
      if (this.firsts !== null) strays?.veil(filing);
    } else
      for (const subject of named)
        if (this.firsts?.has(subject) === true || this.lent?.has(subject) === true)
          strays?.add(filing, subject);
  }

  /** Throws where a mix playing the patch is being read: a host's set, retarget or push changes it. */
  writable(what: string): void {
    const latest = this.owner;
    latest?.writable(this, what);
    const others = this.others;
    if (others === null) return;
    for (const { owner } of others) if (owner !== latest) owner.writable(this, what);
  }

  /** The easing a tween's stretches follow; undefined for every other shape. */
  get ease(): Curve | undefined {
    return this.shape.ease;
  }

  /** The patch's kind and constants. */
  spec(): MotionSpec {
    return this.shape.spec();
  }

  /** A copy of the patch's law, `[form, settle, k1, k2, k3]`. */
  law(): Float64Array {
    return this.cap === 0 ? Float64Array.from(this.shape.law) : this.lawBuf.slice(0, HEAD);
  }

  /** Whether `law` holds this patch's law, number for number, as `Object.is` compares them. */
  hasLaw(law: Float64Array): boolean {
    const own = this.cap === 0 ? this.shape.law : this.lawBuf;
    for (let i = 0; i < HEAD; i++) if (!Object.is(law[i], own[i])) return false;
    return true;
  }

  /**
   * Copies subject `s`'s current run into `out` from `o` as its release time, its flags, its ms,
   * then `x0`, `v0` and `to` per axis, unless `out` holds it there already; false, copying nothing, while it has a change pending or an
   * earlier stretch kept, which only `sample` handles.
   */
  stretchInto(s: number, out: Float64Array, o: number): boolean {
    const runs = this.runs;
    const b = this.base(s);
    if (((runs[b + RunField.FLAGS] as number) & (PENDING | OLDER)) !== 0) return false;
    if (out === runs && o === b) return true;
    if (this.hasEdges) return false;
    const end = RunField.X0 + 3 * this.n;
    for (let i = 0; i < end; i++) out[o + i] = runs[b + i] as number;
    return true;
  }

  /** `evaluateSegment`, its position what it contributes to a channel holding color at `coverage`. */
  contributeSegment(
    seg: Segment,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
    coverage: Coverage | null,
  ): void {
    this.evaluateSegment(seg, t, xo, vo);
    if (coverage !== null && coverage.axes === this.n) cover(coverage, xo, seg.x0, 0, seg.to, 0);
  }

  /** Whether subject `s`'s value is a number rather than an array. */
  scalar(s: number): boolean {
    return ((this.runs[this.base(s) + RunField.FLAGS] as number) & SCALAR) !== 0;
  }

  /** The value `at` hands the mix: the first axis for a number, a fresh array otherwise. */
  value(s: number, xs: Float64Array): number | number[] {
    return this.valueOf(this.runs[this.base(s) + RunField.FLAGS] as number, xs);
  }

  /** The value `at` hands the mix for a run with `flags`. */
  valueOf(flags: number, xs: Float64Array): number | number[] {
    if ((flags & SCALAR) !== 0) return xs[0] as number;
    const n = this.n;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) out[i] = xs[i] as number;
    return out;
  }

  /**
   * Position and velocity at voice time `t` into `xo` and `vo`, a tween's velocity left at 0. A live
   * read stamps every untimed change with `t` and commits every change due by then, in time order;
   * a projection's read applies the timed ones to a copy and commits nothing. With `coverage`, the
   * position is what it contributes to a channel holding color there: see `cover`.
   */
  sample(
    s: number,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
    coverage: Coverage | null = null,
  ): void {
    if (reading.live) {
      if (releasing !== undefined && releaseCutoff(this, this.numbers.subject(s)) !== undefined) {
        if ((this.runs[this.base(s) + RunField.FLAGS] as number) & PENDING) this.commit(s, t);
        this.contributeSegment(peekStretch(this, s, t), t, xo, vo, coverage);
        return;
      }
      this.advance(s, t);
      const runs = this.runs;
      const b = this.base(s);
      const at = runs[b + RunField.AT] as number;
      if (t < at && (runs[b + RunField.FLAGS] as number) & OLDER)
        this.contributeSegment(this.playing(s, t), t, xo, vo, coverage);
      else {
        const x = b + RunField.X0;
        const ms = runs[b + RunField.MS] as number;
        this.evaluateRun(at, ms, x, t, xo, vo);
        if (coverage !== null && coverage.axes === this.n)
          cover(coverage, xo, runs, x, runs, x + 2 * this.n);
      }
      return;
    }
    this.contributeSegment(peekStretch(this, s, t, true), t, xo, vo, coverage);
  }

  /**
   * What a live `sample` at `t` does before it reads: commits subject `s`'s changes due by then and
   * lets go of stretches older than `reading.horizon`.
   */
  advance(s: number, t: number): void {
    const i = this.base(s) + RunField.FLAGS;
    if ((this.runs[i] as number) & PENDING) this.commit(s, t);
    if ((this.runs[i] as number) & OLDER || this.prior?.[s] !== undefined) this.prune(s);
  }

  /**
   * Where subject `s`'s run starts in `runs` (its release time, then flags, ms, `x0`, `v0`
   * and `to`) while it has nothing pending and no earlier stretch kept; -1 for any other.
   */
  bareAt(s: number): number {
    const b = this.base(s);
    return ((this.runs[b + RunField.FLAGS] as number) & (PENDING | OLDER)) !== 0 ? -1 : b;
  }

  /**
   * A live `sample` at `t` for a subject with nothing pending and no earlier stretch kept, true
   * then; false, writing nothing, for any other, which `quiet` and `sample` take instead.
   */
  sampleBare(s: number, t: number, xo: Float64Array, vo: Float64Array): boolean {
    const runs = this.runs;
    const b = this.bareAt(s);
    if (b < 0) return false;
    this.evaluateRun(
      runs[b + RunField.AT] as number,
      runs[b + RunField.MS] as number,
      b + RunField.X0,
      t,
      xo,
      vo,
    );
    return true;
  }

  /**
   * Whether a live `sample` at `t` would leave the subject's state as it is: nothing to stamp or
   * commit by then, and nothing older than `reading.horizon` to let go of.
   */
  quiet(s: number, t: number): boolean {
    const runs = this.runs;
    const b = this.base(s);
    const flags = runs[b + RunField.FLAGS] as number;
    if (flags & PENDING) {
      const list = (this.pending as Change[][])[s] as Change[];
      const first = (list[0] as Change).at;
      if (first === undefined || first <= t || (list[list.length - 1] as Change).at === undefined)
        return false;
    }
    if (flags & OLDER) {
      const list = (this.older as Segment[][])[s] as Segment[];
      const next = list.length > 1 ? (list[1] as Segment) : undefined;
      if (
        next === undefined
          ? outlived(this, s, runs[b + RunField.AT] as number, this.causes?.[s])
          : outlived(this, s, next.at, next.change)
      )
        return false;
      const owner = this.owner ?? this.pagedBy;
      const now = owner?.now() ?? Number.NaN;
      const first = owner?.firstFrame(now);
      if (
        first !== undefined &&
        list.some((seg, i) => {
          const after = list[i + 1];
          return pausedStretch(
            this,
            seg,
            after?.at ?? (runs[b + RunField.AT] as number),
            after === undefined ? this.causes?.[s] : after.change,
            now,
            first,
            owner?.clock(),
          );
        })
      )
        return false;
    }
    return this.prior === null || retainedBefore(this, this.prior[s]) === undefined;
  }

  /**
   * Position and velocity at `at`, default the latest frame, or undefined until there is a frame.
   * A subject playing its latest stretch with nothing waiting is read from its run. Every mix playing
   * the patch counts as being read meanwhile, so an easing it asks may not change one. `back` is
   * whether the clock it is read for runs back, which picks a side of an easing's corner: by default
   * the way the voice the subject is on runs.
   */
  read(
    subject: I,
    at?: number,
    back = this.runsBack(subject),
  ): { value: number | number[]; velocity: number | number[] } | undefined {
    const cut = reading.back;
    const ahead = reading.aheadRuns?.get(this)?.get(subject);
    const s = this.known(subject);
    if (s === undefined && cut === null && ahead === undefined) return undefined;
    const when = at ?? this.frame(subject);
    if (Number.isNaN(when)) return undefined;
    const b = s === undefined ? 0 : this.base(s);
    const flags = this.runs[b + RunField.FLAGS] as number;
    const at0 = this.runs[b + RunField.AT] as number;
    const { x, v } = readScratch.take(this.n);
    const sloped = slope.enter(true);
    // A read made inside another's easing takes its own side, not that read's.
    const side = backward.enter(back);
    const mixed = this.owner;
    const held = mixed?.beginRead(this) === true;
    const also = this.beginOthers();
    try {
      if (cut !== null || ahead !== undefined) {
        const run =
          ahead !== undefined
            ? ahead.make()
            : cut === null
              ? undefined
              : this.runThen(subject, cut);
        if (run === undefined) return undefined;
        const segment =
          ahead !== undefined
            ? stretchAhead(this, subject, when, run, ahead.changes)
            : stretchThen(this, subject, when, cut as NonNullable<typeof cut>, run, true, true);
        this.evaluateSegment(segment, when, x, v);
        if (when < segment.at && segment.change === undefined) v.fill(0);
        return { value: this.valueOf(run.flags, x), velocity: this.valueOf(run.flags, v) };
      }
      if (s === undefined) return undefined;
      if (
        (flags & PENDING) === 0 &&
        this.dueTo(s) === undefined &&
        !(flags & OLDER && when < at0)
      ) {
        this.evaluateRun(at0, this.runs[b + RunField.MS] as number, b + RunField.X0, when, x, v);
        if (when < at0 && this.causes?.[s] === undefined) v.fill(0);
      } else {
        const segment = peekStretch(this, s, when, false);
        this.evaluateSegment(segment, when, x, v);
        if (when < segment.at && segment.change === undefined) v.fill(0);
      }
      return { value: this.value(s, x), velocity: this.value(s, v) };
    } finally {
      slope.now = sloped;
      backward.now = side;
      readScratch.give();
      if (held) mixed.endRead();
      if (also !== null) for (const owner of also) owner.endRead();
    }
  }

  /** Whether the voice `subject` is on runs back, which only an easing's slope depends on. */
  private runsBack(subject: I): boolean {
    if (this.shape.ease === undefined || this.owner === null) return false;
    if (this.others === null) return this.owner.back(this.ownerId, subject);
    const on = this.playerOf(subject);
    return on?.owner.back(on.id, subject) === true;
  }

  /** Begins a read of each mix playing the patch besides the latest voice's; null where there is none. */
  private beginOthers(): MotionOwner[] | null {
    if (this.others === null) return null;
    const begun: MotionOwner[] = [];
    for (const { owner } of this.others)
      if (owner !== this.owner && owner.beginRead(this)) begun.push(owner);
    return begun;
  }

  check(a: readonly number[] | undefined, n: number): void {
    if (a !== undefined && a.length !== n)
      throw new Error('blits: a motion patch moves every subject on the same number of axes');
  }

  flag(s: number, bit: number, on: boolean): void {
    this.notifyLanes(s);
    this.listener?.(s);
    const i = this.base(s) + RunField.FLAGS;
    const flags = this.runs[i] as number;
    this.runs[i] = on ? flags | bit : flags & ~bit;
  }

  forget(s: number): void {
    this.freed++;
    this.notifyLanes(s, true);
    this.listener?.(s);
    if (this.pending !== null) this.pending[s] = undefined;
    if (this.older !== null) this.older[s] = undefined;
    if (this.causes !== null) this.causes[s] = undefined;
    if (this.prior !== null) this.prior[s] = undefined;
  }

  /** Where subject `s`'s run starts in `runs`. */
  base(s: number): number {
    return this.origin + s * this.stride;
  }

  private grow(size: number): void {
    if (size <= this.cap) return;
    const cap = Math.max(size, this.cap * 2);
    const runs = new Float64Array(HEAD + cap * this.stride);
    if (this.cap === 0) runs.set(this.shape.law);
    else if (this.lawBuf === this.runs) runs.set(this.runs);
    else {
      for (let i = 0; i < HEAD; i++) runs[i] = this.lawBuf[i] as number;
      for (let i = 0; i < this.stride; i++) runs[HEAD + i] = this.runs[this.origin + i] as number;
    }
    this.runs = runs;
    this.lawBuf = runs;
    this.origin = HEAD;
    this.cap = cap;
    this.lodgedAxes = -1;
  }

  /**
   * Keeps the patch's one run in a crowd row's `hot` at `at`, its law read from `law`, rather than
   * in a buffer of its own; false, changing nothing, where the patch numbers more than one subject
   * or moves on other axes than the row's `axes`.
   */
  lodge(hot: Float64Array, at: number, law: Float64Array, axes: number): boolean {
    if (this.numbers.size > 1 || (this.n >= 0 && this.n !== axes) || this.hasEdges) return false;
    if (this.cap > 0 && this.numbers.size === 1) {
      const b = this.base(0);
      for (let i = 0; i < this.stride; i++) hot[at + i] = this.runs[b + i] as number;
    }
    this.runs = hot;
    this.lawBuf = law;
    this.origin = at;
    this.cap = 1;
    this.lodgedAxes = axes;
    return true;
  }

  /** Whether the run is lodged in `hot` at `at`. */
  lodgedIn(hot: Float64Array, at: number): boolean {
    return this.runs === hot && this.origin === at && this.lawBuf !== hot;
  }

  /** The lodged run moved, as its crowd row did, to `hot` at `at`. */
  relodge(hot: Float64Array, at: number): void {
    this.runs = hot;
    this.origin = at;
  }

  /** Gives a lodged run a buffer of its own again, as its crowd row is let go of. */
  unlodge(): void {
    if (this.lawBuf === this.runs) return;
    const had = this.cap > 0 && this.numbers.size > 0 && this.stride > 0;
    const from = this.runs;
    const at = this.origin;
    const law = this.lawBuf;
    this.runs = unsized;
    this.lawBuf = unsized;
    this.origin = HEAD;
    this.cap = 0;
    this.lodgedAxes = -1;
    if (!had) return;
    this.grow(1);
    for (let i = 0; i < HEAD; i++) this.runs[i] = law[i] as number;
    for (let i = 0; i < this.stride; i++) this.runs[HEAD + i] = from[at + i] as number;
  }

  write(s: number, seg: Segment): void {
    this.revisions[s] = (this.revisions[s] ?? 0) + 1;
    const n = this.n;
    const b = this.base(s);
    this.notifyLanes(s);
    this.listener?.(s);
    if (seg.change !== undefined || this.causes !== null) {
      this.causes ??= [];
      this.causes[s] = seg.change;
    }
    if (seg.prior !== undefined || this.prior !== null) {
      this.prior ??= [];
      this.prior[s] = seg.prior;
    }
    this.runs[b + RunField.AT] = seg.at;
    this.runs[b + RunField.FLAGS] =
      ((this.runs[b + RunField.FLAGS] as number) & (RunFlag.FORM - 1) & ~LANDED) |
      ((seg.form ?? 0) * RunFlag.FORM);
    this.runs[b + RunField.MS] = seg.ms;
    for (let i = 0; i < n; i++) {
      this.runs[b + RunField.X0 + i] = seg.x0[i] as number;
      this.runs[b + RunField.X0 + n + i] = seg.v0[i] as number;
      this.runs[b + RunField.X0 + 2 * n + i] = seg.to[i] as number;
    }
    const edges = seg.edges;
    if (this.hasEdges)
      for (let i = 0; i < 2 * n; i++)
        this.runs[b + RunField.X0 + 3 * n + i] =
          edges?.[i] ?? (i < n ? -Number.MAX_VALUE : Number.MAX_VALUE);
  }

  /** The stretch subject `s` is playing now, as an object. */
  latest(s: number): Segment {
    const n = this.n;
    const x = this.base(s) + RunField.X0;
    const form = this.formAt(x);
    return {
      at: this.runs[this.base(s) + RunField.AT] as number,
      ms: this.runs[this.base(s) + RunField.MS] as number,
      x0: numbers(this.runs, x, n),
      v0: numbers(this.runs, x + n, n),
      to: numbers(this.runs, x + 2 * n, n),
      ...(this.hasEdges && { edges: numbers(this.runs, x + 3 * n, 2 * n) }),
      ...(form !== 0 && { form }),
      change: this.causes?.[s],
      ...(this.prior?.[s] !== undefined && { prior: this.prior[s] }),
    };
  }

  /**
   * The one stretch a read ahead finds `subject` playing at every voice time from `t` on: the
   * changes due by `t` applied. Undefined where a change lands after `t` or before the stretch it
   * plays, or an earlier stretch plays at `t`.
   */
  ahead(subject: I, t: number): Segment | undefined {
    const s = this.known(subject);
    if (s === undefined) return this.freshRun(subject, false).stretches[0];
    if (releasing !== undefined && releaseCutoff(this, subject) !== undefined)
      return peekStretch(this, s, t);
    const b = this.base(s);
    if (
      ((this.runs[b + RunField.FLAGS] as number) & OLDER) !== 0 &&
      t < (this.runs[b + RunField.AT] as number)
    )
      return undefined;
    let seg = this.latest(s);
    for (const change of this.dueTo(s) ?? []) {
      // Unlike `peekStretch`, read for every time from `t` on, so one no read has stamped counts from when
      // it was made, as a read that frame would stamp it.
      if (change.dozing === true) return undefined;
      const a = change.at ?? change.firstAt;
      if (a === undefined || Number.isNaN(a)) continue;
      // One landing before the stretch it plays reshapes the run, which takes `peekStretch` to read.
      if (!(a <= t) || a < seg.at) return undefined;
      seg = this.applied(subject, seg, change, a);
    }
    return seg;
  }

  /** The stretch playing at voice time `t`: the latest released by then, else the first. */
  playing(s: number, t: number): Segment {
    const list = this.older?.[s];
    if (list === undefined || t >= (this.runs[this.base(s)] as number)) return this.latest(s);
    const from = list[0]?.change === undefined ? 1 : 0;
    return (list[lastIndex(list, t, true, from)] ?? list[0]) as Segment;
  }

  evaluateSegment(
    seg: Segment,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
    measure?: SettleMeasure,
  ): boolean {
    const { at, ms, x0, v0, to, edges, form } = seg;
    return this.evaluate(at, ms, x0, 0, v0, 0, to, 0, t, xo, vo, edges, 0, form ?? 0, measure);
  }

  /** The form of the stretch whose `x0` starts at `x` in `runs`. */
  private formAt(x: number): number {
    return this.space?.form === undefined
      ? 0
      : (this.runs[x - RunField.X0 + RunField.FLAGS] as number) >>> 4;
  }

  /** The form `seg`, let go of at `t` toward `to`, hands on; undefined for none. */
  formLeft(seg: Segment, t: number, to: readonly number[]): number | undefined {
    const own = this.space?.form;
    if (own === undefined) return undefined;
    const { ease } = this.shape;
    const { at, ms, x0, v0, form } = seg;
    return (
      own(this.lawBuf, ease, at, ms, x0, 0, v0, 0, seg.to, 0, t, form ?? 0, to, 0) || undefined
    );
  }

  /** `evaluateSegment` of `latest(s)`, read from the run without building it. */
  evaluateLatest(
    s: number,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
    measure?: SettleMeasure,
  ): boolean {
    const runs = this.runs;
    const b = this.base(s);
    return this.evaluateRun(
      runs[b + RunField.AT] as number,
      runs[b + RunField.MS] as number,
      b + RunField.X0,
      t,
      xo,
      vo,
      measure,
    );
  }

  /** `evaluate` of the run whose `x0` starts at `x` in `runs`. */
  private evaluateRun(
    at: number,
    ms: number,
    x: number,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
    measure?: SettleMeasure,
  ): boolean {
    const runs = this.runs;
    const n = this.n;
    return this.evaluate(
      at,
      ms,
      runs,
      x,
      runs,
      x + n,
      runs,
      x + 2 * n,
      t,
      xo,
      vo,
      runs,
      x + 3 * n,
      this.formAt(x),
      measure,
    );
  }

  private evaluate(
    at: number,
    ms: number,
    x0: ArrayLike<number>,
    x: number,
    v0: ArrayLike<number>,
    v: number,
    to: ArrayLike<number>,
    g: number,
    t: number,
    xo: Float64Array,
    vo: Float64Array,
    edges: ArrayLike<number> | undefined,
    e: number,
    form: number,
    measure?: SettleMeasure,
  ): boolean {
    const { space } = this;
    if (space !== null) {
      const { ease } = this.shape;
      const law = this.lawBuf;
      return space.closed(law, ease, at, ms, x0, x, v0, v, to, g, t, xo, vo, measure, form);
    }
    const n = this.n;
    return closed(
      this.lawBuf,
      this.shape.ease,
      n,
      at,
      ms,
      x0,
      x,
      v0,
      v,
      to,
      g,
      t,
      xo,
      vo,
      edges,
      e,
      measure === undefined,
      measure,
    );
  }
}

const methods = {
  release,
  unrelease,
  runAt,
  pack,
  unpack,
  reclaim,
  runThen,
  restretch,
  made,
  prune,
  change,
  queue,
  peekStretch,
  dueTo,
  rewind,
  retime,
  cut,
  applied,
  commit,
  insert,
};
type Methods = typeof methods;
// biome-ignore lint/correctness/noUnusedVariables: merging needs the class's type parameters
export interface Motions<I> extends Methods {}
for (const [name, value] of Object.entries(methods))
  Object.defineProperty(Motions.prototype, name, { value, writable: true, configurable: true });
