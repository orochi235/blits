import type { Handle } from '@msb235/blits';
import { type Clip, type Hatch, MAX_PASSES } from '@pg/widgets/ScoreLanes';
import { clipEnd, outOf } from '@pg/widgets/ScoreLanes/geometry';
import { type Composition, isMotion, periodOf, type Voice } from './composition';
import type { Scope } from './expr';
import { builtInOf, clockOf, innerOf, type Placed } from './placed';
import type { Subject } from './stage';
import { delaysIn } from './stagger';

/**
 * When the first subject the voice reaches starts, score ms after the voice's start at `clock`
 * voice ms per score ms, and how long until the last does. A subject starts once the voice's own
 * time reaches its delay: at once where it already has at the cue, as every delay up to where a
 * voice running back starts from has, and never where a voice running back starts short of it.
 */
function spreadOf(
  v: Voice,
  subjects: readonly Subject[],
  scope: Scope,
  clock: number,
): { at: number; ms: number } {
  const none = { at: 0, ms: 0 };
  const delays = delaysIn(v, subjects, scope);
  if (delays === null) return none;
  const end = (periodOf(v.patch) ?? 0) * passesOf(v);
  const from = v.seek ?? (clock < 0 ? end : 0);
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  for (const d of delays) {
    if (Number.isNaN(d)) continue;
    if (clock < 0 && d > from) continue;
    if (clock === 0 && d > from) continue;
    const at =
      clock < 0
        ? Number.isFinite(end)
          ? Math.max(0, from - d - end) / -clock
          : 0
        : clock > 0
          ? Math.max(0, (d - from) / clock)
          : 0;
    if (Number.isNaN(at)) continue;
    first = Math.min(first, at);
    last = Math.max(last, at);
  }
  return Number.isFinite(first) ? { at: first, ms: last - first } : none;
}

export const passesOf = (v: Voice) =>
  v.loop === true ? Number.POSITIVE_INFINITY : v.loop === false ? 1 : v.loop;

/** The freeze voice `v` was given itself; `heldIn` is the one blits plays. */
export const freezeOf = (v: Voice): Hatch => v.freeze ?? null;

/**
 * The freeze blits plays voice `v` with in `c`: none for a motion patch, which keeps its target
 * already, else its own, else the nearest group's above it that has one.
 */
export function heldIn(c: Composition, v: Voice): Hatch {
  if (isMotion(v.patch)) return null;
  if (v.freeze) return v.freeze;
  const groups = new Map((c.groups ?? []).map((g) => [g.id, g]));
  for (let g = groups.get(v.owner ?? ''); g; g = groups.get(g.owner ?? ''))
    if (g.freeze) return g.freeze;
  return null;
}

/** Whether the voice plays from somewhere other than its start: a `seek`, or a rate below 0. */
export const startsPartway = (v: Voice) => v.seek !== undefined || v.rate < 0;

/**
 * What a voice of `period` plays on the score at `clock` voice ms per score ms: how long a pass
 * lasts, how many are left from where it starts, how far into a pass that is, and how long blits
 * hides it first. Forward it starts at `seek` or 0 and ends with its last pass; backward it starts
 * at `seek` or its end and ends at 0. A seek outside its passes is a lead: before 0 forward, or
 * past its end backward, it shows once its clock comes back to them. At rate 0 it holds in place if within a pass, and
 * backward with no end to start from it runs back for ever.
 */
export function playOf(
  period: number,
  clock: number,
  passes: number,
  seek?: number,
): Pick<Clip, 'pass' | 'passes' | 'into' | 'lead'> {
  if (period <= 0) return { pass: 0, passes: Number.POSITIVE_INFINITY };
  const total = period * passes;
  if (clock === 0) {
    const at = seek ?? 0;
    return { pass: 0, passes: at >= 0 && at <= total ? Number.POSITIVE_INFINITY : 0 };
  }
  const pass = period / Math.abs(clock);
  const speed = Math.abs(clock);
  if (clock < 0) {
    const from = Math.max(seek ?? total, 0);
    if (!Number.isFinite(from)) return { pass, passes: Number.POSITIVE_INFINITY };
    const ahead = Math.max(from - total, 0);
    const at = from - ahead;
    const behind = at % period;
    return {
      pass,
      passes: Number.isFinite(total) ? at / period : Number.POSITIVE_INFINITY,
      ...(behind > 0 ? { into: pass - behind / speed } : {}),
      ...(ahead > 0 ? { lead: ahead / speed } : {}),
    };
  }
  const from = seek ?? 0;
  const at = Math.max(from, 0);
  const into = (at % period) / clock;
  const left = Number.isFinite(total) ? Math.max(total - at, 0) / period : passes;
  return {
    pass,
    passes: left,
    ...(into > 0 ? { into } : {}),
    ...(from < 0 ? { lead: -from / clock } : {}),
  };
}

/**
 * What is left to play of voice `v` cued partway or backward at each finite `loop` from 1 to
 * `MAX_PASSES`, as `playOf` counts it: the passes its right edge snaps to. Two loops that leave
 * the same give one stop.
 */
export function stopsOf(
  v: Voice,
  visiblePasses?: (loop: number) => number,
): { loop: number; passes: number }[] {
  const period = periodOf(v.patch) ?? 0;
  const out: { loop: number; passes: number }[] = [];
  if (period <= 0 || v.rate === 0) return out;
  for (let loop = 1; loop <= MAX_PASSES; loop++) {
    const passes = visiblePasses?.(loop) ?? playOf(period, v.rate, loop, v.seek).passes;
    const last = out.at(-1)?.passes ?? 0;
    if (passes > last + 1e-9) out.push({ loop, passes });
  }
  return out;
}

/** Voice `v`'s clip, its voice ms drawn as score ms at `clock` voice ms per score ms, held by `freeze`. */
export function clipOf(
  v: Voice,
  lane: number,
  subjects: readonly Subject[],
  scope: Scope,
  clock: number,
  freeze: Hatch = freezeOf(v),
): Clip {
  const spread = spreadOf(v, subjects, scope, clock);
  const k = clock !== 0 ? Math.abs(clock) : 1;
  const clip: Clip = {
    id: v.id,
    lane,
    label: `${v.name} · ${v.patch.kind}${clock < 0 ? ' · backward' : ''}`,
    hue: v.hue,
    start: v.start,
    ...playOf(periodOf(v.patch) ?? 0, clock, passesOf(v), v.seek),
    fadeIn: v.fade.in ?? 0,
    fadeOut: v.fade.out ?? 0,
    spread: spread.ms,
    freezeBefore: freeze === (clock < 0 ? 'after' : 'before') || freeze === 'both',
    freezeAfter: freeze === (clock < 0 ? 'before' : 'after') || freeze === 'both',
    ...(clock < 0 && freeze !== null ? { hatch: freeze } : {}),
    ...(freeze !== null && v.freeze === undefined ? { inheritedHatch: true } : {}),
    locked: v.anchor?.start !== undefined || v.anchor?.in !== undefined,
  };
  if (spread.at !== 0) clip.spreadAt = spread.at;
  if (startsPartway(v) && clip.pass > 0) clip.stops = stopsOf(v).map((s) => s.passes);
  if (v.role !== undefined) clip.group = v.role;
  // blits books no hit of a voice running backward.
  if (v.hits?.length && clock > 0) {
    clip.ticks = v.hits.map((h) => h.at / k);
    if (v.seek !== undefined && v.seek > 0) clip.tickStart = -v.seek / k;
  }
  return clip;
}

/**
 * The interval a voice under a reverse owner spends inside its passes before its cue mark.
 * Its local time at the mark can be outside that interval.
 */
function entryOf(
  v: Voice,
  h: Handle<Subject>,
  start: number,
  from?: number,
  delays: readonly number[] = [],
): { at: number; end: number; local: number } | undefined {
  const period = periodOf(v.patch) ?? 0;
  const clock = clockOf(h);
  if (clockOf(h.owner) >= 0 || !(period > 0) || clock === 0) return undefined;
  const total = period * passesOf(v);
  const cued = v.seek ?? (v.rate < 0 ? total : 0);
  if (!Number.isFinite(cued)) return undefined;
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  for (const delay of delays.length > 0 ? delays : [0]) {
    if (!Number.isFinite(delay)) continue;
    const zero = start + (delay - cued) / clock;
    const end = start + (total + delay - cued) / clock;
    first = Math.min(first, zero, end);
    last = Math.max(last, zero, end);
  }
  const at = Math.max(from ?? Number.NEGATIVE_INFINITY, Math.min(start, first));
  if (!Number.isFinite(at)) return undefined;
  const end = Math.max(at, Math.min(start, last));
  const local = Math.max(0, Math.min(total, cued + clock * (at - start)));
  return { at, end, local };
}

/** Loop stops measured by the part of each candidate that the reverse owner can play. */
export const reverseStopsOf = (
  v: Voice,
  h: Handle<Subject>,
  start: number,
  from?: number,
  delays?: readonly number[],
) =>
  stopsOf(v, (loop) => {
    const entry = entryOf({ ...v, loop }, h, start, from, delays);
    const pass = (periodOf(v.patch) ?? 0) / Math.abs(clockOf(h));
    return entry === undefined ? 0 : (entry.end - entry.at) / pass;
  });

/** Score ms voice `v` under a group running back is drawn from, as `entryOf` finds it. */
export const enteredAt = (
  v: Voice,
  h: Handle<Subject>,
  start: number,
  from?: number,
  delays?: readonly number[],
): number | undefined => entryOf(v, h, start, from, delays)?.at;

/** `clip` playing as `play` says, dropping what an earlier play set that this one leaves unset. */
function replay(clip: Clip, play: Pick<Clip, 'pass' | 'passes' | 'into' | 'lead'>): void {
  delete clip.into;
  delete clip.lead;
  Object.assign(clip, play);
}

/**
 * A clip where blits put it: its `start` mark, and for a span's child how its fit left it. Under a
 * group running back, its `start` mark is where it runs back to its start and leaves, so it is
 * drawn from where its group's clock comes back to its end, or from `from`, its group's start.
 */
export function placeFrom(
  clip: Clip,
  v: Voice,
  h: Handle<Subject>,
  p: Placed,
  from?: number,
  delays?: readonly number[],
  shed = false,
) {
  if (p.start === undefined) return;
  clip.start = p.start;
  const inner = innerOf(v.marks, p);
  if (inner.length > 0) clip.inner = inner;
  const marks = builtInOf(p);
  if (Object.keys(marks).length > 0) clip.marks = marks;
  const period = periodOf(v.patch) ?? 0;
  const clock = clockOf(h);
  if (clockOf(h.owner) < 0) {
    const entry = entryOf(v, h, p.start, from, delays);
    if (entry === undefined) return;
    const play = playOf(period, clock, passesOf(v), entry.local);
    replay(clip, { ...play, passes: (entry.end - entry.at) / play.pass });
    clip.start = entry.at;
    clip.stops = reverseStopsOf(v, h, p.start, from, delays).map((stop) => stop.passes);
    return;
  }
  if (shed && p.end === p.start && period > 0 && v.rate > 0) {
    clip.skipped = true;
    replay(clip, playOf(period, v.rate * clockOf(h.owner), clip.passes));
    return;
  }
  // An anchored end before its fade out is over stops it there, fading from its out; a later end
  // than its own, after an out blits put past its last pass, is where its fade out ends.
  if (p.end !== undefined && p.end < clipEnd(clip) - 1e-6)
    clip.cut = { at: p.end, fade: p.end - (p.out ?? p.end) };
  else if (p.end !== undefined && p.end > clipEnd(clip) + 1e-6) clip.fadeOut = p.end - outOf(clip);
  const factor = h.rate / v.rate;
  if (Number.isFinite(factor) && Math.abs(factor - 1) > 1e-9) clip.factor = factor;
}
