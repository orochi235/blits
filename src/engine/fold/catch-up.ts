import { refuse } from '../../refuse.js';
import type { CatchUp } from '../../types.js';
import { last } from '../history/sorted.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import { rateWith } from '../time/clock.js';
import { sampleOf } from '../time/grid.js';
import { endReached } from '../time/map.js';
import { clockAt, elapsedAt, ownerReadingAt } from '../time/origin.js';
import type { Voice } from '../voice/voice.js';

const WAYS: readonly unknown[] = ['exact', 'fresh', 'frames'] satisfies CatchUp[];

/** A `catchUp` as given, refused where it names no way, or needs frames nothing keeps. */
export function checkedCatchUp(way: CatchUp | undefined, keeps: boolean): CatchUp | undefined {
  if (way === undefined) return undefined;
  if (!WAYS.includes(way)) refuse('catchUp', 'way', "'exact', 'fresh' or 'frames'", way);
  if (way === 'frames' && !keeps)
    throw new Error(
      "blits: catchUp 'frames' steps through the frames `history` keeps: make the mix with one",
    );
  return way;
}

/** How a voice catches a subject up: as its spec says, else its mix, else its transport. */
export function catchUpOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): CatchUp {
  return voice.spec.catchUp ?? mix.opts.catchUp ?? 'exact';
}

/** The times `mix` sampled at in the frames held past `after` and before `before`, each once. */
export function framesBetween<I, O>(
  mix: Mixer<I, O>,
  after: number,
  before: number,
): readonly number[] {
  const { past, frames } = mix.transport;
  const held = (past ?? frames).between(after, before);
  if (held.length === 0 || (mix.grids === null && mix.transport.grids === null)) return held;
  // Frames within one cell of a grid sampled one time, and only the first of them stepped.
  const out: number[] = [];
  let last = after;
  for (const at of held) {
    const sampled = sampleOf(mix, at);
    if (!(sampled > last && sampled < before)) continue;
    out.push(sampled);
    last = sampled;
  }
  return out;
}

/**
 * Whether the frames held take a record read at `now` from `held.from` in the gaps play did: `now` is
 * a frame's own time, and memory reaches back to where its steps went on from.
 */
export function framesCover<I, O>(mix: Mixer<I, O>, held: Subject<unknown>): boolean {
  const frames = mix.transport.past ?? mix.transport.frames;
  const first = frames.first;
  if (first === undefined || !(first.at <= (held.from ?? Number.POSITIVE_INFINITY))) return false;
  const last = frames.at(mix.now);
  return last !== undefined && sampleOf(mix, last.at) === mix.sampled;
}

/** The target a read at this frame steps to. A frozen frame can step to its edge once. */
export function stepTarget<I, O>(
  voice: Voice<I, O>,
  held: Subject<unknown>,
  now: number,
  raw: number,
  shown: number,
  early: boolean,
  from: number,
): number {
  if (Number.isNaN(shown)) return Number.NaN;
  if (early)
    return voice.ranBackTo(
      held.delay,
      now,
      Number.isFinite(held.since) ? Math.max(from, held.since) : from,
    );
  if (raw > shown) return endReached(voice, held.delay + voice.span, now);
  return held.since > now && held.since !== Infinity ? Number.NaN : now;
}

/** A missed frame takes the clock that was in force then, including its owner's clock. */
export function missedTarget<I, O>(
  voice: Voice<I, O>,
  held: Subject<unknown>,
  at: number,
  from: number,
): number {
  const control = voice.log === null ? undefined : last(voice.log, at, true);
  const local = voice.owner === null ? at : ownerReadingAt(voice.owner, at);
  const start = control?.start ?? voice.start;
  const floor = control?.startFloor ?? voice.startFloor;
  if (local < start || at < floor) return Number.NaN;
  const raw = elapsedAt(voice, at) - held.delay;
  const early = !voice.beginless && raw < 0;
  if (early || raw > voice.span) {
    const past = control === undefined ? clockAt(voice, local, at) : control;
    const direction = (Math.sign(rateWith(past, local)) || past.lastWay || 1) * ownerWay(voice, at);
    if (
      early &&
      !voice.freezesBefore &&
      direction >= 0 &&
      control?.out?.back !== true &&
      control?.out?.opening !== true
    )
      return Number.NaN;
    if (!early && !voice.freezesAfter && direction < 0) return Number.NaN;
  }
  const shown = early ? 0 : Math.min(raw, voice.span);
  return stepTarget(voice, held, at, raw, shown, early, from);
}

function ownerWay<I, O>(voice: Voice<I, O>, at: number): number {
  const owner = voice.owner;
  if (owner === null) return 1;
  const local = owner.owner === null ? at : ownerReadingAt(owner.owner, at);
  const clock = clockAt(owner, local, at);
  return (Math.sign(rateWith(clock, local)) || clock.lastWay || 1) * ownerWay(owner, at);
}

export function reducedAt<I, O>(mix: Mixer<I, O>, at: number): boolean {
  const log = mix.reducedFrames;
  return log === null
    ? typeof mix.opts.reduce === 'function'
      ? false
      : mix.reducedNow
    : (last(log, at, true)?.value ?? false);
}
