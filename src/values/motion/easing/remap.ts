import { passesOf, phaseOf } from '../../../engine/time/clock.js';
import type { Remap } from '../../../types.js';
import { CURVES, type Curve, curve, curveData, slopeAt, valueBelow } from './easing.js';
import { forwardCurve } from './monotone.js';

/** A `Remap` checked and filled in: its window's ends, a pass's length, and its curve, null for straight. */
export interface Remapped {
  readonly from: number;
  readonly to: number;
  readonly length: number;
  readonly curve: Curve | null;
  /** A forward curve whose endpoint rounding can take the source outside the window. */
  readonly clips?: boolean;
}

/** How many points of an owner's curve `remapFor` reads to see that it never turns back. */
const LOOKS = 512;

/**
 * A voice's remap checked against its patch's `duration`: its window defaults to the whole pass. An
 * owner's needs a window and a length above 0, and runs its children forward, since a child's start
 * and end are found by reading it backward.
 */
export function remapFor(remap: Remap, duration: number, owner: boolean): Remapped {
  const window = remap.window;
  if (window === undefined && (owner || !(duration > 0)))
    throw new Error(
      owner
        ? "blits: an owner's remap needs a window, the stretch of its children's clock it plays"
        : "blits: a remap of a patch with no duration needs a window, the stretch of the patch's time it plays",
    );
  const [from, to] = window ?? [0, duration];
  if (!Number.isFinite(from) || !Number.isFinite(to))
    throw new RangeError(`blits: a remap's window is two finite times in ms, not [${from}, ${to}]`);
  const length = remap.length ?? Math.abs(to - from);
  if (!(length >= 0 && length < Number.POSITIVE_INFINITY))
    throw new RangeError(
      `blits: a remap's length is a finite number of ms, 0 or more, not ${length}`,
    );
  // A pass of 0 ms has no phase, and the clock takes a duration of 0 for one with no end.
  if (length === 0 && from !== to && !owner)
    throw new RangeError(
      `blits: a remap's length of 0 is only for a window of one time, which it holds, not [${from}, ${to}]`,
    );
  const ease = remap.curve === undefined || remap.curve === 'linear' ? null : curve(remap.curve);
  if (owner) forward(from, to, length, ease);
  const clips = owner && ease !== null && (ease(0) < 0 || ease(1) > 1);
  return { from, to, length, curve: ease, clips };
}

/** Refuses an owner's remap that turns its children's clock back, or never moves it. */
function forward(from: number, to: number, length: number, ease: Curve | null): void {
  let ok = to > from && length > 0;
  if (ok && ease !== null) {
    ok =
      Math.abs(ease(0)) < 1e-9 &&
      Math.abs(ease(1) - 1) < 1e-9 &&
      (forwardCurve(ease) ?? sampledForward(ease));
  }
  if (!ok)
    throw new RangeError(
      "blits: an owner's remap runs its children forward: a window from a lower time to a higher, a length above 0, and a curve from 0 to 1 that may stand still but never turns back; an owner runs back by its rate",
    );
}

function sampledForward(ease: Curve): boolean {
  let last = ease(0);
  for (let i = 1; i <= LOOKS; i++) {
    const at = ease(i / LOOKS);
    if (!(at >= last - 1e-12)) return false;
    last = at;
  }
  return true;
}

/** The source time a remap reads `u` of the way through a pass, exactly `to` where its curve is at 1. */
export function sourceOf(r: Remapped, u: number, back = false): number {
  const c = r.curve === null ? u : back ? valueBelow(r.curve, u) : r.curve(u);
  return c === 1 ? r.to : r.from + c * (r.to - r.from);
}

/**
 * How fast a remap's source time runs against its own phase `u`, in source ms per pass, where the
 * voice's clock runs on from `u`, or `back` from it.
 */
export function remapSlope(remap: Remapped, u: number, back = false): number {
  return slopeAt(remap.curve, u, back) * (remap.to - remap.from);
}

/** A patch's phase at source time `s`, held to its one pass: 0 for a patch with no duration. */
export function sourcePhase(s: number, duration: number): number {
  if (!(duration > 0)) return 0;
  const u = s / duration;
  return u <= 0 ? 0 : u >= 1 ? 1 : u;
}

/** How fast an owner's children's clock runs against its own: the window's average speed. */
function slope(r: Remapped): number {
  return (r.to - r.from) / r.length;
}

/**
 * What an owner's children read when its own clock reads `t`: along the curve within the window,
 * and on at its average speed before it starts and after it ends. A curve let end a rounding off 0 or
 * 1 is held to the window, or the clock would turn back where it goes on.
 */
export function childTime(r: Remapped, t: number): number {
  if (t <= 0) return t === 0 ? r.from : r.from + t * slope(r);
  if (t >= r.length) return r.to + (t - r.length) * slope(r);
  return clampSource(r, sourceOf(r, t / r.length));
}

function clampSource(r: Remapped, s: number): number {
  return s < r.from ? r.from : s > r.to ? r.to : s;
}

/**
 * Inverts `childTime` at the edge where the owner's clock first reaches `s` in its direction: the
 * first time that reads `s` or more, or with `backs` the last that reads `s` or less.
 */
export function ownTime(r: Remapped, s: number, backs = false): number {
  if (Number.isNaN(s)) return s;
  if (s < r.from || (!backs && s === r.from)) return (s - r.from) / slope(r);
  if (s > r.to) return r.length + (s - r.to) / slope(r);
  const c = r.curve;
  if (c === null) {
    let t = ((s - r.from) / (r.to - r.from)) * r.length;
    // Rounded short of `s`, or past it running back, it is taken on to the time that reads it.
    const way = backs ? -1 : 1;
    while ((childTime(r, t) - s) * way < 0) t += way * (t * Number.EPSILON || Number.MIN_VALUE);
    return t;
  }
  // A nondecreasing cubic reaches its endpoint only at the end, even when rounded samples
  // immediately before the end look equal to it.
  if (s === r.to && (backs || curveData(c)?.[0] === CURVES.bezier)) return r.length;
  // In owner time, and by what the children read there: a share of the pass turned back into a time
  // can round to one just short of a step.
  const least = r.length * 2 ** -60;
  let lo = 0;
  let hi = r.length;
  while (hi > least) {
    const mid = lo + (hi - lo) / 2;
    if (mid <= lo || mid >= hi) break;
    const at = childTime(r, mid);
    if (at < s || (backs && at === s)) lo = mid;
    else hi = mid;
  }
  return backs ? lo : hi;
}

/**
 * How many ms an owner's children's clock runs in one ms of its own, at its own time `t`, running on
 * from there, or `back`: at an edge of its pass, its curve's speed going in and the average going out.
 */
export function childSpeed(r: Remapped, t: number, back = false): number {
  if (!insideRemap(r, t, back)) return slope(r);
  const u = t / r.length;
  if (r.clips) {
    const s = sourceOf(r, u, back);
    if (s < r.from || s > r.to || (back ? s === r.from : s === r.to)) return 0;
  }
  return slopeAt(r.curve, u, back) * slope(r);
}

/** Whether the side of the reading selected by the direction lies in the remap's window. */
export function insideRemap(r: Remapped, t: number, back: boolean): boolean {
  return back ? t > 0 && t <= r.length : t >= 0 && t < r.length;
}

/**
 * Whether a curve flat beside `u` leaves it by a jump at `u` itself. A packed one holds from each jump on,
 * so it leaves by one only going back. A function is read at the next phase there is, so one that
 * jumps just there is taken to jump at `u`: nothing between tells the two apart.
 */
function leavesByJump(r: Remapped, c: Curve, u: number, back: boolean): boolean {
  if (!back && curveData(c) !== undefined) return false;
  // Over half a step between doubles and under one and a half, so it rounds to the next one.
  const step = 0.6 * Number.EPSILON * u || Number.MIN_VALUE;
  const next = back ? Math.max(0, u - step) : Math.min(1, u + step);
  return r.clips
    ? clampSource(r, sourceOf(r, u)) !== clampSource(r, sourceOf(r, next))
    : c(u) !== c(next);
}

/**
 * Whether an owner's children's clock stands still from its own time `t` on: along a flat stretch of
 * its curve, not where a bezier only comes to rest at an end, nor at a jump it takes as it leaves `t`.
 */
export function childStands(r: Remapped, t: number, back: boolean): boolean {
  const c = r.curve;
  if (c === null || curveData(c)?.[0] === CURVES.bezier || childSpeed(r, t, back) !== 0)
    return false;
  return !leavesByJump(r, c, t / r.length, back);
}

/**
 * The source time a voice cued with `remap` plays at `elapsed` ms on its own clock, as the mix reads
 * it: `elapsed` placed in a pass of the remap's length, run through its curve and laid along its
 * window. `duration` is the patch's, and `loop` the voice's. Below 0 it gives what the voice's first
 * frame shows, as `freeze: 'before'` does; with `loop: true`, where the passes before the first one
 * would be, as a voice cued backward plays them. A host that keeps its own clock, such as
 * a timeline evaluated at a playhead, reads a remapped stretch of it with this.
 *
 * @category voice
 */
export function sourceAt(
  remap: Remap,
  elapsed: number,
  duration: number,
  loop: boolean | number = false,
): number {
  const r = remapFor(remap, duration, false);
  const passes = passesOf(loop);
  return sourceOf(
    r,
    phaseOf(Number.isFinite(passes) ? Math.max(0, elapsed) : elapsed, r.length, passes),
  );
}

/**
 * How long one pass of a voice cued with `remap` lasts on its own clock, ms, for a patch of
 * `duration`: its `length`, or its window's width.
 *
 * @category voice
 */
export function remapLength(remap: Remap, duration: number): number {
  return remapFor(remap, duration, false).length;
}

/** Whether a voice's clock, or an owner's above it, runs through a remap. */
export function remapped(voice: {
  readonly remap: Remapped | null;
  readonly owner: { readonly remap: Remapped | null; readonly owner: unknown } | null;
}): boolean {
  for (let v: typeof voice | null = voice; v !== null; v = v.owner as typeof voice | null)
    if (v.remap !== null) return true;
  return false;
}

/** What the children of `owner` read where its own clock reads `t`. */
export function childTimeFor(owner: { readonly remap: Remapped | null }, t: number): number {
  return owner.remap === null ? t : childTime(owner.remap, t);
}

/** Where the own clock of `owner` first reads `s` in its direction. */
export function ownTimeFor(
  owner: { readonly remap: Remapped | null },
  s: number,
  backs = false,
): number {
  return owner.remap === null ? s : ownTime(owner.remap, s, backs);
}
