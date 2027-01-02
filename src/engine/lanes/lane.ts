import type { Channel } from '../../types.js';
import type { Coverage } from '../../values/color/coverage.js';
import { isHostCurve } from '../../values/motion/easing/easing.js';
import { motionOf } from '../../values/motion/motion.js';
import type { Motions } from '../../values/motion/motions.js';
import type { Scratch } from '../../values/motion/patch.js';
import { doubles, type FoldAt, type Numeric, type Reuse, type Widen } from '../fold/channels.js';
import type { RoleTravel } from '../fold/roles/first.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';
import { unbareLane } from './crowd/bare.js';
import { grown, grownInts } from './subjects/grow.js';

/** One laned channel: its arithmetic, and every numbered subject's folded value, `axes` per subject. */
export interface Laned {
  name: string;
  /** Its value is a number, its rest a number; otherwise an array, which `vec(1)` is too. */
  scalar: boolean;
  op: Numeric['op'];
  /** Its values fold as its `op` alone: not through a band as `'last'` does, and not a rotation. */
  plain: boolean;
  /** A plain channel's values lerp straight across each axis, not through the channel's `lerp`. */
  straight: boolean;
  /** Each axis uses the stock numerical interpolation for keys. */
  linear: boolean;
  /** Widens a contribution to the channel's axes before it folds as numbers, as `ink`'s does. */
  widen: Widen | null;
  /** An angle's full turn, and 0 for any other channel. */
  turn: number;
  /**
   * A `vec` with angle axes: by axis, each angle's full turn and 0 for a straight axis. Null for
   * any other channel. Each angle axis takes the short way round.
   */
  turns: Float64Array | null;
  /** Where a motion on the channel moves colors with coverage; null for none. */
  coverage: Coverage | null;
  /** Role gathering keeps the first stack in its original representation. */
  rawStack?: boolean;
  /** How a role takes its members where the channel's `lerp` alone would not do. */
  role: RoleTravel | undefined;
  /** The channel, whose own `fold` and `lerp` an `'own'` lane calls. */
  channel: Channel<unknown>;
  /** Whether a copy may write over the array a pose holds for it. */
  reuse: Reuse;
  /** An `'own'` channel's `fold` made on the lane's numbers, which `turnInto` calls in its place. */
  foldAt: FoldAt | null;
  rest: number;
  axes: number;
  values: Float64Array;
  /** An array channel's rest, which a copy starts from as the general path's does. */
  start: readonly number[];
  /** Where a motion's sample is held at `axes` long for a channel folding by its own rule. */
  exact?: Float64Array;
  /** A copy of `start` is a spread of it: no `copy` of the channel's to call, no fields to keep. */
  spreads: boolean;
  /** Its place among the laned channels. */
  index: number;
}

/**
 * The laned voices sharing one role, in voice order, and what a fill gathers from them for each
 * subject before folding it in at the subject's first member: their summed weight, and per laned
 * channel the members' values lerped by share of weight and the weight taken into each.
 */
export interface Role<I, O> {
  readonly members: Lane<I, O>[];
  /** By subject number: the fill that last met it, the member it met first then, the summed weight. */
  met: Float64Array;
  first: Float64Array;
  sum: Float64Array;
  /** By laned channel, then subject number (times axes for `values`). */
  values: (Float64Array | undefined)[];
  taken: (Float64Array | undefined)[];
  raw: ((number[] | undefined)[] | undefined)[];
  /**
   * By laned angle channel, each member's value and weight by subject number times members, since
   * angles meet at their mean direction, which takes every member at once.
   */
  turnValues: (Float64Array | undefined)[];
  turnWeights: (Float64Array | undefined)[];
  /** No other laned or crowded voice falls between its members in voice order, as qualify found. */
  contiguous: boolean;
  /** This fill runs it a subject at a time at its first member's turn, folding each as it goes. */
  inline: boolean;
}

/**
 * Where each of a lane position's or crowd row's `STRIDE` numbers sits. The layouts are const
 * enums so tsc writes each member in as a number: V8 reads a const imported from another module on
 * every use, which cost the fills 10-20%.
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package
export const enum Row {
  STRIDE = 9,
  DELAY = 0,
  SINCE = 1,
  /** The weight the last fill gave the subject. */
  WEIGHT = 2,
  /** The weight a fill gave it the last time a probe read it from the lane. */
  PROBED = 3,
  MSLOT = 4,
  /** For a motion voice, the last fill that sampled the subject, and the voice's seeks then. */
  SAMPLED = 5,
  SEEKS = 6,
  /** 1 once the general path has made the voice's first call for the subject, which never undoes. */
  MET = 7,
  /** The latest fill to prepare this row to write a new weight. */
  WEIGHED = 8,
}

/**
 * Keeps the weight a probe read from the last fill as `Row.PROBED`, for `weightOf`, before a fill
 * writes the position's new weight; reads `per` only where the copy could change a bit.
 */
export function keepProbed(
  data: Float64Array,
  o: number,
  per: Float64Array,
  q: number,
  fills: number,
): void {
  const w = data[o + Row.WEIGHT] as number;
  if (
    (w !== data[o + Row.PROBED] || w === 0) &&
    (data[o + Row.WEIGHED] as number) <= (per[q + Per.LANE_FILL] as number)
  )
    data[o + Row.PROBED] = w;
  data[o + Row.WEIGHED] = fills;
}

/** The live weight still holds the last probe until the row is ready to overwrite it. */
export function probedWeight(data: Float64Array, o: number, fill: number): number | undefined {
  return data[o + ((data[o + Row.WEIGHED] as number) <= fill ? Row.WEIGHT : Row.PROBED)];
}

/** What `begin` found: the general path, or lanes filled. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package
export const enum Begin {
  GENERAL = 0,
  READY = 1,
}

/**
 * Where each number a fill hands from one of its methods to the next sits in `Lanes.arg`. Passed as
 * an argument, a double is boxed wherever V8 does not inline the call: 16 bytes a number a subject
 * (bench/allocs.mjs, 2026-10-09). The caller writes them just before the call, and the callee reads
 * them before it calls anything else.
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package
export const enum Arg {
  /** The weight to fold at. */
  WEIGHT = 0,
  /** The subject's voice time, its freezes applied. */
  ELAPSED = 1,
  PHASE = 2,
  PASS = 3,
  DELAY = 4,
  /** The voice's own fade, for `signalled`. */
  FADE = 5,
  /**
   * The fill and voice time a lane's subjects share since it last placed one, numbered once per
   * placing; NaN where the caller shares none. A setting already filled under it skips its per-lane fields.
   */
  MARK = 6,
  /** A number a delta gave, for `gatherScalar`. */
  VALUE = 7,
  /** A weight signal's read, before the voice's own weight, from `laneBase`. */
  BASE = 8,
  SIZE = 9,
}

/** Where each of a subject's `SLOT` numbers in `Lanes.per` sits. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package
export const enum Per {
  SLOT = 8,
  FILLED = 0,
  /**
   * The latest epoch a probe has checked the subject against; or, as `-1 - e`, that a voice naming
   * it started after epoch `e`, so its next probe checks it against everything since `e`.
   */
  SEEN = 1,
  IDLE = 2,
  LANE_PROBE = 3,
  GENERAL_PROBE = 4,
  LANE_FILL = 5,
  /** The mix time a probe last read the subject from the lanes, and the last such time before that one. */
  LANE_TIME = 6,
  LANE_BEFORE = 7,
}

/** Stamps the subject whose numbers start at `o` as read from the lanes at `now`. */
export function stampRead(per: Float64Array, o: number, now: number): void {
  const was = per[o + Per.LANE_TIME] as number;
  if (was === now) return;
  per[o + Per.LANE_BEFORE] = was;
  per[o + Per.LANE_TIME] = now;
}

/** Where a lane widens a contribution, read at once and never kept. */
export const WIDENED = doubles(5, 0);

/**
 * Below what share of its subjects probed last frame a lane stops filling, and above what share it
 * fills again; between the two it keeps doing what it did, so a host near the line does not flip
 * every frame. Measured at 10k and 1k subjects (2026-10-02, one local machine): filling breaks even
 * with probing through the general path at about 19% probed for keys at both sizes, 71-77% for a
 * spring, and 63% (1k) to about 100% (10k) for a stateless fn.
 *
 * A crowd's line is the mean of its rows' `crowd` lines by the row's kind, at 1,000 rows (`small`)
 * and 10,000 (`large`), read between the two on the log of its size and held at either end. Crowds
 * break even far lower (bench/sparse.mjs, 2026-11-21), at 1k and 10k: tweens at 16-17% and 13%,
 * other motion such as a spring at 6-7%, keys at 4-5%, and a fn at 11-12%. Only the tween line
 * reads better apart by size; the others measured no better for it.
 */
export const SPARSE = {
  keys: { stop: 0.15, start: 0.25 },
  other: { stop: 0.6, start: 0.8 },
  crowd: {
    small: {
      tween: { stop: 0.17, start: 0.25 },
      motion: { stop: 0.07, start: 0.12 },
      keys: { stop: 0.04, start: 0.08 },
      fn: { stop: 0.12, start: 0.2 },
    },
    large: {
      tween: { stop: 0.13, start: 0.22 },
      motion: { stop: 0.07, start: 0.12 },
      keys: { stop: 0.04, start: 0.08 },
      fn: { stop: 0.12, start: 0.2 },
    },
  },
};

/** What pacing reads and sets: a lane's or a crowd's subjects, idle state and per-position numbers. */
export interface Paced {
  list: number[];
  idle: boolean;
  readonly line: { stop: number; start: number };
  data: Float64Array;
}

/**
 * Where a motion voice's per-subject numbers live, by position: a lane of one voice, or a crowd
 * of single-subject voices, whose positions each belong to a voice of their own.
 */
export interface Positions<I, O> {
  /** The subject number at each position. */
  readonly list: number[];
  records: (Subject<unknown> | undefined)[];
  /** `STRIDE` numbers per position. */
  data: Float64Array;
  /** Each position's last delta, built from its kept sample only when asked. */
  deltas: (Record<string, unknown> | null)[];
  /** Keeps a position's sample, `n` numbers from `xs`. */
  keep(p: number, xs: Float64Array, n: number): void;
  /** Reads a position's kept sample back into `xs`. */
  kept(p: number, xs: Float64Array): void;
  chans: Laned[];
  voiceAt(p: number): Voice<I, O>;
  /** Makes position `p`'s sample and its stamps hold what its last fill gave it. */
  fix(p: number): void;
  /** Position `p`'s subject has number `ms` in its voice's motion patch. */
  numbered(p: number, ms: number): void;
  motionAt(p: number): Motions<I> | undefined;
}

/** Subject numbers may be dense across the mix or sparse within a single lane. */
class PositionIndex {
  private dense = new Int32Array(0);
  private sparse: Map<number, number> | null = null;
  private extent = 0;
  private extentDirty = false;

  get capacity(): number {
    return this.sparse?.size ?? this.dense.length;
  }

  get(slot: number): number {
    if (slot < this.dense.length) return (this.dense[slot] ?? 0) - 1;
    return this.sparse?.get(slot) ?? -1;
  }

  reserve(cap: number): void {
    if (cap <= this.dense.length) return;
    const sparse = this.sparse;
    if (sparse === null) this.dense = grownInts(this.dense, cap);
    else {
      const dense = new Int32Array(cap);
      for (const [slot, position] of sparse) dense[slot] = position + 1;
      this.dense = dense;
      this.sparse = null;
      this.extent = 0;
      this.extentDirty = false;
    }
  }

  set(slot: number, position: number, count: number): void {
    const dense = this.dense;
    if (slot < dense.length) {
      dense[slot] = position + 1;
      return;
    }
    const budget = 2 * Row.STRIDE * count;
    if (this.extentDirty && slot + 1 <= budget && this.extent > budget) {
      this.extent = 0;
      for (const key of this.sparse?.keys() ?? []) this.extent = Math.max(this.extent, key + 1);
      this.extentDirty = false;
    }
    const size = Math.max(slot + 1, this.extent);
    if (size <= budget) {
      this.reserve(Math.max(size, Math.min(budget, Math.max(dense.length * 2, 64))));
      this.dense[slot] = position + 1;
    } else {
      let sparse = this.sparse;
      if (sparse === null) {
        sparse = new Map();
        for (let i = 0; i < dense.length; i++) {
          const p = dense[i] as number;
          if (p !== 0) sparse.set(i, p - 1);
        }
        this.sparse = sparse;
        this.dense = new Int32Array(0);
      }
      this.extent = size;
      sparse.set(slot, position);
    }
  }

  delete(slot: number): void {
    if (slot < this.dense.length) this.dense[slot] = 0;
    else if (this.sparse?.delete(slot) && slot + 1 === this.extent) this.extentDirty = true;
  }
}

/**
 * What one laned voice keeps per subject it reaches, by position in `list`. A subject gets a
 * position when a probe of it first finds the voice playing, which is when the general path first
 * sees it too.
 */
export class Lane<I, O> implements Positions<I, O> {
  /** The subject number at each position. */
  readonly list: number[] = [];
  /** By subject number, its position plus one, 0 where it has none. */
  private readonly at = new PositionIndex();
  /** Whether too few of its subjects were probed lately to fill it: theirs take the general path. */
  idle = false;
  /** The lines it goes idle and busy at, by its patch form. */
  readonly line: { stop: number; start: number };
  /**
   * When the voice started playing on its lane, in the order lanes did; 0 while it waits. A subject
   * checked against every lane up to some epoch has met this one if this one's is no later.
   */
  epoch = 0;
  /** The lanes' probe count when it was made: a probe no later read its subject elsewhere. */
  made = 0;
  /**
   * Per position, `STRIDE` numbers side by side, so one subject's are one read from memory: its
   * delay, its `since`, its weight at the last fill, its weight at the last fill a probe read, a
   * motion patch's own number for it (-1 until asked), and the fill and seeks of its last sample.
   */
  data = new Float64Array(0);
  records: (Subject<unknown> | undefined)[] = [];
  /**
   * For a motion voice, per position, the delta its last sample made; null where that sample was
   * kept only in `samples`, until a probe asks for it.
   */
  deltas: (Record<string, unknown> | null)[] = [];
  /** For a motion voice, per position, its last sample's value on each of `axes` axes. */
  samples = new Float64Array(0);
  /**
   * Per position sampled bare, a voice time less its delay at which `runMotion` saw its tween
   * landed: it is landed at any later one while it stays bare. Infinity until seen landed.
   */
  landed = new Float64Array(0);
  axes = 0;
  /** What a keys read writes into, reused across subjects. */
  readonly delta: Record<string, unknown> = {};
  /** The arrays keyed reads interpolate into. Reads reentering a lane fold use general scratch. */
  readonly scratch: Scratch = [];
  /** The laned channel of each channel the voice writes, in `writes` order. */
  chans: Laned[] = [];
  /** The value read for each of `chans`, for the subject being folded. */
  values: unknown[] = [];
  /** A keys read's `values` as numbers, each channel's axes side by side, and how each folds. */
  nums = new Float64Array(0);
  kinds = new Uint8Array(0);
  /**
   * Within one fill, the last elapsed placed and the last `since` weighed, with what they gave, so
   * subjects sharing a delay or a start share the arithmetic: the same inputs give the same bits.
   */
  placed = false;
  placedAt = 0;
  phase = 0;
  pass = 0;
  read = false;
  readAt = 0;
  /** A weight callback can change what a host easing returns between subjects. */
  readonly memoKeys: boolean;
  weighed = false;
  weighedSince = 0;
  fade = 1;
  /** Whether its envelope is 1 for every subject this fill: no fade out, and no fade in or all climbed. */
  flat = false;
  /**
   * The latest `Row.SINCE` any position was given, or NaN once one was given NaN: once its fade in
   * is over every earlier one's is, so a fill past it weighs every subject alike.
   */
  latestSince = Number.NEGATIVE_INFINITY;
  /** The fill that last ran it, so what it remembers within one fill is that fill's. */
  ran = -1;
  /** The voice's clock at this fill, set before `one` runs its subjects. */
  elapsedNow = 0;
  /** A motion patch's state, which the lane samples in place of calling the patch. */
  readonly motion: Motions<I> | undefined;
  /** By the motion patch's number for a subject, its position plus one, 0 where it has none. */
  private readonly byMotion = new PositionIndex();
  /** The last fill `runMotion` ran, and its voice time and seeks, which a `Sampled.BARE` position was sampled at. */
  bareFill = -1;
  bareElapsed = Number.NaN;
  bareSeeks = Number.NaN;
  /** The role its voice shares, gathered before the voices are folded in order. */
  group: Role<I, O> | null = null;
  /** The `Arg.MARK` it was last placed under, for a role run a subject at a time to put back. */
  mark = Number.NaN;
  /** Whether it took every subject when it opened, so a fill makes each one's first call. */
  every = false;
  /** Its voice's id alone, the list a subject owes when only this voice's sample waits for it. */
  alone: number[] = [];
  /** The fill `owableAlone` last answered for, and its answer. */
  aloneFill = -1;
  aloneOwable = false;

  voiceAt(): Voice<I, O> {
    return this.voice;
  }

  fix(p: number): void {
    unbareLane(this, p);
  }

  numbered(p: number, ms: number): void {
    this.byMotion.set(ms, p, this.expected);
  }

  /** Position `p`'s number in its motion patch, if it has one, no longer leads to it. */
  unnumber(p: number): void {
    const ms = this.data[p * Row.STRIDE + Row.MSLOT] as number;
    if (ms >= 0 && this.byMotion.get(ms) === p) this.byMotion.delete(ms);
  }

  positionOfMotion(ms: number): number {
    return this.byMotion.get(ms);
  }

  /** Room in `samples` for `count` positions of `n` numbers each, kept from before where `n` is. */
  room(count: number, n: number): void {
    if (this.axes !== n) {
      this.axes = n;
      this.samples = new Float64Array(0);
    }
    if (count * n > this.samples.length)
      this.samples = grown(this.samples, Math.max(count, (this.samples.length / n) * 2, 4) * n);
  }

  keep(p: number, xs: Float64Array, n: number): void {
    this.room(p + 1, n);
    for (let a = 0; a < n; a++) this.samples[p * n + a] = xs[a] as number;
  }

  kept(p: number, xs: Float64Array): void {
    const n = this.axes;
    for (let a = 0; a < n; a++) xs[a] = this.samples[p * n + a] as number;
  }

  motionAt(): Motions<I> | undefined {
    return this.motion;
  }

  constructor(readonly voice: Voice<I, O>) {
    this.motion = motionOf<I>(voice.patch);
    this.line = voice.built !== null ? SPARSE.keys : SPARSE.other;
    this.memoKeys =
      typeof voice.spec.weight !== 'function' ||
      !voice.built?.tracks.some(
        (track) =>
          isHostCurve(track.path?.ease) || track.all.some((point) => isHostCurve(point.ease)),
      );
  }

  positionOf(slot: number): number {
    return this.at.get(slot);
  }

  private get expected(): number {
    return Math.max(this.voice.named?.size ?? 0, this.list.length);
  }

  /**
   * Room for `n` positions and subject numbers below `cap`, for a voice that reaches every subject:
   * grown as it met them, a voice replaced every frame regrew both from nothing each frame.
   */
  reserve(n: number, cap: number): void {
    if (n * Row.STRIDE > this.data.length) {
      this.data = grown(this.data, n * Row.STRIDE);
      this.landed = grown(this.landed, n);
    }
    this.at.reserve(cap);
  }

  /** Gives a subject the voice reaches a position, from what its record fixed on first sight. */
  add(slot: number, held: Subject<unknown>): void {
    const p = this.list.length;
    this.list.push(slot);
    this.at.set(slot, p, this.expected);
    if ((p + 1) * Row.STRIDE > this.data.length) {
      const rows = Math.max(p + 1, (this.data.length / Row.STRIDE) * 2, 4);
      this.data = grown(this.data, rows * Row.STRIDE);
      this.landed = grown(this.landed, rows);
    }
    const o = p * Row.STRIDE;
    this.data[o + Row.DELAY] = held.delay;
    this.data[o + Row.SINCE] = held.shown;
    this.noteSince(held.shown);
    this.data[o + Row.WEIGHT] = 0;
    this.data[o + Row.PROBED] = 0;
    this.data[o + Row.WEIGHED] = 0;
    this.data[o + Row.MSLOT] = -1;
    this.data[o + Row.SAMPLED] = -1;
    this.data[o + Row.MET] = 0;
    this.records[p] = held;
    this.deltas[p] = null;
  }

  /** The subject numbered `from` is numbered `to` now, a number no position holds: same position. */
  renumber(from: number, to: number): void {
    const p = this.positionOf(from);
    if (p < 0) return;
    this.list[p] = to;
    this.at.delete(from);
    this.at.set(to, p, this.expected);
  }

  /**
   * Takes a position's `Row.SINCE` into `latestSince`. One later than every other, met mid-fill, may
   * still be climbing a fade in this fill weighed flat without it.
   */
  noteSince(shown: number): void {
    if (!(shown <= this.latestSince)) {
      this.latestSince = Number.isNaN(this.latestSince) ? Number.NaN : shown;
      if ((this.voice.fade.in ?? 0) > 0) this.flat = false;
    }
  }

  /** A subject lost its number: the last position moves into its place. */
  remove(slot: number): void {
    const p = this.positionOf(slot);
    if (p < 0) return;
    const last = this.list.length - 1;
    this.unnumber(p);
    if (p !== last) {
      const number = this.data[last * Row.STRIDE + Row.MSLOT] as number;
      if (number >= 0 && this.byMotion.get(number) === last)
        this.byMotion.set(number, p, this.expected);
      const moved = this.list[last] as number;
      this.list[p] = moved;
      this.at.set(moved, p, this.expected);
      this.data.copyWithin(p * Row.STRIDE, last * Row.STRIDE, (last + 1) * Row.STRIDE);
      this.landed[p] = this.landed[last] as number;
      this.records[p] = this.records[last];
      this.deltas[p] = this.deltas[last] ?? null;
      const n = this.axes;
      if (n > 0) this.samples.copyWithin(p * n, last * n, (last + 1) * n);
    }
    this.list.pop();
    this.at.delete(slot);
    this.records[last] = undefined;
    this.deltas[last] = null;
  }
}
