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

interface Selection<I> {
  readonly choices: readonly Choice<I>[];
  readonly status: 'pending' | 'ready' | 'failed';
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
  private readonly pending = new Map<string, Pending>();
  private readonly failed = new Map<string, Pending>();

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
  ): Selection<I> {
    const names = [...channels.keys()];
    const key = JSON.stringify([layout.map((r) => r.key), names, n]);
    let entry = this.built.get(key);
    if (entry !== undefined) recent(this.built, key, entry);
    else {
      entry = this.failed.get(key);
      if (entry !== undefined) recent(this.failed, key, entry);
      else entry = this.pending.get(key);
    }
    if (entry === undefined) {
      const made = compile(this.device, key, layout, channels, n, codes);
      const requested = { ...made, index, channels: new Set(names), n };
      entry = requested;
      this.pending.set(key, requested);
      const finish = () => {
        if (this.pending.get(key) !== requested) return;
        this.pending.delete(key);
        recent(requested.built.failed ? this.failed : this.built, key, requested);
        this.compiled();
      };
      made.compiled.then(finish, finish);
    }
    this.ready = entry.compiled;
    const b = entry.built;
    if (b.pipeline !== null)
      return {
        status: 'ready',
        choices: [
          {
            kernel: b.kernel,
            pipeline: b.pipeline,
            voices,
            runners,
            index: entry.index,
            hosting: NONE,
            gives: null,
          },
        ],
      };
    const candidates: StandIn<I>[] = [];
    for (const r of this.built.values()) {
      const candidate = standIn(r, voices, runners, names, n, host, hostable);
      if (candidate !== null) candidates.push(candidate);
    }
    return {
      status: b.failed ? 'failed' : 'pending',
      choices: candidates.sort(rank).map((s) => ({
        kernel: s.built.kernel,
        pipeline: s.built.pipeline as GpuComputePipeline,
        voices: s.voices,
        runners: s.runners,
        index: s.index,
        hosting: s.hosted,
        gives: s.channels,
      })),
    };
  }

  /** No kernel is needed for the current fold. */
  unselect(): void {
    this.ready = Promise.resolve();
  }

  /** Forgets every kernel. */
  clear(): void {
    this.built.clear();
    this.pending.clear();
    this.failed.clear();
    this.unselect();
  }
}

function recent(entries: Map<string, Pending>, key: string, value: Pending): void {
  entries.delete(key);
  entries.set(key, value);
  if (entries.size <= CACHE_SIZE) return;
  const oldest = entries.keys().next().value;
  if (oldest !== undefined) entries.delete(oldest);
}

/** More channels, then fewer hosted voices, then a smaller output. */
function rank<I>(a: StandIn<I>, b: StandIn<I>): number {
  return (
    b.channels.size - a.channels.size ||
    a.hosted.size - b.hosted.size ||
    a.built.kernel.size - b.built.kernel.size
  );
}
