import type { Channel } from '../../../types.js';
import { shortWay } from '../../../values/geometry/turns.js';
import {
  axesOf,
  doubles,
  foldNumber,
  foldsAt,
  type LerpInto,
  lerpInto,
  lerpsInPlace,
  numericOf,
  scalarOp,
  vouch,
} from '../channels.js';
import { boundsOf, remember } from './members.js';

/** A member's part of a value: read past its end as the member's rest. */
interface Part {
  of: Channel<unknown>;
  at: number;
  axes: number;
  /** For one number, its rest or 0; else the rest the member's numbers are read past the end as. */
  fill: number;
  fills: readonly number[];
  /** Two arrays of the member's own for the parts of values it is handed, and one for a lerp. */
  a: number[];
  b: number[];
  out: number[];
  into: LerpInto | undefined;
  /** How `foldAt` folds a one-axis member: by `foldNumber`'s op, the short way round, or neither. */
  op: 'sum' | 'mul' | 'max' | undefined;
  turn: number;
}

/** `part`'s axes of `v` from `p.at`, copied into `into`: what a wide member's arithmetic reads. */
function cut(p: Part, v: ArrayLike<number>, into: number[]): number[] {
  for (let i = 0; i < p.axes; i++) into[i] = v[p.at + i] ?? (p.fills[i] as number);
  return into;
}

/** Writes a wide member's result into `out` at its axes. */
function paste(p: Part, r: ArrayLike<number>, out: number[]): void {
  for (let i = 0; i < p.axes; i++) out[p.at + i] = r[i] as number;
}

/**
 * `vec(axes)` where some member spans several axes: each member hands its own arithmetic its part of
 * a value, a number for a one-axis member and an array for a wider one.
 */
export function vecWide(
  members: readonly (Channel<number> | Channel<number[]>)[],
): Channel<number[]> {
  const list = members.slice() as Channel<unknown>[];
  const b = boundsOf(list);
  const parts: Part[] = [];
  let n = 0;
  for (const of of list) {
    const axes = axesOf(of);
    const r = of.rest;
    const fills =
      axes === 1
        ? []
        : Array.isArray(r)
          ? (r as number[]).slice()
          : new Array<number>(axes).fill(0);
    parts.push({
      of,
      at: n,
      axes,
      fill: typeof r === 'number' ? r : 0,
      fills,
      a: doubles(axes, 0),
      b: doubles(axes, 0),
      out: doubles(axes, 0),
      into: axes === 1 ? undefined : lerpInto(of),
      op: axes === 1 ? scalarOp(of) : undefined,
      turn: axes === 1 ? (numericOf(of)?.turn ?? 0) : 0,
    });
    n += axes;
  }
  const restless = list.some((of) => of.rest === undefined);
  let rest: number[] | undefined;
  if (!restless) {
    rest = doubles(n, 0);
    for (const p of parts)
      if (p.axes === 1) rest[p.at] = p.fill;
      else paste(p, p.fills, rest);
  }
  const scaled = list.every((of) => of.scale !== undefined);
  type Num = Channel<number>;
  type Arr = Channel<number[]>;
  const lerpTo = (out: number[] | undefined, x: number[], y: number[], u: number): number[] => {
    const o = out?.length === n ? out : new Array<number>(n);
    for (const p of parts) {
      if (p.axes === 1) {
        o[p.at] = (p.of as Num).lerp(x[p.at] ?? p.fill, y[p.at] ?? p.fill, u);
        continue;
      }
      const pa = cut(p, x, p.a);
      const pb = cut(p, y, p.b);
      paste(p, p.into ? (p.into(p.out, pa, pb, u) as number[]) : (p.of as Arr).lerp(pa, pb, u), o);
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
      for (const p of parts) {
        if (p.axes === 1) out[p.at] = (p.of as Num).merge(x[p.at] ?? p.fill, y[p.at] ?? p.fill);
        else paste(p, (p.of as Arr).merge(cut(p, x, p.a), cut(p, y, p.b)), out);
      }
      return out;
    },
    scale: !scaled
      ? undefined
      : (v, w) => {
          const out = new Array<number>(n);
          for (const p of parts) {
            if (p.axes === 1)
              out[p.at] = ((p.of as Num).scale as (v: number, w: number) => number)(
                v[p.at] ?? p.fill,
                w,
              );
            else
              paste(
                p,
                ((p.of as Arr).scale as (v: number[], w: number) => number[])(cut(p, v, p.a), w),
                out,
              );
          }
          return out;
        },
    fold: !scaled
      ? undefined
      : (into, v, w) => {
          for (const p of parts) {
            if (p.axes === 1) {
              const of = p.of as Num;
              const s = (of.scale as (v: number, w: number) => number)(v[p.at] ?? p.fill, w);
              into[p.at] = of.merge(into[p.at] ?? p.fill, s);
              continue;
            }
            const of = p.of as Arr;
            const held = cut(p, into, p.a);
            const part = cut(p, v, p.b);
            paste(
              p,
              of.fold
                ? of.fold(held, part, w)
                : of.merge(held, (of.scale as (v: number[], w: number) => number[])(part, w)),
              into,
            );
          }
          return into;
        },
    lerp: (x, y, u) => lerpTo(undefined, x, y, u),
  };
  lerpsInPlace(channel as Channel<unknown>, lerpTo as LerpInto);
  remember(channel as Channel<unknown>, list);
  // Folded on a lane through its own fold and lerp, as a `quat` is.
  if (rest !== undefined && scaled) {
    vouch(channel as Channel<unknown>, { op: 'own', axes: n });
    foldsAt(channel as Channel<unknown>, (values, base, value, w) => {
      const v = value as ArrayLike<number>;
      for (const p of parts) {
        const at = base + p.at;
        if (p.axes === 1) {
          const x = v[p.at] ?? p.fill;
          if (p.op !== undefined) values[at] = foldNumber(p.op, values[at] as number, x, w);
          else if (p.turn > 0) values[at] = (values[at] as number) + shortWay(x, p.turn) * w;
          else {
            const of = p.of as Num;
            values[at] = of.merge(
              values[at] as number,
              (of.scale as (v: number, w: number) => number)(x, w),
            );
          }
          continue;
        }
        const of = p.of as Arr;
        const held = p.a;
        for (let i = 0; i < p.axes; i++) held[i] = values[at + i] as number;
        const part = cut(p, v, p.b);
        const r = of.fold
          ? of.fold(held, part, w)
          : of.merge(held, (of.scale as (v: number[], w: number) => number[])(part, w));
        for (let i = 0; i < p.axes; i++) values[at + i] = r[i] as number;
      }
    });
  }
  return channel;
}
