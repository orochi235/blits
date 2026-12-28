import { refuse } from '../../refuse.js';
import type { CatchUp } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import { sampleOf } from '../time/grid.js';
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
