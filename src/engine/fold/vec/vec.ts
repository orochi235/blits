import { shared } from '../../../shared.js';
import type { StoredWidth } from '../../../types/channel.js';
import type { Channel, Omissible, Resting } from '../../../types.js';
import { type Arithmetic, arithmeticOf, sameArithmetic } from '../../../values/color/extremes.js';
import {
  checkArrayWidth,
  discreteLerp,
  doubles,
  endsKept,
  keepsEnds,
  type LerpInto,
  lerpIsDiscrete,
  lerpsInPlace,
  type Numeric,
  numericOf,
  type Replacement,
  refuseBareOrderedRule,
  type Vec,
  vouch,
  widen,
} from '../channels.js';
import { isMean, markMean, type WidthlessMean } from '../mean.js';
import { arrayMember, boundsOf, membersOf, remember } from './members.js';
import { vecWide } from './vecwide.js';

const inners = shared<object, Channel<number>>('vec-of@1');
const perAxis = shared<object, readonly Channel<number>[]>('vec-axes@1');
const pointwise = shared<object, Arithmetic>('vec-pointwise@1');

export function stockPointwise(channel: Channel<unknown>): boolean {
  const arithmetic = pointwise.get(channel);
  return arithmetic !== undefined && sameArithmetic(channel, arithmetic);
}

/**
 * The channel axis `a` of a `vec` folds by, whether one channel serves every axis or each has its
 * own; undefined for any other channel, and for an axis inside a member wider than one, which
 * `memberAt` answers.
 */
export function axisAt(channel: Channel<unknown>, a: number): Channel<number> | undefined {
  return inners.get(channel) ?? perAxis.get(channel)?.[a];
}

/** Whether a channel is a `vec`, of one channel on every axis or one a member. */
export const isVec = (channel: Channel<unknown>): boolean => membersOf(channel) !== undefined;

/** `vec(n, of)`: `n` numbers, each by `of`. */
function vecOf<N extends number>(n: N, of: Channel<number>): Channel<Vec<N>> {
  checkArrayWidth('vec', n);
  refuseBareOrderedRule(of);
  const rest = of.rest === undefined ? undefined : doubles(n, of.rest);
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
      of.scale === undefined
        ? undefined
        : (v, w) => {
            const out = new Array<number>(n);
            for (let i = 0; i < n; i++)
              out[i] = (of as Required<Channel<number>>).scale(v[i] ?? fill, w);
            return out;
          },
    fold:
      of.scale === undefined
        ? undefined
        : (into, v, w) => {
            for (let i = 0; i < n; i++)
              into[i] = of.merge(
                into[i] ?? fill,
                (of as Required<Channel<number>>).scale(v[i] ?? fill, w),
              );
            return into;
          },
    lerp: (a, b, u) => lerpTo(undefined, a, b, u),
  };
  lerpsInPlace(channel as Channel<unknown>, lerpTo as LerpInto);
  keepsEnds(channel.lerp, () => endsKept(of.lerp));
  discreteLerp(channel.lerp, () => lerpIsDiscrete(of.lerp, 0));
  inners.set(channel, of);
  widen(channel as Channel<unknown>, n);
  remember(
    channel as Channel<unknown>,
    new Array<Channel<unknown>>(n).fill(of as Channel<unknown>),
  );
  const member = of as Channel<unknown>;
  const inner = numericOf(member);
  if (inner !== undefined && inner.axes === 1 && inner.turn === undefined)
    vouch(channel as Channel<unknown>, { ...inner, axes: n }, [member]);
  else if (inner !== undefined && inner.axes === 1 && inner.op === 'sum' && of.fold === undefined)
    vouch(
      channel as Channel<unknown>,
      {
        op: 'sum',
        axes: n,
        turns: new Array<number>(n).fill(inner.turn ?? 0),
      },
      [member],
    );
  if (isMean(member)) markMean(channel as Channel<unknown>, [member]);
  pointwise.set(channel, arithmeticOf(channel));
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
    const n = numericOf(of as Channel<unknown>);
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
 * A `vec`'s value: its members' axes laid end to end, as `VecOf<[Channel<number>, Channel<Vec<4>>]>`
 * is five numbers, or `number[]` where a member's width is not known from its type.
 * Each member must occupy its full stored width, including every stored component of an ink.
 *
 * @category channel
 */
export type VecOf<A extends readonly unknown[]> = A extends readonly [infer H, ...infer R]
  ? [
      // The axes a member lays out: one for a number, a tuple's for a tuple, else unknown.
      ...(H extends Channel<infer V>
        ? V extends number
          ? [number]
          : V extends readonly number[]
            ? number extends V['length']
              ? number[]
              : [...V]
            : never
        : never),
      ...VecOf<R>,
    ]
  : A extends readonly []
    ? []
    : number[];

/**
 * Finds any possible array member for which a stored width is missing.
 * @internal
 */
type WithoutWidth<C> = C extends Replacement<infer V> | WidthlessMean<infer V>
  ? Extract<V, readonly number[]>
  : C extends Channel<number[]>
    ? 'rest' extends keyof C
      ? never
      : 'width' extends keyof C
        ? never
        : C
    : never;

/**
 * A channel of numbers laid end to end, each member of `axes` combining its own: `vec([sum(),
 * sum(), angle()])` is a position and a heading, the heading taken the short way round. A member
 * may span several axes: `vec([sum(), sum(), quat()])` is six numbers, the last four a rotation
 * that composes, weighs and interpolates as `quat` does, never axis by axis.
 *
 * A motion on it turns the angle axes the short way, moves a member with a space of its own (a
 * `quat`'s sphere) as one value in that space, so a rotation stays unit length, and moves every
 * other axis on its own line. A `replaces` hand-over sums a rotation member's angular velocities
 * rather than its numbers. Its rest is its members' rests end to end, and a role folds a wide member
 * whole, each alternative weighed by its weight on that member's first axis.
 *
 * A packed member’s copier can initialize its fold accumulator. Only the resulting numbers
 * are stored, so any extra state attached to the accumulator lasts for that fold call.
 *
 * A custom array member without a rest must declare its stored width in `Channel.width`.
 * Use `vec(n, last<number>())` for a replacement array member of width `n`.
 *
 * An angle axis answers unwrapped, as `angle` does: in no fixed range, continuing from where its
 * motion started. A host that compares or shows it wraps it itself.
 *
 * @category channel
 */
export function vec<const A extends readonly (Channel<number> | Channel<number[]>)[]>(
  axes: A & {
    readonly [K in keyof A]: [WithoutWidth<A[K]>] extends [never] ? A[K] : never;
  },
): (Extract<A[number], Omissible<unknown>> extends never
  ? [A[number]] extends [{ readonly rest: unknown }]
    ? Resting<VecOf<A>>
    : Channel<VecOf<A>>
  : Omissible<VecOf<A>>) &
  StoredWidth;
/**
 * A channel of `n` numbers, each combined by the arithmetic of `of`: `vec(3, sum())` is a 3D
 * position whose offsets add axis by axis.
 *
 * @category channel
 */
export function vec<N extends number>(n: N, of: Omissible<number>): Omissible<Vec<N>> & StoredWidth;
export function vec<N extends number>(n: N, of: Resting<number>): Resting<Vec<N>> & StoredWidth;
export function vec<N extends number>(n: N, of: Channel<number>): Channel<Vec<N>> & StoredWidth;
export function vec(
  n: number | readonly (Channel<number> | Channel<number[]>)[],
  of?: Channel<number>,
): Channel<number[]> {
  if (typeof n === 'number') return vecOf(n, of as Channel<number>) as Channel<number[]>;
  for (const member of n) {
    refuseBareOrderedRule(member);
    if (member.width !== undefined) checkArrayWidth('channel', member.width);
  }
  const means = n.filter((m) => isMean(m as Channel<unknown>)).length;
  if (means > 0 && means < n.length)
    throw new Error('blits: a vec with a mean member takes means on every axis');
  const channel = n.some((m) => arrayMember(m as Channel<unknown>))
    ? vecWide(n)
    : vecNarrow(n as readonly Channel<number>[]);
  if (means > 0) markMean(channel as Channel<unknown>, n.slice() as Channel<unknown>[]);
  return channel;
}

/** `vec(axes)` where every member is one number: a channel of one number an axis. */
function vecNarrow(axes: readonly Channel<number>[]): Channel<number[]> {
  const list = axes.slice();
  const n = list.length;
  const b = boundsOf(list);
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
            out[i] = (of.scale as (v: number, w: number) => number).call(
              of,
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
            const s = (of.scale as (v: number, w: number) => number).call(of, v[i] ?? f, w);
            into[i] = of.merge(into[i] ?? f, s);
          }
          return into;
        },
    lerp: (a, b, u) => lerpTo(undefined, a, b, u),
  };
  lerpsInPlace(channel as Channel<unknown>, lerpTo as LerpInto);
  keepsEnds(channel.lerp, () => list.every((of) => endsKept(of.lerp)));
  discreteLerp(channel.lerp, (axis) => {
    const member = list[axis];
    return member !== undefined && lerpIsDiscrete(member.lerp, 0);
  });
  perAxis.set(channel, list);
  widen(channel as Channel<unknown>, n);
  remember(channel as Channel<unknown>, list as Channel<unknown>[]);
  const numeric = numericOfAxes(list);
  if (numeric !== undefined)
    vouch(channel as Channel<unknown>, numeric, list as Channel<unknown>[]);
  pointwise.set(channel, arithmeticOf(channel));
  return channel;
}
