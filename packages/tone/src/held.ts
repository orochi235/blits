import type { Target } from './drive.js';

/** How near a hold may come to an automation point without disturbing the line into it. */
const NEAR = 2e-6;

/** How far a new curve may start from the value held, as a share of it, and still join its line. */
const SAME = 1e-7;

interface Point {
  at: number;
  step: boolean;
  value?: number;
}

/** A hold, which starts a target's list. `value` is what the target holds from `at` on. */
interface Hold extends Point {
  /** The value reached just before `at`, which a step at that very time does not change. */
  into?: number;
  /** When the ramp that reaches the hold started; undefined where the target stood still. */
  ramped?: number;
}

/** Each target's last hold and the points scheduled since, in seconds, ascending. */
const sent = new WeakMap<Target, [Hold, ...Point[]]>();

/** Holds at `time` or a near endpoint, without moving forward across a scheduled step. */
export function hold(target: Target, time: number): number {
  let at = time;
  let distance = NEAR;
  const points: readonly Point[] = sent.get(target) ?? [];
  // A ramp can share the time of a step. Forbid snapping to either event if the step is ahead.
  const jump = points.find((p) => p.step && p.at > time && p.at - time < NEAR)?.at ?? Infinity;
  for (const point of points) {
    const near = Math.abs(point.at - time);
    if (point.at >= jump || near >= distance) continue;
    at = point.at;
    distance = near;
    if (near === 0) break;
  }
  const until = points.findIndex((p) => p.at >= at);
  const next = points[until];
  const prior = until < 0 ? points[points.length - 1] : points[until - 1];
  let into = prior?.value;
  let ramped: number | undefined;
  if (until === 0 && next?.at === at) ({ into, ramped } = next as Hold);
  else if (next?.step === false && next.value !== undefined && prior?.value !== undefined) {
    const u = (at - prior.at) / (next.at - prior.at);
    into = interpolate(prior.value, next.value, u, gainSpace(target));
    ramped = prior.at;
  }
  // An event at the very time of a hold stays on the target, and the last of them stands after it.
  let value = into;
  for (let i = until; i >= 0 && points[i]?.at === at; i++) value = points[i]?.value;
  target.cancelAndHoldAtTime(at);
  sent.set(target, [{ at, value, step: false, into, ramped }]);
  return at;
}

/** Forgets what `target` was sent, as where something else may have scheduled on it since. */
export function forget(target: Target): void {
  sent.delete(target);
}

/**
 * The first point of a curve that replaces what the last `hold` cut: a step, or the endpoint of the
 * ramp into the hold where that already reaches `value`.
 */
export function begin(target: Target, value: number, time: number): void {
  const into = sent.get(target)?.[0].into;
  const joins =
    into !== undefined &&
    (into === value || Math.abs(into - value) <= SAME * Math.max(Math.abs(into), Math.abs(value)));
  (joins ? ramp : set)(target, value, time);
}

/** `target.linearRampToValueAtTime`, noted for `hold`. */
export function ramp(target: Target, value: number, time: number): void {
  target.linearRampToValueAtTime(value, time);
  sent.get(target)?.push({ at: time, value, step: false });
}

/** `target.setValueAtTime`, noted for `hold`. */
export function set(target: Target, value: number, time: number): void {
  const points = sent.get(target);
  const held = points?.[0];
  if (held?.ramped !== undefined && held.into !== undefined) {
    const rounding = 16 * Number.EPSILON * Math.max(1, held.at);
    // A native scheduler can replace a ramp's endpoint with a set at the same time, and lose the
    // ramp. One that ends just before leaves the set nothing to replace.
    const justBefore = held.at - rounding;
    if (Math.abs(time - held.at) < rounding && justBefore > held.ramped)
      target.linearRampToValueAtTime(held.into, justBefore);
  }
  target.setValueAtTime(value, time);
  points?.push({ at: time, value, step: true });
}

export function gainSpace(target: Target): boolean {
  return (
    'units' in target &&
    target.units === 'decibels' &&
    !('convert' in target && target.convert === false)
  );
}

function interpolate(a: number, b: number, u: number, gain: boolean): number {
  return gain ? 20 * Math.log10(10 ** (a / 20) * (1 - u) + 10 ** (b / 20) * u) : a + (b - a) * u;
}
