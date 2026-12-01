import { shared } from './shared.js';
import type { Channel, Kit } from './types.js';

/** The band a mix switches a rest-less channel's contribution across where its options name none. */
export const STOCK_BAND = { on: Number.MIN_VALUE, off: 0 } as const;

/** The stock numeric channels' `lerp`, which `vec` applies per axis and lanes call directly. */
export const lerpNumber = (a: number, b: number, u: number) => a + (b - a) * u;

/**
 * Writes `lerp(a, b, u)` into `out` and returns it, or returns a new array where `out` is absent or
 * the wrong length. The caller must own `out`: nothing else may hold it.
 */
export type LerpInto = (out: unknown[] | undefined, a: unknown, b: unknown, u: number) => unknown[];

const inPlace = shared<object, LerpInto>('lerp-into@1');

/**
 * The in-place form of a stock array channel's `lerp`. Keyed by the channel rather than its `lerp`,
 * since only the stock fold and merge are known to copy the array rather than keep it.
 */
export function lerpInto(channel: Channel<unknown>): LerpInto | undefined {
  return inPlace.get(channel);
}

/** Gives a stock array channel made outside this module, as `quat` is, the in-place form of its `lerp`. */
export function lerpsInPlace(channel: Channel<unknown>, into: LerpInto): void {
  inPlace.set(channel, into);
}

/**
 * What a lane needs of a stock numeric channel beyond the channel: its arithmetic by name, its axes.
 * `'last'` has no rest: the last contribution to pass the band replaces, and a weight only gates it.
 * `'own'` folds its axes as one value, through the channel's own `fold`.
 */
export interface Numeric {
  op: 'sum' | 'mul' | 'max' | 'last' | 'own';
  axes: number;
  /** An angle's full turn: each value is taken the short way round before it folds. */
  turn?: number;
  /**
   * An `'own'` channel whose fold is this plain arithmetic, its lerp alone its own: a lane folds
   * it as the op and lerps it through the channel. A copy that predates it folds it as `'own'`.
   */
  folds?: 'sum';
  /**
   * An `'own'` channel that folds as a sum of each contribution widened to its axes by this, as
   * `ink` widens a color with its chroma. A copy that predates it folds it as `'own'`.
   */
  widens?: Widen;
  /** A value and its negation are one value, as a quaternion's are: its rest is either sign. */
  signless?: boolean;
  /**
   * A `'sum'` array channel some of whose axes are angles: by axis, the angle's full turn, or 0 for
   * an axis that adds straight. Each angle axis is taken the short way round before it folds.
   */
  turns?: readonly number[];
}

/** A contribution's numbers widened to its channel's axes, into `out` or an array of its own. */
export type Widen = (v: ArrayLike<number>, out: number[]) => ArrayLike<number>;

/** The stock channels' arithmetic: their `merge` and `scale` are these, and `foldNumber` writes it out. */
const add = (a: number, b: number): number => a + b;
export const times = (v: number, w: number): number => v * w;
const product = (a: number, b: number): number => a * b;
const toward = (v: number, w: number): number => 1 + (v - 1) * w;
const larger = (a: number, b: number): number => (a > b ? a : b);

const numerics = shared<object, Numeric>('numeric@1');

/**
 * The stock arithmetic of a channel `sum`, `mul`, `max` or `vec` made, or `vouch` was given, keyed
 * by the object itself, so a custom channel that claims a stock `kind` is not trusted with a lane.
 */
export function numericOf(channel: Channel<unknown>): Numeric | undefined {
  return numerics.get(channel);
}

const intoFolds = shared<object, true>('folds-into@1');

/**
 * Marks a stock array channel whose `fold` writes into the array it is given and returns it, and
 * whose fold keeps no array a patch hands it, so a fold may reuse the array a host's `out` holds.
 */
export function foldsInto(channel: Channel<unknown>): void {
  intoFolds.set(channel, true);
}

/** Whether a fold may write a channel's rest into the array `out` holds for it, not a new copy. */
export function reusesHeld(channel: Channel<unknown>): boolean {
  return inPlace.has(channel) || intoFolds.has(channel);
}

const kept = shared<object, true>('lerp-keeps-ends@1');

/**
 * Marks a stock lerp that gives back the stops as written at 0 and 1. Any other lerp's ends are
 * read from it, as an angle's far stop lies the short way round.
 */
export function keepsEnds(lerp: object): void {
  kept.set(lerp, true);
}

/** Whether a lerp's ends are the stops it is given; see `keepsEnds`. */
export const endsKept = (lerp: object): boolean => kept.has(lerp);

keepsEnds(lerpNumber);

/** Vouches for a stock channel made outside this module, as `color` makes its own. */
export function vouch(channel: Channel<unknown>, numeric: Numeric): void {
  numerics.set(channel, numeric);
}

const widths = shared<object, number>('width@1');

/** Records how many numbers a rest-less array channel holds a subject, which its rest cannot say. */
export function widen(channel: Channel<unknown>, axes: number): void {
  widths.set(channel, axes);
}

/** How many numbers a channel holds a subject: its rest's length, a recorded width, or one. */
export function axesOf(channel: Channel<unknown>): number {
  const rest = channel.rest;
  return Array.isArray(rest) ? rest.length : (widths.get(channel) ?? 1);
}

/**
 * `merge(acc, scale(v, w))` for a stock numeric channel, in exactly its arithmetic. Not for an
 * `'own'` channel, and an angle's `v` is taken the short way round first.
 */
export function foldNumber(op: Numeric['op'], acc: number, v: number, w: number): number {
  // Written out rather than through `add`/`times`: callers inline it then, 3–18% a keys or motion
  // fill (bench/runs/2026-11-21-fold-sites.txt). channels.test.ts holds it to `merge`/`scale`.
  if (op === 'sum') return acc + v * w;
  if (op === 'mul') return acc * (1 + (v - 1) * w);
  if (op === 'max') {
    const s = v * w;
    return acc > s ? acc : s;
  }
  // A double on every branch: where `v` arrives untyped, a branch returning it as it came makes V8
  // box each other branch's result to merge them, 16 bytes a fold (bench/allocs.mjs, 2026-10-20).
  return +v;
}

/**
 * `foldNumber` over `n` axes, folding `from[fromAt + a]` into `into[at + a]`, its op asked once
 * rather than once an axis.
 */
export function foldAxes(
  op: Numeric['op'],
  into: Float64Array,
  at: number,
  from: Float64Array,
  fromAt: number,
  n: number,
  w: number,
): void {
  if (op === 'sum')
    for (let a = 0; a < n; a++)
      into[at + a] = add(into[at + a] as number, times(from[fromAt + a] as number, w));
  else
    for (let a = 0; a < n; a++)
      into[at + a] = foldNumber(op, into[at + a] as number, from[fromAt + a] as number, w);
}

/** The arithmetic `foldNumber` can apply for a channel in place of its `scale` and `merge`, if any. */
export function scalarOp(channel: Channel<unknown>): 'sum' | 'mul' | 'max' | undefined {
  const n = numericOf(channel);
  if (n === undefined || n.axes !== 1 || n.turn !== undefined || channel.fold !== undefined)
    return undefined;
  if (typeof channel.rest !== 'number') return undefined;
  return n.op === 'sum' || n.op === 'mul' || n.op === 'max' ? n.op : undefined;
}

/**
 * What a stock numeric channel takes.
 *
 * @category channel
 */
export interface NumberOptions {
  /** The range the value means anything in; the mix clamps to it. */
  bounds?: readonly [min: number, max: number];
}

/** Bounds change how a value folds at its edges, so they are part of the kind. */
export const kindOf = (name: string, bounds?: readonly [number, number]) =>
  bounds === undefined ? name : `${name}[${bounds[0]}, ${bounds[1]}]`;

function numberChannel(
  op: 'sum' | 'mul' | 'max',
  rest: number,
  merge: (a: number, b: number) => number,
  scale: (v: number, w: number) => number,
  opts: NumberOptions | undefined,
): Channel<number> {
  const channel: Channel<number> = {
    kind: kindOf(op, opts?.bounds),
    bounds: opts?.bounds,
    rest,
    merge,
    scale,
    lerp: lerpNumber,
  };
  numerics.set(channel, { op, axes: 1 });
  return channel;
}

/**
 * A number whose contributions add, resting at 0.
 *
 * A weight scales a contribution toward 0, so two voices each moving `x` by 10 at half weight move it
 * 10 in all. For positions, offsets, and anything else where two effects should add up.
 *
 * @category channel
 */
export function sum(opts?: NumberOptions): Channel<number> {
  return numberChannel('sum', 0, add, times, opts);
}

/**
 * A number whose contributions multiply, resting at 1.
 *
 * A weight fades a contribution toward 1 rather than 0, so 0.5 at half weight multiplies by 0.75, and
 * at weight 0 it leaves the value alone. For scale, opacity, volume, and other factors.
 *
 * @category channel
 */
export function mul(opts?: NumberOptions): Channel<number> {
  return numberChannel('mul', 1, product, toward, opts);
}

/**
 * A number where the largest contribution wins, resting at 0.
 *
 * A weight scales a contribution toward 0 before the comparison, so a fading voice gives way once
 * another's value passes its scaled one. For a highlight or glow that several effects may ask for,
where the strongest should show and two should not add.
 *
 * @category channel
 */
export function max(opts?: NumberOptions): Channel<number> {
  return numberChannel('max', 0, larger, times, opts);
}

/**
 * What `last` takes.
 *
 * @category channel
 */
export interface LastOptions<V> {
  /** How to interpolate between two values. Default: step at the midpoint. */
  lerp?: (a: V, b: V, u: number) => V;
}

/**
 * A channel for a value with no arithmetic, such as a string or a choice: of the voices writing
 * it, the last cued wins. With no rest to fade toward, a weight can only switch a voice's value on
 * or off, at a point the mix's options set. Between two values it steps at the halfway point; pass
 * `lerp` where the values can be blended.
 *
 * @category channel
 */
export function last<V>(opts?: LastOptions<V>): Channel<V> {
  if (opts?.lerp !== undefined) return { kind: undefined, merge: (_a, b) => b, lerp: opts.lerp };
  const lerp = (a: V, b: V, u: number) => (u < 0.5 ? a : b);
  keepsEnds(lerp);
  return { kind: 'last', merge: (_a, b) => b, lerp };
}

const inners = shared<object, Channel<number>>('vec-of@1');
const perAxis = shared<object, readonly Channel<number>[]>('vec-axes@1');

/**
 * The channel axis `a` of a `vec` folds by, whether one channel serves every axis or each has its
 * own; undefined for any other channel.
 */
export function axisAt(channel: Channel<unknown>, a: number): Channel<number> | undefined {
  return inners.get(channel) ?? perAxis.get(channel)?.[a];
}

/** Whether a channel is a `vec`, of one channel on every axis or one an axis. */
export const isVec = (channel: Channel<unknown>): boolean =>
  inners.has(channel) || perAxis.has(channel);

/**
 * `n` copies of `v` in an array the engine stores as doubles from the start, so a copy of it, and
 * every fraction written into that copy, keeps one element kind: a pose's arrays then look alike to
 * every fold, whichever path made them.
 */
export function doubles(n: number, v: number): number[] {
  if (n === 0) return [];
  const a = [0.5];
  for (let i = 1; i < n; i++) a.push(0.5);
  for (let i = 0; i < n; i++) a[i] = v;
  return a;
}

/**
 * A tuple of `N` numbers, as `NumberTuple<3>` is `[number, number, number]`. `T` is the tuple built
 * so far; leave it out.
 *
 * @category channel
 */
export type NumberTuple<N extends number, T extends number[] = []> = T['length'] extends N
  ? T
  : NumberTuple<N, [...T, number]>;

/**
 * `N` numbers, as a tuple where `N` is a literal. `Vec<3>` is `[number, number, number]`, and a
 * `Vec` is `number[]` where `N` is only known to be a number.
 *
 * @category channel
 */
export type Vec<N extends number> = number extends N ? number[] : NumberTuple<N>;

/** `vec(n, of)`: `n` numbers, each by `of`. */
function vecOf<N extends number>(n: N, of: Channel<number>): Channel<Vec<N>> {
  const rest = of.rest === undefined ? undefined : doubles(n, of.rest);
  const scale = of.scale;
  const fill = of.rest ?? 0;
  const lerpTo = (out: number[] | undefined, a: number[], b: number[], u: number): number[] => {
    const o = out?.length === n ? out : new Array<number>(n);
    for (let i = 0; i < n; i++) o[i] = of.lerp(a[i] ?? fill, b[i] ?? fill, u);
    return o;
  };
  const channel: Channel<number[]> = {
    kind: of.kind === undefined ? undefined : `vec(${n}, ${of.kind})`,
    bounds: of.bounds,
    rest,
    merge: (a, b) => {
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) out[i] = of.merge(a[i] ?? fill, b[i] ?? fill);
      return out;
    },
    scale:
      scale === undefined
        ? undefined
        : (v, w) => {
            const out = new Array<number>(n);
            for (let i = 0; i < n; i++) out[i] = scale(v[i] ?? fill, w);
            return out;
          },
    fold:
      scale === undefined
        ? undefined
        : (into, v, w) => {
            for (let i = 0; i < n; i++) into[i] = of.merge(into[i] ?? fill, scale(v[i] ?? fill, w));
            return into;
          },
    lerp: (a, b, u) => lerpTo(undefined, a, b, u),
  };
  inPlace.set(channel, lerpTo as LerpInto);
  if (endsKept(of.lerp)) keepsEnds(channel.lerp);
  inners.set(channel, of);
  const inner = numerics.get(of);
  if (inner !== undefined && inner.axes === 1 && inner.turn === undefined)
    numerics.set(channel, { ...inner, axes: n });
  else if (inner !== undefined && inner.axes === 1 && inner.op === 'sum' && of.fold === undefined)
    numerics.set(channel, {
      op: 'sum',
      axes: n,
      turns: new Array<number>(n).fill(inner.turn ?? 0),
    });
  return channel as Channel<unknown> as Channel<Vec<N>>;
}

/**
 * The arithmetic of a `vec` whose axes each have a channel: one op and a turn per axis where every
 * axis adds and some are angles, one op where all share it, else the channel's own fold where every
 * axis is a stock number with a rest. Undefined where any axis is not.
 */
function numericOfAxes(axes: readonly Channel<number>[]): Numeric | undefined {
  const ns: Numeric[] = [];
  for (const of of axes) {
    const n = numerics.get(of);
    if (n === undefined || n.axes !== 1 || n.op === 'last' || n.op === 'own') return undefined;
    if (of.rest === undefined || of.scale === undefined || of.fold !== undefined) return undefined;
    ns.push(n);
  }
  const n = axes.length;
  const op = ns[0]?.op ?? 'sum';
  const same = ns.every((x) => x.op === op);
  const angled = ns.some((x) => x.turn !== undefined);
  if (same && !angled) return { op, axes: n };
  if (same && op === 'sum') return { op, axes: n, turns: ns.map((x) => x.turn ?? 0) };
  return { op: 'own', axes: n };
}

/**
 * A channel of numbers, axis `i` combined by the arithmetic of `axes[i]`: `vec([sum(), sum(),
 * angle()])` is a position and a heading, the heading taken the short way round. A motion on it
 * turns the angle axes the short way and judges its rest over every axis at once.
 *
 * @category channel
 */
export function vec<const A extends readonly Channel<number>[]>(axes: A): Channel<Vec<A['length']>>;
/**
 * A channel of `n` numbers, each combined by the arithmetic of `of`: `vec(3, sum())` is a 3D
 * position whose offsets add axis by axis.
 *
 * @category channel
 */
export function vec<N extends number>(n: N, of: Channel<number>): Channel<Vec<N>>;
export function vec(
  n: number | readonly Channel<number>[],
  of?: Channel<number>,
): Channel<number[]> {
  if (typeof n === 'number') return vecOf(n, of as Channel<number>) as Channel<number[]>;
  return vecEach(n);
}

/** `vec(axes)`: a channel of one number an axis, each by its own channel. */
function vecEach(axes: readonly Channel<number>[]): Channel<number[]> {
  const list = axes.slice();
  const n = list.length;
  const b = list[0]?.bounds;
  for (const of of list) {
    const o = of.bounds;
    if (o !== b && (o === undefined || b === undefined || o[0] !== b[0] || o[1] !== b[1]))
      throw new RangeError(
        'blits: a vec takes bounds on all its axes or none, and the same bounds',
      );
  }
  const rests = list.map((of) => of.rest);
  const restless = rests.some((r) => r === undefined);
  const fills = rests.map((r) => r ?? 0);
  const rest = restless ? undefined : doubles(n, 0);
  if (rest !== undefined) for (let i = 0; i < n; i++) rest[i] = fills[i] as number;
  const scaled = list.every((of) => of.scale !== undefined);
  const lerpTo = (out: number[] | undefined, a: number[], b: number[], u: number): number[] => {
    const o = out?.length === n ? out : new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const f = fills[i] as number;
      o[i] = (list[i] as Channel<number>).lerp(a[i] ?? f, b[i] ?? f, u);
    }
    return o;
  };
  const kinds = list.map((of) => of.kind);
  const channel: Channel<number[]> = {
    kind: kinds.some((k) => k === undefined) ? undefined : `vec([${kinds.join(', ')}])`,
    bounds: b,
    rest,
    merge: (x, y) => {
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const f = fills[i] as number;
        out[i] = (list[i] as Channel<number>).merge(x[i] ?? f, y[i] ?? f);
      }
      return out;
    },
    scale: !scaled
      ? undefined
      : (v, w) => {
          const out = new Array<number>(n);
          for (let i = 0; i < n; i++) {
            const of = list[i] as Channel<number>;
            out[i] = (of.scale as (v: number, w: number) => number)(
              v[i] ?? (fills[i] as number),
              w,
            );
          }
          return out;
        },
    fold: !scaled
      ? undefined
      : (into, v, w) => {
          for (let i = 0; i < n; i++) {
            const of = list[i] as Channel<number>;
            const f = fills[i] as number;
            const s = (of.scale as (v: number, w: number) => number)(v[i] ?? f, w);
            into[i] = of.merge(into[i] ?? f, s);
          }
          return into;
        },
    lerp: (a, b, u) => lerpTo(undefined, a, b, u),
  };
  inPlace.set(channel, lerpTo as LerpInto);
  if (list.every((of) => endsKept(of.lerp))) keepsEnds(channel.lerp);
  perAxis.set(channel, list);
  const numeric = numericOfAxes(list);
  if (numeric !== undefined) numerics.set(channel, numeric);
  return channel;
}

/**
 * Makes a kit: names each value a subject has and gives each its channel, as
 * `kit<Pose>({ x: sum(), scale: mul() })`. The kit is the object passed in, unchanged; the call
 * only checks it against the pose type `O`.
 *
 * @category channel
 */
export function kit<O>(channels: Kit<O>): Kit<O> {
  return channels;
}
