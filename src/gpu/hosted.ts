import type { Mixer } from '../engine/mix/mixer.js';
import { passAt, phaseAt, phaseBefore, silent, weighed } from '../engine/time/clock.js';
import { checkWrites, type Voice } from '../engine/voice/voice.js';
import { type Answers, varies } from './answers.js';
import { type Laid, lay } from './lay.js';
import { fromOf, metAt } from './reads.js';
import { type ChannelLookup, cachedRunner, type Runner } from './runner.js';
import { widthOf } from './runners/keys.js';
import { numbersOf } from './runners/keys-pack.js';
import { gpuDescriptor } from './shader-patch.js';
import { elapsedOf } from './table.js';
import { reaches } from './unread.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';
import type { Weighs } from './weight.js';

/** Where each channel sits in a hosted voice's numbers for one subject: a flag, then its value. */
interface Slot {
  readonly name: string;
  /** The flag, 1 where the voice's `at` gave the channel for the subject; its value follows. */
  readonly at: number;
  readonly width: number;
  readonly oneAxisVector: boolean;
}

/** Each of the mix's channels' place in a hosted subject's numbers, and how many those take. */
function slotsOf(codes: ChannelLookup): { slots: Slot[]; stride: number } {
  let at = 0;
  const slots = [...codes].map(([name, code]) => {
    const slot = { name, at, width: widthOf(code), oneAxisVector: code.oneAxisVector === true };
    at += 1 + slot.width;
    return slot;
  });
  return { slots, stride: at };
}

/**
 * The runner every kernel carries for voices whose own runner it lacks: each subject's value for
 * every channel, worked out on the CPU, read from `persub`, and folded only for the channels the
 * voice writes, as its values flag them, and gave for that subject, as its flags there say.
 */
export function hostRunner(codes: ChannelLookup): Runner {
  const { slots, stride } = slotsOf(codes);
  return cachedRunner(codes, `host:${slots.map((s) => `${s.name}/${s.width}`).join(',')}`, () => {
    const lines = slots.map(({ name, at, width }) => {
      const reads = Array.from({ length: width }, (_, a) => `persub[blits_sub + ${at + 1 + a}u]`);
      return `out.${name} = ${width === 1 ? reads[0] : `array<f32, ${width}>(${reads.join(', ')})`};`;
    });
    return {
      helpers: '',
      wgsl: lines.join(' '),
      writes: slots.map((s) => s.name),
      fields: [],
      stride,
      flags: slots.map((s) => s.at),
    };
  });
}

/**
 * Whether a voice can be folded through `hostRunner`: a shader patch, whose JS `at` gives what its
 * WGSL would, at one time for every subject.
 */
export function hostable<I>(voice: Voice<I, unknown>, answers: Answers<I>): boolean {
  if (gpuDescriptor(voice.patch) === undefined) return false;
  return !varies(voice as Voice<unknown, unknown>) || answers.of(voice).delays === null;
}

/** What the fold knows about a hosted voice's reach and weight. */
export interface HostVoice<I> {
  readonly voice: Voice<I, unknown>;
  readonly reach: Uint32Array | null;
  readonly weigh: Weighs;
  readonly reads: Float64Array | null;
}

/** The setting `at` is handed here: its own, so `keep` and `send` reach nothing on the CPU. */
interface HostSetting {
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

const REFUSED = Symbol('gpu hosted sample refused');

interface HostRead {
  stepped: number;
  probed: number;
}

/**
 * The CPU's values for each voice folded through `hostRunner` this frame, every registered subject's
 * laid end to end in `persub` after the reads.
 */
export class Hosted<I> {
  /** f32s the hosted voices take in `persub`. */
  length = 0;
  private placed: Laid<Float32Array>[] = [];
  private readonly held = new Map<Voice<I, unknown>, Map<I, HostRead>>();
  private sampled = new Map<Voice<I, unknown>, Map<I, HostRead>>();
  private readonly masks = new WeakMap<object, Float32Array>();
  /** Set where an `at` called `keep` or `send`, which a probe's would have reached. */
  private refused = false;
  private readonly setting: HostSetting = {
    timestamp: 0,
    dt: 0,
    elapsed: 0,
    pass: 0,
    weight: 0,
    state: undefined,
    host: undefined,
    keep: () => {
      this.refused = true;
      throw REFUSED;
    },
    send: () => {
      this.refused = true;
    },
  };

  /** A hosted voice's values: 1 for each of the mix's channels it writes, 0 for the rest. */
  maskOf(voice: Voice<I, unknown>, codes: ChannelLookup): Float32Array {
    let m = this.masks.get(voice);
    if (m === undefined) {
      const writes = voice.patch.writes as readonly string[];
      m = Float32Array.from([...codes.keys()], (n) => (writes.includes(n) ? 1 : 0));
      this.masks.set(voice, m);
    }
    return m;
  }

  /**
   * Works out each hosted voice's values for every subject in `list` and lays them from `from`; each
   * voice's offset, undefined for one not hosted. A refusal names the voices that cannot be
   * sampled here. Null means the rows do not fit.
   */
  place(
    mix: Mixer<I, unknown>,
    voices: readonly (HostVoice<I> | undefined)[],
    list: readonly I[],
    codes: ChannelLookup,
    from: number,
    limit: number,
  ): { offsets: (number | undefined)[] } | { refused: Voice<I, unknown>[] } | null {
    this.sampled.clear();
    const layout = slotsOf(codes);
    const count = voices.filter((v) => v !== undefined).length;
    if ((from + count * list.length * layout.stride) * 4 > limit) return null;
    const refused: Voice<I, unknown>[] = [];
    const rows = voices.map((v) => {
      if (v === undefined) return undefined;
      const values = this.values(mix, v, list, layout);
      if (values === null) refused.push(v.voice);
      return values ?? undefined;
    });
    if (refused.length > 0) return { refused };
    const { placed, offsets, end } = lay(rows, from, (r) => r.length);
    this.placed = placed;
    this.length = end - from;
    return { offsets };
  }

  private values(
    mix: Mixer<I, unknown>,
    { voice, reach, weigh, reads }: HostVoice<I>,
    list: readonly I[],
    layout: { slots: Slot[]; stride: number },
  ): Float32Array | null {
    const stride = layout.stride;
    const out = new Float32Array(list.length * stride);
    const now = mix.sampled;
    const elapsed = elapsedOf(voice, now);
    if (Number.isNaN(elapsed)) return out;
    const { duration, passes } = voice;
    const phase = elapsed < 0 ? phaseBefore(elapsed, duration) : phaseAt(elapsed, duration, passes);
    const s = this.setting;
    s.timestamp = now;
    s.elapsed = elapsed;
    s.pass = passAt(elapsed, duration, passes);
    s.host = voice.setting.host;
    this.refused = false;
    const writes = voice.patch.writes as readonly string[];
    const sampled = new Map<I, HostRead>();
    const prior = this.held.get(voice);
    const slots = layout.slots.filter((slot) => writes.includes(slot.name));
    for (let i = 0; i < list.length; i++) {
      if (!reaches(reach, i)) continue;
      const weight = weighed(reads?.[i] ?? weigh.base, weigh.faded, 1) * mix.gained;
      if (silent(voice, weight)) continue;
      const subject = list[i] as I;
      const cpu = voice.subjects.get(subject);
      let read = prior?.get(subject);
      if (cpu?.reaches && (read === undefined || cpu.probed > read.probed)) read = cpu;
      const stepped =
        read === undefined || Number.isNaN(read.stepped)
          ? metAt(mix.sinceOf(voice, 0), now, voice.freezesBefore)
          : fromOf(read.stepped, read.probed, now);
      s.dt = mix.capped(now - stepped);
      s.weight = weight;
      let delta: Record<string, unknown>;
      try {
        delta = voice.patch.at(phase, subject, s as never) as Record<string, unknown>;
      } catch (error) {
        if (error === REFUSED) return null;
        throw error;
      }
      if (this.refused) return null;
      sampled.set(subject, { stepped, probed: now });
      if (voice.unchecked) checkWrites(voice, delta);
      for (const slot of slots) {
        if (!Object.hasOwn(delta, slot.name)) continue;
        const given = delta[slot.name];
        if (given === undefined) continue;
        const v = numbersOf(given, slot.width, slot.oneAxisVector);
        if (v === undefined) return null;
        out[i * stride + slot.at] = 1;
        out.set(v, i * stride + slot.at + 1);
      }
    }
    this.sampled.set(voice, sampled);
    return out;
  }

  /** Keeps the read times of the accepted fold only. */
  commit(mix: Mixer<I, unknown>): void {
    for (const [voice, reads] of this.sampled) {
      const held = this.held.get(voice);
      if (held === undefined) this.held.set(voice, reads);
      else for (const [subject, read] of reads) held.set(subject, read);
    }
    this.sampled.clear();
    this.prune(mix);
  }

  prune(mix: Mixer<I, unknown>): void {
    for (const voice of this.held.keys())
      if (!mix.cued.includes(voice) && !mix.gone.includes(voice)) this.held.delete(voice);
  }

  back(mix: Mixer<I, unknown>, at: number): void {
    for (const [voice, reads] of this.held) {
      if (voice.parked) this.held.delete(voice);
      if (voice.parked || !mix.cued.includes(voice)) continue;
      for (const read of reads.values()) {
        if (read.stepped > at)
          read.stepped = !voice.freezesBefore && mix.sinceOf(voice, 0) > at ? Number.NaN : at;
        read.probed = Number.NaN;
      }
    }
  }

  relist(list: readonly I[]): void {
    this.clearRows();
    const kept = new Set(list);
    for (const [voice, reads] of this.held) {
      for (const subject of reads.keys()) if (!kept.has(subject)) reads.delete(subject);
      if (reads.size === 0) this.held.delete(voice);
    }
  }

  drop(subject: I): void {
    for (const reads of this.held.values()) reads.delete(subject);
  }

  clear(): void {
    this.held.clear();
    this.clearRows();
  }

  clearRows(): void {
    this.sampled.clear();
    this.placed = [];
    this.length = 0;
    this.setting.host = undefined;
  }

  /** Writes every hosted voice's values to `buffer`. */
  upload(device: GpuDevice, buffer: GpuBuffer): void {
    for (const { item, offset } of this.placed)
      if (item.length > 0) device.queue.writeBuffer(buffer, offset * 4, item);
  }
}
