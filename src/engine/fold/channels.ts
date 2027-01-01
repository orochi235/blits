import { refuse } from '../../refuse.js';
import { shared } from '../../shared.js';
import type { Channel, Kit, Replacement, Resting } from '../../types.js';

/** The band a mix switches a rest-less channel's contribution across where its options name none. */
export const STOCK_BAND = { on: Number.MIN_VALUE, off: 0 } as const;

/** Reads an entry of a channel map, including names shared with Object.prototype. */
export function ownChannel<T extends object, K extends keyof T>(
  map: T | undefined,
  name: K,
): T[K] | undefined {
  return map !== undefined && Object.hasOwn(map, name) ? map[name] : undefined;
}

/** The stock numeric channels' `lerp`, which `vec` applies per axis and lanes call directly. */
export function lerpNumber(a: number, b: number, u: number): number {
  if (u === 0) return a;
  if (u === 1) return b;
  const delta = b - a;
  return !Number.isFinite(delta) && Number.isFinite(a) && Number.isFinite(b)
    ? a * (1 - u) + b * u
    : a + delta * u;
}

/**
 * Writes `lerp(a, b, u)` into `out` and returns it, or returns a new array where `out` is absent or
 * the wrong length. The caller must own `out`: nothing else may hold it.
 */
export type LerpInto = (out: unknown[] | undefined, a: unknown, b: unknown, u: number) => unknown[];

const inPlace = shared<object, StockArithmetic & { into: LerpInto }>('lerp-into@2');

/**
 * The in-place form of a stock array channel's `lerp`. Keyed by the channel rather than its `lerp`,
 * since only the stock fold and merge are known to copy the array rather than keep it.
 */
export function lerpInto(channel: Channel<unknown>): LerpInto | undefined {
  const registered = inPlace.get(channel);
  return registered !== undefined &&
    channel.lerp === registered.lerp &&
    channel.merge === registered.merge &&
    channel.fold === registered.fold &&
    channel.scale === registered.scale
    ? registered.into
    : undefined;
}

/**
 * A stock `'own'` channel's `fold` made on the numbers a lane holds for a subject from `base`, with
 * the same arithmetic, so the lane copies none of them out and back.
 */
export type FoldAt = (values: Float64Array, base: number, v: unknown, w: number) => void;

const atFolds = shared<object, FoldAt>('fold-at@1');

/** Gives a stock `'own'` channel the in-place form of its `fold`; see `FoldAt`. */
export function foldsAt(channel: Channel<unknown>, fold: FoldAt): void {
  atFolds.set(channel, fold);
}

/** A channel's in-place `fold`, if it has one. */
export function foldAtOf(channel: Channel<unknown>): FoldAt | undefined {
  return atFolds.get(channel);
}

/** Gives a stock array channel made outside this module, as `quat` is, the in-place form of its `lerp`. */
export function lerpsInPlace(channel: Channel<unknown>, into: LerpInto): void {
  const { merge, scale, lerp, fold } = channel;
  inPlace.set(channel, { merge, scale, lerp, fold, into });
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
const toward = (v: number, w: number): number => (w === 1 ? v : 1 + (v - 1) * w);
const larger = (a: number, b: number): number => (a > b ? a : b);

type StockNumeric = StockArithmetic & { numeric: Numeric; members?: readonly Channel<unknown>[] };
const numerics = shared<object, StockNumeric>('numeric@2');
type StockArithmetic = Pick<Channel<unknown>, 'merge' | 'scale' | 'lerp' | 'fold'>;
// A copier preserves the value; the label describes how values fold. The kind is the label itself.
const kindFields = {
  kind: 'ignore',
  copy: 'ignore',
  bounds: 'value',
  rest: 'value',
  width: 'value',
  equals: 'identity',
  clamp: 'identity',
  merge: 'identity',
  scale: 'identity',
  lerp: 'identity',
  fold: 'identity',
} satisfies Record<keyof Channel<unknown>, 'ignore' | 'value' | 'identity'>;
const kindKeys = Object.keys(kindFields) as (keyof typeof kindFields)[];
type KindRule = { values: unknown[]; members?: readonly Channel<unknown>[] };
const kindRules = shared<object, KindRule>('kind-rule@2');

/** Saves the arithmetic a stock channel's kind describes at construction. */
export function rememberKind(
  channel: Channel<unknown>,
  members = kindRules.get(channel)?.members,
): void {
  const values = kindKeys.map((key) => {
    if (kindFields[key] === 'ignore') return undefined;
    const value = channel[key];
    return kindFields[key] === 'value' && Array.isArray(value) ? value.slice() : value;
  });
  kindRules.set(channel, { values, members });
}

function currentKindRule(channel: Channel<unknown>): boolean {
  const rule = kindRules.get(channel);
  if (rule === undefined) return true;
  return (
    kindKeys.every((key, i) => {
      if (kindFields[key] === 'ignore') return true;
      const saved = rule.values[i];
      const live = channel[key];
      if (kindFields[key] === 'value' && Array.isArray(saved))
        return (
          Array.isArray(live) &&
          saved.length === live.length &&
          saved.every((value, j) => Object.is(value, live[j]))
        );
      return Object.is(saved, live);
    }) && rule.members?.every(currentKindRule) !== false
  );
}

/** The channel's compatibility label while its stock arithmetic still matches. */
export function compatibleKind(channel: Channel<unknown>): string | undefined {
  return currentKindRule(channel) ? channel.kind : undefined;
}

/**
 * The stock arithmetic of a channel `sum`, `mul`, `max` or `vec` made, or `vouch` was given, keyed
 * by the object itself, so a custom channel that claims a stock `kind` is not trusted with a lane.
 */
export function numericOf(channel: Channel<unknown>): Numeric | undefined {
  const n = stockFold(channel);
  return n !== undefined &&
    channel.lerp === n.lerp &&
    n.members?.some((member) => numericOf(member) === undefined) !== true
    ? n.numeric
    : undefined;
}

/** CPU scalar lanes use the channel's actual lerp and require stock arithmetic only for the fold. */
export function laneNumericOf(channel: Channel<unknown>): Numeric | undefined {
  const n = stockFold(channel);
  if (n === undefined || channel.clamp !== undefined) return undefined;
  if (channel.lerp === n.lerp) return n.numeric;
  const { axes, op, turn } = n.numeric;
  return axes === 1 &&
    turn === undefined &&
    typeof channel.rest === 'number' &&
    (op === 'sum' || op === 'mul' || op === 'max')
    ? n.numeric
    : undefined;
}

function stockFold(channel: Channel<unknown>): StockNumeric | undefined {
  const n = numerics.get(channel);
  return n !== undefined &&
    channel.merge === n.merge &&
    channel.scale === n.scale &&
    channel.fold === n.fold &&
    n.members?.some((member) => stockFold(member) === undefined) !== true
    ? n
    : undefined;
}

/** Geometry remains the channel’s even when its arithmetic callbacks are customized. */
export function numericGeometry(
  channel: Channel<unknown>,
): Pick<Numeric, 'turn' | 'turns' | 'signless' | 'op'> | undefined {
  return numerics.get(channel)?.numeric;
}

const intoFolds = shared<object, NonNullable<Channel<unknown>['fold']>>('folds-into@2');

/**
 * Marks a stock array channel whose `fold` writes into the array it is given and returns it, and
 * whose fold keeps no array a patch hands it, so a fold may reuse the array a host's `out` holds.
 */
export function foldsInto(channel: Channel<unknown>): void {
  if (channel.fold !== undefined) intoFolds.set(channel, channel.fold);
}

/** Whether a fold may write a channel's rest into the array `out` holds for it, not a new copy. */
export function reusesHeld(channel: Channel<unknown>): boolean {
  return (
    channel.copy === undefined &&
    (lerpInto(channel) !== undefined ||
      (channel.fold !== undefined && channel.fold === intoFolds.get(channel)))
  );
}

/**
 * `reusesHeld` for one channel, kept with the methods it was answered for. A host may replace any of
 * them while the mix runs, so a fold asks for every subject, and comparing these is cheaper than
 * the two registry lookups behind the answer.
 */
export class Reuse {
  #copy: unknown;
  #merge: unknown;
  #scale: unknown;
  #lerp: unknown;
  #fold: unknown;
  #answer = false;

  constructor(readonly channel: Channel<unknown>) {
    this.#ask();
  }

  get now(): boolean {
    const { channel } = this;
    return channel.copy === this.#copy &&
      channel.merge === this.#merge &&
      channel.scale === this.#scale &&
      channel.lerp === this.#lerp &&
      channel.fold === this.#fold
      ? this.#answer
      : this.#ask();
  }

  #ask(): boolean {
    const { channel } = this;
    this.#copy = channel.copy;
    this.#merge = channel.merge;
    this.#scale = channel.scale;
    this.#lerp = channel.lerp;
    this.#fold = channel.fold;
    this.#answer = reusesHeld(channel);
    return this.#answer;
  }
}

const kept = shared<object, true | (() => boolean)>('lerp-keeps-ends@1');

/**
 * Marks a stock lerp that gives back the stops as written at 0 and 1. Any other lerp's ends are
 * read from it, as an angle's far stop lies the short way round.
 */
export function keepsEnds(lerp: object, valid: true | (() => boolean) = true): void {
  kept.set(lerp, valid);
}

/** Whether a lerp's ends are the stops it is given; see `keepsEnds`. */
export function endsKept(lerp: object): boolean {
  const valid = kept.get(lerp);
  return valid === true || valid?.() === true;
}

const discrete = shared<object, true | ((axis: number) => boolean)>('lerp-discrete@1');

/** Marks a lerp whose values cannot be bent by arithmetic, possibly on only some axes. */
export function discreteLerp(lerp: object, axes: true | ((axis: number) => boolean) = true): void {
  discrete.set(lerp, axes);
}

export function lerpIsDiscrete(lerp: object, axis: number): boolean {
  const axes = discrete.get(lerp);
  return axes === true || axes?.(axis) === true;
}

keepsEnds(lerpNumber);

/** Vouches for a stock channel made outside this module, as `color` makes its own. */
export function vouch(
  channel: Channel<unknown>,
  numeric: Numeric,
  members?: readonly Channel<unknown>[],
): void {
  const { merge, scale, lerp, fold } = channel;
  numerics.set(channel, { numeric, merge, scale, lerp, fold, members });
  stockLerps.set(channel, channel.lerp);
  rememberKind(channel);
}

const stockLerps = shared<object, Channel<unknown>['lerp']>('numeric-lerp@1');

export function hasStockLerp(channel: Channel<unknown>): boolean {
  return stockLerps.get(channel) === channel.lerp;
}

const lastLerps = new WeakSet<object>();

/** Whether interpolation can hand its value directly to the reader. */
export function stableLerpResult(channel: Channel<unknown>): boolean {
  return hasStockLerp(channel) || lastLerps.has(channel.lerp);
}

const widths = shared<object, number>('width@1');
const widthKey = Symbol.for('blits.channel-width@1');
type WithWidth = { [widthKey]?: number };

function storedWidth(channel: Channel<unknown> & WithWidth): number | undefined {
  return channel.width ?? channel[widthKey] ?? widths.get(channel);
}

/** Validates a channel's declared array length where it is constructed. */
export function checkArrayWidth(name: string, n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > 0xffff_ffff)
    throw new RangeError(`blits: a ${name} width is a nonnegative array length, not ${n}`);
}

export function hasStoredWidth(channel: Channel<unknown>): boolean {
  return storedWidth(channel) !== undefined;
}

/** Records how many numbers a rest-less array channel holds a subject, which its rest cannot say. */
export function widen(channel: Channel<unknown>, axes: number): void {
  (channel as WithWidth)[widthKey] = axes;
  widths.set(channel, axes);
}

/** How many numbers a channel holds a subject: its rest's length, a recorded width, or one. */
export function axesOf(channel: Channel<unknown>): number {
  const rest = channel.rest;
  return Array.isArray(rest) ? rest.length : (storedWidth(channel) ?? 1);
}

/**
 * `merge(acc, scale(v, w))` for a stock numeric channel, in exactly its arithmetic. Not for an
 * `'own'` channel, and an angle's `v` is taken the short way round first.
 */
export function foldNumber(op: Numeric['op'], acc: number, v: number, w: number): number {
  // Written out rather than through `add`/`times`: callers inline it then, 3–18% a keys or motion
  // fill (bench/runs/2026-11-21-fold-sites.txt). channels.test.ts holds it to `merge`/`scale`.
  if (op === 'sum') return acc + v * w;
  if (op === 'mul') return acc * (w === 1 ? v : 1 + (v - 1) * w);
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

type ScalarOp = NonNullable<ReturnType<typeof scalarOp>>;

export interface StockScalar {
  op: ScalarOp;
  merge: Channel<unknown>['merge'];
  scale: Channel<unknown>['scale'];
  lerp: Channel<unknown>['lerp'];
}

export function cacheScalar(channel: Channel<unknown>): StockScalar | undefined {
  const op = scalarOp(channel);
  if (op === undefined) return undefined;
  return { op, merge: channel.merge, scale: channel.scale, lerp: channel.lerp };
}

/** The cached shortcut only applies while the stock channel arithmetic is unchanged. */
export function currentScalar(
  scalar: StockScalar | undefined,
  channel: Channel<unknown>,
): ScalarOp | undefined {
  if (
    scalar === undefined ||
    channel.merge !== scalar.merge ||
    channel.scale !== scalar.scale ||
    channel.lerp !== scalar.lerp ||
    channel.fold !== undefined ||
    typeof channel.rest !== 'number'
  )
    return undefined;
  return scalar.op;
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

/**
 * A channel's own copy of the bounds its options name, so a host reusing the tuple changes no
 * channel made from it. Throws where they hold no range.
 */
export function keptBounds(
  name: string,
  given: readonly [number, number] | undefined,
): readonly [number, number] | undefined {
  if (given === undefined) return undefined;
  const [min, max] = given;
  if (Number.isNaN(min)) refuse(name, 'bounds[0]', 'a number', min);
  if (!(max >= min)) refuse(name, 'bounds[1]', `a number no less than bounds[0] (${min})`, max);
  return [min, max];
}

function numberChannel(
  op: 'sum' | 'mul' | 'max',
  rest: number,
  merge: (a: number, b: number) => number,
  scale: (v: number, w: number) => number,
  opts: NumberOptions | undefined,
): Resting<number> {
  const bounds = keptBounds(op, opts?.bounds);
  const channel: Resting<number> = {
    kind: kindOf(op, bounds),
    bounds,
    rest,
    merge,
    scale,
    lerp: lerpNumber,
  };
  if (op === 'max' && scale !== times) rememberKind(channel);
  else vouch(channel, { op, axes: 1 });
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
export function sum(opts?: NumberOptions): Resting<number> {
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
export function mul(opts?: NumberOptions): Resting<number> {
  return numberChannel('mul', 1, product, toward, opts);
}

/**
 * A number where the largest contribution wins, resting at a finite negative lower bound or 0.
 *
 * A weight scales a contribution toward rest before the comparison, so a fading voice gives way once
 * another's value passes its scaled one. For a highlight or glow that several effects may ask for,
where the strongest should show and two should not add.
 *
 * @category channel
 */
export function max(opts?: NumberOptions): Resting<number> {
  const lo = opts?.bounds?.[0] ?? 0;
  if (lo === Number.NEGATIVE_INFINITY && (opts?.bounds?.[1] as number) <= 0)
    throw new RangeError(
      'blits: max needs a finite lower bound when its upper bound is nonpositive',
    );
  return lo < 0 && Number.isFinite(lo)
    ? numberChannel(
        'max',
        lo,
        larger,
        (v, w) => (w === 1 ? v : w === 0 ? lo : lerpNumber(lo, v, w)),
        opts,
      )
    : numberChannel('max', 0, larger, times, opts);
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

export type { Replacement } from '../../types/channel.js';

/**
 * A channel for a value with no arithmetic, such as a string or a choice: of the voices writing
 * it, the last cued wins. With no rest to fade toward, a weight can only switch a voice's value on
 * or off, at a point the mix's options set. Between two values it steps at the halfway point; pass
 * `lerp` where the values can be blended. With no contribution, a pose omits this channel.
 * Declare its pose field optional. To pull arrays of numbers, give the channel a width with
 * `vec(n, last())`.
 *
 * @category channel
 */
export function last<V>(opts?: LastOptions<V>): Replacement<V>;
export function last<V>(opts?: LastOptions<V>): Channel<V> {
  if (opts?.lerp !== undefined) return { kind: undefined, merge: (_a, b) => b, lerp: opts.lerp };
  const lerp = (a: V, b: V, u: number) => (u < 0.5 ? a : b);
  keepsEnds(lerp);
  discreteLerp(lerp);
  const channel: Channel<V> = { kind: 'last', merge: (_a, b) => b, lerp };
  lastLerps.add(lerp);
  rememberKind(channel as Channel<unknown>);
  return channel;
}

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
export type NumberTuple<N extends number, T extends number[] = []> = N extends N
  ? T['length'] extends N
    ? T
    : NumberTuple<N, [...T, number]>
  : never;

/**
 * `N` numbers, as a tuple where `N` is a literal. `Vec<3>` is `[number, number, number]`, and a
 * `Vec` is `number[]` where `N` is only known to be a number.
 *
 * @category channel
 */
export type Vec<N extends number> = number extends N ? number[] : NumberTuple<N>;

export { axisAt, isVec, type VecOf, vec } from './vec/vec.js';

/**
 * Makes a kit: names each value a subject has and gives each its channel, as
 * `kit<Pose>({ x: sum(), scale: mul() })`. The kit is the object passed in, unchanged; the call
 * only checks it against the pose type `O`.
 *
 * @category channel
 */
export function kit<O>(channels: Kit<O>): Kit<O> {
  namesOf(channels);
  return channels;
}

/**
 * The first key a map keyed by channel inherits rather than holds, as a getter on its class is, if
 * any. A class's methods are no channels. No getter is called.
 */
export function inheritedKey(map: object): PropertyKey | undefined {
  const seen = new Set(Reflect.ownKeys(map));
  for (let proto: object | null = Object.getPrototypeOf(map); proto !== null; ) {
    const parent: object | null = Object.getPrototypeOf(proto);
    const ctor = Object.getOwnPropertyDescriptor(proto, 'constructor')?.value;
    // Object.prototype from a foreign realm likewise contributes no channels.
    if (
      parent === null &&
      typeof ctor === 'function' &&
      ctor.name === 'Object' &&
      ctor.prototype === proto
    )
      break;
    for (const key of Reflect.ownKeys(proto)) {
      if (seen.has(key) || key === 'constructor') continue;
      seen.add(key);
      if (typeof Object.getOwnPropertyDescriptor(proto, key)?.value !== 'function') return key;
    }
    proto = parent;
  }
  return undefined;
}

/** The layer budget of an ordered color rule, carried through object spread. */
export const orderedLayers = Symbol.for('blits.ordered-layers@1');

export function refuseBareOrderedRule(rule: { kind?: string } | undefined): void {
  if (rule === undefined || !(orderedLayers in rule)) return;
  const mode = rule.kind;
  throw new Error(
    `${mode}() is a rule for color() or ink(), as color(${mode}()); a number has no base for it`,
  );
}

/**
 * A kit's channel names, in kit order. A name every object inherits (`toString`, `constructor`,
 * `__proto__`) is refused: a pose or delta read by it would find `Object.prototype`'s.
 */
export function namesOf<O>(channels: Kit<O>): string[] {
  if (Object.getOwnPropertySymbols(channels).length > 0)
    throw new TypeError('blits: a kit cannot contain symbol channel names');
  const inherited = inheritedKey(channels);
  if (inherited !== undefined)
    throw new TypeError(`blits: kit channel "${String(inherited)}" must be an own property`);
  const names = Object.getOwnPropertyNames(channels);
  for (const name of names) {
    if (name in Object.prototype)
      throw new TypeError(
        `blits: a channel cannot be named "${name}", which every object inherits; rename it`,
      );
    const channel = (channels as Record<string, Channel<unknown> | undefined>)[name];
    refuseBareOrderedRule(channel);
    if (channel?.width !== undefined) checkArrayWidth('channel', channel.width);
    // A rule from an older loaded copy refuses through its scale accessor.
    void channel?.scale;
  }
  return names;
}
