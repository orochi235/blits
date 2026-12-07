import type { Mixer } from '../engine/mix/mixer.js';
import type { Projection } from '../types.js';
import { errorOnce, production, warnOnce } from '../warn.js';
import type { Kernel } from './kernel.js';
import { mapCopy, staging } from './readback.js';
import type { Runner } from './runner.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';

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

function sample<I>(
  frame: Projection<I, unknown>,
  list: readonly I[],
  fresh: readonly Runner[],
): Sample {
  const n = list.length;
  const count = Math.min(SAMPLES, n);
  const picks = Array.from({ length: count }, (_, j) =>
    Math.floor((j * (n - 1)) / Math.max(1, count - 1)),
  );
  const cpu = picks.map((i) => ({ ...(frame.probe(list[i] as I) as Record<string, unknown>) }));
  return { picks, cpu, fresh };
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
  done: (checked: boolean) => void,
): void {
  const read = staging(device, k.size * 4, 'blits gpu twins');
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
    read.destroy();
    throw error;
  }
}

/** Checks, in development, the first fold of each runner against the CPU. */
export class Twins {
  private readonly checked = new Set<string>();
  private readonly pending = new Set<string>();

  /** The CPU's sample just before this frame folds. */
  before<I>(
    mix: Mixer<I, unknown>,
    list: readonly I[],
    runners: readonly Runner[],
    project: () => Projection<I, unknown>,
  ): Sample | null {
    if (production() || !Number.isFinite(mix.now)) return null;
    const fresh = runners.filter((r) => !this.checked.has(r.key) && !this.pending.has(r.key));
    if (fresh.length === 0) return null;
    try {
      return sample(project(), list, fresh);
    } catch (error) {
      report(fresh, error);
      return null;
    }
  }

  /** Checks the fold `k` wrote to `out` against `s`. */
  after(device: GpuDevice, k: Kernel, out: GpuBuffer, s: Sample | null): void {
    if (s === null) return;
    for (const r of s.fresh) this.pending.add(r.key);
    const done = (checked: boolean) => {
      for (const r of s.fresh) {
        this.pending.delete(r.key);
        if (checked) this.checked.add(r.key);
      }
    };
    try {
      compare(device, k, out, s, done);
    } catch (error) {
      done(false);
      report(s.fresh, error);
    }
  }
}
