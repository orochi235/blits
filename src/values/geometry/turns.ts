import { doubles } from '../../engine/fold/channels.js';
import type { Laned, Role } from '../../engine/lanes/lane.js';
import { Loans } from '../../nest.js';

/** `d` less whole turns, so within half a turn of 0: the short way round a circle of `turn`. */
export function shortWay(d: number, turn: number): number {
  const r = Math.abs(d) < turn ? d : d % turn;
  return r - turn * Math.round(r / turn);
}

/**
 * A value of a `vec` with angle axes as the numbers it folds by, into `out` from `at`: each angle
 * axis the short way round, each straight one as it is, an axis past the value's end as `rest`.
 */
export function shortWays(
  turns: Float64Array,
  value: unknown,
  rest: number,
  out: Float64Array,
  at: number,
): void {
  const arr =
    Array.isArray(value) || ArrayBuffer.isView(value) ? (value as ArrayLike<number>) : null;
  for (let a = 0; a < turns.length; a++) {
    const v = arr === null ? rest : (arr[a] ?? rest);
    const t = turns[a] as number;
    out[at + a] = t > 0 ? shortWay(v, t) : v;
  }
}

/** Folds a value of a `vec` with angle axes into its numbers at `base`, at weight `w`: see `shortWays`. */
export function turnsInto(
  turns: Float64Array,
  values: Float64Array,
  base: number,
  value: unknown,
  rest: number,
  w: number,
): void {
  const arr =
    Array.isArray(value) || ArrayBuffer.isView(value) ? (value as ArrayLike<number>) : null;
  for (let a = 0; a < turns.length; a++) {
    const v = arr === null ? rest : (arr[a] ?? rest);
    const t = turns[a] as number;
    values[base + a] = (values[base + a] as number) + (t > 0 ? shortWay(v, t) : v) * w;
  }
}

/**
 * The angles `vs[from..to)` at weights `ws`, folded as alternatives in a role: each taken the
 * short way to the direction they average to, then averaged by weight, so the answer is the same
 * in any order. Where the directions cancel there is no way round between them, and each is taken
 * the short way from 0. Weights of 0 or less are passed over; with none left the answer is 0.
 */
export function meanTurn(
  vs: ArrayLike<number>,
  ws: ArrayLike<number>,
  from: number,
  to: number,
  turn: number,
): number {
  let anchor = Number.POSITIVE_INFINITY;
  let single = 0;
  let total = 0;
  let count = 0;
  for (let i = from; i < to; i++) {
    const w = ws[i] as number;
    if (!(w > 0)) continue;
    single = vs[i] as number;
    anchor = Math.min(anchor, shortWay(single, turn));
    total += w;
    count++;
  }
  if (count === 0) return 0;
  if (count === 1) return single;
  const tau = 2 * Math.PI;
  let sin = 0;
  let cos = 0;
  for (let i = from; i < to; i++) {
    const w = ws[i] as number;
    if (!(w > 0)) continue;
    const fraction = shortWay(shortWay(vs[i] as number, turn) - anchor, turn) / turn;
    if (fraction === -0.5) cos -= w;
    else {
      sin += w * Math.sin(fraction * tau);
      cos += w * Math.cos(fraction * tau);
    }
  }
  const resultant = Math.hypot(sin, cos);
  const cancels = resultant < 1e-9 * total;
  const half = turn / 2;
  // Accumulated rounding, amplified by the inverse length of the resultant direction.
  const margin = cancels ? 0 : (4 * Number.EPSILON * count * total * turn) / resultant;
  const mean = cancels ? 0 : (Math.atan2(sin, cos) / tau) * turn;
  let sum = 0;
  for (let i = from; i < to; i++) {
    const w = ws[i] as number;
    if (!(w > 0)) continue;
    const v = vs[i] as number;
    const offset = cancels ? shortWay(v, turn) : shortWay(shortWay(v, turn) - anchor - mean, turn);
    sum += w * (!cancels && half - Math.abs(offset) <= margin ? -half : offset);
  }
  return cancels ? sum / total : anchor + mean + sum / total;
}

/** Keeps a role member's angle for the subject at `slot`, which `foldTurn` folds with the others. */
export function gatherTurn<I, O>(
  g: Role<I, O>,
  k: number,
  cap: number,
  slot: number,
  member: number,
  value: number,
  w: number,
): void {
  const m = g.members.length;
  let vs = g.turnValues[k];
  let ws = g.turnWeights[k];
  if (vs === undefined || ws === undefined) {
    vs = new Float64Array(cap * m);
    ws = new Float64Array(cap * m);
    g.turnValues[k] = vs;
    g.turnWeights[k] = ws;
  }
  vs[slot * m + member] = value;
  const i = slot * m + member;
  ws[i] = (ws[i] as number) + w;
}

/** Folds a role's angles for the subject at `slot` into its laned value, at weight `w`. */
export function foldTurn<I, O>(ch: Laned, g: Role<I, O>, slot: number, w: number): void {
  const m = g.members.length;
  const v = meanTurn(
    g.turnValues[ch.index] as Float64Array,
    g.turnWeights[ch.index] as Float64Array,
    slot * m,
    (slot + 1) * m,
    ch.turn,
  );
  ch.values[slot] = (ch.values[slot] as number) + shortWay(v, ch.turn) * w;
}

/**
 * Keeps a role member's angle axes of a `vec` for the subject at `slot`, each axis apart, which
 * `foldTurns` folds with the others; its straight axes are lerped by the caller as a plain vec's.
 */
export function gatherTurns<I, O>(
  g: Role<I, O>,
  ch: Laned,
  cap: number,
  slot: number,
  member: number,
  value: unknown,
  w: number,
): void {
  const m = g.members.length;
  const axes = ch.axes;
  const k = ch.index;
  let vs = g.turnValues[k];
  let ws = g.turnWeights[k];
  if (vs === undefined || ws === undefined) {
    vs = new Float64Array(cap * m * axes);
    ws = new Float64Array(cap * m * axes);
    g.turnValues[k] = vs;
    g.turnWeights[k] = ws;
  }
  const turns = ch.turns as Float64Array;
  const arr =
    Array.isArray(value) || ArrayBuffer.isView(value) ? (value as ArrayLike<number>) : null;
  for (let a = 0; a < axes; a++) {
    if (!((turns[a] as number) > 0)) continue;
    const i = (slot * axes + a) * m + member;
    const rest = ch.start[a] ?? ch.rest;
    vs[i] = arr?.[a] ?? rest;
    ws[i] = (ws[i] as number) + w;
  }
}

/**
 * Folds a role's `vec` with angle axes for the subject at `slot` into its laned values at weight
 * `w`: each angle axis at its members' mean direction, each straight axis as `values` holds it.
 */
export function foldTurns<I, O>(
  ch: Laned,
  g: Role<I, O>,
  values: Float64Array,
  slot: number,
  w: number,
): void {
  const m = g.members.length;
  const axes = ch.axes;
  const turns = ch.turns as Float64Array;
  const vs = g.turnValues[ch.index] as Float64Array;
  const ws = g.turnWeights[ch.index] as Float64Array;
  const into = ch.values;
  const base = slot * axes;
  if (ch.op === 'own') {
    for (let a = 0; a < axes; a++) {
      const t = turns[a] as number;
      const from = (base + a) * m;
      if (t > 0) values[base + a] = meanTurn(vs, ws, from, from + m, t);
    }
    turnFrom(ch, into, base, values, base, w);
    return;
  }
  for (let a = 0; a < axes; a++) {
    const t = turns[a] as number;
    const from = (base + a) * m;
    const v =
      t > 0 ? shortWay(meanTurn(vs, ws, from, from + m, t), t) : (values[base + a] as number);
    into[base + a] = (into[base + a] as number) + v * w;
  }
}

type Fold = (into: number[], v: unknown, w: number) => ArrayLike<number>;
type Lerp = (a: number[], b: unknown, u: number) => ArrayLike<number>;

const lifted = new Loans(() => doubles(4, 0));

/** A subject's numbers on a lane as an array of exactly the channel's width. */
function lift(values: Float64Array, base: number, axes: number): number[] {
  const out = lifted.take();
  out.length = axes;
  for (let a = 0; a < axes; a++) out[a] = values[base + a] as number;
  return out;
}

/**
 * Folds a rotation's value into a subject's numbers at `base`, at weight `w`, in the channel's own
 * arithmetic: an angle the short way round and then as a sum, anything else through the channel's
 * `fold`, which takes its axes as one value.
 */
export function turnInto(
  ch: Laned,
  values: Float64Array,
  base: number,
  value: unknown,
  w: number,
): void {
  if (ch.turn > 0) {
    values[base] = (values[base] as number) + shortWay(value as number, ch.turn) * w;
    return;
  }
  if (ch.foldAt !== null) {
    ch.foldAt(values, base, value, w);
    return;
  }
  const axes = ch.axes;
  const held = lift(values, base, axes);
  try {
    const out = (ch.channel.fold as unknown as Fold)(held, value, w);
    for (let a = 0; a < axes; a++) values[base + a] = out[a] as number;
  } finally {
    lifted.give();
  }
}

/** `turnInto` for a value held as numbers at `from` in `source`, as a role holds what it gathered. */
export function turnFrom(
  ch: Laned,
  values: Float64Array,
  base: number,
  source: Float64Array,
  from: number,
  w: number,
): void {
  if (ch.turn > 0) {
    turnInto(ch, values, base, source[from], w);
    return;
  }
  const value = lift(source, from, ch.axes);
  try {
    turnInto(ch, values, base, value, w);
  } finally {
    lifted.give();
  }
}

/**
 * A role member's value for a channel not lerped straight across, lerped by `u` into what the
 * members before it left at `base` as a role travels on the channel, or an angle's short way round;
 * the first member's value as it is, where `taken` is 0.
 */
export function turnToward(
  ch: Laned,
  values: Float64Array,
  base: number,
  value: unknown,
  taken: number,
  u: number,
  raw?: number[],
): void {
  if (ch.turn > 0) {
    const was = values[base] as number;
    const v = value as number;
    values[base] = taken === 0 ? v : was + shortWay(v - was, ch.turn) * u;
    return;
  }
  const axes = ch.axes;
  const first = value as ArrayLike<number>;
  if (taken === 0 && first.length === axes) {
    for (let a = 0; a < axes; a++) values[base + a] = first[a] as number;
    return;
  }
  // A first value of other axes than the lane's is filled out through the lerp.
  const held = raw ?? lift(values, base, axes);
  try {
    const travel = ch.role?.travel as Lerp | undefined;
    const out =
      travel === undefined
        ? (ch.channel.lerp(held, value, u) as ArrayLike<number>)
        : travel(held, value, u);
    for (let a = 0; a < axes; a++) values[base + a] = out[a] as number;
  } finally {
    if (raw === undefined) lifted.give();
  }
}

/** Sets every numbered subject's values on a lane to the channel's rest, as a fill starts from. */
export function rested(ch: Laned, size: number): void {
  const values = ch.values;
  const axes = ch.axes;
  if (ch.op !== 'own') {
    values.fill(ch.rest, 0, size * axes);
    return;
  }
  const start = ch.start;
  for (let i = 0; i < size * axes; i += axes)
    for (let a = 0; a < axes; a++) values[i + a] = start[a] as number;
}
