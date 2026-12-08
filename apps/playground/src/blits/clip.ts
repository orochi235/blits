import type { Handle } from '@msb235/blits';
import { type Clip, type Hatch, MAX_PASSES } from '@pg/widgets/ScoreLanes';
import { clipEnd, outOf } from '@pg/widgets/ScoreLanes/geometry';
import { type Group, isMotion, periodOf, type Voice } from './composition';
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
  delays: readonly number[] | null,
  clock: number,
): { at: number; ms: number } {
  const none = { at: 0, ms: 0 };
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

/** The freeze voice `v` was given itself. */
export const freezeOf = (v: Voice): Hatch => v.freeze ?? null;

/** The nearest group's freeze that would play without the voice's own freeze. */
export function groupHatchOf(groups: ReadonlyMap<string, Group>, v: Voice): Hatch {
  if (isMotion(v.patch)) return null;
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
  if (period <= 0) {
    if (clock === 0 && (seek ?? 0) < 0) return { pass: 0, passes: 0 };
    const lead = clock > 0 && seek !== undefined && seek < 0 ? -seek / clock : 0;
    return { pass: 0, passes: Number.POSITIVE_INFINITY, ...(lead > 0 ? { lead } : {}) };
  }
  const total = period * passes;
  if (clock === 0) {
    const at = seek ?? 0;
    return { pass: 0, passes: at >= 0 && at < total ? Number.POSITIVE_INFINITY : 0 };
  }
  const pass = period / Math.abs(clock);
  const speed = Math.abs(clock);
  if (clock < 0) {
    const endless = !Number.isFinite(total);
    const from = seek ?? (endless ? 0 : total);
    const ahead = Math.max(from - total, 0);
    const at = endless ? from : Math.max(0, from - ahead);
    const rest = at % period;
    const behind = rest < 0 ? rest + period : rest;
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
    const passes = visiblePasses?.(loop) ?? passesLeft(v, loop, null);
    const last = out.at(-1)?.passes ?? 0;
    if (passes > last + 1e-9) out.push({ loop, passes });
  }
  return out;
}

/** Voice `v`'s clip, its voice ms drawn as score ms at `clock` voice ms per score ms, with its effective freeze. */
export function clipOf(
  v: Voice,
  lane: number,
  subjects: readonly Subject[],
  scope: Scope,
  clock: number,
  groupHatch: Hatch = null,
): Clip {
  const freeze = isMotion(v.patch) ? null : (v.freeze ?? groupHatch);
  const delays = delaysIn(v, subjects, scope);
  const spread = spreadOf(v, delays, clock);
  const period = periodOf(v.patch) ?? 0;
  const passes = passesOf(v);
  const back = staggeredBack(period, passes, clock, v.seek, delays);
  const k = clock !== 0 ? Math.abs(clock) : 1;
  const clip: Clip = {
    id: v.id,
    lane,
    label: `${v.name} · ${v.patch.kind}${clock < 0 ? ' · backward' : ''}`,
    hue: v.hue,
    start: v.start,
    ...playOf(period, clock, passes, v.seek),
    fadeIn: v.fade.in ?? 0,
    fadeOut: v.fade.out ?? 0,
    spread: spread.ms,
    freezeBefore: freeze === (clock < 0 ? 'after' : 'before') || freeze === 'both',
    freezeAfter: freeze === (clock < 0 ? 'before' : 'after') || freeze === 'both',
    ...(clock < 0 && freeze !== null ? { hatch: freeze } : {}),
    ...(groupHatch !== null ? { groupHatch } : {}),
    ...(freeze !== null && v.freeze === undefined ? { inheritedHatch: true } : {}),
    locked: v.anchor?.start !== undefined || v.anchor?.in !== undefined,
  };
  if (spread.at !== 0) clip.spreadAt = spread.at;
  if (back !== undefined) assignWindow(clip, period, clock, passes, back, 0);
  if (startsPartway(v) && clip.pass > 0)
    clip.stops = stopsOf(v, (loop) => passesLeft(v, loop, delays)).map((s) => s.passes);
  if (v.role !== undefined) clip.group = v.role;
  // A stationary clock books all hits through its initial reading at the cue.
  if (clock === 0 && v.hits?.length)
    clip.ticks = v.hits.filter((h) => h.at <= (v.seek ?? 0)).map(() => 0);
  else if (v.hits?.length && clock > 0) {
    clip.ticks = v.hits.map((h) => h.at / k);
    if (v.seek !== undefined && v.seek > 0) clip.tickStart = -v.seek / k;
  }
  return clip;
}

type PassWindow = { at: number; end: number; local: number; spread: number };

/** The visible interval across subjects, with the phase of the subject that entered first. */
function passWindow(
  cued: number,
  clock: number,
  total: number,
  from: number,
  delays: readonly number[],
  beginless = false,
): PassWindow | undefined {
  let first = Number.POSITIVE_INFINITY;
  let lastEntry = Number.NEGATIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  let local = 0;
  for (const delay of delays) {
    if (!Number.isFinite(delay)) continue;
    const zero = beginless ? Number.NEGATIVE_INFINITY : (delay - cued) / clock;
    const full = ((beginless ? 0 : total) + delay - cued) / clock;
    const entry = Math.max(from, Math.min(zero, full));
    const exit = Math.max(zero, full);
    if (!Number.isFinite(entry) || exit < entry) continue;
    if (entry < first) {
      first = entry;
      const at = cued + clock * entry - delay;
      local = beginless ? at : Math.max(0, Math.min(total, at));
    }
    lastEntry = Math.max(lastEntry, entry);
    end = Math.max(end, exit);
  }
  return Number.isFinite(first) ? { at: first, end, local, spread: lastEntry - first } : undefined;
}

function staggeredBack(
  period: number,
  passes: number,
  clock: number,
  seek: number | undefined,
  delays: readonly number[] | null,
): PassWindow | undefined {
  const total = period * passes;
  if (clock >= 0 || period <= 0 || !Number.isFinite(total) || delays === null) return undefined;
  return passWindow(seek ?? total, clock, total, 0, delays);
}

/** Visible passes at an authored loop count, for drawing and applying the same snap points. */
export function passesLeft(v: Voice, loop: number, delays: readonly number[] | null): number {
  const period = periodOf(v.patch) ?? 0;
  const window = staggeredBack(period, loop, v.rate, v.seek, delays);
  if (window !== undefined) return ((window.end - window.at) * Math.abs(v.rate)) / period;
  return playOf(period, v.rate, loop, v.seek).passes;
}

/** The interval the child can read once all its owners have entered. */
function entryOf(
  v: Voice,
  h: Handle<Subject>,
  start: number,
  from?: number,
  delays: readonly number[] = [0],
): PassWindow | undefined {
  const period = periodOf(v.patch) ?? 0;
  const clock = clockOf(h);
  const reverse = clockOf(h.owner) < 0;
  if (!reverse && (from === undefined || from <= start)) return undefined;
  const total = period > 0 ? period * passesOf(v) : Infinity;
  const cued = v.seek ?? (v.rate < 0 && Number.isFinite(total) ? total : 0);
  if (clock === 0 && from === undefined) return undefined;
  const beginless = period > 0 && reverse && v.rate < 0 && v.loop === true;
  const window =
    clock === 0
      ? delays.some((delay) => cued - delay >= 0 && cued - delay < total) && from !== undefined
        ? { at: from - start, end: reverse ? 0 : Infinity, local: cued, spread: 0 }
        : undefined
      : passWindow(
          cued,
          clock,
          total,
          (from ?? Number.NEGATIVE_INFINITY) - start,
          delays,
          beginless,
        );
  if (window !== undefined && window.end >= window.at)
    return { ...window, at: start + window.at, end: start + window.end };
  const at = Math.max(from ?? start, start);
  return { at, end: at, local: 0, spread: 0 };
}

/** Loop stops measured by the part of each candidate that its owners can play. */
export const windowStopsOf = (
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

/** Score ms voice `v` under a group is drawn from, as `entryOf` finds it. */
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

function assignWindow(
  clip: Clip,
  period: number,
  clock: number,
  passes: number,
  window: PassWindow,
  start: number,
): void {
  const local =
    period > 0 && clock > 0 && window.local < 0
      ? ((window.local % period) + period) % period
      : window.local;
  const play = playOf(period, clock, passes, local);
  const lead = window.at - start;
  replay(clip, {
    ...play,
    passes:
      play.pass > 0 ? (window.end - window.at) / play.pass : window.end > window.at ? Infinity : 0,
    ...(lead > 0 ? { lead } : {}),
  });
  clip.spread = window.spread;
  delete clip.spreadAt;
  if (lead > 0) clip.spreadAt = lead;
}

/**
 * A clip where blits put it: its `start` mark, and for a span's child how its fit left it. Under a
 * group running back, the child's pass boundaries determine when it appears and leaves.
 * Its cue mark stays where the engine placed it.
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
  const reverse = clockOf(h.owner) < 0;
  const entry = entryOf(v, h, p.start, from, delays);
  if (entry !== undefined) {
    clip.start = entry.at;
    assignWindow(clip, period, clock, passesOf(v), entry, entry.at);
    if (period <= 0 && Number.isFinite(entry.end) && entry.end > entry.at)
      clip.cut = { at: entry.end + clip.fadeOut, fade: clip.fadeOut };
    if (clock === 0 && reverse && entry.end > entry.at)
      clip.cut = { at: entry.end + clip.fadeOut, fade: clip.fadeOut };
    if (period > 0 && clock !== 0)
      clip.stops = windowStopsOf(v, h, p.start, from, delays).map((stop) => stop.passes);
    if (clip.ticks && clock > 0) clip.tickStart = p.start - entry.at - (v.seek ?? 0) / clock;
  }
  if (shed && p.end === p.start && period > 0 && v.rate > 0) {
    clip.skipped = true;
    replay(clip, playOf(period, v.rate * clockOf(h.owner), clip.passes));
    return;
  }
  // An anchored end before its fade out is over stops it there, fading from its out; a later end
  // than its own, after an out blits put past its last pass, is where its fade out ends.
  const end =
    !reverse || v.anchor?.end !== undefined || v.anchor?.out !== undefined ? p.end : undefined;
  if (end !== undefined && end < clipEnd(clip) - 1e-6)
    clip.cut = { at: end, fade: Math.max(0, end - (p.out ?? end)) };
  else if (end !== undefined && end > clipEnd(clip) + 1e-6) clip.fadeOut = end - outOf(clip);
  const factor = h.rate / v.rate;
  if (Number.isFinite(factor) && Math.abs(factor - 1) > 1e-9) clip.factor = factor;
}
