import type { Mixer } from '../engine/mix/mixer.js';
import { sampledAt } from '../engine/time/sample-clock.js';
import { clockOf } from '../engine/voice/records/everyone.js';
import { heldBack } from '../engine/voice/records/held.js';
import { SampleSetting } from '../engine/voice/sample-setting.js';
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
  /** The first accepted read of the subject after this drop. */
  resumed: number;
}

const nextDropSweep = new WeakMap<Drop[], number>();

/** Keep the earliest snapshot of drops that a seek can only cross together. */
function sweepDrops(history: Drop[], transport: Mixer<unknown, unknown>['transport']): void {
  let kept = 1;
  for (let i = 1; i < history.length; i++) {
    const drop = history[i] as Drop;
    const prior = history[kept - 1] as Drop;
    if (transport.frames.landsBetween(prior.seq, drop.seq)) history[kept++] = drop;
    else prior.resumed = drop.resumed;
  }
  history.length = kept;
  nextDropSweep.set(history, Math.max(64, kept * 2));
}

export interface ReadClock {
  stepped: number;
  probed: number;
  steps: Float64Array | null;
  probes: Float64Array | null;
}

interface Held extends ReadClock {
  readonly n: number;
  values: Float32Array | null;
  precise: Float64Array | null;
}

const heldOf = (n: number, weight: boolean): Held => ({
  n,
  values: weight ? new Float32Array(n) : null,
  precise: weight ? new Float64Array(n) : null,
  stepped: Number.NaN,
  probed: Number.NaN,
  steps: null,
  probes: null,
});

/** A seek invalidates a probe without erasing where the record counts from. */
function cpuClock(
  cpu: (TimeSample & { reaches: boolean }) | undefined,
  stepped: number,
  probed: number,
): TimeSample | undefined {
  if (!cpu?.reaches || Number.isNaN(cpu.stepped)) return undefined;
  if (Number.isNaN(stepped)) return cpu;
  const latest = sampledAt(stepped, probed);
  const cpuLatest = sampledAt(cpu.stepped, cpu.probed);
  return cpuLatest > latest ? cpu : undefined;
}

/** The origin of a read's dt, shared by GPU weight and hosted patch reads. */
function stepFrom<I>(
  mix: Mixer<I, unknown>,
  voice: Voice<I, unknown>,
  delay: number,
  now: number,
  stepped: number,
  probed: number,
): number {
  if (probed < now) return probed;
  if (stepped <= now) return stepped;
  const since = mix.sinceOf(voice, delay);
  return since < now || (since > now && !voice.freezesBefore && !heldBack(voice, since, now))
    ? since
    : now;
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
  private readonly clocks = new Map<Voice<I, unknown>, Held>();
  private placed: Laid<Float32Array>[] = [];
  private readonly drops = new Map<Voice<I, unknown>, Map<I, Drop[]>>();
  /** The signal being read, which `keep` and `send` refuse. */
  private reading: object | null = null;
  private refusedNow = false;
  /** Its `keep` and `send` reach nothing on the CPU, so a signal that calls either is refused. */
  private readonly setting = new SampleSetting<unknown>(
    undefined,
    () => {
      this.refuse(KEEPS);
      throw REFUSED;
    },
    () => this.refuse(SENDS),
  );

  private refuse(why: string): void {
    const s = this.reading;
    if (s !== null && !this.refused.has(s)) this.refused.set(s, why);
    this.refusedNow = true;
  }

  /**
   * As `restore` puts back a stateless record for mix time `t`: one stepped past `t` counts from
   * `t`, or, with its `since` still ahead, from that once first read.
   */
  back(mix: Mixer<I, unknown>, t: number, seq: number, answers: Answers<I>): void {
    for (const [voice, held] of this.held) {
      // A voice parked before its cue meets its subjects afresh; one done by `t` is left as it is.
      if (voice.parked) {
        this.held.delete(voice);
        this.drops.delete(voice);
      }
      const drops = this.drops.get(voice);
      if (drops !== undefined)
        for (const [subject, history] of drops) {
          let restored: TimeSample | undefined;
          while ((history.at(-1)?.seq ?? -Infinity) > seq) restored = history.pop();
          const drop = history.at(-1);
          if (drop === undefined) drops.delete(subject);
          else if (drop.resumed > seq) {
            drop.resumed = Infinity;
            restored = { stepped: Number.NaN, probed: Number.NaN };
          }
          if (restored !== undefined)
            for (const row of answers.rowsOf(subject)) this.time(held, row, restored);
        }
      if (voice.parked || !mix.cued.includes(voice)) continue;
      const waits = !voice.freezesBefore;
      if (held.stepped > t) held.stepped = waits && mix.sinceOf(voice, 0) > t ? Number.NaN : t;
      held.probed = Number.NaN;
      const { steps, probes } = held;
      if (steps === null || probes === null) continue;
      const varied = varies(voice as Voice<unknown, unknown>);
      for (let i = 0; i < steps.length; i++) {
        if ((steps[i] as number) > t) {
          const delay = varied ? answers.keptDelay(voice, i) : 0;
          steps[i] =
            delay === undefined || (waits && mix.sinceOf(voice, delay) > t) ? Number.NaN : t;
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
    this.clocks.clear();
    this.placed = [];
    this.length = 0;
    if (this.held.size === 0) return;
    const at = new Map<I, number>();
    const kept = new Set(list);
    for (const drops of this.drops.values())
      for (const s of drops.keys()) if (!kept.has(s)) drops.delete(s);
    for (let i = 0; i < was.length; i++) at.set(was[i] as I, i);
    for (const [voice, old] of this.held) {
      const held = heldOf(list.length, old.values !== null);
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
      if (transport?.history !== undefined && sample !== undefined) {
        let drops = this.drops.get(voice);
        if (drops === undefined) {
          drops = new Map();
          this.drops.set(voice, drops);
        }
        let history = drops.get(subject);
        if (history === undefined) {
          history = [];
          drops.set(subject, history);
        }
        const seq = transport.seq;
        const last = history.at(-1);
        if (last?.seq === seq) last.resumed = Infinity;
        else {
          history.push({ ...sample, seq, resumed: Infinity });
          if (history.length >= (nextDropSweep.get(history) ?? 64)) sweepDrops(history, transport);
        }
      }
      this.time(held, row, { stepped: Number.NaN, probed: Number.NaN });
    }
  }

  private time(held: Held, row: number, sample: TimeSample): void {
    const n = held.n;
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
    this.clocks.clear();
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
    this.beginChoice();
    const by = new Map<Voice<I, unknown>, Held>();
    this.refusedNow = false;
    for (const voice of voices) {
      if (!perSubject(voice)) continue;
      const held = this.copy(voice, list.length, true);
      by.set(voice, held);
      const answer = varies(voice as Voice<unknown, unknown>) ? answers.of(voice) : null;
      const delays = answer?.delays ?? null;
      const reach = answer?.reach ?? null;
      this.setting.host = voice.setting.host;
      this.reading = voice.spec.weight as Signal<I>;
      try {
        this.advance(mix, voice, held, list, reach, delays);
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
          const last = history.at(-1);
          const keep = history.findIndex(
            (entry) => entry.seq > first || (entry === last && entry.resumed > first),
          );
          if (keep < 0) drops.delete(subject);
          else if (keep > 0) history.splice(0, keep);
        }
      }
    }
    return !this.refusedNow;
  }

  private copy(voice: Voice<I, unknown>, n: number, weight: boolean): Held {
    const previous = this.held.get(voice);
    return previous === undefined || previous.n !== n || (previous.values !== null) !== weight
      ? heldOf(n, weight)
      : {
          ...previous,
          steps: previous.steps?.slice() ?? null,
          probes: previous.probes?.slice() ?? null,
        };
  }

  /** Starts a candidate's numeric-weight reads afresh; weight signals have already been read. */
  beginChoice(): void {
    this.clocks.clear();
  }

  stage(
    mix: Mixer<I, unknown>,
    voice: Voice<I, unknown>,
    list: readonly I[],
    answers: Answers<I>,
  ): void {
    if (this.by.has(voice)) return;
    const held = this.copy(voice, list.length, false);
    const answer = varies(voice as Voice<unknown, unknown>) ? answers.of(voice) : null;
    this.advance(mix, voice, held, list, answer?.reach ?? null, answer?.delays ?? null);
    this.clocks.set(voice, held);
  }

  clock(voice: Voice<I, unknown>): ReadClock {
    return (this.by.get(voice) ?? this.clocks.get(voice)) as Held;
  }

  private advance(
    mix: Mixer<I, unknown>,
    voice: Voice<I, unknown>,
    held: Held,
    list: readonly I[],
    reach: Uint32Array | null,
    delays: Float64Array | null,
  ): void {
    if (held.values !== null || voice.seen !== 0 || voice.stamps !== null)
      this.resume(mix, voice, held, list);
    if (delays === null && reach === null && held.steps === null)
      this.readAlike(mix, voice, held, list);
    else this.readApart(mix, voice, held, list, reach, delays);
  }

  /** Advances signal time only for the voices in the fold the device accepted. */
  commit(voices: readonly Voice<I, unknown>[], mix: Mixer<I, unknown>, answers: Answers<I>): void {
    for (const voice of voices) {
      const held = this.by.get(voice) ?? this.clocks.get(voice);
      if (held === undefined) continue;
      this.held.set(voice, held);
      const drops = this.drops.get(voice);
      if (drops === undefined) continue;
      for (const [subject, history] of drops) {
        const drop = history.at(-1);
        if (
          drop?.resumed === Infinity &&
          answers
            .rowsOf(subject)
            .some((row) => (held.probes === null ? held.probed : held.probes[row]) === mix.sampled)
        )
          drop.resumed = mix.seq;
      }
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
  private resume(
    mix: Mixer<I, unknown>,
    voice: Voice<I, unknown>,
    held: Held,
    list: readonly I[],
  ): void {
    let { steps, probes } = held;
    for (let row = 0; row < list.length; row++) {
      const cpu = cpuClock(
        clockOf(mix, voice, list[row] as I),
        steps === null ? held.stepped : (steps[row] as number),
        probes === null ? held.probed : (probes[row] as number),
      );
      if (cpu === undefined) continue;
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
  ): void {
    const now = mix.sampled;
    const { values, precise } = held;
    const elapsed = elapsedOf(voice, now);
    if (Number.isNaN(elapsed)) {
      values?.fill(0);
      precise?.fill(0);
      return;
    }
    held.stepped = stepFrom(mix, voice, 0, now, held.stepped, held.probed);
    held.probed = now;
    if (values === null || precise === null) return;
    const s = this.setting;
    s.timestamp = now;
    s.dt = mix.capped(now - held.stepped);
    s.place(voice, elapsed);
    s.lag = 0;
    const signal = voice.spec.weight as Signal<I>;
    const base = baseOf(voice);
    for (let i = 0; i < list.length; i++) {
      s.weight = 0;
      const weight = signal(list[i] as I, s) * base;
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
    let alike = delays === null && reach === null;
    let common = Number.NaN;
    for (let i = 0; i < n; i++) {
      if (!reaches(reach, i)) {
        if (values !== null && precise !== null) values[i] = precise[i] = 0;
        continue;
      }
      const delay = delays === null ? 0 : (delays[i] as number);
      const elapsed = elapsedOf(voice, now, delay);
      if (Number.isNaN(elapsed)) {
        if (values !== null && precise !== null) values[i] = precise[i] = 0;
        alike = false;
        continue;
      }
      const stepped = stepFrom(mix, voice, delay, now, steps[i] as number, probes[i] as number);
      steps[i] = stepped;
      probes[i] = now;
      if (alike && stepped !== common) {
        if (Number.isNaN(common)) common = stepped;
        else alike = false;
      }
      if (values === null || precise === null) continue;
      s.dt = mix.capped(now - stepped);
      s.place(voice, elapsed);
      s.lag = delay;
      s.weight = 0;
      const weight = signal(list[i] as I, s) * base;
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
    const all = voices.map((voice) => this.by.get(voice)?.values ?? undefined);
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
