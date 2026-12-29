import type { PennerName } from '../values/motion/easing/penner.js';
import type { WaveOptions } from '../values/motion/easing/wave.js';
import type { KeyFace } from '../values/motion/key-face.js';
import type { KeyHandles, KeyPace } from '../values/motion/key-path.js';
import type { PatchKit } from './channel.js';
import type { Value, Widen } from './motion.js';

/**
 * How a change speeds up and slows down: a curve from 0 to 1. One of CSS's names or Penner's
 * (`easeInQuad` … `easeInOutBounce`, carried as a Bézier or as `linear()` points), a cubic Bézier
 * as in CSS's `cubic-bezier()`, `steps` as CSS's `steps()`, points joined by straight lines as
 * CSS's `linear()`, or a function of your own. A function must give the same value every time
 * it receives the same progress. An object easing is one of these forms, never two.
 *
 * @category patch
 */
export type Easing =
  | ((u: number) => number)
  | 'linear'
  | 'ease'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | PennerName
  | {
      readonly bezier: readonly [x1: number, y1: number, x2: number, y2: number];
      readonly steps?: never;
      readonly jump?: never;
      readonly linear?: never;
    }
  | {
      readonly steps: number;
      readonly jump?: 'start' | 'end' | 'none' | 'both';
      readonly bezier?: never;
      readonly linear?: never;
    }
  | {
      readonly linear: readonly LinearPoint[];
      readonly bezier?: never;
      readonly steps?: never;
      readonly jump?: never;
    };

/**
 * An easing as data: a name or a shape, never a function.
 *
 * @category patch
 */
export type Ease = Exclude<Easing, (u: number) => number>;

/**
 * One point of a `linear` easing, as CSS's `linear()` takes it: an output alone, placed evenly
 * between its neighbors; an output and the input it sits at; or an output held from one input to
 * a second. Inputs are fractions, where CSS writes percentages.
 *
 * @category patch
 */
export type LinearPoint =
  | number
  | readonly [output: number, at: number]
  | readonly [output: number, from: number, to: number];

/**
 * A stop's value, read-only at every depth of its arrays and plain objects, which are what a patch
 * copies. A function, a typed array and an object with methods, as a class makes, are left as they are.
 *
 * @category patch
 */
export type KeyValue<V> = unknown extends V
  ? V
  : V extends (...args: never) => unknown
    ? V
    : V extends readonly unknown[]
      ? { readonly [I in keyof V]: KeyValue<V[I]> }
      : V extends object
        ? true extends {
            [F in keyof V]-?: NonNullable<V[F]> extends (...args: never) => unknown ? true : false;
          }[keyof V]
          ? V
          : { readonly [F in keyof V]: KeyValue<V[F]> }
        : V;

/**
 * One stop of a `keys` patch. A patch and copies carrying the same `keys` play the stop values
 * captured at construction.
 *
 * @category patch
 */
export interface Keyframe<O> {
  /** Phase, 0..1, not ms. */
  readonly at: number;
  readonly delta: { readonly [K in keyof O]?: O[K] | KeyValue<O[K]> };
  readonly ease?: Easing;
  /**
   * Per vector channel, the handles a path through this stop takes, so the track travels a cubic
   * curve rather than a straight line between stops. See {@link KeyHandles}. Every stop that keys
   * the channel then holds an array of numbers of one length.
   */
  readonly handles?: {
    readonly [K in keyof O]?: unknown extends O[K]
      ? KeyHandles
      : NonNullable<O[K]> extends readonly number[]
        ? KeyHandles
        : never;
  };
}

/**
 * How each channel interpolates between two stops, by its name: from `a` to `b`, `u` of the way,
 * as a value of that channel. It types `KeysOptions.lerpBy` and is the type to give a table of them.
 *
 * @category patch
 */
export type KeyLerps<O> = {
  readonly [N in `${Exclude<keyof O, symbol>}`]?: {
    [K in keyof O]-?: `${Exclude<K, symbol>}` extends N ? O[K] : never;
  }[keyof O] extends infer V
    ? unknown extends V
      ? (a: never, b: never, u: number) => unknown
      : (a: Exclude<V, undefined>, b: Exclude<V, undefined>, u: number) => Exclude<V, undefined>
    : never;
};

/**
 * What a patch may read and did not compute, for one subject this frame. The mix reuses the object,
 * so it is valid only during the call it is handed to, and read-only: a write would reach whatever
 * the mix calls next.
 *
 * @category state
 */
export interface Setting<S = unknown, H = unknown> {
  /**
   * Mix time at this frame, not a host timestamp: the host's timestamp less any time {@link Mix.rebase | `rebase`} took
   * out, run at the mix's {@link Mix.rate | `rate`}. Identical for every probe in the frame.
   */
  readonly timestamp: number;
  /**
   * The gap this subject is catching up by, in milliseconds since it last advanced. That is the gap
   * since the previous sync only for a subject sampled every frame. Under reduced motion it is
   * Infinity, even with {@link MixOptions.maxDt | `maxDt`} set. Otherwise the gap is capped by
   * `maxDt` when set. Inside a {@link Patch.step | `step`} under `stepMs`, it is `stepMs`,
   * and `timestamp` is the end of that interval. A lane fill counts as a sample only when a probe reads
   * the subject. A read by {@link Mix.project | `project`} is one sample, so its gap is not the gap a frame of play has.
   */
  readonly dt: number;
  /**
   * Milliseconds of patch time at the sample. Without a remap this is voice time, with the voice's
   * rate applied, and can be below 0 for a backward voice with no end. With a remap it is the
   * mapped source time, which can also be negative. Each fixed step reads the elapsed time
   * at its interval's end.
   */
  readonly elapsed: number;
  /** The current pass on the voice clock, 0 first, negative for passes before the first. */
  readonly pass: number;
  /**
   * This voice's weight for a subject in a patch callback, after fades and signals, before a
   * role folds it. A weight signal receives 0 here while the weight is being calculated.
   * An `exact` fixed-step projection assumes its step reads only `dt` and state. Reading
   * weight or elapsed time in the step falls outside that guarantee.
   */
  readonly weight: number;
  /** This subject's state, when the patch declares one. */
  readonly state: S;
  /** Anything the host adds for its own patches. The mix's `host`, typed as its `H`. */
  readonly host: H;
  /**
   * The state `owner` keeps for this voice and this subject, made by `init` on first ask. The mix
   * holds it, so a read at another time can copy it instead of moving it. Keep plain data that
   * `structuredClone` can copy. `Patch.clone` copies patch state only, so values that need a
   * custom copy belong in `state`. Archived state follows
   * the original owner objects. If a descriptor recreates the patch and its owners, the new
   * owners recover their state in first-call order. A stateful signal keeps
   * its state here and nowhere else. With lanes on, a patch or weight signal that first calls it
   * partway through playing can have that state advanced once for one subject probed the frame
   * before it starts and not on that frame; one that keeps state from its first call, or a patch
   * that declares `state`, never does.
   */
  keep<K>(owner: object, init: () => K): K;
  /**
   * Reports an event at `timestamp`, for this voice and this subject. The mix queues it until the
   * host drains it, and never calls back. Meant for {@link Patch.step | `step`}, where under `stepMs` the timestamp is
   * the interval the event happened in rather than the frame that sampled it. Sent from a stateless
   * patch's {@link Patch.at | `at`} while it runs on a lane, it goes out for every subject the
   * lane fills: each subject probed that frame or the last. At weight 0, the mix skips `at` unless the voice
   * is fading to rest. In that case `at` can still send an event.
   */
  send(event: unknown): void;
}

/**
 * One event a patch sent, as `drain` hands it back.
 *
 * @category state
 */
export interface Sent<I, E = unknown> {
  /** Mix time when it was sent, not a host timestamp. */
  timestamp: number;
  subject: I;
  /** The id of the voice whose patch sent it, as its handle reports. */
  voice: number;
  /** That voice's tags. */
  tags: readonly string[];
  event: E;
}

/**
 * What a `'motion'` patch is made of, as data an engine can read. The kind of motion and its
 * constants. Each subject's start, target and starting velocity stay on the patch, since they may
 * be functions of the subject.
 *
 * @category patch
 */
export type MotionSpec = SpringSpec | GlideSpec | TweenSpec;

/**
 * A spring's constants, as `MotionSpec` gives them.
 *
 * @category patch
 */
export interface SpringSpec {
  readonly kind: 'spring';
  /** How hard the spring pulls toward its target, per second squared. */
  readonly stiffness: number;
  /** How fast the spring's motion dies away, per second. */
  readonly damping: number;
  readonly mass: number;
  readonly settle: number;
  /** Present only where `settle` measures a length over the axes. */
  readonly settleBy?: 'length';
  /** Present only on a coast that lands once slow, where it stands then. */
  readonly settleOn?: 'speed';
}

/**
 * A glide's constants, as `MotionSpec` gives them.
 *
 * @category patch
 */
export interface GlideSpec {
  readonly kind: 'glide';
  /** The friction's time constant, ms. */
  readonly ms: number;
  readonly settle: number;
  /** Present only where `settle` measures a length over the axes. */
  readonly settleBy?: 'length';
  /** Present only on a glide with no bounds that lands once slow, where it stands then. */
  readonly settleOn?: 'speed';
  /** What its bounds' edges do, where it has bounds and they don't spring back. */
  readonly edge?: 'stop' | { readonly reflect: number };
  /** The spring back's, per second squared; only on a glide with bounds. */
  readonly stiffness?: number;
}

/**
 * A tween's constants, as `MotionSpec` gives them.
 *
 * @category patch
 */
export interface TweenSpec {
  readonly kind: 'tween';
  /** How long a stretch takes. Undefined where it varies by subject, kept on the patch then. */
  readonly ms: number | undefined;
  readonly ease: Easing;
}

/**
 * An effect: given how far through it is (its phase, 0 to 1) and a subject, it returns that
 * subject's change to some of the kit's channels, its delta. A patch only describes the effect;
 * cueing it on a mix makes a voice that plays it. `patch`, `keys`, `spring`, `glide`, `tween`,
 * and `wave` make one. It may keep state per subject, such as a velocity.
 *
 * @category patch
 */
export interface Patch<I, O, S = void, H = unknown> {
  /**
   * Which authoring form built it. `'fn'` from `patch`, `'keys'` from `keys`, `'motion'` from
   * `spring`, `glide` or `tween`. An engine declares which forms it runs.
   */
  readonly form: 'fn' | 'keys' | 'motion';
  /**
   * Milliseconds one pass lasts, whether or not the voice loops. A duration of 0 keeps the
   * patch phase and pass at 0 unless a remap supplies its own pass length. For a positive
   * duration, the pass follows the voice clock, starting at 0 and advancing across loops.
   */
  readonly duration: number;
  /**
   * The channels this patch contributes to. Every key `at` sets, and no others: a mix drops any
   * other key, and warns once per patch outside production when it finds one in the first delta a
   * voice's `at` returns. A channel named by a number is listed as `keys`, `wave` and a `kit` name it, by
   * its string, or as the number where `patch` or a motion was given that.
   */
  readonly writes: readonly (keyof O | `${Exclude<keyof O, symbol>}`)[];
  /**
   * The channels this patch was written against. For each channel that appears both here and in
   * `writes`, `cue` requires the mix to use the same kind. When that channel has no kind, the mix
   * must use the same channel object.
   */
  readonly kit?: PatchKit<O>;
  /** The fields of `setting.host` this patch reads. `cue` refuses a mix whose host lacks one. */
  readonly reads?: readonly string[];
  /**
   * `phase` is 0..1 across one pass, wrapping. Not asked for a subject its voice gives no weight, unless the voice is fading to rest;
   * `step` still runs. A `keys` patch's stops are not read there either, unless its voice is in a role.
   */
  at(phase: number, subject: I, setting: Setting<S, H>): Partial<O>;
  /**
   * How fast each channel {@link Patch.at | `at`} sets is changing at `phase`, on a function patch
   * that knows: units per second of the patch's own time, the time `setting.elapsed` counts, in the
   * axes a motion on that channel moves in. blits turns it into voice time where it reads a
   * velocity (a handle's `read`, `replaces`, `mix.velocity`): times a remap's speed, and 0 while
   * the voice is frozen. Absent, the patch moves at no velocity anyone can read. Asked with a
   * setting of its own, like `at` at a read.
   * A function patch can use `setting.elapsed` after a remap takes it outside the source pass.
   * If its value uses only the clamped phase, return zero velocity while source time is outside
   * that pass.
   */
  velocity?(phase: number, subject: I, setting: Setting<S, H>): Velocities<O>;
  /**
   * Per-subject state, created on the first frame this patch sees a subject. A mix copies it as
   * `structuredClone` does unless the patch has its own `clone`, so keep it plain data. Hand-written patches
   * must supply this initializer whenever `S` excludes undefined. The `patch()` factory checks
   * that requirement through {@link PatchState}.
   */
  state?(subject: I): S;
  /**
   * Advances a subject's state once per whole interval when its effective `stepMs` is positive.
   * A voice's `stepMs` overrides the {@link MixOptions.stepMs | mix default}. With
   * {@link MixOptions.maxDt | `maxDt`} set, one played frame runs no more intervals than fit whole in
   * `maxDt`, the latest ones: older intervals past that count are skipped for good. With no interval,
   * with a zero interval, or under reduced motion, state advances once per sampled frame by the
   * gap since it last advanced, as {@link Setting.dt | `dt`} describes.
   */
  step?(state: S, dt: number, subject: I, setting: Setting<S, H>): void;
  /** Present when the patch was authored as keyframes, so an engine that reads data can. */
  readonly keys?: readonly Keyframe<O>[];
  /**
   * What `keys` took besides its stops, on a `keys` patch that was given them. Each is as
   * `KeysOptions` describes it. They are read off the patch, so a copy that changes one, as
   * `{ ...p, ease: 'linear' }` does, plays by its own.
   */
  readonly ease?: Easing;
  easeBy?(channel: `${Exclude<keyof O, symbol>}`): Easing | undefined;
  delayBy?(channel: `${Exclude<keyof O, symbol>}`): number;
  lerpBy?<K extends `${Exclude<keyof O, symbol>}`>(channel: K): KeyLerps<O>[K];
  readonly pace?: KeyPace;
  /**
   * A copy that adds or changes it must list both its channels in {@link Patch.writes}, and have a
   * stop key the one it follows. A copy that does not is refused when it is first cued or called.
   */
  readonly face?: KeyFace<O>;
  /**
   * What `wave` took, present on a `wave` patch, and frozen: to change it, copy the patch with a
   * `wave` of its own. A copy's is read once, when the patch is first cued or called, and a change
   * made to that object later does nothing. If a copy changes which channels have a depth, its
   * `writes` must match. Its `kit` here is the one it swings by, so `cue` checks the mix against it as well as
   * against {@link Patch.kit}. Calling `wave` again sets the matching `writes` and `kit` for you.
   */
  readonly wave?: { readonly [K in keyof WaveOptions<O>]: Readonly<WaveOptions<O>[K]> };
  /**
   * A `'motion'` patch's kind and constants, for an engine that reads data. Absent on any other
   * patch.
   */
  readonly motion?: MotionSpec;
  /**
   * A copy of `state` that shares nothing with it, for a read at another time. Default
   * `structuredClone`, which is enough for plain data; a state holding a class instance or a
   * function needs its own. The default is not owed to match `structuredClone` for a proxy, an
   * object from another realm or one whose built-in methods were replaced, a getter whose answer
   * changes or that changes other values, or properties added to an array or buffer.
   */
  clone?(state: S): S;
  /**
   * `state` as data that survives `structuredClone`, for a history {@link HistoryOptions.store | `store`} to keep. `unpack` makes
   * a state from it again. With a store, a patch with `state` or `step` needs both, or `cue`
   * refuses it.
   */
  pack?(state: S): unknown;
  unpack?(data: unknown): S;
}

/**
 * A patch whose callbacks can use any subject `I` and the mix's host `H`, as required by `cue`.
 * TypeScript compares method parameters both ways on `Patch` alone.
 *
 * @category patch
 */
// biome-ignore lint/suspicious/noExplicitAny: a patch naming no host fits a mix naming one
export type PatchFor<I, O, H = unknown> = Patch<I, O, any, H> & {
  // biome-ignore lint/suspicious/noExplicitAny: a patch owns its own state type
  readonly at: (phase: number, subject: I, setting: Setting<any, H>) => Partial<O>;
  // biome-ignore lint/suspicious/noExplicitAny: a patch owns its own state type
  readonly state?: (subject: I) => any;
  // biome-ignore lint/suspicious/noExplicitAny: a patch owns its own state type
  readonly step?: (state: any, dt: number, subject: I, setting: Setting<any, H>) => void;
  // biome-ignore lint/suspicious/noExplicitAny: a patch owns its own state type
  readonly velocity?: (phase: number, subject: I, setting: Setting<any, H>) => Velocities<O>;
};

/**
 * A patch's `state` as `patch` takes it: required where `S` excludes undefined, since `at` and
 * `step` would otherwise read a state never made.
 *
 * @category patch
 */
export type PatchState<I, S> = undefined extends S
  ? { state?(subject: I): S }
  : { state(subject: I): S };

/**
 * How fast each of some channels is changing, in units per second: a number for a channel holding
 * a number, one per axis for the rest. A channel typed `unknown` takes either.
 *
 * @category patch
 */
export type Velocities<O> = {
  readonly [K in keyof O]?: unknown extends O[K]
    ? Value
    : NonNullable<O[K]> extends infer V extends Value
      ? Readonly<Widen<V>>
      : never;
};

/**
 * A number from 0 to 1 worked out for each subject each frame, most often to use as a voice's
 * weight: from the pointer's distance, a slider, a game's state. `input` is set when it reads
 * something the mix's clock does not drive, such as a value your code writes; a signal built on
 * one inherits it.
 *
 * @category signal
 */
export interface Signal<I, H = unknown> {
  /** `setting` is its voice's, so its `state` is whatever the voice's patch keeps, if anything. */
  (subject: I, setting: Setting<unknown, H>): number;
  readonly input?: boolean;
}

/**
 * Two thresholds that switch something on and off. On at `on` and off at `off`, holding it as it
 * was between.
 *
 * @category signal
 */
export interface Band {
  on: number;
  off: number;
}
