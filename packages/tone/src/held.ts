import type { Target } from './drive.js';

/** How near a hold may come to an automation point without disturbing the line into it. */
const NEAR = 2e-6;

interface Point {
  at: number;
  step: boolean;
  value?: number;
}

/** Each target's points scheduled since its last hold, in seconds, ascending. */
const sent = new WeakMap<Target, Point[]>();

/** Holds at `time` or a near endpoint, without moving forward across a scheduled step. */
export function hold(target: Target, time: number, beforeStep = false): number {
  let at = time;
  let distance = NEAR;
  const points = sent.get(target) ?? [];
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
  const reaches = next?.step === false && next.value !== undefined && prior?.value !== undefined;
  const split = reaches && prior.at < at;
  const gain = gainSpace(target);
  const value = split
    ? interpolate(
        prior.value as number,
        next.value as number,
        (at - prior.at) / (next.at - prior.at),
        gain,
      )
    : next?.at === at
      ? next.value
      : prior?.value;
  target.cancelAndHoldAtTime(at);
  if (beforeStep && split && value !== undefined) {
    // Some native schedulers replace the endpoint created by the hold with a set at the same time.
    const justBefore = at - 16 * Number.EPSILON * Math.max(1, at);
    if (justBefore > prior.at) target.linearRampToValueAtTime(value, justBefore);
  }
  sent.set(target, [{ at, value, step: false }]);
  return at;
}

/** `target.linearRampToValueAtTime`, noted for `hold`. */
export function ramp(target: Target, value: number, time: number): void {
  target.linearRampToValueAtTime(value, time);
  sent.get(target)?.push({ at: time, value, step: false });
}

/** `target.setValueAtTime`, noted for `hold`. */
export function set(target: Target, value: number, time: number): void {
  target.setValueAtTime(value, time);
  sent.get(target)?.push({ at: time, value, step: true });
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
