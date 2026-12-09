import type { Mixer } from '../engine/mix/mixer.js';
import { weighed } from '../engine/time/clock.js';
import type { Voice } from '../engine/voice/voice.js';
import type { Projection } from '../types.js';
import { errorOnce, production, warnOnce } from '../warn.js';
import { type Answers, varies } from './answers.js';
import type { Kernel } from './kernel.js';
import { mapCopy, staging } from './readback.js';
import type { Runner } from './runner.js';
import { elapsedOf } from './table.js';
import { reaches } from './unread.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';
import type { Weighs } from './weight.js';

/** Twin check tolerances: what f32 math and the order of its operations leave apart from f64. */
const RELATIVE = 1e-4;
/** Absolute tolerance: a color's trip through linear sRGB and back leaves about 4e-4 in f32. */
const ABSOLUTE = 1e-3;
const SAMPLES = 16;

/** The CPU's values for a sample of the registered subjects, by their place in the list. */
export interface Sample {
  readonly picks: readonly number[];
  readonly cpu: readonly Record<string, unknown>[];
  readonly fresh: readonly Runner[];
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
    if (Number.isNaN(elapsedOf(voice, mix.now, delay))) return false;
    const fade =
      delays === null
        ? weighs.faded
        : mix.envelope(voice, mix.now, mix.shownOf(voice, mix.sinceOf(voice, delay))) *
          weighs.owned;
    return weighed(reads?.[i] ?? weighs.base, fade, 1) > 0;
  });
}

function differs(gpu: number, cpu: number): boolean {
  if (Object.is(gpu, cpu)) return false;
  if (!Number.isFinite(gpu) || !Number.isFinite(cpu)) return true;
  return Math.abs(gpu - cpu) > ABSOLUTE + RELATIVE * Math.abs(cpu);
}

function report(fresh: readonly Runner[], error: unknown): void {
  for (const runner of fresh)
    errorOnce(runner, `a gpu twin check could not read its values back: ${error}`);
}

/** Compares `s` with the fold `k` wrote to `out`, warning where they disagree. */
function compare(
  device: GpuDevice,
  k: Kernel,
  out: GpuBuffer,
  s: Sample,
  pending: Set<GpuBuffer>,
  done: (checked: boolean) => void,
): void {
  const read = staging(device, k.size * 4, 'blits gpu twins');
  pending.add(read);
  const check = () => {
    const got = new Float32Array(read.getMappedRange());
    for (const o of k.outputs) {
      const about = s.fresh.find((r) => r.writes.includes(o.name));
      if (about === undefined) continue;
      s.picks.forEach((i, j) => {
        const want = s.cpu[j]?.[o.name];
        const wants =
          typeof want === 'number' ? [want] : Array.isArray(want) ? (want as number[]) : [];
        for (let a = 0; a < o.axes; a++) {
          const g = got[o.offset + i * o.axes + a] as number;
          const w = wants[a] ?? Number.NaN;
          if (differs(g, w))
            warnOnce(
              about,
              `the GPU runner writing ${o.name} gives ${g} on the GPU and ${w} on the CPU for subject ${i}; the runner and the patch's JS disagree`,
            );
        }
      });
    }
  };
  try {
    mapCopy(device, read, [{ from: out, offset: 0, at: 0, bytes: k.size * 4 }], (mapped) => {
      if (!pending.delete(read)) return;
      let checked = false;
      try {
        if (mapped) {
          check();
          checked = true;
        }
      } catch (error) {
        report(s.fresh, error);
      } finally {
        read.destroy();
        done(checked);
      }
    });
  } catch (error) {
    pending.delete(read);
    read.destroy();
    throw error;
  }
}

/** Checks, in development, the first fold of each runner against the CPU. */
export class Twins {
  private readonly checked = new WeakSet<Runner>();
  private readonly pending = new WeakSet<Runner>();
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
    weighs: (index: number, picks: readonly number[]) => boolean,
    project: () => Projection<I, unknown>,
  ): Sample | null {
    if (this.closed || production() || !Number.isFinite(mix.now)) return null;
    const picks = picksOf(list.length);
    const fresh = [
      ...new Set(
        runners.filter((r, i) => !this.checked.has(r) && !this.pending.has(r) && weighs(i, picks)),
      ),
    ];
    if (fresh.length === 0) return null;
    try {
      const frame = project();
      const cpu = picks.map((i) => ({ ...(frame.probe(list[i] as I) as Record<string, unknown>) }));
      return { picks, cpu, fresh };
    } catch (error) {
      report(fresh, error);
      return null;
    }
  }

  /** Checks the fold `k` wrote to `out` against `s`. */
  after(device: GpuDevice, k: Kernel, out: GpuBuffer, s: Sample | null): void {
    if (this.closed || s === null) return;
    for (const r of s.fresh) this.pending.add(r);
    const done = (checked: boolean) => {
      for (const r of s.fresh) {
        this.pending.delete(r);
        if (checked) this.checked.add(r);
      }
    };
    try {
      compare(device, k, out, s, this.buffers, done);
    } catch (error) {
      done(false);
      report(s.fresh, error);
    }
  }
}
