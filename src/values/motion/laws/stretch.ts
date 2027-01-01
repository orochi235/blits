import type { StrayMotions } from '../../../engine/voice/stagger/stray-motions.js';
import type { MotionSpec, Value } from '../../../types.js';
import type { Curve } from '../easing/easing.js';
import type { Motions } from '../motions.js';

/**
 * One closed-form stretch: released at `at` (voice ms) from `x0` moving at `v0`, toward `to`, over
 * `ms` for a tween (0 for any other shape).
 */
export interface Segment {
  at: number;
  ms: number;
  x0: number[];
  v0: number[];
  to: number[];
  /** A bounded glide's edges: every axis's least, then every axis's greatest. */
  edges?: number[];
  /** A bounds answer awaiting acceptance of this release. */
  askedBox?: Bounds;
  /**
   * The form it starts in where its numbers cannot say, a bit for each `affine` it moves: set for a
   * matrix whose x scale had overshot past 0 as it was released, by {@link Space.form}.
   */
  form?: number;
  /** The change that released it; undefined for a subject's first stretch. */
  change?: Change;
  /** The version in force before a later host change rebuilt this stretch. */
  prior?: { by: Change; segment: Segment; order?: number };
}

let versionOrder = 0;

export function nextVersion(): number {
  return ++versionOrder;
}

export function restoredVersion(order: number | undefined): void {
  if (order !== undefined) versionOrder = Math.max(versionOrder, order);
}

export interface Change {
  /**
   * Voice ms it takes effect at; absent, until the subject's next read stamps it with that read's
   * time, for one made while no frame had met the subject.
   */
  at?: number;
  /** A first-read change’s voice time when made, for reads that do not stamp it. */
  firstAt?: number;
  /** An unseen subject’s time before clamping to its start. */
  firstUnclamped?: number;
  /** Whether the live write had to open a run for the subject. */
  opensRun?: boolean;
  to?: number[];
  /** Where it moves from, in place of where its stretch has it then. */
  x?: number[];
  v?: number[];
  /** The mix clock when it was made, NaN where no mix was playing the patch. */
  made?: number;
  /** The frame it was made in, which a rewind partitions by; NaN where no mix was playing the patch. */
  seq?: number;
  /** Whether it was made before its frame was read, so a read of what that frame showed has it. */
  early?: boolean;
  /** Its place among the changes made to its patch in its frame, so two made alike stay two. */
  ord?: number;
  /** Its stretch is a seed for a pause whose earlier changes have expired. */
  pausedBase?: true;
  /** For one made untimed, the tape's copy, which the read stamping it stamps too, so a replay lands it there. */
  taped?: Change;
  /**
   * Made in a sleep and waiting for the sync that ends it to set its time: a read applies it as it
   * would a change ahead, and only once timed is it committed, in time order with the rest.
   */
  dozing?: boolean;
  /** The wait itself, shared by the live change and the tape entry that made it. */
  sleep?: MotionSleep;
  wokeSeq?: number;
  /** For one made in a sleep that has ended, how it waited and where its wake put it. */
  slept?: Slept;
  /**
   * What the host's callbacks answered as its stretch was released, one object with the tape's copy, so
   * the stretch made again is the one play made. Absent where the shape calls none.
   */
  asked?: Asked;
}

/**
 * The clock a change's `made` and `seq` are on, by `MotionOwner.clock`. Kept off the change,
 * whose copy a store may hold past the clock.
 */
export const madeOnClock = new WeakMap<Change, object>();

/** In-process authorship and wake order, independent of any one transport's frames. */
const eventOrders = new WeakMap<object, number>();
let nextEvent = 0;

export function stampEvent(event: Change | Slept): void {
  if (!eventOrders.has(event)) eventOrders.set(event, ++nextEvent);
}

export function eventOrder(change: Change): number {
  const wake = change.wokeSeq === undefined ? undefined : change.slept;
  return (wake === undefined ? undefined : eventOrders.get(wake)) ?? eventOrders.get(change) ?? 0;
}

/** `copy` of `change`, made on the same clock. */
export function sameClock(change: Change, copy: Change): Change {
  const on = madeOnClock.get(change);
  if (on !== undefined) madeOnClock.set(copy, on);
  const order = eventOrders.get(change);
  if (order !== undefined) eventOrders.set(copy, order);
  return copy;
}

interface MotionStamp {
  session: string;
  clock?: number;
  event?: number;
  wake?: number;
}

type PagedChange = Change & { motionStamp?: MotionStamp };

let pageSession: string | undefined;
let nextClock = 0;
const clockTokens = new WeakMap<object, number>();
const liveClocks = new Map<number, WeakRef<object>>();
const expiredClocks = new FinalizationRegistry<number>((token) => liveClocks.delete(token));
const detachedClock = {};

function tokenFor(clock: object): number {
  let token = clockTokens.get(clock);
  if (token === undefined) {
    token = ++nextClock;
    clockTokens.set(clock, token);
    liveClocks.set(token, new WeakRef(clock));
    expiredClocks.register(clock, token);
  }
  return token;
}

/** Only paging takes a plain clock token and the event order onto a change. */
export function stampPage(change: Change, copy: PagedChange): void {
  const clock = madeOnClock.get(change);
  const event = eventOrders.get(change);
  const wake = change.slept === undefined ? undefined : eventOrders.get(change.slept);
  if (clock === undefined && event === undefined && wake === undefined) return;
  const crypto = (globalThis as { crypto?: { randomUUID?(): string } }).crypto;
  pageSession ??= crypto?.randomUUID?.() ?? `${Date.now()}:${Math.random()}`;
  copy.motionStamp = {
    session: pageSession,
    clock: clock === undefined ? undefined : tokenFor(clock),
    event,
    wake,
  };
}

/** A loaded clock from outside this session can never be the clock of a live read. */
export function unstampPage(change: PagedChange, copy: PagedChange): void {
  const stamp = change.motionStamp;
  if (stamp === undefined) {
    sameClock(change, copy);
    return;
  }
  delete copy.motionStamp;
  const local = stamp.session === pageSession;
  if (stamp.clock !== undefined) {
    const clock = local ? liveClocks.get(stamp.clock)?.deref() : undefined;
    madeOnClock.set(copy, clock ?? detachedClock);
  }
  if (!local) return;
  if (stamp.event !== undefined) eventOrders.set(copy, stamp.event);
  if (stamp.wake !== undefined && copy.slept !== undefined) eventOrders.set(copy.slept, stamp.wake);
}

/** A change's wait in a sleep, kept past its wake for a seek back to between the two. */
export interface MotionSleep {
  /** The voice that slept, and its elapsed then. */
  id: number;
  elapsed: number;
  /** Its time before the wake, as `Change.at` was. */
  at: number | undefined;
}

export interface Slept extends MotionSleep {
  /** The mix time of the wake, and the voice ms it counts from since. */
  woke: number;
  lands: number;
  /** The exact mix and host readings of the wake, absent from older archives. */
  wakeTime?: number;
  wakeHost?: number;
}

/** What a release asked the host: a tween's length, and a glide's bounds. Empty until released. */
export interface Asked {
  ms?: number;
  box?: Bounds;
}

/** A record of a motion patch's history leaving memory, at a mix time and frame. */
export interface Paging {
  at: number;
  seq: number;
  data: unknown;
}

/** Velocity and quaternion axes a replacement borrows for a subject's first release. */
export interface BorrowedVelocity {
  velocity: number[];
  rotations: readonly number[];
}

/** A subject's run as plain data: its flags, its stretches oldest first, and changes still to apply. */
export interface Run {
  flags: number;
  stretches: Segment[];
  pending: Change[] | undefined;
}

/** Where `numbers` gathers what it copies, kept an array of doubles so every copy is one too. */
const gathered = [0.5];

/** `n` numbers of `from` from `at`, as an array of their own. */
export function numbers(from: Float64Array, at: number, n: number): number[] {
  // `Array.from` walks a typed array by its iterator: about 500 B a call for three axes.
  for (let i = 0; i < n; i++) gathered[i] = from[at + i] as number;
  return gathered.slice(0, n);
}

/**
 * A subject's flags: its value is a number; it has changes pending; it has older stretches; the
 * stretch it is playing was found landed, which holds until another replaces it.
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
export const enum RunFlag {
  SCALAR = 1,
  PENDING = 2,
  OLDER = 4,
  LANDED = 8,
  /** Where the playing stretch's `form` starts. */
  FORM = 16,
}

/** How many members a stretch's `form` has a bit for, those the flags have room for. */
export const FORMS = 24;

/**
 * The mix playing a patch, asked with its voice's id: an owner and an id, where a pair of closures
 * cost two functions, their contexts and a weak reference per voice.
 */
export interface MotionOwner {
  /** The subject's voice time at the mix's latest frame; NaN where no frame of the voice met it. */
  frame(id: number, subject: unknown, waiting?: boolean): number;
  /** Whether the voice's clock runs back at the latest frame, for a subject it plays its patch on. */
  back(id: number, subject: unknown): boolean;
  /** Whether the voice still plays its patch on the subject, met or not. */
  reaches(id: number, subject: unknown): boolean;
  /** Whether the subject faded out of the voice, which `revive` brings it back to. */
  parted(id: number, subject: unknown): boolean;
  /** The subject’s clock at creation, even before the voice first meets it. */
  firstTime(id: number, subject: unknown): { at: number; unclamped?: number } | undefined;
  /**
   * Brings a subject the voice faded out back to it, so a change is not made for nothing: its
   * voice time now, which a change bringing it back is made at; NaN for any other subject.
   */
  revive(id: number, subject: unknown): number;
  /** What stands for the clock `now` and `seq` are on, one for every mix of a transport; undefined once it is gone. */
  clock(): object | undefined;
  /**
   * The earliest voice time the voice may yet read the subject at, playing or in history; Infinity where
   * it never reaches it, or has left with no history to read it from.
   */
  least(id: number, subject: unknown, hold?: boolean): number;
  /** The mix clock at its latest frame; NaN before the first. */
  now(): number;
  /** The earliest mix time a read may still ask for: Infinity where the mix keeps no history. */
  since(): number;
  /** Earliest frame still able to select older versions of a rebuilt stretch. */
  versionsFrom(): number;
  versionPageFrom(): number | undefined;
  /** The first retained frame at this mix time, if memory still holds it. */
  firstFrame(at: number): number | undefined;
  /** The number of the frame the mix is playing. */
  seq(): number;
  /** Whether a change made now comes before anything read the frame. */
  early(): boolean;
  /**
   * The host made a change, already given its time, which a seek makes again on the patch its
   * voice plays then: a voice a history store paged out comes back with a patch of its own.
   */
  changed<I>(id: number, motion: Motions<I>, subject: I, change: Change): void;
  /**
   * Keeps a change made while the mix sleeps, whose time is the next sync's; whether it was one.
   */
  doze<I>(id: number, motion: Motions<I>, subject: I, change: Change): boolean;
  /** Save a retired voice’s runs before another cue takes ownership of its patch. */
  archive(id: number): void;
  /** History leaving memory for a subject, which a mix with a history store pages out. */
  page(
    id: number,
    stream: 'released' | 'stretch' | 'stretch-version',
    subject: unknown,
    out: Paging[],
  ): void;
  /**
   * Throws where the mix is being read and plays `motion`, which a change to it would change.
   */
  writable(motion: object, what: string): void;
  /**
   * Begins a read of the mix, which no callback may change it inside, where it plays `motion`; false,
   * beginning none, where it does not. `endRead` ends one.
   */
  beginRead(motion: object): boolean;
  endRead(): void;
  /** How many voices of the mix play `motion`. */
  playing(motion: object): number;
  /** Whether a voice of the mix cued with `replaces` plays `motion` on `subject`. */
  replaced(motion: object, subject: unknown): boolean;
  /** Whether the voice is in the mix's list and takes in the subject, so that a drop of it comes to the voice. */
  covers(id: number, subject: unknown): boolean;
  /** Where the mix files motions its voices do not cover; undefined once it is gone, or for a copy. */
  strays<I>(): StrayMotions<I> | undefined;
}

/** What a mix keeping copies of a patch's stretches is told, with the subject's number. */
export interface Watcher<I> {
  /** Before the subject's stretch changes. */
  stretchChanged(run: Motions<I>, s: number): void;
  /** As the number is given up, while its run still stands and before another subject can take it. */
  numberFreed(run: Motions<I>, s: number): void;
}

/** A bounded glide's least and greatest edge per axis. */
export type Bounds = readonly [min: number[], max: number[]];

/** A value's axes as a new array: a number is one axis. */
export const axes = (value: Value): number[] => (typeof value === 'number' ? [value] : [...value]);

export interface Shape<I> {
  from: (subject: I) => Value;
  /** The authored first target, or the resolved start where it supplies the target. */
  target: (subject: I, start: Value) => Value;
  /** How fast each axis starts moving, given where it starts: still unless the options say. */
  velocity: (subject: I, x: number[]) => number[];
  /**
   * Where it heads when released from `x` at `v`, given where it was heading; `put` for a stretch a
   * `set` released.
   */
  aim: (
    x: number[],
    v: number[],
    goal: number[],
    subject: I,
    put: boolean,
    box?: Bounds,
  ) => number[];
  /**
   * A bounded glide's edges for a stretch released from `x` (least per axis, then greatest),
   * which `aim` heads it inside of; undefined on every other shape.
   */
  edges?: (x: number[], subject: I, put: boolean, box?: Bounds) => number[] | undefined;
  /**
   * A bounded glide's least and greatest edge per axis for a stretch released from `x`, read once
   * per release and handed to both `aim` and `edges`, so both see the same bounds.
   */
  bounds?: (x: number[], subject: I) => Bounds | undefined;
  /** `[form, settle, k1, k2, k3]`. */
  law: readonly number[];
  /** Whether every subject's value is a number; undefined where that depends on the subject. */
  scalarEvery(): boolean | undefined;
  /** Whether releasing a change runs a function of the host's: its `ms`, `bounds` or easing. */
  readonly calls: boolean;
  /** A tween's easing, which its law cannot hold; undefined, but present, on every other shape. */
  ease: Curve | undefined;
  /** A tween's ms for a stretch the subject starts now; undefined, but present, on the rest. */
  ms: ((subject: I) => number) | undefined;
  /** The patch's kind and constants, as `Patch.motion` reports them. */
  spec(): MotionSpec;
}
