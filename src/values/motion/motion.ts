import { sampleAheadRun, sampleThen } from '../../engine/history/then.js';
import { reading } from '../../engine/mix/signals/reading.js';
import { refuse } from '../../refuse.js';
import { release } from '../../shared.js';
import type {
  ChannelFor,
  Glide,
  GlideEdge,
  GlideOptions,
  Motion,
  MotionInput,
  PerSubject,
  Spring,
  SpringOptions,
  Tween,
  TweenOptions,
  Value,
  Widen,
} from '../../types/motion.js';
import type { Easing, MotionSpec, Setting } from '../../types.js';
import { type Curve, curve, readEasing } from './easing/easing.js';
import {
  BOUND,
  backs,
  COAST,
  coastRest,
  DRIFT,
  EASED,
  REFLECT,
  reflected,
  SPEED,
  STOP,
  walked,
} from './laws/closed.js';
import { settleLaw, slowing, springLaw } from './laws/laws.js';
import { axes, type Bounds, type Shape } from './laws/stretch.js';
import { Motions } from './motions.js';

export type {
  ChannelFor,
  Glide,
  GlideEdge,
  GlideOptions,
  Motion,
  MotionInput,
  MotionOptions,
  Moving,
  PerSubject,
  Spring,
  SpringOptions,
  Tween,
  TweenOptions,
  Value,
  Widen,
} from '../../types/motion.js';

export { axes } from './laws/stretch.js';

/** Zero on every axis `x` has: a motion's velocity where its options give none. */
const still = (x: readonly number[]): number[] => new Array<number>(x.length).fill(0);
const per = <I, V>(p: PerSubject<I, V>, subject: I): V =>
  typeof p === 'function' ? (p as (s: I) => V)(subject) : p;
const scalarOf = <I, V>(p: PerSubject<I, V>): boolean | undefined =>
  typeof p === 'function' ? undefined : typeof p === 'number';
/**
 * What marks a motion patch to every copy of blits of this release loaded in one realm, so a
 * spring another copy made runs on this copy's lanes; it gives the patch's state.
 */
const MOTIONS = Symbol.for(`@msb235/blits/motions@${release}`);

/** Interns writes for common channels without retaining an editor’s generated names indefinitely. */
const MAX_WRITES = 1024;
const writesOf = new Map<PropertyKey, readonly PropertyKey[]>();

/**
 * A `'motion'` patch: its methods on the prototype, where a closure each cost a function and its
 * context per patch, and a mix may hold a patch per voice. Call them on the patch, not detached.
 */
class MotionPatch<I, O, V extends Value> {
  readonly writes: readonly (keyof O)[];
  constructor(
    writes: keyof O,
    readonly motions: Motions<I>,
  ) {
    let shared = writesOf.get(writes);
    if (shared === undefined) {
      if (writesOf.size >= MAX_WRITES) writesOf.clear();
      shared = Object.freeze([writes]);
      writesOf.set(writes, shared);
    }
    this.writes = shared as readonly (keyof O)[];
  }
  readonly form = 'motion' as const;
  readonly duration = 0;
  get motion(): MotionSpec {
    return this.motions.spec();
  }
  get [MOTIONS](): Motions<I> {
    return this.motions;
  }
  at(_phase: number, subject: I, setting: Setting<void>): Partial<O> {
    const state = this.motions;
    const fresh = reading.aheadRuns?.get(state)?.get(subject);
    if (fresh !== undefined) {
      const flags = sampleAheadRun(state, subject, setting.elapsed, fresh, state.coverage);
      return { [this.writes[0] as keyof O]: state.valueOf(flags, state.xs) } as Partial<O>;
    }
    const back = reading.back;
    if (
      back !== null ||
      (!reading.live && reading.traceRuns !== null && state.known(subject) === undefined)
    ) {
      const flags = sampleThen(
        state,
        subject,
        setting.elapsed,
        back ?? { seq: Infinity, strict: false },
        undefined,
        state.coverage,
      );
      return { [this.writes[0] as keyof O]: state.valueOf(flags, state.xs) } as Partial<O>;
    }
    const s = state.slot(subject);
    state.sample(s, setting.elapsed, state.xs, state.vs, state.coverage);
    return { [this.writes[0] as keyof O]: state.value(s, state.xs) } as Partial<O>;
  }
  set(subject: I, value: MotionInput<V>, at?: number): void {
    this.motions.writable('set');
    this.motions.change(subject, { at, x: axes(value) });
  }
  /** `back` is for a handle, which knows the way its voice runs; without it, `Motions.read` asks. */
  read(subject: I, at?: number, back?: boolean): Motion<Widen<V>> | undefined {
    return this.motions.read(subject, at, back) as Motion<Widen<V>> | undefined;
  }
}

class TweenPatch<I, O, V extends Value> extends MotionPatch<I, O, V> {
  to(subject: I, goal: MotionInput<V>, at?: number): void {
    this.motions.writable('retarget');
    this.motions.change(subject, { at, to: axes(goal) });
  }
}

class SpringPatch<I, O, V extends Value> extends TweenPatch<I, O, V> {
  push(subject: I, velocity: MotionInput<V>, at?: number): void {
    this.motions.writable('push');
    this.motions.change(subject, { at, v: axes(velocity) });
  }
}

class GlidePatch<I, O, V extends Value> extends MotionPatch<I, O, V> {
  constructor(
    writes: keyof O,
    motions: Motions<I>,
    private readonly limits: PerSubject<I, readonly [min: V, max: V]> | undefined,
  ) {
    super(writes, motions);
  }
  push(subject: I, velocity: MotionInput<V>, at?: number): void {
    this.motions.writable('push');
    this.motions.change(subject, { at, v: axes(velocity) });
  }
  bounds(subject: I): readonly [min: V, max: V] | undefined {
    const b = this.limits;
    return b === undefined ? undefined : per(b, subject);
  }
}

/**
 * The state behind a `'motion'` patch, for an engine that reads it directly; a patch another copy
 * of the same release made counts.
 */
export function motionOf<I>(p: object): Motions<I> | undefined {
  return p instanceof MotionPatch
    ? (p.motions as Motions<I>)
    : (p as { [MOTIONS]?: Motions<I> })[MOTIONS];
}

/** Gives an already described motion patch its own history storage for debugger inspection. */
export function historyPatch<I, P extends object>(patch: P, copy: Motions<I>): P {
  return Object.create(patch, {
    motions: { value: copy },
    [MOTIONS]: { value: copy },
  }) as P;
}

/**
 * The shapes of the stock motions, each one object over the options it reads, copied out of them so
 * the caller's object is not kept: a closure per question cost a function and its context per
 * patch, and a mix may hold a patch per voice.
 */
abstract class StockShape<I, V extends Value> {
  /**
   * A configured `goal` supplies the initial target and its scalar or vector kind. Otherwise the
   * starting value does, including for a glide whose law computes where it rests.
   */
  constructor(
    protected readonly start: PerSubject<I, V>,
    private readonly speed: PerSubject<I, V> | undefined,
    private readonly goal?: PerSubject<I, V>,
  ) {}
  get startsWithCalls(): boolean {
    return (
      typeof this.start === 'function' ||
      typeof this.speed === 'function' ||
      typeof this.goal === 'function'
    );
  }
  from(s: I): Value {
    return per(this.start, s);
  }
  target(s: I, start: Value): Value {
    return this.goal === undefined ? start : per(this.goal, s);
  }
  velocity(s: I, x: number[]): number[] {
    const v = this.speed;
    return v === undefined ? still(x) : axes(per(v, s));
  }
  aim(_x: number[], _v: number[], goal: number[], _s: I, _put: boolean): number[] {
    return goal;
  }
  scalarEvery(): boolean | undefined {
    return scalarOf(this.goal ?? this.start);
  }
}

class SpringShape<I, V extends Value> extends StockShape<I, V> implements Shape<I> {
  readonly ease = undefined;
  readonly ms = undefined;
  readonly calls = false;
  private readonly motion: MotionSpec;
  constructor(
    readonly law: readonly number[],
    motion: MotionSpec,
    opts: { to: PerSubject<I, V>; from?: PerSubject<I, V>; velocity?: PerSubject<I, V> },
  ) {
    super(
      opts.from ?? opts.to,
      opts.velocity,
      opts.from !== undefined && law[0] !== COAST && law[0] !== DRIFT ? opts.to : undefined,
    );
    this.motion = motion;
  }
  spec(): MotionSpec {
    return { ...this.motion };
  }
  /** With no stiffness nothing pulls toward the target: it coasts to where damping stops it. */
  override aim(x: number[], v: number[], goal: number[], s: I, put: boolean): number[] {
    const form = this.law[0];
    if (form === COAST) return coastRest(this.law, x, v);
    if (form === DRIFT) return x.slice();
    return super.aim(x, v, goal, s, put);
  }
}

class GlideShape<I, V extends Value> extends StockShape<I, V> implements Shape<I> {
  readonly ease = undefined;
  readonly ms = undefined;
  readonly calls: boolean;
  private readonly motion: MotionSpec;
  private readonly limits: PerSubject<I, readonly [min: V, max: V]> | undefined;
  constructor(
    readonly law: readonly number[],
    motion: MotionSpec,
    opts: {
      from: PerSubject<I, V>;
      velocity?: PerSubject<I, V>;
      bounds?: PerSubject<I, readonly [min: V, max: V]>;
    },
    private readonly tau: number,
  ) {
    super(opts.from, opts.velocity);
    this.limits = opts.bounds;
    this.calls = typeof opts.bounds === 'function';
    this.motion = motion;
  }
  spec(): MotionSpec {
    const motion = this.motion;
    return motion.kind === 'glide' && typeof motion.edge === 'object'
      ? { ...motion, edge: { ...motion.edge } }
      : { ...motion };
  }
  bounds(x: number[], s: I): Bounds | undefined {
    return this.limits === undefined ? undefined : this.box(x, s);
  }

  override aim(
    x: number[],
    v: number[],
    _goal: number[],
    s: I,
    put: boolean,
    box = this.bounds(x, s),
  ): number[] {
    if (box === undefined) return coastRest(this.law, x, v);
    const rest = x.map((xi, i) => xi + (v[i] as number) * this.tau);
    const [min, max] = box;
    const reflect = this.law[0] === REFLECT;
    return rest.map((r, i) => {
      const a = min[i] as number;
      const b = max[i] as number;
      const xi = x[i] as number;
      // A set past an edge stays there: a drag holds it out, and only a push lets it spring back.
      if (put && (xi < a || xi > b)) return r;
      if (!reflect || backs(this.tau, a, b, xi, v[i] as number)) return r < a ? a : r > b ? b : r;
      reflected(
        this.tau,
        this.law[4] as number,
        a,
        b,
        xi,
        v[i] as number,
        Number.POSITIVE_INFINITY,
      );
      return walked.x;
    });
  }

  edges(x: number[], s: I, put: boolean, box = this.bounds(x, s)): number[] | undefined {
    if (box === undefined) return undefined;
    const [min, max] = box;
    const n = x.length;
    const out = new Array<number>(2 * n);
    for (let i = 0; i < n; i++) {
      const a = min[i] as number;
      const b = max[i] as number;
      const xi = x[i] as number;
      // A set past an edge coasts on as an unbounded glide; MAX_VALUE, not Infinity, survives JSON.
      const free = put && (xi < a || xi > b);
      out[i] = free ? -Number.MAX_VALUE : a;
      out[n + i] = free ? Number.MAX_VALUE : b;
    }
    return out;
  }

  /** Subject `s`'s least and greatest edge per axis. */
  private box(x: number[], s: I): Bounds {
    const [lo, hi] = per(this.limits as PerSubject<I, readonly [min: V, max: V]>, s);
    const min = axes(lo);
    const max = axes(hi);
    if (min.length !== x.length || max.length !== x.length)
      throw new Error('blits: bounds on a glide have as many axes as its subjects');
    for (let i = 0; i < min.length; i++)
      if (!((min[i] as number) <= (max[i] as number)))
        throw new RangeError('blits: a glide’s minimum bound must not exceed its maximum');
    return [min, max];
  }
}

const EASED_LAW: readonly number[] = [EASED, 0, 0, 0, 0];

/** A glide's `edge`, checked, with a reflect of 0 taken as the stop it is. */
function edgeOf(edge: GlideEdge | undefined): 'spring' | 'stop' | { readonly reflect: number } {
  if (edge === undefined || edge === 'spring') return 'spring';
  if (edge === 'stop') return 'stop';
  const r = typeof edge === 'object' && edge !== null ? edge.reflect : Number.NaN;
  if (!(r >= 0 && r <= 1))
    refuse(
      'glide',
      'edge',
      "'spring', 'stop' or { reflect: r } with r from 0 to 1",
      typeof edge === 'object' && edge !== null ? `{ reflect: ${r} }` : String(edge),
    );
  return r === 0 ? 'stop' : Object.freeze({ reflect: r });
}

/** The easing data a tween uses for both its curve and public metadata. */
function easingSnapshot(easing: Easing): Easing {
  if (typeof easing !== 'object' || easing === null) return easing;
  const read = readEasing(easing);
  if (read.form === 'bezier')
    return Object.freeze({ bezier: Object.freeze([...read.bezier] as const) });
  if (read.form === 'linear')
    return Object.freeze({
      linear: Object.freeze(
        read.linear.map((p) => (typeof p === 'number' ? p : Object.freeze([...p] as const))),
      ),
    });
  const { steps, jump } = read;
  return Object.freeze(jump === undefined ? { steps } : { steps, jump });
}

class TweenShape<I, V extends Value> extends StockShape<I, V> implements Shape<I> {
  readonly law = EASED_LAW;
  readonly ease: Curve;
  readonly calls: boolean;
  private readonly easing: Easing;
  private readonly length: PerSubject<I, number>;
  constructor(opts: {
    from: PerSubject<I, V>;
    to: PerSubject<I, V>;
    ms: PerSubject<I, number>;
    ease?: Easing;
  }) {
    super(opts.from, undefined, opts.to);
    this.easing = easingSnapshot(opts.ease ?? 'ease');
    this.ease = curve(this.easing);
    this.length = opts.ms;
    this.calls = typeof opts.ms === 'function' || typeof opts.ease === 'function';
  }
  spec(): MotionSpec {
    const ms = this.length;
    return { kind: 'tween', ms: typeof ms === 'number' ? ms : undefined, ease: this.easing };
  }
  ms(s: I): number {
    const length = per(this.length, s);
    if (!(length > 0 && Number.isFinite(length)))
      refuse('tween', 'ms', 'finite and above 0', length);
    return length;
  }
}

/**
 * A damped spring toward a target, solved in closed form. {@link Spring.to | `to(subject, target)`} retargets one
 * subject mid-flight, and the new stretch starts from where it is and how fast it moves, so there is
 * no kink. Time is the voice's, so `rate` and `seek` apply. Its state is its own, kept per subject:
 * cue each spring on one voice. Every subject moves on the same number of axes.
 *
 * @category patch
 */
export function spring<I, O, V extends Value = number>(
  writes: ChannelFor<O, V>,
  opts: SpringOptions<I, V>,
): Spring<I, O, V> {
  const k = opts.stiffness ?? 170;
  const c = opts.damping ?? 26;
  const m = opts.mass ?? 1;
  const settle = opts.settle ?? 1e-4;
  const { law, slow } = springLaw('spring', k, c, m, settle, opts.settleBy, opts.settleOn);
  const motion: MotionSpec = {
    kind: 'spring',
    stiffness: k,
    damping: c,
    mass: m,
    settle,
    ...(opts.settleBy === 'length' && { settleBy: 'length' }),
    ...(slow && law[0] === COAST && { settleOn: 'speed' }),
  };
  return new SpringPatch<I, O, V>(
    writes as keyof O,
    new Motions(new SpringShape(law, motion, opts)),
  ) as unknown as Spring<I, O, V>;
}

/**
 * A patch that coasts each subject to a stop under friction, as after a fling. A subject keeps its
 * velocity, which falls by a factor of e every {@link GlideOptions.ms | `ms`}. The unbounded coast
 * approaches a point `velocity · ms / 1000` past release. With `settleOn: 'speed'`, it stops when
 * speed reaches `settle`: it travels `ms / 1000 · max(0, speed - settle)` in the direction it was moving. {@link Glide.push | `push`} sets it moving again from wherever it is. Closed form, so frame
 * rate does not change where it stops.
 *
 * With `bounds` and the default `edge: 'spring'`, a coast that would stop past an edge springs
 * back to it, starting from the crossing position and speed, with critically damped
 * {@link GlideOptions.stiffness | `stiffness`}. With `edge: 'stop'` it stops there, and
 * `{ reflect: r }` turns it back with a fraction of its crossing speed. A subject released outside
 * its bounds springs back unless it coasts back inside. A {@link Glide.set | `set`} past an edge leaves the subject
 * there, coasting on, until the next {@link Glide.push | `push`}, so a drag can hold it out.
 *
 * @category patch
 */
export function glide<I, O, V extends Value = number>(
  writes: ChannelFor<O, V>,
  opts: GlideOptions<I, V>,
): Glide<I, O, V> {
  const ms = opts.ms ?? 325;
  if (!(ms > 0 && ms < Infinity)) refuse('glide', 'ms', 'finite and above 0', ms);
  const k = opts.stiffness ?? 170;
  if (!(k > 0 && k < Infinity)) refuse('glide', 'stiffness', 'finite and above 0', k);
  const tau = ms / 1000;
  const settle = opts.settle ?? 1e-4;
  const by = settleLaw('glide', settle, opts.settleBy);
  const bounded = opts.bounds !== undefined;
  if (!bounded)
    for (const option of ['edge', 'stiffness'] as const)
      if (opts[option] !== undefined)
        throw new Error(
          `blits: glide ${option} acts only at bounds, and this glide has none; give it bounds or leave ${option} out`,
        );
  const slow = slowing(opts.settleOn, !bounded, 'its bounds spring it back');
  const length = opts.settleBy === 'length' && { settleBy: 'length' as const };
  const edge = edgeOf(opts.edge);
  const law =
    edge === 'spring'
      ? [BOUND, by, tau, Math.sqrt(k), 0]
      : edge === 'stop'
        ? [BOUND, by, tau, Math.sqrt(k), STOP]
        : [REFLECT, by, tau, Math.sqrt(k), edge.reflect];
  const shape = new GlideShape(
    bounded ? law : [COAST, by, tau, slow ? SPEED : 0, 0],
    bounded
      ? {
          kind: 'glide',
          ms,
          settle,
          ...length,
          ...(edge !== 'spring' && { edge }),
          stiffness: k,
        }
      : { kind: 'glide', ms, settle, ...length, ...(slow && { settleOn: 'speed' as const }) },
    opts,
    tau,
  );
  return new GlidePatch<I, O, V>(
    writes as keyof O,
    new Motions(shape),
    opts.bounds,
  ) as unknown as Glide<I, O, V>;
}

/**
 * From one value to another over {@link TweenOptions.ms | `ms`} along an easing. Solved in closed form, so frame rate does
 * not change where a subject is. {@link Tween.to | `to(subject, target)`} retargets one subject mid-flight: the new
 * stretch starts from where it is and takes the full {@link TweenOptions.ms | `ms`} again, so its velocity jumps where a
 * spring's would not. Time is the voice's, so `rate` and `seek` apply, and a voice's {@link VoiceSpec.loop | `loop`} does
 * not repeat it. Cue each tween on one voice. Every subject moves on the same number of axes.
 *
 * @category patch
 */
export function tween<I, O, V extends Value = number>(
  writes: ChannelFor<O, V>,
  opts: TweenOptions<I, V>,
): Tween<I, O, V> {
  const shape = new TweenShape(opts);
  if (typeof opts.ms === 'number') shape.ms(undefined as I);
  return new TweenPatch<I, O, V>(writes as keyof O, new Motions(shape)) as unknown as Tween<
    I,
    O,
    V
  >;
}
