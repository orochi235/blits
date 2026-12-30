import type { Channel } from '../../../types.js';
import { shortWay } from '../../../values/geometry/turns.js';
import {
  axesOf,
  discreteLerp,
  doubles,
  foldNumber,
  foldsAt,
  type LerpInto,
  lerpInto,
  lerpIsDiscrete,
  lerpsInPlace,
  numericGeometry,
  reusesHeld,
  scalarOp,
  vouch,
  widen,
} from '../channels.js';
import { checkWidth, foldMemberValue, memberValue } from './member-value.js';
import { arrayMember, boundsOf, remember } from './members.js';

/** A member's part of a value: read past its end as the member's rest. */
interface Part {
  of: Channel<unknown>;
  at: number;
  axes: number;
  array: boolean;
  /** For one number, its rest or 0; else the rest the member's numbers are read past the end as. */
  fill: number;
  fills: readonly number[];
  /** Two arrays of the member's own for the parts of values it is handed, and one for a lerp. */
  a: number[];
  b: number[];
  out: number[];
  into: LerpInto | undefined;
  lerp: Channel<unknown>['lerp'];
  /** How `foldAt` folds a one-axis member: by `foldNumber`'s op, the short way round, or neither. */
  op: 'sum' | 'mul' | 'max' | undefined;
  turn: number;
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
    const array = arrayMember(of, axes);
    const fills = Array.isArray(r) ? r.slice() : new Array<number>(axes).fill(0);
    parts.push({
      of,
      at: n,
      axes,
      array,
      fill: typeof r === 'number' ? r : 0,
      fills,
      a: doubles(axes, 0),
      b: doubles(axes, 0),
      out: doubles(axes, 0),
      into: array ? lerpInto(of) : undefined,
      lerp: of.lerp,
      op: array ? undefined : scalarOp(of),
      turn: array ? 0 : (numericGeometry(of)?.turn ?? 0),
    });
    n += axes;
  }
  const restless = list.some((of) => of.rest === undefined);
  let rest: number[] | undefined;
  if (!restless) {
    rest = doubles(n, 0);
    for (const p of parts)
      if (!p.array) rest[p.at] = p.fill;
      else paste(p, p.fills, rest);
  }
  const accumulator = (p: Part, of: Arr): number[] =>
    of.fold === undefined || of.copy !== undefined || reusesHeld(of)
      ? scratch(p.a, p.axes)
      : doubles(p.axes, 0);
  const scaled = list.every((of) => of.scale !== undefined);
  type Num = Required<Channel<number>>;
  type Arr = Required<Channel<number[]>>;
  let depth = 0;
  const scratch = (buffer: number[], axes: number) =>
    depth === 1 ? buffer : new Array<number>(axes);
  const lerpTo = (out: number[] | undefined, x: number[], y: number[], u: number): number[] => {
    checkWidth(x, n);
    checkWidth(y, n);
    depth++;
    try {
      const o = out?.length === n ? out : new Array<number>(n);
      for (const p of parts) {
        if (!p.array) {
          o[p.at] = (p.of as Num).lerp(x[p.at] ?? p.fill, y[p.at] ?? p.fill, u);
          continue;
        }
        const pa = memberValue(p, x, scratch(p.a, p.axes));
        const pb = memberValue(p, y, scratch(p.b, p.axes));
        paste(
          p,
          p.into && p.lerp === p.of.lerp
            ? (p.into(scratch(p.out, p.axes), pa, pb, u) as number[])
            : (p.of as Arr).lerp(pa, pb, u),
          o,
        );
      }
      return o;
    } finally {
      depth--;
    }
  };
  const kinds = list.map((of) => of.kind);
  const channel: Channel<number[]> = {
    kind: kinds.some((k) => k === undefined) ? undefined : `vec([${kinds.join(', ')}])`,
    bounds: b,
    rest,
    merge: (x, y) => {
      checkWidth(x, n);
      checkWidth(y, n);
      depth++;
      try {
        const out = new Array<number>(n);
        for (const p of parts) {
          if (!p.array) out[p.at] = (p.of as Num).merge(x[p.at] ?? p.fill, y[p.at] ?? p.fill);
          else
            paste(
              p,
              (p.of as Arr).merge(
                memberValue(p, x, scratch(p.a, p.axes)),
                memberValue(p, y, scratch(p.b, p.axes)),
              ),
              out,
            );
        }
        return out;
      } finally {
        depth--;
      }
    },
    scale: !scaled
      ? undefined
      : (v, w) => {
          checkWidth(v, n);
          depth++;
          try {
            const out = new Array<number>(n);
            for (const p of parts) {
              if (!p.array) out[p.at] = (p.of as Num).scale(v[p.at] ?? p.fill, w);
              else paste(p, (p.of as Arr).scale(memberValue(p, v, scratch(p.a, p.axes)), w), out);
            }
            return out;
          } finally {
            depth--;
          }
        },
    fold: !scaled
      ? undefined
      : (into, v, w) => {
          checkWidth(v, n);
          depth++;
          try {
            for (const p of parts) {
              if (!p.array) {
                const of = p.of as Num;
                const s = of.scale(v[p.at] ?? p.fill, w);
                into[p.at] = of.merge(into[p.at] ?? p.fill, s);
                continue;
              }
              const of = p.of as Arr;
              const held = memberValue(p, into, accumulator(p, of));
              const part = memberValue(p, v, scratch(p.b, p.axes));
              paste(p, foldMemberValue(of, held, part, w), into);
            }
            return into;
          } finally {
            depth--;
          }
        },
    lerp: (x, y, u) => lerpTo(undefined, x, y, u),
  };
  lerpsInPlace(channel as Channel<unknown>, lerpTo as LerpInto);
  discreteLerp(channel.lerp, (axis) => {
    const part = parts.find((p) => axis >= p.at && axis < p.at + p.axes);
    return part !== undefined && lerpIsDiscrete(part.of.lerp, axis - part.at);
  });
  widen(channel as Channel<unknown>, n);
  remember(channel as Channel<unknown>, list);
  // Folded on a lane through its own fold and lerp, as a `quat` is.
  if (rest !== undefined && scaled) {
    vouch(
      channel as Channel<unknown>,
      { op: 'own', axes: n },
      parts
        .filter((part) => !part.array && (part.op !== undefined || part.turn > 0))
        .map((part) => part.of as Channel<unknown>),
    );
    foldsAt(channel as Channel<unknown>, (values, base, value, w) => {
      depth++;
      try {
        const v = value as ArrayLike<number>;
        checkWidth(v, n);
        for (const p of parts) {
          const at = base + p.at;
          if (!p.array) {
            const x = v[p.at] ?? p.fill;
            if (p.op !== undefined) values[at] = foldNumber(p.op, values[at] as number, x, w);
            else if (p.turn > 0) values[at] = (values[at] as number) + shortWay(x, p.turn) * w;
            else {
              const of = p.of as Num;
              values[at] = of.merge(values[at] as number, of.scale(x, w));
            }
            continue;
          }
          const of = p.of as Arr;
          const held = accumulator(p, of);
          for (let i = 0; i < p.axes; i++) held[i] = values[at + i] as number;
          const part = memberValue(p, v, scratch(p.b, p.axes));
          const r = foldMemberValue(of, held, part, w);
          for (let i = 0; i < p.axes; i++) values[at + i] = r[i] as number;
        }
      } finally {
        depth--;
      }
    });
  }
  return channel;
}
