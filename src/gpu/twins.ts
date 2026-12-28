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

/** What is known of one runner's output, or of one output several runners fold into together. */
interface Check {
  pending: boolean;
  /** Set once there is nothing left to learn: it agreed on its own, or was warned about. */
  complete: boolean;
  /** Set where a runner was found to disagree on its own. */
  wrong?: boolean;
  /** Set by a disagreement not yet confirmed. */
  failedAt?: number;
}

/** What a voice gives one sampled subject in a fold: its weight there, fades and gain included. */
export interface Take {
  readonly weight: number;
}

/**
 * The sampled subjects that took an output from the same runners. Where one voice gave a subject
 * its whole value at weight 1, `alone`, the fold shows what that voice's runner gave. Anywhere else
 * a wrong value may be any contributor's, and a right one may be errors that cancel or are too
 * faint to tell.
 */
interface Evidence {
  readonly runners: readonly Runner[];
  readonly output: Output;
  readonly alone: boolean;
  readonly check: Check;
  /** The subjects, by place in the sample. */
  readonly at: number[];
}

/** The CPU's values for a sample of the registered subjects, by their place in the list. */
export interface Sample {
  readonly picks: readonly number[];
  /** The subjects the fold covers. */
  readonly n: number;
  readonly cpu: readonly Record<string, unknown>[];
  readonly fresh: readonly Evidence[];
  readonly now: number;
}

function picksOf(n: number): number[] {
  const count = Math.min(SAMPLES, n);
  return Array.from({ length: count }, (_, j) =>
    Math.floor((j * (n - 1)) / Math.max(1, count - 1)),
  );
}

/** What a voice gives each picked subject in the selected fold, null where it gives nothing. */
export function takesOf<I>(
  mix: Mixer<I, unknown>,
  voice: Voice<I, unknown>,
  picks: readonly number[],
  weighs: Weighs,
  answers: Answers<I>,
  reads: Float32Array | null,
): (Take | null)[] {
  const answer = varies(voice as Voice<unknown, unknown>) ? answers.of(voice) : null;
  const delays = answer?.delays ?? null;
  const reach = answer?.reach ?? null;
  return picks.map((i) => {
    if (!reaches(reach, i)) return null;
    const delay = delays?.[i] ?? 0;
    if (Number.isNaN(elapsedOf(voice, mix.sampled, delay))) return null;
    const fade =
      delays === null
        ? weighs.faded
        : mix.envelope(voice, mix.sampled, mix.shownOf(voice, mix.sinceOf(voice, delay))) *
          weighs.owned;
    const weight = weighed(reads?.[i] ?? weighs.base, fade, 1) * mix.gained;
    return weight > 0 ? { weight } : null;
  });
}

/** Whether a GPU number is past the twin check's tolerances from the CPU's. */
export function differs(gpu: number, cpu: number): boolean {
  if (Object.is(gpu, cpu)) return false;
  if (!Number.isFinite(gpu) || !Number.isFinite(cpu)) return true;
  return Math.abs(gpu - cpu) > ABSOLUTE + RELATIVE * Math.abs(cpu);
}

function report(fresh: readonly Evidence[], error: unknown): void {
  for (const runner of new Set(fresh.flatMap((e) => e.runners)))
    errorOnce(runner, `a gpu twin check could not read its values back: ${error}`);
}

/** The first of `e`'s sampled subjects the fold and the CPU disagree on, with both values, if any. */
function disagreement(
  e: Evidence,
  got: Float32Array,
  s: Sample,
): { subject: number; gpu: number; cpu: number } | undefined {
  const o = e.output;
  for (const j of e.at) {
    const subject = s.picks[j] as number;
    const want = s.cpu[j]?.[o.name];
    const wants = typeof want === 'number' ? [want] : Array.isArray(want) ? (want as number[]) : [];
    for (let a = 0; a < o.axes; a++) {
      const gpu = got[offsetOf(o, s.n) + subject * o.axes + a] as number;
      const cpu = wants[a] ?? Number.NaN;
      if (differs(gpu, cpu)) return { subject, gpu, cpu };
    }
  }
}

/** Takes what one comparison shows of `e`'s runners into its check, warning once it is confirmed. */
function judge(e: Evidence, got: Float32Array, s: Sample): void {
  const { check, alone, output } = e;
  const found = disagreement(e, got, s);
  if (found === undefined) {
    if (alone) check.complete = true;
    else check.failedAt = undefined;
    return;
  }
  if (check.failedAt === undefined) {
    check.failedAt = s.now;
    return;
  }
  check.complete = true;
  check.wrong = alone;
  const { subject, gpu, cpu } = found;
  warnOnce(
    check,
    alone
      ? `the GPU runner writing ${output.name} gives ${gpu} on the GPU and ${cpu} on the CPU for subject ${subject}; the runner and the patch's JS disagree`
      : `the GPU folds ${output.name} to ${gpu} and the CPU to ${cpu} for subject ${subject}; one of the GPU runners that show there and its patch's JS disagree`,
    'twin disagrees',
  );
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
    for (const e of s.fresh) judge(e, got, s);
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

/**
 * Checks each runner’s outputs against the CPU in development. A runner is done with only on a
 * subject it gives the whole value of; until then the folds it shows in are sampled again.
 */
export class Twins {
  /** Per runner, its own check of each output, and of each it folds with later-numbered runners. */
  private readonly checks = new WeakMap<Runner, Map<string, Check>>();
  private readonly ids = new WeakMap<Runner, number>();
  private numbered = 0;
  private readonly buffers = new Set<GpuBuffer>();
  private closed = false;

  close(destroy: boolean): void {
    this.closed = true;
    if (destroy) for (const buffer of this.buffers) buffer.destroy();
    this.buffers.clear();
  }

  private idOf(runner: Runner): number {
    let id = this.ids.get(runner);
    if (id === undefined) {
      id = this.numbered++;
      this.ids.set(runner, id);
    }
    return id;
  }

  /** The check `runner` holds for `key`: an output's name, or that and the others folding into it. */
  private checkOf(runner: Runner, key: string): Check {
    let by = this.checks.get(runner);
    if (by === undefined) {
      by = new Map();
      this.checks.set(runner, by);
    }
    let check = by.get(key);
    if (check === undefined) {
      check = { complete: false, pending: false };
      by.set(key, check);
    }
    return check;
  }

  /** What a fold can still show of the runners writing `output`, by the runners each subject takes. */
  private evidence(
    output: Output,
    runners: readonly Runner[],
    count: number,
    takes: (index: number) => readonly (Take | null)[] | null,
    now: number,
  ): Evidence[] {
    const writing = runners.flatMap((r, i) => (r.writes.includes(output.name) ? [i] : []));
    if (writing.every((i) => this.checkOf(runners[i] as Runner, output.name).complete)) return [];
    const given = writing.map((i) => ({ runner: runners[i] as Runner, takes: takes(i) }));
    const found = new Map<Check, Evidence>();
    for (let j = 0; j < count; j++) {
      const by = given.filter((g) => g.takes?.[j] != null);
      if (by.length === 0) continue;
      const alone = by.length === 1 && by[0]?.takes?.[j]?.weight === 1;
      const set = [...new Set(by.map((g) => g.runner))].sort((a, b) => this.idOf(a) - this.idOf(b));
      const own = set.map((r) => this.checkOf(r, output.name));
      // Nothing is left to learn of them, or one known to be wrong explains what they fold to.
      if (own.every((c) => c.complete) || own.some((c) => c.wrong)) continue;
      const check = alone
        ? (own[0] as Check)
        : this.checkOf(set[0] as Runner, `${output.name} ${set.map((r) => this.idOf(r))}`);
      if (check.complete || check.pending || check.failedAt === now) continue;
      const e = found.get(check);
      if (e === undefined) found.set(check, { runners: set, output, alone, check, at: [j] });
      else e.at.push(j);
    }
    return [...found.values()];
  }

  /** The CPU's sample just before this frame folds; `takes` gives what each voice gives `picks`. */
  before<I>(
    mix: Mixer<I, unknown>,
    list: readonly I[],
    runners: readonly Runner[],
    outputs: readonly Output[],
    takes: (index: number, picks: readonly number[]) => (Take | null)[] | null,
    project: () => Projection<I, unknown>,
  ): Sample | null {
    if (this.closed || production() || !Number.isFinite(mix.sampled)) return null;
    const picks = picksOf(list.length);
    const now = mix.sampled;
    const asked = new Map<number, (Take | null)[] | null>();
    const of = (i: number) => {
      let t = asked.get(i);
      if (t === undefined) {
        t = takes(i, picks);
        asked.set(i, t);
      }
      return t;
    };
    const fresh = outputs.flatMap((o) => this.evidence(o, runners, picks.length, of, now));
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
