import { childTimeFor } from '../../values/motion/easing/remap.js';
import { lastIndex } from '../history/sorted.js';
import type { Voice } from '../voice/voice.js';
import { type Clock, elapsedWith } from './clock.js';

/** Bounds what a voice's clock read over a mix-time window, including rewinds and rate turns. */
export function elapsedRange<I, O>(voice: Voice<I, O>, from: number, to: number): [number, number] {
  const log = voice.log;
  let i = log === null ? -1 : lastIndex(log, from, true);
  let clock: Clock = log?.[i] ?? voice;
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  const take = (end: number): void => {
    let a = from;
    let b = end;
    const owner = voice.owner;
    if (owner !== null) {
      const [lo, hi] = elapsedRange(owner, a, b);
      a = childTimeFor(owner, lo);
      b = childTimeFor(owner, hi);
    }
    const first = elapsedWith(clock, a);
    const last = elapsedWith(clock, b);
    low = Math.min(low, first, last);
    high = Math.max(high, first, last);
    const ramp = clock.ramp;
    if (ramp !== null && ramp.from * ramp.to < 0) {
      const turn = clock.anchorNow + (ramp.over * -ramp.from) / (ramp.to - ramp.from);
      if (turn > a && turn < b) {
        const at = elapsedWith(clock, turn);
        low = Math.min(low, at);
        high = Math.max(high, at);
      }
    }
  };
  if (log !== null)
    for (i++; i < log.length; i++) {
      const next = log[i];
      if (next === undefined || next.at > to) break;
      take(next.at);
      from = next.at;
      clock = next;
    }
  take(to);
  return [low, high];
}
