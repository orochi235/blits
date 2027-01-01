import type { Mixer } from '../engine/mix/mixer.js';
import { phaseOf } from '../engine/voice/phase.js';
import type { Voice } from '../engine/voice/voice.js';
import { curveData, straight } from '../values/motion/easing/easing.js';
import { type Answer, type Answers, delayAnchorOf, varies } from './answers.js';
import { pointLows, splitCurve } from './curve-row.js';
import { type Laid, lay, moved } from './lay.js';
import { type Levels, levelsOf } from './levels.js';
import { Origins } from './origins.js';
import type { Entry } from './region.js';
import { type GpuBuffer, type GpuCommandEncoder, type GpuDevice, Usage } from './webgpu.js';
import { NONE } from './wgsl/timing.js';

/** Where a voice's timing block sits in `persub`, in f32s; NONE for a part it has none of. */
export interface TimingSlot {
  /** Its delays: one per level where `codes` is set, else one per subject. */
  readonly delays: number;
  /** The f64 voice time subtracted from each delay before upload. */
  readonly delayAnchor: number;
  /** Low parts of the packed delays, by the same level. */
  readonly delayError: number;
  /** Absolute lag levels, sharing `delays` when there is no rebase. */
  readonly lags: number;
  readonly mask: number;
  /** Its fade-in origins, less `anchor`, laid as `delays` are. */
  readonly shown: number;
  /** Low parts of the packed fade-in origins, by the same level. */
  readonly shownError: number;
  /** Each subject's level, a u16, two to a u32; NONE where each subject is its own level. */
  readonly codes: number;
  /** The mix time `shown` counts from (f64; never sent to the GPU itself). */
  readonly anchor: number;
  /** The latest subject's fade-in origin, f64: the fade is done for all once `end - latest >= fade in`. */
  readonly latest: number;
}

/** Where a subject's fade-in stops advancing, as the voice starts to fade out. */
export function fadeEnd<I, O>(voice: Voice<I, O>, now: number): number {
  const out = voice.out;
  return out !== null && !out.rest && out.at < now ? out.at : now;
}

/** A staggered fade's optional curve, stored in the values buffer beside the voice. */
function fadeCurve<I>(voice: Voice<I, unknown>, answer: Answer): readonly number[] | undefined {
  if (answer.delays === null || (voice.fade.in ?? 0) <= 0 || straight(voice.ease)) return undefined;
  return curveData(voice.ease);
}

/** Values buffer space for a staggered fade curve and its point residuals. */
export function fadeCurveSize<I>(voice: Voice<I, unknown>, answer: Answer): number {
  const curve = fadeCurve(voice, answer);
  return curve === undefined ? 0 : curve.length + pointLows(curve);
}

/**
 * f32s a voice's timing block takes: a delay per level, its reach mask where some registered
 * subject is not reached, a fade-in origin per level where it `fades` in, and each subject's level.
 */
export function sizeOf(answer: Answer, fades: boolean, duration: number): number {
  const { delays, reach } = answer;
  const levels = delays === null ? null : levelsOf(delays);
  const k = levels?.values.length ?? 0;
  const absolute = levels !== null && delayAnchorOf(answer, duration) !== 0;
  return (absolute ? 3 : 2) * k + (reach?.length ?? 0) + (fades ? 2 * k : 0) + codeWords(levels);
}

/** u32s a block's level codes take. */
const codeWords = (levels: Levels | null): number =>
  levels?.codes == null ? 0 : levels.codes.length >>> 1;

/**
 * Bytes of level codes past which a block's codes go up once into a buffer of their own, copied
 * into `persub` on the GPU wherever the block is laid.
 */
const OWN = 1 << 16;

enum Dirty {
  NONE = 0,
  SHOWN = 1,
  ALL = 2,
}

/**
 * One voice's timing block for one `register`: its f32s, and the f64 origins they are made from.
 * Origins, `early` and reach follow from a subject's delay alone, so all are kept per level.
 */
class Block {
  /** The levels' delays, the reach mask, and the levels' origins; the codes follow it in `persub`. */
  readonly data: Float32Array;
  /** Where the origins start in `data`; -1 for none. */
  private readonly at: number;
  readonly levels: Levels | null;
  /** Per level, 1 where its subjects' records would be on the voice's `early` list. */
  private readonly early: Uint8Array | null;
  /** How many levels' records would be on `early`. */
  private listed = 0;
  /** Per level, the subjects' fade-in origin. */
  private readonly shown: Float64Array | null;
  /** Per level, 1 where some subject at it is reached; null where every subject is. */
  private readonly reached: Uint8Array | null;
  /** Set where an origin moved since `data` last took them, so the next `place` lays them again. */
  private stale = false;
  /** The voice's fade curve as `blits_ease` reads it, where it fades its origins in on one. */
  readonly curve: Float32Array | null;
  anchor: number;
  latest = Number.NEGATIVE_INFINITY;
  dirty = Dirty.ALL;
  /** The voice's `seeks` when this was made: a seek puts its records back, which origins follow. */
  readonly seeks: number;
  private readonly delayAnchor: number;
  private readonly lags: number;

  constructor(
    mix: Mixer<unknown, unknown>,
    readonly voice: Voice<unknown, unknown>,
    readonly answer: Answer,
    now: number,
  ) {
    const { delays, reach } = answer;
    const fades = (voice.fade.in ?? 0) > 0;
    this.seeks = voice.seeks;
    const levels = delays === null ? null : levelsOf(delays);
    this.levels = levels;
    const k = levels?.values.length ?? 0;
    const words = reach?.length ?? 0;
    this.delayAnchor = levels === null ? 0 : delayAnchorOf(answer, voice.duration);
    const end = 2 * k + words + (fades ? 2 * k : 0);
    // Authored lag must round from the original delay. Letting WGSL reconstruct it from
    // the rebased parts can round twice, even with compensated arithmetic.
    this.lags = this.delayAnchor === 0 ? 0 : end;
    this.data = new Float32Array(end + (this.lags === 0 ? 0 : k));
    if (levels !== null)
      for (let l = 0; l < k; l++) {
        const delay = (levels.values[l] as number) - this.delayAnchor;
        this.data[l] = delay;
        this.data[k + words + l] = delay - (this.data[l] as number);
        if (this.lags !== 0) this.data[this.lags + l] = levels.values[l] as number;
      }
    if (reach !== null) new Uint32Array(this.data.buffer).set(reach, k);
    this.at = levels !== null && fades ? 2 * k + words : -1;
    const curve = fadeCurve(voice, answer);
    this.curve = curve === undefined ? null : Float32Array.from(splitCurve(curve));
    this.anchor = now;
    if (this.at < 0 || levels === null) {
      this.early = null;
      this.shown = null;
      this.reached = null;
      return;
    }
    const { values, codes } = levels;
    this.early = new Uint8Array(k);
    this.shown = new Float64Array(k);
    const at = new Origins(mix, voice);
    for (let l = 0; l < k; l++) {
      const since = at.since(values[l] as number);
      const early = since <= now ? 0 : 1;
      this.early[l] = early;
      this.listed += early;
      this.shown[l] = at.shown(since);
    }
    if (reach === null) this.reached = null;
    else {
      const reached = new Uint8Array(k);
      const n = delays?.length ?? 0;
      for (let i = 0; i < n; i++)
        if ((((reach[i >>> 5] as number) >>> (i & 31)) & 1) === 1)
          reached[codes === null ? i : (codes[i] as number)] = 1;
      this.reached = reached;
    }
    this.lay(fadeEnd(voice, now));
  }

  /** f32s the block takes in `persub`: `data`, then the codes. */
  get size(): number {
    return this.data.length + codeWords(this.levels);
  }

  /**
   * The voice's clock changed at `now`: the listed origins count from where the clock now puts
   * them, and stay listed while still ahead of `now`, as `reorigin` moves its `early` records.
   */
  reorigin(mix: Mixer<unknown, unknown>, now: number): void {
    const { early, shown, levels } = this;
    if (early === null || shown === null || levels === null || this.listed === 0) return;
    const { values } = levels;
    const at = new Origins(mix, this.voice);
    for (let l = 0; l < early.length; l++) {
      if (early[l] === 0) continue;
      const s = at.since(values[l] as number);
      // A motion voice's record stays listed until read past its origin, which the GPU never does.
      if (this.voice.motion === undefined && s <= now) {
        early[l] = 0;
        this.listed--;
      }
      shown[l] = at.shown(s);
      this.stale = true;
    }
  }

  /** Keeps fade origins near the end of the envelope so f32 preserves short fades after long waits. */
  follow(now: number, reduced: boolean): void {
    const end = fadeEnd(this.voice, now);
    const fading = this.shown !== null && !reduced && end - this.latest < (this.voice.fade.in ?? 0);
    if (!this.stale && (!fading || end === this.anchor)) return;
    this.lay(end);
    if (this.dirty === Dirty.NONE) this.dirty = Dirty.SHOWN;
  }

  slotAt(offset: number): TimingSlot {
    const { levels, data } = this;
    const k = levels?.values.length ?? 0;
    return {
      delays: levels !== null ? offset : NONE,
      delayAnchor: this.delayAnchor,
      delayError: levels === null ? NONE : offset + k + (this.answer.reach?.length ?? 0),
      lags: levels === null ? NONE : offset + this.lags,
      mask: this.answer.reach !== null ? offset + k : NONE,
      shown: this.at >= 0 ? offset + this.at : NONE,
      shownError: this.at >= 0 ? offset + this.at + k : NONE,
      codes: levels?.codes == null ? NONE : offset + data.length,
      anchor: this.anchor,
      latest: this.latest,
    };
  }

  /** Registered subject `row`'s fade-in origin, a mix time; NaN where the block keeps none. */
  originAt(row: number): number {
    const { shown, levels } = this;
    if (shown === null || levels === null) return Number.NaN;
    const codes = levels.codes;
    return shown[codes === null ? row : (codes[row] as number)] ?? Number.NaN;
  }

  /** The origins' range in `data`, in f32s. */
  get range(): [number, number] {
    return [this.at, this.lags === 0 ? this.data.length : this.lags];
  }

  /**
   * Writes all of the block at `offset` in f32s: `data`, then the codes, which never change,
   * copied from `sent` where they have a buffer of their own.
   */
  write(
    device: GpuDevice,
    enc: GpuCommandEncoder,
    buffer: GpuBuffer,
    offset: number,
    sent: GpuBuffer | null,
  ): void {
    const { data } = this;
    if (data.length > 0) device.queue.writeBuffer(buffer, offset * 4, data);
    const codes = this.levels?.codes;
    if (codes == null || codes.length === 0) return;
    const at = (offset + data.length) * 4;
    if (sent !== null) enc.copyBufferToBuffer(sent, 0, buffer, at, codes.byteLength);
    else device.queue.writeBuffer(buffer, at, codes);
  }

  private lay(now: number): void {
    const shown = this.shown as Float64Array;
    const { data, at, reached } = this;
    let latest = Number.NEGATIVE_INFINITY;
    for (let l = 0; l < shown.length; l++) {
      const s = shown[l] as number;
      const elapsed = s - now;
      const high = Math.fround(elapsed);
      data[at + l] = high;
      data[at + shown.length + l] = Number.isFinite(high) ? elapsed - high : 0;
      if ((reached === null || reached[l] === 1) && s > latest) latest = s;
    }
    this.anchor = now;
    this.latest = latest;
    this.stale = false;
  }
}

/**
 * The GPU side's timing blocks, one per staggered or partial voice it folds, laid end to end in
 * `persub` after the mirrors, in voice order: `[delays: n f32][mask: ceil(n/32) u32][delay errors: n f32][shown: n f32]`,
 * each part only where the voice needs it.
 */
export class Timings {
  private readonly by = new Map<Voice<unknown, unknown>, Block>();
  private placed: Laid<Block>[] = [];
  /** Set where `placed` moved since the last upload, so all of it is written next. */
  private moved = true;
  /** The mix whose clock changes this hears, and the `reorigined` hook it set there. */
  private hooked: Mixer<unknown, unknown> | null = null;
  private hook: Mixer<unknown, unknown>['reorigined'] = null;
  /**
   * Level codes past `OWN` bytes in a buffer of their own, each kept until its voice is over or
   * its block lays other levels.
   */
  private readonly sent = new Map<Voice<unknown, unknown>, { buffer: GpuBuffer; levels: Levels }>();
  /** f32s the blocks take. */
  length = 0;

  /** Lets go of every block; called from `GpuSide.subjects`. */
  clear(destroy = true): void {
    if (destroy) for (const s of this.sent.values()) s.buffer.destroy();
    this.sent.clear();
    this.by.clear();
    this.placed = [];
    this.moved = true;
    this.length = 0;
  }

  /** Lets go of every block and codes buffer, and stops hearing the mix's clock changes. */
  close(destroy: boolean): void {
    this.clear(destroy);
    const m = this.hooked;
    if (m !== null && m.reorigined === this.hook) m.reorigined = null;
    this.hooked = null;
    this.hook = null;
  }

  /**
   * Works out the levels of a voice cued with a named stagger, and sends its codes up where they
   * take a buffer of their own, so the frame it starts in does neither.
   */
  stage<I>(device: GpuDevice, voice: Voice<I, unknown>): void {
    this.pruneSent();
    const ordered = voice.named?.ordered;
    if (ordered != null) this.sentOf(device, levelsOf(ordered), voice as Voice<unknown, unknown>);
  }

  /** Lets go of the blocks of a frame that folds nothing, and the codes of voices since over. */
  unplace(): void {
    this.by.clear();
    this.placed = [];
    this.moved = true;
    this.length = 0;
    this.pruneSent();
  }

  /** Releases a retired voice’s upload, or checks staged voices after a tape branch. */
  retire(voice?: Voice<unknown, unknown>): void {
    if (voice === undefined) {
      if (this.sent.size > 0) this.pruneSent();
    } else {
      const sent = this.sent.get(voice);
      if (sent !== undefined && phaseOf(voice) === 'over') {
        sent.buffer.destroy();
        this.sent.delete(voice);
      }
    }
  }

  private pruneSent(): void {
    for (const [voice, sent] of this.sent)
      if (
        phaseOf(voice) === 'over' ||
        (this.by.get(voice)?.levels ?? sent.levels) !== sent.levels
      ) {
        sent.buffer.destroy();
        this.sent.delete(voice);
      }
  }

  private sentOf(
    device: GpuDevice,
    levels: Levels | null,
    voice: Voice<unknown, unknown>,
  ): GpuBuffer | null {
    const codes = levels?.codes;
    if (levels == null || codes == null || codes.byteLength < OWN) return null;
    let s = this.sent.get(voice);
    if (s?.levels !== levels) {
      s?.buffer.destroy();
      const buffer = device.createBuffer({
        size: codes.byteLength,
        usage: Usage.COPY_SRC,
        mappedAtCreation: true,
        label: 'blits gpu codes',
      });
      new Uint16Array(buffer.getMappedRange()).set(codes);
      buffer.unmap();
      s = { buffer, levels };
      this.sent.set(voice, s);
    }
    return s.buffer;
  }

  /** `voice`'s block for this frame, made where it has none for `answer`; undefined where it needs none. */
  private blockOf<I>(mix: Mixer<I, unknown>, voice: Voice<I, unknown>, answers: Answers<I>) {
    const m = mix as Mixer<unknown, unknown>;
    if (this.hooked !== m) {
      this.hook = (voice, t) => this.by.get(voice)?.reorigin(m, t);
      m.reorigined = this.hook;
      this.hooked = m;
    }
    const v = voice as Voice<unknown, unknown>;
    if (!varies(v)) return undefined;
    const answer = answers.of(voice);
    if (answer.delays === null && answer.reach === null) return undefined;
    let b = this.by.get(v);
    if (b === undefined || b.answer !== answer || b.seeks !== v.seeks) {
      b = new Block(m, v, answer, mix.sampled);
      this.by.set(v, b);
    } else b.follow(mix.sampled, mix.reducedNow);
    return b;
  }

  /**
   * Each registered subject's fade-in origin for `voice` this frame, a mix time by its row, as the
   * GPU fades it in from; null where the voice does not both stagger and fade in.
   */
  originsOf<I>(
    mix: Mixer<I, unknown>,
    voice: Voice<I, unknown>,
    answers: Answers<I>,
  ): ((row: number) => number) | null {
    const b = this.blockOf(mix, voice, answers);
    return b === undefined ? null : (row) => b.originAt(row);
  }

  /** This frame's blocks, one per voice or undefined for one needing none, laid from `from`. */
  place<I>(
    mix: Mixer<I, unknown>,
    voices: readonly Voice<I, unknown>[],
    answers: Answers<I>,
    from: number,
  ): (TimingSlot | undefined)[] {
    const live = new Set<Voice<unknown, unknown>>();
    const blocks = voices.map((voice) => {
      const b = this.blockOf(mix, voice, answers);
      if (b !== undefined) live.add(voice as Voice<unknown, unknown>);
      return b;
    });
    for (const v of this.by.keys()) if (!live.has(v)) this.by.delete(v);
    this.pruneSent();
    const { placed, offsets, end } = lay(blocks, from, (b) => b.size);
    if (moved(this.placed, placed)) this.moved = true;
    this.placed = placed;
    this.length = end - from;
    return blocks.map((b, k) => b?.slotAt(offsets[k] as number));
  }

  /** The fade curve of `voice`'s block as a values entry the block owns, where it has one. */
  curveOf(voice: Voice<unknown, unknown>): Entry | undefined {
    const b = this.by.get(voice);
    return b?.curve ? { owner: b, values: b.curve } : undefined;
  }

  /** Writes blocks that changed since the last upload, or all where `full`. */
  upload(device: GpuDevice, enc: GpuCommandEncoder, buffer: GpuBuffer, full: boolean): void {
    const all = full || this.moved;
    for (const { item: block, offset } of this.placed) {
      if (all || block.dirty === Dirty.ALL)
        block.write(device, enc, buffer, offset, this.sentOf(device, block.levels, block.voice));
      else if (block.dirty === Dirty.SHOWN) {
        const [from, to] = block.range;
        device.queue.writeBuffer(buffer, (offset + from) * 4, block.data.subarray(from, to));
      }
      block.dirty = Dirty.NONE;
    }
    this.moved = false;
  }
}
