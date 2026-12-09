import type { Handle } from '@msb235/blits';
import { type Clip, type Hatch, MAX_PASSES } from '@pg/widgets/ScoreLanes';
import { clipEnd, outOf } from '@pg/widgets/ScoreLanes/geometry';
import { type Group, isMotion, periodOf, type Voice } from './composition';
import { builtInOf, clockOf, fadePeakOf, innerOf, type Placed } from './placed';
import { hitClock, hitsOn } from './scoreHits';
import type { Subject } from './stage';

export const passesOf = (v: Voice) =>
  v.loop === true ? Number.POSITIVE_INFINITY : v.loop === false ? 1 : v.loop;

/** The freeze voice `v` was given itself. */
export const freezeOf = (v: Voice): Hatch => v.freeze ?? null;

/** The nearest group's freeze that would play without the voice's own freeze. */
export function groupHatchOf(groups: ReadonlyMap<string, Group>, v: Voice): Hatch {
  if (isMotion(v.patch)) return null;
  const seen = new Set<string>();
  for (let g = groups.get(v.owner ?? ''); g && !seen.has(g.id); g = groups.get(g.owner ?? '')) {
    if (g.freeze) return g.freeze;
    seen.add(g.id);
  }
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
  beginless = false,
): Pick<Clip, 'pass' | 'passes' | 'into' | 'lead'> {
  if (period <= 0) {
    if (!beginless && clock <= 0 && (seek ?? 0) < 0) return { pass: 0, passes: 0 };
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
  delays: readonly number[] | null,
  clock: number,
  groupHatch: Hatch = null,
): Clip {
  const motion = isMotion(v.patch);
  const freeze = motion ? null : (v.freeze ?? groupHatch);
  const period = periodOf(v.patch) ?? 0;
  const passes = passesOf(v);
  const beginless = v.rate < 0 && (period > 0 ? v.loop === true : v.patch.kind === 'fn');
  const clip: Clip = {
    id: v.id,
    lane,
    label: `${v.name} · ${v.patch.kind}${clock < 0 ? ' · backward' : ''}`,
    hue: v.hue,
    start: v.start,
    ...playOf(period, clock, passes, v.seek, beginless),
    fadeIn: v.fade.in ?? 0,
    fadeOut: v.fade.out ?? 0,
    spread: 0,
    freezeBefore: freeze === (clock < 0 ? 'after' : 'before') || freeze === 'both',
    freezeAfter: freeze === (clock < 0 ? 'before' : 'after') || freeze === 'both',
    ...(clock < 0 && freeze !== null ? { hatch: freeze } : {}),
    ...(motion ? { canHatch: false as const } : {}),
    ...(groupHatch !== null ? { groupHatch } : {}),
    ...(freeze !== null && v.freeze === undefined ? { inheritedHatch: true } : {}),
    locked: v.anchor?.start !== undefined || v.anchor?.in !== undefined,
  };
  if (delays !== null) {
    const window = staggeredWindow(period, passes, clock, v.seek, delays, beginless);
    if (window === undefined) {
      replay(clip, { pass: clip.pass, passes: 0 });
      clip.empty = true;
    } else assignWindow(clip, period, clock, passes, window, 0);
  }
  if ((startsPartway(v) || delays !== null) && clip.pass > 0)
    clip.stops = stopsOf(v, (loop) => passesLeft(v, loop, delays)).map((s) => s.passes);
  if (v.role !== undefined) clip.group = v.role;
  hitsOn(clip, v, period, clock, v.start, hitClock(v, period));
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
  firstOnly = false,
): PassWindow | undefined {
  let first = Number.POSITIVE_INFINITY;
  let lastEntry = Number.NEGATIVE_INFINITY;
  let firstEnd = Number.NEGATIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  let local = 0;
  for (const delay of delays) {
    if (!Number.isFinite(delay)) continue;
    const zero = beginless ? Number.NEGATIVE_INFINITY : (delay - cued) / clock;
    const full = ((beginless ? 0 : total) + delay - cued) / clock;
    const entry = Math.max(from, Math.min(zero, full));
    const exit = Math.max(zero, full);
    if (!Number.isFinite(entry) || exit <= entry) continue;
    if (entry < first) {
      first = entry;
      firstEnd = exit;
      const at = cued + clock * entry - delay;
      local = beginless ? at : Math.max(0, Math.min(total, at));
    }
    lastEntry = Math.max(lastEntry, entry);
    end = Math.max(end, exit);
  }
  return Number.isFinite(first)
    ? { at: first, end: firstOnly ? firstEnd : end, local, spread: lastEntry - first }
    : undefined;
}

/** A clip can have staggered subjects without any visible pass window. */
function staggeredWindow(
  period: number,
  passes: number,
  clock: number,
  seek: number | undefined,
  delays: readonly number[],
  beginless = false,
): PassWindow | undefined {
  const total = period > 0 ? period * passes : Infinity;
  const cued = seek ?? (clock < 0 && Number.isFinite(total) ? total : 0);
  if (clock === 0 || (clock < 0 && beginless)) {
    const endlessBack = clock < 0 && beginless;
    for (const delay of delays) {
      if (!Number.isFinite(delay)) continue;
      const local = cued - delay;
      if (endlessBack || (local >= 0 && local < total))
        return { at: 0, end: Infinity, local, spread: 0 };
    }
    return undefined;
  }
  return passWindow(cued, clock, total, 0, delays);
}

/** Visible passes at an authored loop count, for drawing and applying the same snap points. */
export function passesLeft(v: Voice, loop: number, delays: readonly number[] | null): number {
  const period = periodOf(v.patch) ?? 0;
  if (delays === null || period <= 0 || v.rate === 0)
    return playOf(period, v.rate, loop, v.seek).passes;
  const window = staggeredWindow(period, loop, v.rate, v.seek, delays);
  return window === undefined ? 0 : ((window.end - window.at) * Math.abs(v.rate)) / period;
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
  const ownerClock = clockOf(h.owner);
  const reverse = ownerClock < 0;
  if (!reverse && (from === undefined || (from <= start && ownerClock !== 0))) return undefined;
  const total = period > 0 ? period * passesOf(v) : Infinity;
  const cued = hitClock(v, period);
  if (clock === 0 && from === undefined) return undefined;
  const beginless = v.rate < 0 && (period > 0 ? v.loop === true : v.patch.kind === 'fn');
  if (ownerClock === 0 && from !== undefined) {
    const local = heldReading(v, h, cued);
    const at = Math.max(from, start);
    const shows = delays.some(
      (delay) =>
        Number.isFinite(delay) && (beginless || (local - delay >= 0 && local - delay < total)),
    );
    return { at, end: shows ? Infinity : at, local, spread: 0 };
  }
  if (!reverse && beginless && from !== undefined) {
    const delay = delays.find(Number.isFinite);
    const at = Math.max(from, start);
    return delay === undefined
      ? { at, end: at, local: 0, spread: 0 }
      : { at, end: Infinity, local: cued + clock * (at - start) - delay, spread: 0 };
  }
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
          reverse,
        );
  if (window !== undefined && window.end >= window.at)
    return { ...window, at: start + window.at, end: start + window.end };
  const at = Math.max(from ?? start, start);
  return { at, end: at, local: 0, spread: 0 };
}

function heldReading(v: Voice, h: Handle<Subject>, cued: number): number {
  if (h.state !== 'pending' && Number.isFinite(h.elapsed)) return h.elapsed;
  const owner = h.owner;
  return owner === undefined ? cued : cued + (owner.elapsed - v.start) * h.rate;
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
  const play = playOf(period, clock, passes, local, true);
  const lead = window.at - start;
  replay(clip, {
    ...play,
    passes:
      play.pass > 0 ? (window.end - window.at) / play.pass : window.end > window.at ? Infinity : 0,
    ...(lead > 0 ? { lead } : {}),
  });
  if (window.end <= window.at) clip.empty = true;
  else delete clip.empty;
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
  {
    from,
    delays,
    shed,
    fitted,
  }: {
    from?: number;
    delays?: readonly number[];
    shed: boolean;
    fitted: boolean;
  },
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
  }
  const cued = hitClock(v, period);
  hitsOn(
    clip,
    v,
    period,
    clock,
    p.start,
    clock === 0 && h.owner && clockOf(h.owner) === 0 ? heldReading(v, h, cued) : cued,
  );
  const playLength = period * passesOf(v);
  const alreadyFinished = Number.isFinite(playLength) && cued >= playLength;
  if (shed && !alreadyFinished && p.end === p.start && period > 0 && v.rate > 0) {
    clip.skipped = true;
    delete clip.empty;
    replay(clip, playOf(period, v.rate * clockOf(h.owner), clip.passes));
    return;
  }
  // An anchored end before its fade out is over stops it there, fading from its out; a later end
  // than its own, after an out blits put past its last pass, is where its fade out ends.
  const anchored = v.anchor?.end !== undefined || v.anchor?.out !== undefined;
  // The unprobed natural mark need not cover every staggered subject's pass. A fit or authored
  // anchor can still close that window.
  const end = anchored || (!reverse && (delays === undefined || fitted)) ? p.end : undefined;
  if (end !== undefined && end < clipEnd(clip) - 1e-6)
    clip.cut = { at: end, fade: Math.max(0, end - (p.out ?? end)) };
  else if (end !== undefined && end > clipEnd(clip) + 1e-6) clip.fadeOut = end - outOf(clip);
  const peak = fadePeakOf(p, p.start, clip.fadeIn, clip.fadeOut, v.fade.ease);
  if (peak !== undefined) {
    clip.fadePeak = peak;
    clip.fadeIn = peak.at - p.start;
  }
  const factor = h.rate / v.rate;
  if (Number.isFinite(factor) && Math.abs(factor - 1) > 1e-9) clip.factor = factor;
}
