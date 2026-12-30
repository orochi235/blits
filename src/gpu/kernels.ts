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
const NO_KERNEL = Promise.resolve();
const CACHE_SIZE = 8;
const COMPILE_LIMIT = 2;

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

/** Kernels for recent frames, keyed by the active runners and channels; any subject count folds on one. */
export class Kernels {
  /** Resolves once the kernel last asked for has compiled; rejects if it failed. */
  ready: Promise<void> = NO_KERNEL;
  private readonly built = new Map<string, Pending>();
  private readonly pending = new Map<string, Pending>();
  private readonly failed = new Map<string, Pending>();

  private waiting: {
    key: string;
    start: () => Pending;
    readonly promise: Promise<void>;
    readonly settle: (next?: Promise<void>) => void;
  } | null = null;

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
    codes: ChannelLookup,
    hostable: (voice: Voice<I, unknown>) => boolean,
    requestedFits = true,
  ): Selection<I> {
    const names = [...channels.keys()];
    let failed = false;
    if (requestedFits) {
      const key = JSON.stringify([layout.map((r) => r.key), names]);
      let entry = this.built.get(key);
      if (entry !== undefined) recent(this.built, key, entry);
      else {
        entry = this.failed.get(key);
        if (entry !== undefined) recent(this.failed, key, entry);
        else entry = this.pending.get(key);
      }
      if (entry === undefined) {
        if (this.pending.size < COMPILE_LIMIT) {
          entry = this.start(key, layout, channels, codes, index);
        } else {
          if (this.waiting === null) {
            let settle!: (next?: Promise<void>) => void;
            const promise = new Promise<void>((resolve) => {
              settle = resolve;
            });
            void promise.catch(() => {});
            this.waiting = {
              key,
              start: () => this.start(key, layout, channels, codes, index),
              promise,
              settle,
            };
          } else if (this.waiting.key !== key) {
            this.waiting.key = key;
            this.waiting.start = () => this.start(key, layout, channels, codes, index);
          }
          this.ready = this.waiting.promise;
        }
      }
      if (entry !== undefined) {
        this.ready = entry.compiled;
        this.waiting?.settle(this.ready);
        this.waiting = null;
      }
      const b = entry?.built;
      if (entry !== undefined && b !== undefined && b.pipeline !== null)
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
      failed = b?.failed === true;
    } else this.unselect();
    const candidates: StandIn<I>[] = [];
    for (const r of this.built.values()) {
      const candidate = standIn(r, voices, runners, names, host, hostable);
      if (candidate !== null) candidates.push(candidate);
    }
    return {
      status: failed ? 'failed' : 'pending',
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

  private start(
    key: string,
    layout: readonly Runner[],
    channels: ReadonlyMap<string, ChannelCode>,
    codes: ChannelLookup,
    index: ReadonlyMap<string, number>,
  ): Pending {
    const made = compile(this.device, key, layout, channels, codes);
    const requested = { ...made, index, channels: new Set(channels.keys()) };
    this.pending.set(key, requested);
    const finish = () => {
      if (this.pending.get(key) !== requested) return;
      this.pending.delete(key);
      recent(requested.built.failed ? this.failed : this.built, key, requested);
      this.compiled();
      const queued = this.waiting;
      if (queued === null) return;
      this.waiting = null;
      try {
        queued.settle(queued.start().compiled);
      } catch (error) {
        queued.settle(Promise.reject(error));
      }
    };
    made.compiled.then(finish, finish);
    return requested;
  }

  /** No kernel is needed for the current fold. */
  unselect(): void {
    this.waiting?.settle();
    this.waiting = null;
    this.ready = NO_KERNEL;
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

/** More channels, then fewer hosted voices, then fewer axes a subject. */
function rank<I>(a: StandIn<I>, b: StandIn<I>): number {
  return (
    b.channels.size - a.channels.size ||
    a.hosted.size - b.hosted.size ||
    a.built.kernel.axes - b.built.kernel.axes
  );
}
