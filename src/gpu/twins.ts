import type { Mixer } from '../engine/mix/mixer.js';
import { weighed } from '../engine/time/clock.js';
import type { Voice } from '../engine/voice/voice.js';
import type { Projection } from '../types.js';
import { errorOnce, production, warnOnce } from '../warn.js';
import { type Answers, varies } from './answers.js';
import { type Kernel, type Output, offsetOf, sizeOf } from './kernel.js';
import { mapCopy, staging } from './readback.js';
import type { Runner } from './runner.js';
import { elapsedOf } from './table.js';
import { reaches } from './unread.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';
import type { Weighs } from './weight.js';

/** Twin check tolerances: what f32 math and the order of its operations leave apart from f64. */
export const RELATIVE = 1e-4;
/** Absolute tolerance: a color's trip through linear sRGB and back leaves about 4e-4 in f32. */
const ABSOLUTE = 1e-3;
const SAMPLES = 16;

interface Check {
  pending: boolean;
  complete: boolean;
  failedAt?: number;
}

interface Target {
  runner: Runner;
  output: Output;
  check: Check;
}

/** The CPU's values for a sample of the registered subjects, by their place in the list. */
export interface Sample {
  readonly picks: readonly number[];
  /** The subjects the fold covers. */
  readonly n: number;
  readonly cpu: readonly Record<string, unknown>[];
  readonly fresh: readonly Target[];
  readonly now: number;
}

function picksOf(n: number): number[] {
  const count = Math.min(SAMPLES, n);
  return Array.from({ length: count }, (_, j) =>
    Math.floor((j * (n - 1)) / Math.max(1, count - 1)),
  );
}

/** Whether a sampled subject took a positive weight from this voice in the selected fold. */
export function contributes<I>(
  mix: Mixer<I, unknown>,
  voice: Voice<I, unknown>,
  picks: readonly number[],
  weighs: Weighs,
  answers: Answers<I>,
  reads: Float32Array | null,
): boolean {
  const answer = varies(voice as Voice<unknown, unknown>) ? answers.of(voice) : null;
  const delays = answer?.delays ?? null;
  const reach = answer?.reach ?? null;
  return picks.some((i) => {
    if (!reaches(reach, i)) return false;
    const delay = delays?.[i] ?? 0;
    if (Number.isNaN(elapsedOf(voice, mix.sampled, delay))) return false;
    const fade =
      delays === null
        ? weighs.faded
        : mix.envelope(voice, mix.sampled, mix.shownOf(voice, mix.sinceOf(voice, delay))) *
          weighs.owned;
    return weighed(reads?.[i] ?? weighs.base, fade, 1) * mix.gained > 0;
  });
}

/** Whether a GPU number is past the twin check's tolerances from the CPU's. */
export function differs(gpu: number, cpu: number): boolean {
  if (Object.is(gpu, cpu)) return false;
  if (!Number.isFinite(gpu) || !Number.isFinite(cpu)) return true;
  return Math.abs(gpu - cpu) > ABSOLUTE + RELATIVE * Math.abs(cpu);
}

function report(fresh: readonly Target[], error: unknown): void {
  for (const { runner } of fresh)
    errorOnce(runner, `a gpu twin check could not read its values back: ${error}`);
}

/** The first sampled disagreement for this output, if any. */
function disagreement(o: Output, got: Float32Array, s: Sample): string | undefined {
  for (const [j, i] of s.picks.entries()) {
    const want = s.cpu[j]?.[o.name];
    const wants = typeof want === 'number' ? [want] : Array.isArray(want) ? (want as number[]) : [];
    for (let a = 0; a < o.axes; a++) {
      const g = got[offsetOf(o, s.n) + i * o.axes + a] as number;
      const w = wants[a] ?? Number.NaN;
      if (differs(g, w))
        return `the GPU runner writing ${o.name} gives ${g} on the GPU and ${w} on the CPU for subject ${i}; the runner and the patch's JS disagree`;
    }
  }
}

/** Compares `s` with the fold `k` wrote to `out`. */
function compare(
  device: GpuDevice,
  k: Kernel,
  out: GpuBuffer,
  s: Sample,
  pending: Set<GpuBuffer>,
  done: () => void,
): void {
  const bytes = sizeOf(k, s.n) * 4;
  const read = staging(device, bytes, 'blits gpu twins');
  pending.add(read);
  const compareMapped = () => {
    const got = new Float32Array(read.getMappedRange());
    const differences = new Map<string, string | undefined>();
    for (const { output, check } of s.fresh) {
      if (!differences.has(output.name)) differences.set(output.name, disagreement(output, got, s));
      const message = differences.get(output.name);
      if (message === undefined) check.complete = true;
      else if (check.failedAt === undefined) check.failedAt = s.now;
      else {
        check.complete = true;
        warnOnce(check, message, 'twin disagrees');
      }
    }
  };
  try {
    mapCopy(device, read, [{ from: out, offset: 0, at: 0, bytes }], (mapped) => {
      if (!pending.delete(read)) return;
      try {
        if (mapped) compareMapped();
      } catch (error) {
        report(s.fresh, error);
      } finally {
        read.destroy();
        done();
      }
    });
  } catch (error) {
    pending.delete(read);
    read.destroy();
    throw error;
  }
}

/** Checks each runner’s outputs against the CPU in development. */
export class Twins {
  private readonly checks = new WeakMap<Runner, Map<string, Check>>();
  private readonly buffers = new Set<GpuBuffer>();
  private closed = false;

  close(destroy: boolean): void {
    this.closed = true;
    if (destroy) for (const buffer of this.buffers) buffer.destroy();
    this.buffers.clear();
  }

  /** The CPU's sample just before this frame folds. */
  before<I>(
    mix: Mixer<I, unknown>,
    list: readonly I[],
    runners: readonly Runner[],
    outputs: readonly Output[],
    weighs: (index: number, picks: readonly number[]) => boolean,
    project: () => Projection<I, unknown>,
  ): Sample | null {
    if (this.closed || production() || !Number.isFinite(mix.sampled)) return null;
    const picks = picksOf(list.length);
    const now = mix.sampled;
    const fresh: Target[] = [];
    const included = new Set<Runner>();
    for (const [i, runner] of runners.entries()) {
      if (included.has(runner)) continue;
      const checks = this.checks.get(runner) ?? new Map<string, Check>();
      const targets = outputs.filter(({ name }) => {
        if (!runner.writes.includes(name)) return false;
        const check = checks.get(name);
        return check === undefined || (!check.complete && !check.pending && check.failedAt !== now);
      });
      if (targets.length === 0 || !weighs(i, picks)) continue;
      included.add(runner);
      this.checks.set(runner, checks);
      for (const output of targets) {
        const check = checks.get(output.name) ?? { complete: false, pending: false };
        checks.set(output.name, check);
        fresh.push({ runner, output, check });
      }
    }
    if (fresh.length === 0) return null;
    try {
      const frame = project();
      const cpu = picks.map((i) => ({ ...(frame.probe(list[i] as I) as Record<string, unknown>) }));
      return { picks, n: list.length, cpu, fresh, now };
    } catch (error) {
      report(fresh, error);
      return null;
    }
  }

  /** Checks the fold `k` wrote to `out` against `s`. */
  after(device: GpuDevice, k: Kernel, out: GpuBuffer, s: Sample | null): void {
    if (this.closed || s === null) return;
    for (const { check } of s.fresh) check.pending = true;
    const done = () => {
      for (const { check } of s.fresh) check.pending = false;
    };
    try {
      compare(device, k, out, s, this.buffers, done);
    } catch (error) {
      done();
      report(s.fresh, error);
    }
  }
}
