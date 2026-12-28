import type { Handle } from '@msb235/blits';
import type { TimingEdge } from './timing';

export const itemOf = (node: string) =>
  node.startsWith('voice:') || node.startsWith('group:')
    ? node.slice(node.indexOf(':') + 1)
    : undefined;

/** A placement offset is measured on its asker's owner clock. */
export function hostOffset(by: number, clock: number): number | undefined {
  if (by === 0) return 0;
  if (clock === 0 || !Number.isFinite(clock)) return undefined;
  const offset = by / clock;
  return Number.isFinite(offset) ? offset : undefined;
}

export function hostLead(edges: readonly TimingEdge[], clock: (asker: string) => number): number {
  let lead = 0;
  for (const { asker, by } of edges)
    if (asker !== undefined && by !== undefined)
      lead = Math.max(lead, -(hostOffset(by, clock(asker)) ?? 0));
  return lead;
}

interface Ramp {
  start: number | (() => number);
  from: number;
  to: number;
  over: number;
}

const controls = new WeakMap<object, Ramp[]>();

/** Remembers a successful Live rate write, measured on the handle's parent clock. */
export function noteClock(
  handle: object,
  start: Ramp['start'],
  from: number,
  to: number,
  over: number,
): void {
  if (typeof start === 'number' && !Number.isFinite(start)) return;
  const timeline =
    typeof start === 'function'
      ? []
      : (controls.get(handle) ?? []).filter(
          (ramp) => typeof ramp.start === 'function' || ramp.start < start,
        );
  timeline.push({ start, from, to, over });
  controls.set(handle, timeline);
}

/** Elapsed ms from a rate write through its linear ramp and then its constant final rate. */
function integrated({ from, to, over }: Ramp, dt: number): number {
  if (dt <= 0) return from * dt;
  if (dt >= over) return ((from + to) * over) / 2 + to * (dt - over);
  return from * dt + ((to - from) * (dt / over) * dt) / 2;
}

function reading<I>(owner: Handle<I>, now: number, at: number, starts: Map<Ramp, number>): number {
  const parent = owner.owner;
  const there = parent === undefined ? at : reading(parent, now, at, starts);
  const here = parent?.elapsed ?? now;
  const timeline = controls.get(owner);
  if (timeline === undefined) return owner.elapsed + (there - here) * owner.rate;
  const startOf = (ramp: Ramp): number => {
    if (typeof ramp.start === 'number') return ramp.start;
    const known = starts.get(ramp);
    if (known !== undefined) return known;
    const atStart = ramp.start();
    const start = parent === undefined ? atStart : reading(parent, now, atStart, starts);
    starts.set(ramp, start);
    return start;
  };
  const integral = (to: number) => {
    let elapsed = 0;
    for (let i = 0; i < timeline.length; i++) {
      const ramp = timeline[i] as Ramp;
      const start = startOf(ramp);
      const next = timeline[i + 1];
      const stop = Math.min(to, next === undefined ? Infinity : startOf(next));
      if (to < start)
        return i === 0 && typeof ramp.start === 'number' ? integrated(ramp, to - start) : elapsed;
      elapsed += integrated(ramp, stop - start);
    }
    return elapsed;
  };
  return owner.elapsed + integral(there) - integral(here);
}

/**
 * Moves from a mix time by local owner ms. Null for a chain whose rate has no Live history;
 * undefined if that chain cannot reach the requested output reading.
 */
export function rampShift<I>(
  owner: Handle<I> | undefined,
  now: number,
  from: number,
  by: number,
): number | undefined | null {
  if (owner === undefined) return null;
  let known = false;
  let rate = 1;
  for (let h: Handle<I> | undefined = owner; h !== undefined; h = h.owner) {
    known ||= controls.has(h);
    rate *= h.rate;
  }
  if (!known) return null;
  const starts = new Map<Ramp, number>();
  const start = reading(owner, now, from, starts);
  if (!Number.isFinite(start)) return undefined;
  const sign = Math.sign(reading(owner, now, from + 1, starts) - start) || Math.sign(rate) || 1;
  const direction = sign * Math.sign(by);
  let lo = 0;
  let hi = Math.max(1, Math.abs(by / (rate || 1)));
  const reached = (distance: number) =>
    (reading(owner, now, from + direction * distance, starts) - start) * Math.sign(by) >=
    Math.abs(by);
  for (let i = 0; i < 54 && !reached(hi); i++) hi *= 2;
  if (!Number.isFinite(hi) || !reached(hi)) return undefined;
  for (let i = 0; i < 54; i++) {
    const mid = lo + (hi - lo) / 2;
    if (!(mid > lo && mid < hi)) break;
    if (reached(mid)) hi = mid;
    else lo = mid;
  }
  return from + direction * hi;
}
