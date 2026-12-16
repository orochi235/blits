import type { Mixer } from '../engine/mix/mixer.js';
import { passAt } from '../engine/time/clock.js';
import { heldBack } from '../engine/voice/records/held.js';
import type { Voice } from '../engine/voice/voice.js';
import type { Signal } from '../types.js';
import { type Answers, varies } from './answers.js';
import { type Laid, lay } from './lay.js';
import { elapsedOf } from './table.js';
import { reaches } from './unread.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';
import { baseOf, KEEPS, perSubject, SENDS } from './weight.js';
import { MAX_F32 } from './wgsl/literal.js';

/**
 * One voice's reads from the last `read` it was in, and what a CPU record of each subject keeps for
 * `dt`: where it counts from, NaN until the voice meets the subject, and the mix time the subject
 * was last read at, NaN before its first read and after a seek back. While every subject's are the
 * same, as for a voice with no delays, they are `stepped` and `probed`, and `steps` and `probes`
 * are null; otherwise they are per subject, by registration order.
 */
interface TimeSample {
  stepped: number;
  probed: number;
}

interface Drop extends TimeSample {
  seq: number;
}

interface Held {
  values: Float32Array;
  precise: Float64Array;
  stepped: number;
  probed: number;
  steps: Float64Array | null;
  probes: Float64Array | null;
}

const heldOf = (n: number): Held => ({
  values: new Float32Array(n),
  precise: new Float64Array(n),
  stepped: Number.NaN,
  probed: Number.NaN,
  steps: null,
  probes: null,
});

/** Where a read at `now` counts `dt` from, as `prime` has it: a read in an earlier frame, if any. */
export const fromOf = (stepped: number, probed: number, now: number): number =>
  probed < now ? probed : stepped;

/**
 * Where a subject first read at `now` counts from, as `meet` has it: its start, or now for one shown
 * frozen before it, or holding its first frame as `heldBack` says.
 */
export const metAt = <I>(voice: Voice<I, unknown>, since: number, now: number): number =>
  since < now || (since > now && !voice.freezesBefore && !heldBack(voice, since, now))
    ? since
    : now;

/** The setting a read passes its signal: its own, so `keep` and `send` reach nothing on the CPU. */
interface ReadSetting {
  timestamp: number;
  dt: number;
  elapsed: number;
  pass: number;
  weight: number;
  state: undefined;
  host: unknown;
  keep<K>(owner: object, init: () => K): K;
  send(event: unknown): void;
}

const REFUSED = Symbol('gpu weight signal refused');

const stored = (x: number): number =>
  Number.isNaN(x) ? 0 : Math.fround(Math.max(-MAX_F32, Math.min(MAX_F32, x)));

/**
 * Each folded voice's weight signal read per subject on the CPU, by registration order, laid end
 * to end in `persub` after the mirrors and timing blocks. A signal that keeps state or sends is
 * refused, since its read here would not reach the records and events a probe's would.
 */
export class Reads<I> {
  /** Signals that called `keep` or `send` in a read, with why the voice stays on the CPU. */
  readonly refused = new WeakMap<object, string>();
  /** f32s the reads take in `persub`. */
  length = 0;
  /** Every voice read while it is still in the mix, read in the last `read` or not. */
  private held = new Map<Voice<I, unknown>, Held>();
  /** The last `read`'s reads, by voice. */
  private by = new Map<Voice<I, unknown>, Held>();
  private placed: Laid<Float32Array>[] = [];
  private readonly drops = new Map<Voice<I, unknown>, Map<I, Drop[]>>();
  /** The signal being read, which `keep` and `send` refuse. */
  private reading: object | null = null;
  private refusedNow = false;
  private readonly setting: ReadSetting = {
    timestamp: 0,
    dt: 0,
    elapsed: 0,
    pass: 0,
    weight: 0,
    state: undefined,
    host: undefined,
    keep: () => {
      this.refuse(KEEPS);
      throw REFUSED;
    },
    send: () => this.refuse(SENDS),
  };

  private refuse(why: string): void {
    const s = this.reading;
    if (s !== null && !this.refused.has(s)) this.refused.set(s, why);
    this.refusedNow = true;
  }

  /**
   * Has each seek back on `mix` move what `dt` counts from as it moves a CPU record's, by the
   * delays in `answers`.
   */
  follow(mix: Mixer<I, unknown>, answers: () => Answers<I>): () => void {
    return mix.onSeek((s) => {
      if (s.back) this.back(mix, s.at, s.frame, answers());
    });
  }

  /**
   * As `restore` puts back a stateless record for mix time `t`: one stepped past `t` counts from
   * `t`, or, with its `since` still ahead, from that once first read.
   */
  private back(mix: Mixer<I, unknown>, t: number, seq: number, answers: Answers<I>): void {
    for (const [voice, held] of this.held) {
      // A voice parked before its cue meets its subjects afresh; one done by `t` is left as it is.
      if (voice.parked) {
        this.held.delete(voice);
        this.drops.delete(voice);
      }
      const drops = this.drops.get(voice);
      if (drops !== undefined)
        for (const [subject, history] of drops) {
          let restored = history.at(-1);
          if (restored === undefined || restored.seq <= seq) continue;
          while ((history.at(-1)?.seq ?? -Infinity) > seq) restored = history.pop() as Drop;
          for (const row of answers.rowsOf(subject)) this.time(held, row, restored);
          if (history.length === 0) drops.delete(subject);
        }
      if (voice.parked || !mix.cued.includes(voice)) continue;
      const waits = !voice.freezesBefore;
      if (held.stepped > t) held.stepped = waits && mix.sinceOf(voice, 0) > t ? Number.NaN : t;
      held.probed = Number.NaN;
      const { steps, probes } = held;
      if (steps === null || probes === null) continue;
      const delays = varies(voice as Voice<unknown, unknown>) ? answers.of(voice).delays : null;
      for (let i = 0; i < steps.length; i++) {
        if ((steps[i] as number) > t) {
          const since = mix.sinceOf(voice, delays === null ? 0 : (delays[i] as number));
          steps[i] = waits && since > t ? Number.NaN : t;
        }
        probes[i] = Number.NaN;
      }
    }
  }

  /** Moves each voice's reads from the subjects in `was` to the same subjects in `list`. */
  relist(was: readonly I[], list: readonly I[]): void {
    if (list.length === 0) {
      this.clear();
      return;
    }
    this.by.clear();
    this.placed = [];
    this.length = 0;
    if (this.held.size === 0) return;
    const at = new Map<I, number>();
    const kept = new Set(list);
    for (const drops of this.drops.values())
      for (const s of drops.keys()) if (!kept.has(s)) drops.delete(s);
    for (let i = 0; i < was.length; i++) at.set(was[i] as I, i);
    for (const [voice, old] of this.held) {
      const held = heldOf(list.length);
      const steps = new Float64Array(list.length).fill(Number.NaN);
      const probes = new Float64Array(list.length).fill(Number.NaN);
      for (let j = 0; j < list.length; j++) {
        const i = at.get(list[j] as I);
        if (i === undefined) continue;
        steps[j] = old.steps === null ? old.stepped : (old.steps[i] as number);
        probes[j] = old.probes === null ? old.probed : (old.probes[i] as number);
      }
      held.steps = steps;
      held.probes = probes;
      this.held.set(voice, held);
    }
  }

  /** A dropped subject counts from its origin until a seek restores its earlier subject life. */
  drop(subject: I, row: number, mix?: Mixer<I, unknown>): void {
    for (const [voice, held] of this.held) {
      const sample = this.sample(voice, row);
      const transport = mix?.transport;
      if (mix !== undefined && transport?.history !== undefined && sample !== undefined) {
        let drops = this.drops.get(voice);
        if (drops === undefined) {
          drops = new Map();
          this.drops.set(voice, drops);
        }
        const history = drops.get(subject) ?? [];
        history.push({ ...sample, seq: mix.seq });
        drops.set(subject, history);
      }
      this.time(held, row, { stepped: Number.NaN, probed: Number.NaN });
    }
  }

  private time(held: Held, row: number, sample: TimeSample): void {
    const n = held.values.length;
    held.steps ??= new Float64Array(n).fill(held.stepped);
    held.probes ??= new Float64Array(n).fill(held.probed);
    held.steps[row] = sample.stepped;
    held.probes[row] = sample.probed;
  }

  /** Lets go of every voice's reads; called from `GpuSide.close`. */
  clear(): void {
    this.held.clear();
    this.drops.clear();
    this.by.clear();
    this.placed = [];
    this.length = 0;
  }

  /**
   * Reads each per-subject voice's signal for every registered subject it reaches and that shows
   * now, 0 elsewhere. False where a signal was refused, so the voices are sorted again.
   */
  read(
    mix: Mixer<I, unknown>,
    voices: readonly Voice<I, unknown>[],
    list: readonly I[],
    answers: Answers<I>,
  ): boolean {
    const n = list.length;
    const by = new Map<Voice<I, unknown>, Held>();
    this.refusedNow = false;
    for (const voice of voices) {
      if (!perSubject(voice)) continue;
      const previous = this.held.get(voice);
      const held =
        previous === undefined || previous.values.length !== n
          ? heldOf(n)
          : {
              ...previous,
              steps: previous.steps?.slice() ?? null,
              probes: previous.probes?.slice() ?? null,
            };
      by.set(voice, held);
      const answer = varies(voice as Voice<unknown, unknown>) ? answers.of(voice) : null;
      const delays = answer?.delays ?? null;
      const reach = answer?.reach ?? null;
      this.setting.host = voice.setting.host;
      this.reading = voice.spec.weight as Signal<I>;
      try {
        this.resume(voice, held, list);
        if (delays === null && held.steps === null) this.readAlike(mix, voice, held, list, reach);
        else this.readApart(mix, voice, held, list, reach, delays);
      } catch (error) {
        if (error !== REFUSED) throw error;
      } finally {
        this.reading = null;
      }
    }
    this.by = by;
    const live = new Set([...mix.cued, ...mix.gone]);
    const first = mix.transport.pager === null ? mix.transport.frames.first?.seq : undefined;
    for (const voice of this.held.keys()) {
      if (!live.has(voice)) {
        this.held.delete(voice);
        this.drops.delete(voice);
      } else if (first !== undefined) {
        const drops = this.drops.get(voice);
        if (drops === undefined) continue;
        for (const [subject, history] of drops) {
          const keep = history.findIndex((entry) => entry.seq > first);
          if (keep < 0) drops.delete(subject);
          else if (keep > 0) history.splice(0, keep);
        }
      }
    }
    return !this.refusedNow;
  }

  /** Advances signal time only for the voices in the fold the device accepted. */
  commit(voices: readonly Voice<I, unknown>[]): void {
    for (const voice of voices) {
      const held = this.by.get(voice);
      if (held !== undefined) this.held.set(voice, held);
    }
  }

  sample(voice: Voice<I, unknown>, row: number): TimeSample | undefined {
    const held = this.held.get(voice);
    if (held === undefined) return undefined;
    const stepped = held.steps === null ? held.stepped : (held.steps[row] as number);
    const probed = held.probes === null ? held.probed : (held.probes[row] as number);
    return Number.isNaN(stepped) ? undefined : { stepped, probed };
  }

  /** Continue a subject's step from its more recent CPU probe after a fallback. */
  private resume(voice: Voice<I, unknown>, held: Held, list: readonly I[]): void {
    let { steps, probes } = held;
    for (let row = 0; row < list.length; row++) {
      const cpu = voice.subjects.get(list[row] as I);
      if (cpu === undefined || !cpu.reaches) continue;
      const prior = probes === null ? held.probed : (probes[row] as number);
      if (!(cpu.probed > prior || Number.isNaN(prior))) continue;
      steps ??= new Float64Array(list.length).fill(held.stepped);
      probes ??= new Float64Array(list.length).fill(held.probed);
      steps[row] = cpu.stepped;
      probes[row] = cpu.probed;
    }
    held.steps = steps;
    held.probes = probes;
  }

  /** A voice with no delays, every subject's `dt` the same as its records' are. */
  private readAlike(
    mix: Mixer<I, unknown>,
    voice: Voice<I, unknown>,
    held: Held,
    list: readonly I[],
    reach: Uint32Array | null,
  ): void {
    const now = mix.sampled;
    const { values, precise } = held;
    const elapsed = elapsedOf(voice, now);
    if (Number.isNaN(elapsed)) {
      values.fill(0);
      precise.fill(0);
      return;
    }
    if (Number.isNaN(held.stepped)) held.stepped = metAt(voice, mix.sinceOf(voice, 0), now);
    held.stepped = fromOf(held.stepped, held.probed, now);
    held.probed = now;
    const s = this.setting;
    s.timestamp = now;
    s.dt = mix.capped(now - held.stepped);
    s.elapsed = elapsed;
    s.pass = passAt(elapsed, voice.duration, voice.passes);
    const signal = voice.spec.weight as Signal<I>;
    const base = baseOf(voice);
    for (let i = 0; i < list.length; i++) {
      if (!reaches(reach, i)) {
        values[i] = precise[i] = 0;
        continue;
      }
      s.weight = 0;
      const weight = signal(list[i] as I, s as never) * base;
      precise[i] = weight;
      values[i] = stored(weight);
    }
  }

  /**
   * A voice whose subjects' `dt`s may differ, each kept apart, until a read leaves every subject
   * it reaches with the same again, as a voice with no delays does once each has been read.
   */
  private readApart(
    mix: Mixer<I, unknown>,
    voice: Voice<I, unknown>,
    held: Held,
    list: readonly I[],
    reach: Uint32Array | null,
    delays: Float64Array | null,
  ): void {
    const now = mix.sampled;
    const n = list.length;
    const steps = held.steps ?? new Float64Array(n).fill(held.stepped);
    const probes = held.probes ?? new Float64Array(n).fill(held.probed);
    held.steps = steps;
    held.probes = probes;
    const { values, precise } = held;
    const s = this.setting;
    s.timestamp = now;
    const signal = voice.spec.weight as Signal<I>;
    const base = baseOf(voice);
    let alike = delays === null;
    let common = Number.NaN;
    for (let i = 0; i < n; i++) {
      if (!reaches(reach, i)) {
        values[i] = precise[i] = 0;
        continue;
      }
      const delay = delays === null ? 0 : (delays[i] as number);
      const elapsed = elapsedOf(voice, now, delay);
      if (Number.isNaN(elapsed)) {
        values[i] = precise[i] = 0;
        alike = false;
        continue;
      }
      let stepped = steps[i] as number;
      if (Number.isNaN(stepped)) stepped = metAt(voice, mix.sinceOf(voice, delay), now);
      stepped = fromOf(stepped, probes[i] as number, now);
      steps[i] = stepped;
      probes[i] = now;
      if (alike && stepped !== common) {
        if (Number.isNaN(common)) common = stepped;
        else alike = false;
      }
      s.dt = mix.capped(now - stepped);
      s.elapsed = elapsed;
      s.pass = passAt(elapsed, voice.duration, voice.passes);
      s.weight = 0;
      const weight = signal(list[i] as I, s as never) * base;
      precise[i] = weight;
      values[i] = stored(weight);
    }
    if (alike && !Number.isNaN(common)) {
      held.stepped = common;
      held.probed = now;
      held.steps = null;
      held.probes = null;
    }
  }

  /** `voice`'s reads from the last `read`, or null where it has none. */
  of(voice: Voice<I, unknown>): Float32Array | null {
    return this.by.get(voice)?.values ?? null;
  }

  /** Signal reads times the voice weight in f64, used when preparing a subject on the CPU. */
  preciseOf(voice: Voice<I, unknown>): Float64Array | null {
    return this.by.get(voice)?.precise ?? null;
  }

  /** Where each voice's reads start in `persub`, in voice order, laid from `from`. */
  place(voices: readonly Voice<I, unknown>[], from: number): (number | undefined)[] {
    const all = voices.map((voice) => this.by.get(voice)?.values);
    const { placed, offsets, end } = lay(all, from, (values) => values.length);
    this.placed = placed;
    this.length = end - from;
    return offsets;
  }

  /** Writes every placed voice's reads to `buffer`. */
  upload(device: GpuDevice, buffer: GpuBuffer): void {
    for (const { item: values, offset } of this.placed)
      if (values.length > 0) device.queue.writeBuffer(buffer, offset * 4, values);
  }
}
