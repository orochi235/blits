import { checkReplacement } from '../../../values/color/color.js';
import {
  foldTurn,
  foldTurns,
  gatherTurn,
  gatherTurns,
  shortWay,
  turnFrom,
  turnInto,
  turnsInto,
  turnToward,
} from '../../../values/geometry/turns.js';
import { foldAxes, foldNumber, lerpNumber } from '../../fold/channels.js';
import { inside, leave, meetBound } from '../../mix/signals/bound.js';
import type { Subject } from '../../subject/subject.js';
import { Arg, type Lane, type Laned, type Role, Row, WIDENED } from '../lane.js';
import type { Lanes } from '../lanes.js';
import { grown } from '../subjects/grow.js';

/** `xs`, or a copy at least `n` long where it is shorter. */
function sized(xs: Float64Array, n: number): Float64Array {
  return xs.length >= n ? xs : grown(xs, n);
}

/**
 * Every member of a role, in voice order, gathered rather than folded: a member's delta for a
 * subject is lerped into what the members before it left there by its share of the weight
 * taken, as the general path's `foldRole` does, so each subject's role can fold in at its
 * first member's place in the order.
 */
export function gatherRole<I, O>(lanes: Lanes<I, O>, g: Role<I, O>): void {
  const cap = lanes.cap;
  if (g.met.length < cap) {
    g.met = sized(g.met, cap);
    g.first = sized(g.first, cap);
    g.sum = sized(g.sum, cap);
  }
  for (let k = 0; k < g.values.length; k++) {
    const values = g.values[k];
    const taken = g.taken[k];
    const axes = (lanes.laned[k] as Laned).axes;
    if (values !== undefined) g.values[k] = sized(values, cap * axes);
    if (taken !== undefined) g.taken[k] = sized(taken, cap);
    const m = g.members.length;
    const tv = g.turnValues[k];
    const tw = g.turnWeights[k];
    if (tv !== undefined) g.turnValues[k] = sized(tv, cap * m * axes);
    if (tw !== undefined) g.turnWeights[k] = sized(tw, cap * m * axes);
  }
  g.inline = inlined(g);
  if (g.inline) return;
  lanes.into = g;
  try {
    for (let i = 0; i < g.members.length; i++) {
      const lane = g.members[i] as Lane<I, O>;
      const voice = lane.voice;
      if (lane.idle || voice.state === 'pending' || voice.state === 'done') continue;
      lanes.intoId = voice.id;
      lanes.intoMember = i;
      lanes.reset(lane);
      lane.elapsedNow = voice.elapsedAt(lanes.now);
      const list = lane.list;
      const b = voice.bound;
      if (b !== null) meetBound(lanes, b);
      const fills = lanes.fills;
      let p = 0;
      try {
        for (; p < list.length; p++) {
          const slot = list[p] as number;
          if (b !== null && !inside(b, slot, fills)) {
            // A member at weight 0 holds its role's place, though not before its subject has started.
            const raw = lane.elapsedNow - (lane.data[p * Row.STRIDE + Row.DELAY] as number);
            if (voice.shownAt(raw, lanes.now) >= 0) meetRole(lanes, g, slot);
            leave(lanes, lane, p, slot);
            continue;
          }
          if (lanes.one(lane, p, slot)) {
            meetRole(lanes, g, slot);
            g.sum[slot] =
              (g.sum[slot] as number) + (lane.data[p * Row.STRIDE + Row.WEIGHT] as number);
          }
          if (voice.keeping) break;
        }
      } catch (error) {
        lanes.failRow(list[p], error);
      }
    }
  } finally {
    lanes.into = null;
  }
}

/** The first a fill hears of a subject in a role: from the member now gathering. */
function meetRole<I, O>(lanes: Lanes<I, O>, g: Role<I, O>, slot: number): void {
  if (g.met[slot] === lanes.fills) return;
  g.met[slot] = lanes.fills;
  g.first[slot] = lanes.intoId;
  g.sum[slot] = 0;
  const takens = g.taken;
  for (let k = 0; k < takens.length; k++) {
    const taken = takens[k];
    if (taken !== undefined) taken[slot] = 0;
    const raw = g.raw[k];
    if (raw !== undefined) raw[slot] = undefined;
    const tw = g.turnWeights[k];
    if (tw !== undefined) {
      const span = g.members.length * (lanes.laned[k] as Laned).axes;
      tw.fill(0, slot * span, (slot + 1) * span);
    }
  }
}

/**
 * `gatherInto` for a plain scalar channel and the number at `Arg.VALUE`, which as an argument
 * would be boxed, 16 bytes a channel a member a subject (`role`, bench/allocs.mjs, 2026-10-25).
 * A channel whose lerp is not `lerpNumber` travels by its own lerp, in `gatherInto`.
 */
function gatherScalar<I, O>(lanes: Lanes<I, O>, g: Role<I, O>, ch: Laned, slot: number): void {
  const arg = lanes.arg;
  const value = arg[Arg.VALUE] as number;
  const values = g.values[ch.index];
  const takenAt = g.taken[ch.index];
  if (values === undefined || takenAt === undefined || ch.channel.lerp !== lerpNumber) {
    gatherInto(lanes, g, ch, slot, value);
    return;
  }
  const w = arg[Arg.WEIGHT] as number;
  meetRole(lanes, g, slot);
  const taken = takenAt[slot] as number;
  const total = taken + w;
  values[slot] = taken === 0 ? value : lerpNumber(values[slot] as number, value, w / total);
  takenAt[slot] = total;
}

/**
 * A member's value for one channel of a subject, lerped into its role: the step of the general
 * path's `foldRole`.
 */
function gatherInto<I, O>(
  lanes: Lanes<I, O>,
  g: Role<I, O>,
  ch: Laned,
  slot: number,
  value: unknown,
): void {
  const w = lanes.arg[Arg.WEIGHT] as number;
  meetRole(lanes, g, slot);
  const k = ch.index;
  let values = g.values[k];
  let takenAt = g.taken[k];
  if (values === undefined || takenAt === undefined) {
    values = new Float64Array(lanes.cap * ch.axes);
    takenAt = new Float64Array(lanes.cap);
    g.values[k] = values;
    g.taken[k] = takenAt;
  }
  const taken = takenAt[slot] as number;
  const total = taken + w;
  const u = w / total;
  if (taken === 0) {
    if (ch.role !== undefined) value = ch.role.first(value as ArrayLike<number>);
    // Widened as a voice of its own is, never by the channel's `lerp`, which drops signed coverage.
    if (ch.widen !== null) value = ch.widen(value as ArrayLike<number>, WIDENED);
  }
  if (ch.turn > 0) gatherTurn(g, k, lanes.cap, slot, lanes.intoMember, value as number, w);
  else if (ch.turns !== null) {
    gatherTurns(g, ch, lanes.cap, slot, lanes.intoMember, value, w);
    if (ch.op === 'own' || !ch.linear) turnToward(ch, values, slot * ch.axes, value, taken, u);
    else gatherStraight(ch, values, slot, value, taken, u);
  } else if (ch.rawStack) {
    g.raw[k] ??= [];
    const raws = g.raw[k];
    if (taken === 0) raws[slot] = Array.from(value as ArrayLike<number>);
    else {
      const ordered = ch.role?.travel;
      if (ordered !== undefined) {
        raws[slot] = ordered(raws[slot] as number[], Array.from(value as ArrayLike<number>), u);
      } else {
        turnToward(ch, values, slot * ch.axes, value, taken, u, raws[slot]);
        raws[slot] = undefined;
      }
    }
  } else if (ch.scalar && ch.plain && ch.straight) {
    // Travel as the general path's `foldRole` does: by the channel's lerp, `lerpNumber` or not.
    const was = values[slot] as number;
    const v = value as number;
    if (taken === 0) values[slot] = v;
    else values[slot] = ch.channel.lerp(was, v, u) as number;
  } else if (!ch.plain || !ch.straight || !ch.linear)
    turnToward(ch, values, slot * ch.axes, value, taken, u);
  else gatherStraight(ch, values, slot, value, taken, u);
  takenAt[slot] = total;
}

/**
 * A member's array value lerped by `u` into what the members before it left, axis by axis, read
 * past its end as the rest, as `vec`'s lerp and fold both read an array. An angle axis is left to
 * `gatherTurns`, though writing it here costs nothing.
 */
function gatherStraight(
  ch: Laned,
  values: Float64Array,
  slot: number,
  value: unknown,
  taken: number,
  u: number,
): void {
  const arr =
    Array.isArray(value) || ArrayBuffer.isView(value) ? (value as ArrayLike<number>) : null;
  const base = slot * ch.axes;
  for (let a = 0; a < ch.axes; a++) {
    const v = arr === null ? ch.rest : (arr[a] ?? ch.rest);
    values[base + a] = taken === 0 ? v : lerpNumber(values[base + a] as number, v, u);
  }
}

/** A role member's turn in the order: each subject it was the first member of takes the role. */
export function foldRole<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>, g: Role<I, O>): void {
  const id = lane.voice.id;
  const fills = lanes.fills;
  const list = lane.list;
  let p = 0;
  try {
    for (; p < list.length; p++) {
      const slot = list[p] as number;
      if (g.met[slot] !== fills || g.first[slot] !== id) continue;
      if ((g.sum[slot] as number) > 0) foldAt(lanes, g, slot);
    }
  } catch (error) {
    lanes.failRow(list[p], error);
  }
}

/** Folds what a role gathered for the subject at `slot` into its laned values. */
function foldAt<I, O>(lanes: Lanes<I, O>, g: Role<I, O>, slot: number): void {
  for (let k = 0; k < g.values.length; k++) {
    const takenAt = g.taken[k];
    const taken = takenAt === undefined ? 0 : (takenAt[slot] as number);
    if (!(taken > 0)) continue;
    // A channel folds at the weight of the members that wrote it, not the whole role.
    const w = Math.min(lanes.gain, taken);
    const ch = lanes.laned[k] as Laned;
    const values = g.values[k] as Float64Array;
    const into = ch.values;
    const base = slot * ch.axes;
    if (ch.turn > 0) {
      foldTurn(ch, g, slot, w);
      continue;
    }
    if (ch.turns !== null) {
      foldTurns(ch, g, values, slot, w);
      continue;
    }
    if (!ch.plain) {
      const raws = g.raw[k];
      const raw = raws?.[slot];
      if (raw !== undefined && raws !== undefined) {
        raws[slot] = undefined;
        turnInto(ch, into, base, raw, w);
      } else turnFrom(ch, into, base, values, base, w);
      continue;
    }
    foldAxes(ch.op, into, base, values, base, ch.axes, w);
  }
}

/**
 * Whether a fill can run a role a subject at a time: every member playing, on its lane, keeping
 * no state, and over the same subjects in the same places, with no other voice between them.
 */
function inlined<I, O>(g: Role<I, O>): boolean {
  if (!g.contiguous) return false;
  const members = g.members;
  const list = (members[0] as Lane<I, O>).list;
  for (const lane of members) {
    const voice = lane.voice;
    if (lane.idle || voice.keeping || voice.state === 'pending' || voice.state === 'done')
      return false;
    const own = lane.list;
    if (own === list) continue;
    if (own.length !== list.length) return false;
    for (let p = 0; p < list.length; p++) if (own[p] !== list[p]) return false;
  }
  return true;
}

/**
 * An inlined role at its first member's turn: each subject's members gathered in voice order, as
 * `gatherRole` gathers them, then folded at once, with no pass of its own and no array of sums.
 */
export function runRole<I, O>(lanes: Lanes<I, O>, g: Role<I, O>): void {
  const members = g.members;
  const arg = lanes.arg;
  for (const lane of members) {
    lanes.reset(lane);
    lane.elapsedNow = lane.voice.elapsedAt(lanes.now);
    const b = lane.voice.bound;
    if (b !== null) meetBound(lanes, b);
  }
  const fills = lanes.fills;
  const list = (members[0] as Lane<I, O>).list;
  lanes.into = g;
  let p = 0;
  try {
    for (; p < list.length; p++) {
      const slot = list[p] as number;
      let sum = 0;
      for (let i = 0; i < members.length; i++) {
        const lane = members[i] as Lane<I, O>;
        // Its patch kept state on an earlier subject: as `gatherRole` leaves it after that call.
        if (lane.voice.keeping) continue;
        const b = lane.voice.bound;
        if (b !== null && !inside(b, slot, fills)) {
          leave(lanes, lane, p, slot);
          continue;
        }
        // Each lane's placing is numbered on its own; the last member placed left its number.
        arg[Arg.MARK] = lane.mark;
        lanes.intoMember = i;
        if (lanes.one(lane, p, slot)) {
          meetRole(lanes, g, slot);
          sum += lane.data[p * Row.STRIDE + Row.WEIGHT] as number;
        }
      }
      if (sum > 0) foldAt(lanes, g, slot);
    }
  } catch (error) {
    lanes.failRow(list[p], error);
  } finally {
    lanes.into = null;
  }
}

/** For a keys voice: the delta's value for each channel it writes, read once per phase. */
export function gather<I, O>(
  this: Lanes<I, O>,
  lane: Lane<I, O>,
  delta: Record<string, unknown>,
): void {
  const chans = lane.chans;
  for (let i = 0; i < chans.length; i++) {
    const name = (chans[i] as Laned).name;
    lane.values[i] = delta[name];
  }
}

/** Folds what `gather` read into a subject's laned values, at `Arg.WEIGHT`. */
export function fold<I, O>(this: Lanes<I, O>, lane: Lane<I, O>, slot: number): void {
  const chans = lane.chans;
  for (let i = 0; i < chans.length; i++) this.foldInto(chans[i] as Laned, slot, lane.values[i]);
}

/**
 * Folds a delta a patch returned into a subject's laned values, at `Arg.WEIGHT`. The first few
 * channels are read at a site of their own, which in most mixes sees one channel name and stays
 * fast, where one site reading every name in turn slows every read.
 */
export function foldDelta<I, O>(
  this: Lanes<I, O>,
  chans: readonly Laned[],
  slot: number,
  delta: Record<string, unknown>,
): void {
  const n = chans.length;
  const arg = this.arg;
  // A plain number is folded where it is read: passed to a `foldInto` V8 did not inline, it is
  // boxed, 16 bytes a channel a subject, and whether V8 inlines it turns on the order its compiles
  // ran (bench/allocs.mjs, 2026-10-20).
  let ch = chans[0] as Laned;
  if (n > 0) {
    const v = delta[ch.name];
    if (typeof v === 'number' && ch.scalar && ch.plain) {
      const into = this.into;
      if (into === null) {
        const values = ch.values;
        values[slot] = foldNumber(ch.op, values[slot] as number, v, arg[Arg.WEIGHT] as number);
      } else {
        arg[Arg.VALUE] = v;
        gatherScalar(this, into, ch, slot);
      }
    } else this.foldInto(ch, slot, v);
  }
  ch = chans[1] as Laned;
  if (n > 1) {
    const v = delta[ch.name];
    if (typeof v === 'number' && ch.scalar && ch.plain) {
      const into = this.into;
      if (into === null) {
        const values = ch.values;
        values[slot] = foldNumber(ch.op, values[slot] as number, v, arg[Arg.WEIGHT] as number);
      } else {
        arg[Arg.VALUE] = v;
        gatherScalar(this, into, ch, slot);
      }
    } else this.foldInto(ch, slot, v);
  }
  ch = chans[2] as Laned;
  if (n > 2) {
    const v = delta[ch.name];
    if (typeof v === 'number' && ch.scalar && ch.plain) {
      const into = this.into;
      if (into === null) {
        const values = ch.values;
        values[slot] = foldNumber(ch.op, values[slot] as number, v, arg[Arg.WEIGHT] as number);
      } else {
        arg[Arg.VALUE] = v;
        gatherScalar(this, into, ch, slot);
      }
    } else this.foldInto(ch, slot, v);
  }
  for (let i = 3; i < n; i++) {
    ch = chans[i] as Laned;
    const v = delta[ch.name];
    if (typeof v === 'number' && ch.scalar && ch.plain) {
      const into = this.into;
      if (into === null) {
        const values = ch.values;
        values[slot] = foldNumber(ch.op, values[slot] as number, v, arg[Arg.WEIGHT] as number);
      } else {
        arg[Arg.VALUE] = v;
        gatherScalar(this, into, ch, slot);
      }
    } else this.foldInto(ch, slot, v);
  }
}

/**
 * A motion's sample at the channel's own length, which its `fold` can tell poses apart by: the
 * buffer it was read into is as long as the widest motion any mix has played.
 */
function exactly(ch: Laned, xs: Float64Array): Float64Array {
  const n = ch.axes;
  if (xs.length === n) return xs;
  ch.exact ??= new Float64Array(n);
  for (let a = 0; a < n; a++) ch.exact[a] = xs[a] as number;
  return ch.exact;
}

/** Folds a motion sample's axes, kept apart from `foldInto` so neither reads two array kinds. */
export function foldRun<I, O>(this: Lanes<I, O>, ch: Laned, slot: number, xs: Float64Array): void {
  if (!ch.plain) {
    this.unplain(ch, slot, ch.scalar ? xs[0] : exactly(ch, xs));
    return;
  }
  const w = this.arg[Arg.WEIGHT] as number;
  const values = ch.values;
  const base = slot * ch.axes;
  foldAxes(ch.op, values, base, xs, 0, ch.axes, w);
}

/** Folds one channel's value into a subject's laned values, or its role, at `Arg.WEIGHT`. */
export function foldInto<I, O>(this: Lanes<I, O>, ch: Laned, slot: number, value: unknown): void {
  if (value === undefined) {
    if (
      ch.op === 'last' &&
      this.into === null &&
      this.rec?.bands &&
      !this.host.passes(true, this.arg[Arg.WEIGHT] as number)
    )
      this.gate(ch, slot);
    return;
  }
  checkReplacement(ch.channel, value);
  if (this.into !== null) {
    gatherInto(this, this.into, ch, slot, value);
    return;
  }
  if (!ch.plain && !this.unplain(ch, slot, value)) return;
  const w = this.arg[Arg.WEIGHT] as number;
  const values = ch.values;
  if (ch.scalar) {
    values[slot] = foldNumber(ch.op, values[slot] as number, value as number, w);
    return;
  }
  const base = slot * ch.axes;
  // Indexed as `vec`'s fold indexes it, so a typed array folds as an array does.
  let arr = Array.isArray(value) || ArrayBuffer.isView(value) ? (value as ArrayLike<number>) : null;
  if (ch.widen !== null && arr !== null) arr = ch.widen(arr, WIDENED);
  for (let a = 0; a < ch.axes; a++) {
    const v = arr === null ? ch.rest : (arr[a] ?? ch.rest);
    values[base + a] = foldNumber(ch.op, values[base + a] as number, v, w);
  }
}

/**
 * Whether a rest-less channel's contribution passes the band, for the record `one` is folding: the
 * general path's `apply` decides it from the same band state on the same record, so a subject
 * moving between the paths carries it.
 */
export function gate<I, O>(this: Lanes<I, O>, ch: Laned, slot: number): boolean {
  const w = this.arg[Arg.WEIGHT] as number;
  const lane = this.folding as Lane<I, O>;
  const rec = this.rec as Subject<unknown>;
  const i = lane.chans.indexOf(ch);
  const band = rec.bands?.[i] ?? 0;
  const on = this.host.passes(band === 0 ? undefined : band === 1, w);
  const next = on ? 1 : 2;
  if (band !== next) {
    if (!this.meeting) {
      this.late.push(slot);
      return false;
    }
    this.host.beforeBand(rec);
    const bands = rec.bands ?? new Uint8Array(lane.chans.length);
    rec.bands = bands;
    // A channel `writes` names twice crosses in every place it has: `indexOf` finds only the first.
    for (let j = i; j < bands.length; j++) if (lane.chans[j] === ch) bands[j] = next;
    this.host.banded(rec, slot);
  }
  return on;
}

/**
 * `foldInto` for a channel that is not plain, at `Arg.WEIGHT`. A rest-less one asks its band, and
 * true is a pass, which `foldInto` then folds; a rotation is folded here, so false.
 */
export function unplain<I, O>(this: Lanes<I, O>, ch: Laned, slot: number, value: unknown): boolean {
  if (ch.op === 'last') return this.gate(ch, slot);
  const w = this.arg[Arg.WEIGHT] as number;
  const values = ch.values;
  // An angle here and not through `turnInto`, where its weight would cross a call as a boxed double.
  if (ch.turn > 0) values[slot] = (values[slot] as number) + shortWay(value as number, ch.turn) * w;
  else if (ch.turns !== null && ch.op !== 'own')
    turnsInto(ch.turns, values, slot * ch.axes, value, ch.rest, w);
  else turnInto(ch, values, slot * ch.axes, value, w);
  return false;
}
