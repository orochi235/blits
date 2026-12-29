import type { Mixer } from '../engine/mix/mixer.js';
import { passAt, phaseAt, phaseBefore, weighed } from '../engine/time/clock.js';
import type { Voice } from '../engine/voice/voice.js';
import type { Projection } from '../types.js';
import { errorOnce, production, warnOnce } from '../warn.js';
import { type Answers, delayAnchorOf, varies } from './answers.js';
import { type Kernel, type Output, offsetOf, sizeOf } from './kernel.js';
import { mapCopy, SLOTS, staging } from './readback.js';
import type { Runner } from './runner.js';
import { elapsedOf } from './table.js';
import { reaches } from './unread.js';
import type { GpuBuffer, GpuDevice } from './webgpu.js';
import type { Weighs } from './weight.js';
import { clockUncertainty, phaseUncertainty } from './wgsl/timing.js';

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
  /** Where the voices of a disagreement not yet confirmed were read, as `Seen.places` gives them. */
  failed?: readonly PlaceOfRunner[];
}

/** Each branch is retained only while its contributor and every ancestor are live. */
interface Checks {
  readonly checks: Map<string, Check>;
  readonly next: WeakMap<object, Checks>;
}

/** What a voice gives one sampled subject in a fold: its weight there, fades and gain included. */
export interface Take {
  readonly weight: number;
  /** Where its runner was evaluated: its phase and pass as the kernel has them, or a motion's time. */
  readonly place: Place;
}

/** A sampled subject, by place in the sample, and where each voice it took from was evaluated. */
interface Seen {
  readonly pick: number;
  readonly places: readonly PlaceOfRunner[];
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
  readonly wrong?: Set<string>;
  readonly seen: Seen[];
}

/** The CPU's values for a sample of the registered subjects, by their place in the list. */
export interface Sample {
  readonly picks: readonly number[];
  /** The subjects the fold covers. */
  readonly n: number;
  readonly cpu: readonly Record<string, unknown>[];
  readonly fresh: readonly Evidence[];
}

function picksOf(n: number): number[] {
  const count = Math.min(SAMPLES, n);
  return Array.from({ length: count }, (_, j) =>
    Math.floor((j * (n - 1)) / Math.max(1, count - 1)),
  );
}

type Place = string | { readonly pass: number; readonly position: number; readonly error: number };
type PlaceOfRunner = readonly [id: number, place: Place];

/** Where a voice's runner was evaluated, with uncertainty for a shader-computed stagger clock. */
function placeOf<I>(voice: Voice<I, unknown>, elapsed: number, error?: number): Place {
  if (voice.motion !== undefined)
    return error === undefined
      ? String(elapsed)
      : { pass: 0, position: elapsed, error: error + clockUncertainty(elapsed, 0, 0) };
  const { duration, passes } = voice;
  const phase = elapsed < 0 ? phaseBefore(elapsed, duration) : phaseAt(elapsed, duration, passes);
  const pass = passAt(elapsed, duration, passes);
  if (error === undefined || !(duration > 0 && Number.isFinite(duration)))
    return `${Math.fround(phase)} ${pass}`;
  return { pass, position: phase, error: phaseUncertainty(phase, duration, error) };
}

/** Compare the pass and phase together so a seam snap cannot confirm a mismatch. */
function overlaps([id, a]: PlaceOfRunner, [prior, b]: PlaceOfRunner): boolean {
  if (id !== prior) return false;
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  return Math.abs(a.pass - b.pass + (a.position - b.position)) <= a.error + b.error;
}

/** What a voice gives each picked subject in the selected fold, null where it gives nothing. */
export function takesOf<I>(
  mix: Mixer<I, unknown>,
  voice: Voice<I, unknown>,
  picks: readonly number[],
  weighs: Weighs,
  answers: Answers<I>,
  reads: Float64Array | null,
  raw: number,
  origin: number,
): (Take | null)[] {
  const answer = varies(voice as Voice<unknown, unknown>) ? answers.of(voice) : null;
  const delays = answer?.delays ?? null;
  const reach = answer?.reach ?? null;
  const anchor = answer === null || delays === null ? 0 : delayAnchorOf(answer, voice.duration);
  return picks.map((i) => {
    if (!reaches(reach, i)) return null;
    const delay = delays?.[i] ?? 0;
    const elapsed = elapsedOf(voice, mix.sampled, delay);
    if (Number.isNaN(elapsed)) return null;
    const fade =
      delays === null
        ? weighs.faded
        : mix.envelope(voice, mix.sampled, mix.shownOf(voice, mix.sinceOf(voice, delay))) *
          weighs.owned;
    const weight = weighed(reads?.[i] ?? weighs.base, fade, 1) * mix.gained;
    if (!(weight > 0)) return null;
    const error = delays === null ? undefined : clockUncertainty(raw, delay - anchor, origin);
    return { weight, place: placeOf(voice, elapsed, error) };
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

/** A sampled subject the fold and the CPU disagree on, with both values. */
interface Disagreement extends Seen {
  readonly gpu: number;
  readonly cpu: number;
}

/** Each of `e`'s sampled subjects the fold and the CPU disagree on. */
function disagreements(e: Evidence, got: Float32Array, s: Sample): Disagreement[] {
  const o = e.output;
  return e.seen.flatMap((seen) => {
    const subject = s.picks[seen.pick] as number;
    const want = s.cpu[seen.pick]?.[o.name];
    const wants = typeof want === 'number' ? [want] : Array.isArray(want) ? (want as number[]) : [];
    for (let a = 0; a < o.axes; a++) {
      const gpu = got[offsetOf(o, s.n) + subject * o.axes + a] as number;
      const cpu = wants[a] ?? Number.NaN;
      if (differs(gpu, cpu)) return [{ ...seen, gpu, cpu }];
    }
    return [];
  });
}

/**
 * Whether every voice a subject took from is somewhere it was not when `check` failed. One that is
 * not repeats what it gave then, which rounding across a jump can put off as well as a wrong runner.
 */
const elsewhere = (check: Check, { places }: Seen): boolean =>
  !places.some((place) => check.failed?.some((prior) => overlaps(place, prior)));

/** Whether this agreeing fold actually exposed one complete runner value. */
function wholeAgreement(e: Evidence, got: Float32Array, s: Sample): boolean {
  const { output } = e;
  const { bounds, maskingRest } = output;
  if (bounds === undefined && maskingRest === undefined) return true;
  return e.seen.some(({ pick }) => {
    const start = offsetOf(output, s.n) + (s.picks[pick] as number) * output.axes;
    for (let axis = 0; axis < output.axes; axis++) {
      const value = got[start + axis] as number;
      if (
        (bounds !== undefined && (!differs(value, bounds[0]) || !differs(value, bounds[1]))) ||
        (maskingRest !== undefined && !differs(value, maskingRest[axis] as number))
      )
        return false;
    }
    return true;
  });
}

/** Takes what one comparison shows of `e`'s runners into its check, warning once it is confirmed. */
function judge(e: Evidence, got: Float32Array, s: Sample): void {
  const { check, alone, output } = e;
  const off = disagreements(e, got, s);
  if (off.length === 0) {
    if (alone && wholeAgreement(e, got, s)) check.complete = true;
    else check.failed = undefined;
    return;
  }
  if (check.failed === undefined) {
    check.failed = off.flatMap((d) => d.places);
    return;
  }
  const found = off.find((d) => elsewhere(check, d));
  if (found === undefined) return;
  check.complete = true;
  if (e.wrong?.has(output.name)) return;
  e.wrong?.add(output.name);
  const { gpu, cpu } = found;
  const subject = s.picks[found.pick];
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
  private readonly checks = new WeakMap<object, Checks>();
  private readonly wrong = new WeakMap<Runner, Set<string>>();
  private readonly ids = new WeakMap<object, number>();
  private numbered = 0;
  private readonly buffers = new Set<GpuBuffer>();
  private closed = false;

  close(destroy: boolean): void {
    this.closed = true;
    if (destroy) for (const buffer of this.buffers) buffer.destroy();
    this.buffers.clear();
  }

  private idOf(runner: object): number {
    let id = this.ids.get(runner);
    if (id === undefined) {
      id = this.numbered++;
      this.ids.set(runner, id);
    }
    return id;
  }

  private checkOf(keys: readonly object[], name: string, alone: boolean): Check {
    let branch = this.checks;
    let leaf: Checks | undefined;
    for (const key of keys) {
      leaf = branch.get(key);
      if (leaf === undefined) {
        leaf = { checks: new Map(), next: new WeakMap() };
        branch.set(key, leaf);
      }
      branch = leaf.next;
    }
    const by = (leaf as Checks).checks;
    const key = alone ? name : `shared ${name}`;
    let check = by.get(key);
    if (check === undefined) {
      check = { complete: false, pending: false };
      by.set(key, check);
    }
    return check;
  }

  private wrongOf(runner: Runner): Set<string> {
    let wrong = this.wrong.get(runner);
    if (wrong === undefined) {
      wrong = new Set();
      this.wrong.set(runner, wrong);
    }
    return wrong;
  }

  /** What a fold can still show of the runners writing `output`, by the runners each subject takes. */
  private evidence(
    output: Output,
    runners: readonly Runner[],
    count: number,
    takes: (index: number) => readonly (Take | null)[] | null,
    voices: readonly { readonly patch: object }[],
  ): Evidence[] {
    const writing = runners.flatMap((runner, i) => {
      if (!runner.writes.includes(output.name)) return [];
      const key = runner.authored === undefined ? runner : (voices[i]?.patch ?? runner);
      return [{ runner, key, i, own: this.checkOf([key], output.name, true) }];
    });
    if (
      writing.every(({ runner, own }) => own.complete || this.wrong.get(runner)?.has(output.name))
    )
      return [];
    const given = writing.map((g) => ({ ...g, takes: takes(g.i) }));
    const found = new Map<Check, Evidence>();
    for (let j = 0; j < count; j++) {
      const by = given.filter((g) => g.takes?.[j] != null);
      if (by.length === 0) continue;
      const alone = by.length === 1 && by[0]?.takes?.[j]?.weight === 1;
      // Nothing is left to learn of them, or one known to be wrong explains what they fold to.
      if (
        by.every((g) => g.own.complete) ||
        by.some((g) => this.wrong.get(g.runner)?.has(output.name))
      )
        continue;
      const first = by[0] as (typeof by)[number];
      const keys = [...new Set(by.map((g) => g.key))].sort((a, b) => this.idOf(a) - this.idOf(b));
      const check = alone ? first.own : this.checkOf(keys, output.name, false);
      if (check.complete || check.pending) continue;
      const places = by.map((g): PlaceOfRunner => [this.idOf(g.key), g.takes?.[j]?.place as Place]);
      const e = found.get(check);
      if (e === undefined)
        found.set(check, {
          runners: [...new Set(by.map((g) => g.runner))],
          output,
          alone,
          check,
          wrong: alone ? this.wrongOf(first.runner) : undefined,
          seen: [{ pick: j, places }],
        });
      else e.seen.push({ pick: j, places });
    }
    return [...found.values()].filter(({ check, seen }) => seen.some((x) => elsewhere(check, x)));
  }

  /** The CPU's sample just before this frame folds; `takes` gives what each voice gives `picks`. */
  before<I>(
    mix: Mixer<I, unknown>,
    list: readonly I[],
    runners: readonly Runner[],
    outputs: readonly Output[],
    takes: (index: number, picks: readonly number[]) => (Take | null)[] | null,
    project: () => Projection<I, unknown>,
    voices: readonly { readonly patch: object }[],
  ): Sample | null {
    if (this.closed || production() || this.buffers.size >= SLOTS || !Number.isFinite(mix.sampled))
      return null;
    const picks = picksOf(list.length);
    const asked = new Map<number, (Take | null)[] | null>();
    const of = (i: number) => {
      let t = asked.get(i);
      if (t === undefined) {
        t = takes(i, picks);
        asked.set(i, t);
      }
      return t;
    };
    const fresh = outputs.flatMap((o) => this.evidence(o, runners, picks.length, of, voices));
    if (fresh.length === 0) return null;
    try {
      const frame = project();
      const cpu = picks.map((i) => ({ ...(frame.probe(list[i] as I) as Record<string, unknown>) }));
      return { picks, n: list.length, cpu, fresh };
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
