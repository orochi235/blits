import { ownTimeFor } from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';
import { crossingWith, elapsedWith, rateWith, timeWith } from './clock.js';
import { crossing, originOf, type Past } from './origin.js';

interface KeptEnd {
  local: number;
  at?: number;
  until?: number;
}

function keptLocalEnd<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  direction: number,
): KeptEnd | undefined {
  const past = voice.clocks;
  if (past === null || (voice.anchorElapsed - elapsed) * direction < 0) return undefined;
  let at = voice.anchorNow;
  for (let i = past.length - 1; i >= 0; i--) {
    const p = past[i];
    if (p === undefined || p.until !== at) return undefined;
    if (p.rebuilds !== voice.rebuilds) return enteredPast(past[i + 1], elapsed, direction);
    const end = endOn(p, elapsed, at, direction, (p.n ?? i) === 0);
    if (end !== null) return end;
    at = p.anchorNow;
  }
  // Of the clocks let go of, the last one short of each end it freezes at is kept.
  const old = voice.originPrefix;
  if (direction < 0) return undefined;
  if (old === null) return enteredPast(past[0], elapsed, direction);
  for (let i = old.length - 1; i >= 0; i--) {
    const p = old[i] as Past;
    if (p.rebuilds !== voice.rebuilds) return undefined;
    const end = endOn(p, elapsed, at, direction, p.n === 0);
    if (end !== null) return end;
    at = p.anchorNow;
  }
  return undefined;
}

/**
 * Where a clock a seek entered already past `elapsed`, rebuilding the records, would have read it:
 * they were stepped there whole, whatever clocks the voice has run on past it since.
 */
function enteredPast(p: Past | undefined, elapsed: number, direction: number): KeptEnd | undefined {
  if (p === undefined || direction < 0) return undefined;
  const at = timeWith(p, elapsed);
  return at <= p.until ? { local: at, until: p.soughtAt } : undefined;
}

/** Where `p` got to `elapsed`, the clocks after it, from `at` on, being past it; null where `p` is too. */
function endOn(
  p: Past,
  elapsed: number,
  at: number,
  direction: number,
  oldest: boolean,
): KeptEnd | null | undefined {
  const last = elapsedWith(p, p.until);
  if ((last - elapsed) * direction < 0) return p.sought ? { local: at, at: p.soughtAt } : undefined;
  const hit = crossingWith(p, elapsed, direction);
  if (hit <= p.until) return { local: hit, until: p.soughtAt };
  if (p.anchorElapsed === elapsed && last === elapsed && rateWith(p, p.anchorNow) === 0)
    return { local: oldest ? p.anchorNow : p.until, until: p.soughtAt };
  return null;
}

/**
 * The mix time a voice reached its frozen edge through a keep-state seek or a previous clock
 * segment. A seek crossing the edge lands there at the write, even when no clock read it exactly.
 */
export function keptEnd<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  now: number,
  direction = 1,
): number {
  const end = keptLocalEnd(voice, elapsed, direction);
  if (end?.at !== undefined) return end.at;
  const owner = voice.owner;
  if (owner === null) return end?.local ?? Number.NaN;
  const forward = end?.local ?? crossingWith(voice, elapsed, direction);
  const backward = end === undefined ? crossingWith(voice, elapsed, -direction) : Infinity;
  const up = backward < forward ? -1 : 1;
  const local = Math.min(forward, backward);
  const own = ownTimeFor(owner, Number.isFinite(local) ? local : timeWith(voice, elapsed), up < 0);
  const kept = keptEnd(owner, own, now, up);
  if (!Number.isNaN(kept) || end === undefined) return kept;
  const bound = end.until ?? now;
  const first = crossing(owner, own, -Infinity, bound, up);
  const latest = crossing(owner, own, first, bound, -up);
  return Number.isFinite(latest) ? latest : originOf(owner, own, true);
}

/** The latest forward crossing of an owned voice's end after a prior subject step. */
export function endOrigin<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  now: number,
  stepped: number,
): number {
  const first = originOf(voice, elapsed, true);
  if (!(stepped < now) || (first > stepped && first <= now)) return first;
  const recent = crossing(voice, elapsed, stepped, now, 1);
  return recent > stepped ? recent : first;
}
