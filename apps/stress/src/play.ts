import { performance } from 'node:perf_hooks';
import { setImmediate } from 'node:timers/promises';
import { HEARTBEAT_MS, touch } from '@stress/dirs';
import type { Recorder } from '@stress/records';
import type { Scenario } from '@stress/scenario';

export interface PlayOptions {
  frames: number;
  /** Aggregate this many frames into one record; unset writes one record per frame. */
  window?: number;
  quiet?: boolean;
}

const round = (v: number) => Math.round(v * 1e4) / 1e4;

/** Sorts `xs` in place and returns the `q` quantile. */
function quantile(xs: number[], q: number): number {
  xs.sort((a, b) => a - b);
  return xs[Math.min(xs.length - 1, Math.floor(q * xs.length))] ?? 0;
}

/** Steps `s` through every frame, timing each and recording the timings; `dir` is the run's directory. */
export async function play(
  s: Scenario,
  o: PlayOptions,
  records: Recorder,
  dir: string,
): Promise<void> {
  const buf = new Float64Array(s.width);
  const every = Math.min(1000, Math.max(1, Math.round(o.frames * 0.02)));
  const gc = (globalThis as { gc?: () => void }).gc;
  gc?.();

  let steps: number[] = [];
  let reads: number[] = [];
  let from = 0;
  const recent: number[] = [];
  // Give the capture stream a turn to open and start flushing the header.
  await setImmediate();
  await records.drain();
  let touched = performance.now();
  for (let f = 0; f < o.frames; f++) {
    const a = performance.now();
    s.step(f);
    const b = performance.now();
    s.read(buf);
    const c = performance.now();
    s.verify?.(f);
    // A browser runs promise handlers between frames; so does a run.
    await null;
    const step = b - a;
    const read = c - b;
    if (o.window) {
      steps.push(step);
      reads.push(read);
      if (steps.length === o.window || f === o.frames - 1) {
        records.write(
          {
            from,
            to: f,
            stepP50: round(quantile(steps, 0.5)),
            stepP99: round(quantile(steps, 0.99)),
            stepMax: round(steps[steps.length - 1] ?? 0),
            readP50: round(quantile(reads, 0.5)),
            readMax: round(reads[reads.length - 1] ?? 0),
            heap: process.memoryUsage().heapUsed,
            stats: s.stats(),
          },
          from,
        );
        steps = [];
        reads = [];
        from = f + 1;
      }
    } else {
      records.write({ f, step: round(step), read: round(read) }, f);
    }
    // Records left queued would grow the heap the windows measure.
    await records.drain();
    recent.push(step);
    if (recent.length > every) recent.shift();
    const report = (f + 1) % every === 0;
    const now = performance.now();
    if (report || now - touched >= HEARTBEAT_MS) {
      touch(dir);
      touched = now;
      await setImmediate();
      await records.drain();
    }
    if (report && !o.quiet && !process.stderr.writableNeedDrain) {
      const p50 = quantile([...recent], 0.5);
      console.error(`frame ${f + 1}/${o.frames}  step p50 ${p50.toFixed(2)} ms`);
    }
  }
}
