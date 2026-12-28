import { cover } from '../../../values/color/coverage.js';
import type { Curve } from '../../../values/motion/easing/easing.js';
import { closed } from '../../../values/motion/laws/closed.js';
import type { Placed } from '../../../values/motion/laws/spaces.js';
import type { Motions } from '../../../values/motion/motions.js';
import type { Scratch } from '../../../values/motion/patch.js';
import type { Subject } from '../../subject/subject.js';
import { clampWeight, passAt, phaseAt, weighed } from '../../time/clock.js';
import { isUnread } from '../../voice/records/held.js';
import type { Voice } from '../../voice/voice.js';
import { stampSignal } from '../keys/fill.js';
import { KeyRows } from '../keys/keyrows.js';
import { Arg, keepProbed, type Laned, Per, type Positions, Row, SPARSE } from '../lane.js';
import type { Lanes } from '../lanes.js';
import { grown } from '../subjects/grow.js';
import { bareRows, clock, Sampled, unbare } from './bare.js';
import { move } from './sample.js';

/** The law of a row that has none, a keys or fn voice's. */
export const none = new Float64Array(0);

/** Per row of a crowd's `hot`: what the fill reads of the row's voice and its current stretch. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
export const enum Hot {
  FLAGS = 0,
  NOW = 1,
  ELAPSED = 2,
  RATE = 3,
  /** The voice's weight, held to 0..1. */
  WEIGHT = 4,
  SEEKS = 5,
  EPOCH = 6,
  ID = 7,
  /**
   * A `Flag.READY` row's mix time from which its tween has landed, so a fill folds its `to` as it
   * stands; Infinity until `bareRows` sees it land at a positive rate. Unread on any other row.
   */
  LANDED = 8,
  /**
   * From here a motion row's run as its patch lays one out (`RunField`), so the patch can keep its
   * one run here rather than in a buffer of its own (`Motions.lodge`).
   */
  AT = 9,
  RUN_FLAGS = 10,
  MS = 11,
  /** `x0`, `v0` and `to`, `axes` numbers each. */
  X0 = 12,
}

/** A crowd row's flags, at `Hot.FLAGS`. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
export const enum Flag {
  /** The voice is playing: live, frozen or fading. */
  PLAYING = 1,
  /** Its weight and clock are `hot`'s: no fade in or out, rate ramp, subject ramp or kept state. */
  FAST = 2,
  /** Its stretch changed since `hot` copied it. */
  STALE = 4,
  /** `hot` holds its stretch, with nothing pending and no earlier stretch kept. */
  BARE = 8,
  /** A probe has met its subject, so its per-subject numbers are set. */
  PLACED = 16,
  /** Its samples fold as the channel's axes, a number for a number and an array for an array. */
  FOLDS = 32,
  /** Something on the voice changed since `hot` copied it. */
  VOICE = 64,
  /** The row's voice is a motion voice; otherwise its patch is keys or a stateless fn. */
  MOTION = 128,
  /** The voice freezes, or may run back past its end, so its clock is read from the voice. */
  FREEZES = 256,
  /** A keys row whose stops `keys` holds, at `Hot.AT`, with its duration at `Hot.X0` and passes at `Hot.MS`. */
  FLAT = 512,
  /** The row's patch is a tween. */
  TWEEN = 1024,
  /**
   * `bareRows` found its stretch numbered, its subject met and its sample `Sampled.BARE`; cleared
   * by `unbare` and `restale`, through which everything that undoes one of those goes.
   */
  READY = 2048,
}

/** The flags of a row `bareRows` takes, under `MASK`. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
const enum Bare {
  // biome-ignore lint/style/useLiteralEnumMembers: tsc folds the flags into a literal
  MASK = Flag.PLAYING |
    Flag.FAST |
    Flag.BARE |
    Flag.PLACED |
    Flag.FOLDS |
    Flag.VOICE |
    Flag.MOTION |
    Flag.FREEZES |
    Flag.FLAT |
    Flag.STALE |
    Flag.TWEEN,
  // biome-ignore lint/style/useLiteralEnumMembers: tsc folds the flags into a literal
  WANT = Flag.PLAYING | Flag.FAST | Flag.BARE | Flag.PLACED | Flag.FOLDS | Flag.MOTION | Flag.TWEEN,
}

/** Whether a row's flags let `bareRows` take it. */
export function bare(f: number): boolean {
  return (f & Bare.MASK) === Bare.WANT;
}

/**
 * Every laned voice on the same channels that reaches one subject, a row each, in voice order: the
 * per-subject numbers a lane keeps, and a copy of what a fill reads of the voice and, for a motion
 * voice, its patch, so a fill over 100k of them reads a few flat arrays instead of 100k voices,
 * lanes and patch buffers. Each copy is written when its source changes: the voice's by
 * `voiceChanged`, the stretch by `stretchChanged`.
 */
export class Crowd<I, O> implements Positions<I, O> {
  /** The subject number at each row. */
  list: number[] = [];
  /** `STRIDE` numbers per row, laid out as a lane's. */
  data = new Float64Array(0);
  hot = new Float64Array(0);
  readonly stride: number;
  samples = new Float64Array(0);
  deltas: (Record<string, unknown> | null)[] = [];
  records: (Subject<unknown> | undefined)[] = [];
  /** Each row's voice, undefined once it has left. */
  voices: (Voice<I, O> | undefined)[] = [];
  motions: (Motions<I> | undefined)[] = [];
  eases: (Curve | undefined)[] = [];
  /** Each row's patch law, one array shared by every row whose law is the same. */
  laws: Float64Array[] = [];
  idle = false;
  /** Where the crowd stops and starts filling, which `reline` keeps as the mean of its rows'. */
  readonly line = { ...SPARSE.crowd.large.tween };
  /** Where the fill now under way has reached. */
  cursor = 0;
  /** Rows whose voices have left, kept in place until the crowd is compacted or rebuilt. */
  dead = 0;
  /** Whether some row is `Flag.STALE`, for `freshen` to copy before the fill's loop. */
  stale = false;
  /** The rows marked stale since the last `freshen`, which checks each is still stale. */
  staleRows = new Set<number>();
  readonly xs: Float64Array;
  readonly vs: Float64Array;
  /** What a keys row reads into, folded before the next row reads. */
  readonly delta: Record<string, unknown> = {};
  /** The stops of its `Flag.FLAT` keys rows. */
  keys = new KeyRows();
  readonly scratch: Scratch = [];
  /** The last fill that ran the crowd's rows, and its `now`, which a `Sampled.BARE` row was sampled at. */
  bareFill = -1;
  activeBareFill = -1;
  activeBareNow = Number.NaN;
  bareNow = Number.NaN;

  /** Where in a row of `hot` its motion's space keeps the stretch's start placed. */
  readonly placedAt: number;
  constructor(
    readonly chans: Laned[],
    readonly axes: number,
    /** The space's {@link Placed} that the crowd's motion rows solve in, if one is. */
    readonly placed?: Placed,
  ) {
    this.placedAt = Hot.X0 + 3 * axes;
    this.stride = this.placedAt + (placed?.size ?? 0);
    this.xs = new Float64Array(axes);
    this.vs = new Float64Array(axes);
  }

  voiceAt(p: number): Voice<I, O> {
    return this.voices[p] as Voice<I, O>;
  }

  fix(p: number): void {
    unbare(this, p);
  }

  numbered(): void {}

  /** Marks row `p` to copy its stretch from its patch again before the next fill reads it. */
  restale(p: number, flags: number): void {
    this.hot[p * this.stride + Hot.FLAGS] = (flags | Flag.STALE) & ~Flag.READY;
    this.stale = true;
    this.staleRows.add(p);
  }

  /** Samples of another width than the channel's, which `samples` cannot hold, by row. */
  odd: Map<number, Float64Array> | null = null;

  keep(p: number, xs: Float64Array, n: number): void {
    if (n === this.axes) {
      for (let a = 0; a < n; a++) this.samples[p * n + a] = xs[a] as number;
      this.odd?.delete(p);
      return;
    }
    this.odd ??= new Map();
    this.odd.set(p, xs.slice(0, n));
  }

  kept(p: number, xs: Float64Array): void {
    const odd = this.odd?.get(p);
    if (odd !== undefined) {
      xs.set(odd);
      return;
    }
    const n = this.axes;
    for (let a = 0; a < n; a++) xs[a] = this.samples[p * n + a] as number;
  }

  motionAt(p: number): Motions<I> | undefined {
    return this.motions[p];
  }

  get size(): number {
    return this.list.length;
  }

  reserve(rows: number): void {
    if (rows * Row.STRIDE <= this.data.length) return;
    const cap = Math.max(rows, (this.data.length / Row.STRIDE) * 2, 16);
    this.data = grown(this.data, cap * Row.STRIDE);
    const old = this.hot;
    this.hot = grown(old, cap * this.stride);
    this.samples = grown(this.samples, cap * this.axes);
    for (let p = 0; p < this.list.length; p++) {
      const m = this.motions[p];
      const at = p * this.stride + Hot.AT;
      if (m?.lodgedIn(old, at)) m.relodge(this.hot, at);
    }
  }
}

/**
 * Sets a crowd's `line` to the mean of its rows' lines by kind, read from up to about 64 rows, and
 * between `SPARSE.crowd`'s sizes on the log of the crowd's.
 */
export function reline<I, O>(c: Crowd<I, O>): void {
  const { small, large } = SPARSE.crowd;
  const step = Math.max(1, Math.floor(c.size / 64));
  let stop = 0;
  let start = 0;
  let stopLarge = 0;
  let startLarge = 0;
  let n = 0;
  for (let p = 0; p < c.size; p += step) {
    const f = c.hot[p * c.stride + Hot.FLAGS] as number;
    const kind =
      (f & Flag.TWEEN) !== 0
        ? 'tween'
        : (f & Flag.MOTION) !== 0
          ? 'motion'
          : (f & Flag.FLAT) !== 0
            ? 'keys'
            : 'fn';
    stop += small[kind].stop;
    start += small[kind].start;
    stopLarge += large[kind].stop;
    startLarge += large[kind].start;
    n++;
  }
  if (n === 0) return;
  const w = Math.min(1, Math.max(0, Math.log10(c.size) - 3));
  c.line.stop = (stop + (stopLarge - stop) * w) / n;
  c.line.start = (start + (startLarge - start) * w) / n;
}

/** Runs every crowd's rows whose voices come before voice `id`, from where each crowd reached. */
export function crowdsUpTo<I, O>(lanes: Lanes<I, O>, id: number): void {
  if (!lanes.overlap) {
    for (const c of lanes.crowds) if (!c.idle && c.cursor < c.size) runCrowd(lanes, c, id);
    return;
  }
  // Crowds sharing a channel take turns in voice order, so a subject's rows fold as one crowd's do.
  for (;;) {
    let first: Crowd<I, O> | undefined;
    let a = id;
    let b = id;
    for (const c of lanes.crowds) {
      if (c.idle || c.cursor >= c.size) continue;
      const next = c.hot[c.cursor * c.stride + Hot.ID] as number;
      if (next < a) {
        b = a;
        a = next;
        first = c;
      } else if (next < b) b = next;
    }
    if (first === undefined) return;
    runCrowd(lanes, first, b);
  }
}

/** A crowd's rows from its cursor up to voice `id`, bare tweens in `bareRows`, others in `rows`. */
function runCrowd<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>, id: number): void {
  const list = c.list;
  const hot = c.hot;
  let p = c.cursor;
  for (;;) {
    p = bareRows(lanes, c, p, id);
    c.cursor = p;
    if (p >= list.length || (hot[p * c.stride + Hot.ID] as number) >= id) break;
    p = rows(lanes, c, p, id);
  }
  c.cursor = p;
}

/**
 * A crowd's rows from `first` up to voice `id`, until one `bareRows` takes after the first: what
 * `runMotion` does for a lane's subjects, reading each row's voice and stretch from `hot`, and
 * through `move` for whatever `hot` cannot answer, as `runMotion` does. Returns where it stopped.
 */
function rows<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>, first: number, id: number): number {
  const data = c.data;
  const hot = c.hot;
  const H = c.stride;
  const per = lanes.per;
  const arg = lanes.arg;
  const list = c.list;
  const ch = c.chans[0] as Laned;
  const n = c.axes;
  const fills = lanes.fills;
  const from = lanes.frameProbes;
  const probed = lanes.probes !== from;
  const now = lanes.now;
  const xs = c.xs;
  const vs = c.vs;
  const samples = c.samples;
  const coverage = ch.coverage?.axes === n ? ch.coverage : null;
  let p = first;
  for (; p < list.length; p++) {
    const h = p * H;
    if ((hot[h + Hot.ID] as number) >= id) break;
    let f = hot[h + Hot.FLAGS] as number;
    if (p > first && bare(f)) break;
    if (data[p * Row.STRIDE + Row.SAMPLED] === Sampled.BARE) unbare(c, p);
    if ((f & Flag.VOICE) !== 0) f = copyVoice(c, p, lanes.gain);
    if ((f & Flag.PLAYING) === 0 || (f & Flag.PLACED) === 0) continue;
    const slot = list[p] as number;
    const o = p * Row.STRIDE;
    const q = slot * Per.SLOT;
    keepProbed(data, o, per, q, fills);
    if (lanes.lately >= 0 && lanes.unread(slot)) continue;
    const record = c.records[p] as Subject<unknown>;
    const delay = data[o + Row.DELAY] as number;
    const fast = (f & Flag.FAST) !== 0;
    const voice = c.voices[p] as Voice<I, O>;
    const elapsedNow = fast ? clock(hot, h, now) : voice.elapsedAt(now);
    let elapsed = elapsedNow - delay;
    // Its freezes applied as `one` applies them, written out: a function for it stays out of line.
    // A row before its start asks whatever its flags, since a motion running back holds its first frame.
    if ((f & Flag.FREEZES) !== 0 || !(elapsed >= 0))
      elapsed = !(elapsed >= 0)
        ? voice.holdsFirstAt(now)
          ? 0
          : Number.NaN
        : elapsed > voice.span
          ? voice.hidesPastAt(now)
            ? Number.NaN
            : voice.freezesAfter
              ? voice.span
              : elapsed
          : elapsed;
    if (!(elapsed >= 0)) {
      data[o + Row.WEIGHT] = 0;
      continue;
    }
    let w: number;
    const signal = !fast && typeof voice.spec.weight === 'function';
    if (fast) w = hot[h + Hot.WEIGHT] as number;
    else if (signal) {
      // The envelope first: it may call out, and `signalled` reads `arg` as it starts.
      const fade = lanes.host.envelope(voice, data[o + Row.SINCE] as number);
      arg[Arg.ELAPSED] = elapsed;
      arg[Arg.PASS] = passAt(elapsed, voice.duration, voice.passes);
      arg[Arg.FADE] = fade;
      const weighed = lanes.signalled(voice, slot, record);
      if (list[p] !== slot || c.records[p] !== record || c.voices[p] !== voice) continue;
      if (!weighed) {
        data[o + Row.WEIGHT] = 0;
        continue;
      }
      f = hot[h + Hot.FLAGS] as number;
      w = arg[Arg.WEIGHT] as number;
    } else
      w =
        weighed(
          voice.weight,
          lanes.host.envelope(voice, data[o + Row.SINCE] as number),
          lanes.parting(voice, slot),
        ) * lanes.gain;
    data[o + Row.WEIGHT] = w;
    if ((f & Flag.FLAT) !== 0) {
      if (w > 0)
        c.keys.fold(
          hot[h + Hot.AT] as number,
          phaseAt(elapsed, hot[h + Hot.X0] as number, hot[h + Hot.MS] as number),
          c.chans,
          slot,
          w,
        );
      if (signal) stampSignal(record, now, voice.seeks);
      continue;
    }
    arg[Arg.ELAPSED] = elapsed;
    arg[Arg.DELAY] = delay;
    arg[Arg.WEIGHT] = w;
    if ((f & Flag.MOTION) === 0) {
      lanes.row(c, p, voice, slot);
      if (signal && voice.built !== null) stampSignal(record, now, voice.seeks);
      continue;
    }
    // Met as `runMotion` meets one.
    if (data[o + Row.MET] === 0) {
      const rec = c.records[p] as Subject<unknown>;
      const waits = elapsedNow - delay < 0;
      if (waits ? Number.isNaN(rec.probed) : isUnread(rec)) {
        lanes.late.push(slot);
        continue;
      }
      if (!waits) data[o + Row.MET] = 1;
    }
    if (!(w > 0)) {
      move(lanes, c, c.motions[p] as Motions<I>, p, slot, record);
      continue;
    }
    const ms = data[o + Row.MSLOT] as number;
    if (
      ms < 0 ||
      (f & (Flag.BARE | Flag.STALE)) !== Flag.BARE ||
      (probed &&
        ((per[q + Per.LANE_PROBE] as number) > from ||
          (per[q + Per.GENERAL_PROBE] as number) > from))
    ) {
      const run = c.motions[p] as Motions<I>;
      move(lanes, c, run, p, slot, c.records[p] as Subject<unknown>);
      // The first sample numbered the subject in the patch: copy its stretch from the next fill.
      if (ms < 0) c.restale(p, hot[h + Hot.FLAGS] as number);
      continue;
    }
    const space = (c.motions[p] as Motions<I>).space;
    const placed = c.placed;
    if (placed !== undefined && space !== null)
      placed.closed(
        c.laws[p] as Float64Array,
        c.eases[p],
        hot[h + Hot.AT] as number,
        hot[h + Hot.MS] as number,
        hot,
        h + c.placedAt,
        elapsed,
        xs,
        vs,
      );
    else if (space !== null)
      space.closed(
        c.laws[p] as Float64Array,
        c.eases[p],
        hot[h + Hot.AT] as number,
        hot[h + Hot.MS] as number,
        hot,
        h + Hot.X0,
        hot,
        h + Hot.X0 + n,
        hot,
        h + Hot.X0 + 2 * n,
        elapsed,
        xs,
        vs,
      );
    else
      closed(
        c.laws[p] as Float64Array,
        c.eases[p],
        n,
        hot[h + Hot.AT] as number,
        hot[h + Hot.MS] as number,
        hot,
        h + Hot.X0,
        hot,
        h + Hot.X0 + n,
        hot,
        h + Hot.X0 + 2 * n,
        elapsed,
        xs,
        vs,
      );
    if (coverage !== null) cover(coverage, xs, hot, h + Hot.X0, hot, h + Hot.X0 + 2 * n);
    for (let a = 0; a < n; a++) samples[p * n + a] = xs[a] as number;
    if (c.deltas[p] !== null) c.deltas[p] = null;
    data[o + Row.SAMPLED] = fills;
    data[o + Row.SEEKS] = hot[h + Hot.SEEKS] as number;
    // A vec with angle axes folds its sample as numbers too, though never bare: see `foldRun`.
    if ((f & Flag.FOLDS) !== 0 || ch.turns !== null) lanes.foldRun(ch, slot, xs);
    else lanes.foldInto(ch, slot, (c.motions[p] as Motions<I>).value(ms, xs));
  }
  return p;
}

/**
 * A keys or fn row's contribution, as `one` makes a lane position's, at the voice time, delay and
 * weight in `Arg`.
 */
export function row<I, O>(
  this: Lanes<I, O>,
  c: Crowd<I, O>,
  p: number,
  voice: Voice<I, O>,
  slot: number,
): void {
  const arg = this.arg;
  const elapsed = arg[Arg.ELAPSED] as number;
  const duration = voice.duration;
  arg[Arg.PHASE] = phaseAt(elapsed, duration, voice.passes);
  if (voice.built !== null) {
    if ((arg[Arg.WEIGHT] as number) > 0) this.foldKeys(voice, c.chans, slot);
    return;
  }
  const rec = c.records[p] as Subject<unknown>;
  if (Number.isNaN(rec.probed)) {
    this.late.push(slot);
    return;
  }
  arg[Arg.PASS] = passAt(elapsed, duration, voice.passes);
  this.call(voice, c.chans, rec, slot);
}

/**
 * Copies what a fill reads of a crowd row's voice into `hot`, its weight times the mix's `gain`;
 * returns the row's flags.
 */
function copyVoice<I, O>(c: Crowd<I, O>, p: number, gain: number): number {
  const v = c.voices[p] as Voice<I, O>;
  const h = p * c.stride;
  let f =
    (c.hot[h + Hot.FLAGS] as number) & ~(Flag.VOICE | Flag.PLAYING | Flag.FAST | Flag.FREEZES);
  if (v.state === 'live' || v.state === 'frozen' || v.state === 'fading') f |= Flag.PLAYING;
  // A keys or fn voice an owner holds can turn back with the owner, which copies it no more.
  if (
    v.freezesBefore ||
    v.freezesAfter ||
    (v.motion === undefined && (v.owner !== null || v.turns || v.hidesPast))
  )
    f |= Flag.FREEZES;
  if (
    v.ramp === null &&
    v.owner === null &&
    !((v.fade.in ?? 0) > 0) &&
    v.out === null &&
    v.back === null &&
    v.parts === null &&
    !v.keeping &&
    typeof v.spec.weight !== 'function'
  )
    f |= Flag.FAST;
  c.hot[h + Hot.NOW] = v.anchorNow;
  c.hot[h + Hot.ELAPSED] = v.anchorElapsed;
  c.hot[h + Hot.RATE] = v.rate;
  c.hot[h + Hot.WEIGHT] = clampWeight(v.weight) * gain;
  c.hot[h + Hot.SEEKS] = v.seeks;
  c.hot[h + Hot.FLAGS] = f;
  return f;
}

/**
 * Copies stale motion rows' stretches as a fill begins: inside `runCrowd`, once voices came and
 * went, TurboFan spent its inlining on the copy and stopped inlining every row's ease.
 */
export function freshen<I, O>(c: Crowd<I, O>): void {
  const hot = c.hot;
  const H = c.stride;
  const rows = c.staleRows;
  for (const p of rows) {
    if (p < c.list.length) {
      const h = p * H + Hot.FLAGS;
      const f = hot[h] as number;
      if ((f & Flag.STALE) !== 0) {
        // A row with no stretch yet is marked again once its first sample numbers it.
        const ms = c.data[p * Row.STRIDE + Row.MSLOT] as number;
        if ((f & Flag.MOTION) !== 0 && ms >= 0) copyStretch(c, p, ms);
        else hot[h] = f & ~Flag.STALE;
      }
    }
    rows.delete(p);
  }
  c.stale = false;
}

/** Copies a crowd row's current stretch from its patch into `hot`; returns the row's flags. */
function copyStretch<I, O>(c: Crowd<I, O>, p: number, ms: number): number {
  unbare(c, p);
  const run = c.motions[p] as Motions<I>;
  const h = p * c.stride;
  let f = (c.hot[h + Hot.FLAGS] as number) & ~(Flag.STALE | Flag.BARE | Flag.FOLDS);
  const ch = c.chans[0] as Laned;
  if (run.n === c.axes && run.stretchInto(ms, c.hot, h + Hot.AT)) {
    f |= Flag.BARE;
    const n = c.axes;
    const x = h + Hot.X0;
    if (c.placed !== undefined && run.space !== null)
      c.placed.place(
        c.laws[p] as Float64Array,
        c.hot,
        x,
        c.hot,
        x + n,
        c.hot,
        x + 2 * n,
        c.hot,
        h + c.placedAt,
      );
    if (run.scalar(ms) === ch.scalar && ch.plain) f |= Flag.FOLDS;
  }
  c.hot[h + Hot.FLAGS] = f;
  return f;
}
