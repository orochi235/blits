import type { Voice } from '../engine/voice/voice.js';
import { type Built, compile } from './compile.js';
import { hostRunner } from './hosted.js';
import { type ChannelLookup, packOf, type Runner } from './runner.js';
import { type Ready, type StandIn, standIn } from './stand-in.js';
import type { GpuComputePipeline, GpuDevice } from './webgpu.js';
import type { ChannelCode } from './wgsl/channels.js';

/** The kernel a frame folds on, and the voices it folds there. */
export interface Choice<I> {
  readonly kernel: Built['kernel'];
  readonly pipeline: GpuComputePipeline;
  readonly voices: Voice<I, unknown>[];
  /** The runner each voice runs by, in `voices` order. */
  readonly runners: readonly Runner[];
  readonly index: ReadonlyMap<string, number>;
  readonly hosting: ReadonlySet<Voice<I, unknown>>;
  /** The channels the fold gives where it is on a stand-in kernel; null where it gives them all. */
  readonly gives: ReadonlySet<string> | null;
}

const NONE: ReadonlySet<never> = new Set();
const CACHE_SIZE = 8;

interface Pending extends Ready {
  readonly compiled: Promise<void>;
}

/** The frame's runners, their order in the kernel, and the host runner every kernel starts with. */
export function runnersOf<I>(voices: readonly Voice<I, unknown>[], codes: ChannelLookup) {
  const host = hostRunner(codes);
  const runners = voices.map((v) => (packOf(v.patch, codes) as { runner: Runner }).runner);
  const unique = new Map(runners.map((r) => [r.key, r]));
  const keys = [...unique.keys()].sort();
  const layout = [host, ...keys.map((key) => unique.get(key) as Runner)];
  const index = new Map(layout.map((r, i) => [r.key, i]));
  return { host, runners, layout, index };
}

/** Kernels for recent frames, keyed by the active runners, channels and subject count. */
export class Kernels {
  /** Resolves once the kernel last asked for has compiled; rejects if it failed. */
  ready: Promise<void> = Promise.resolve();
  private readonly built = new Map<string, Pending>();

  constructor(
    private readonly device: GpuDevice,
    /** Called as a kernel finishes compiling, so the next read folds on it. */
    private readonly compiled: () => void,
  ) {}

  /** Chooses the frame's kernel or the compiled kernel that folds the most of the frame. */
  choose<I>(
    voices: Voice<I, unknown>[],
    { host, runners, layout, index }: ReturnType<typeof runnersOf<I>>,
    channels: ReadonlyMap<string, ChannelCode>,
    n: number,
    codes: ChannelLookup,
    hostable: (voice: Voice<I, unknown>) => boolean,
  ): Choice<I> | null {
    const names = [...channels.keys()];
    const key = JSON.stringify([layout.map((r) => r.key), names, n]);
    let entry = this.built.get(key);
    if (entry === undefined) {
      const made = compile(this.device, key, layout, channels, n, codes);
      const requested = { ...made, index, channels: new Set(names), n };
      entry = requested;
      const finish = () => {
        if (this.built.get(key) === requested) this.compiled();
      };
      made.compiled.then(finish, finish);
    }
    this.ready = entry.compiled;
    this.built.delete(key);
    this.built.set(key, entry);
    if (this.built.size > CACHE_SIZE) {
      const oldest = this.built.keys().next().value;
      if (oldest !== undefined) this.built.delete(oldest);
    }
    const b = entry.built;
    if (b.failed) return null;
    if (b.pipeline !== null)
      return {
        kernel: b.kernel,
        pipeline: b.pipeline,
        voices,
        runners,
        index: entry.index,
        hosting: NONE,
        gives: null,
      };
    let s: StandIn<I> | null = null;
    for (const r of this.built.values()) {
      const t = standIn(r, voices, runners, names, n, host, hostable);
      if (t !== null && (s === null || better(t, s))) s = t;
    }
    if (s === null) return null;
    const { kernel, pipeline } = s.built;
    return {
      kernel,
      pipeline: pipeline as GpuComputePipeline,
      voices: s.voices,
      runners: s.runners,
      index: s.index,
      hosting: s.hosted,
      gives: s.channels,
    };
  }

  /** Forgets every kernel. */
  clear(): void {
    this.built.clear();
    this.ready = Promise.resolve();
  }
}

/** Whether `a` stands in better than `b`: more channels, then fewer hosted voices, then a smaller output. */
function better<I>(a: StandIn<I>, b: StandIn<I>): boolean {
  if (a.channels.size !== b.channels.size) return a.channels.size > b.channels.size;
  if (a.hosted.size !== b.hosted.size) return a.hosted.size < b.hosted.size;
  return a.built.kernel.size < b.built.kernel.size;
}
