import { childTimeFor } from '../../values/motion/easing/remap.js';
import { courseOf, readStage } from '../marks/course.js';
import type { Voice } from '../voice/voice.js';
import { elapsedWith } from './clock.js';
import { stopRevision } from './stops.js';

/** The least a voice's clock read over a window from `from` to `to`, and the frame it was worked out in. */
interface Least {
  frame: number;
  from: number;
  to: number;
  low: number;
  revision: number;
}

/** Kept a frame, since every subject a voice plays on asks. */
const kept = new WeakMap<object, Least>();

/**
 * The least a voice's clock read from mix time `from` to `to`, through every clock its handle, a fit
 * or its owner's clock put it on, and where its arc held it; read as run on before its owner opened,
 * so never more than a read of the window finds.
 */
export function leastRead<I, O>(
  voice: Voice<I, O>,
  from: number,
  to: number,
  frame: number,
): number {
  // On one straight clock through one after another, all it read lies between the ends.
  if (straight(voice, from)) return Math.min(readOn(voice, from), readOn(voice, to));
  let least = kept.get(voice);
  if (least === undefined) {
    least = { frame: Number.NaN, from, to, low: 0, revision: -1 };
    kept.set(voice, least);
  }
  if (
    least.frame !== frame ||
    least.from !== from ||
    least.to !== to ||
    least.revision !== stopRevision
  ) {
    least.frame = frame;
    least.from = from;
    least.to = to;
    least.revision = stopRevision;
    least.low = lowOf(voice, from, to);
  }
  return least.low;
}

/** Whether a voice, and every owner above it, has only run at one rate and is never held. */
function straight<I, O>(voice: Voice<I, O>, from: number): boolean {
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner)
    if (
      v.stints !== null ||
      v.ramp !== null ||
      v.stopsAt < Number.POSITIVE_INFINITY ||
      (v.stopChanges !== null && (v.stopChanges.at(-1)?.at ?? -Infinity) >= from)
    )
      return false;
  return true;
}

function readOn<I, O>(voice: Voice<I, O>, now: number): number {
  const { owner } = voice;
  return elapsedWith(voice, owner === null ? now : childTimeFor(owner, readOn(owner, now)));
}

function lowOf<I, O>(voice: Voice<I, O>, from: number, to: number): number {
  let low = Number.POSITIVE_INFINITY;
  for (const s of courseOf(voice, undefined, 0, undefined, from).stages) {
    if (s.to < from || s.from > to) continue;
    low = Math.min(low, readStage(s, Math.max(from, s.from)), readStage(s, Math.min(to, s.to)));
  }
  return Number.isNaN(low) ? Number.NEGATIVE_INFINITY : low;
}
