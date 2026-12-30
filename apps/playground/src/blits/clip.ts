import type { Handle, Timing as VoiceTiming } from '@msb235/blits';
import { type Clip, type Hatch, MAX_PASSES } from '@pg/widgets/ScoreLanes';
import { clipEnd, outOf } from '@pg/widgets/ScoreLanes/geometry';
import type { Built } from './compile';
import { isMotion, periodOf, type Voice } from './composition';
import { builtInOf, clockOf, fadePeakOf, innerOf, type Placed } from './placed';
import { hitsOn } from './scoreHits';
import type { Subject } from './stage';

export const passesOf = (v: Voice) =>
  v.loop === true ? Number.POSITIVE_INFINITY : v.loop === false ? 1 : v.loop;

/** The freeze voice `v` was given itself. */
export const freezeOf = (v: Voice): Hatch => v.freeze ?? null;

/** Whether the voice plays from somewhere other than its start: a `seek`, or a rate below 0. */
const startsPartway = (v: Voice) => v.seek !== undefined || v.rate < 0;

/** What the mix says of when a voice plays, and how to ask it again as if the voice looped otherwise. */
export interface Played {
  v: Voice;
  h: Handle<Subject>;
  /** Asked for once something reads it: an edit that moves a clip along its own cue needs none. */
  readonly t: VoiceTiming<Subject>;
  /** Whether its subjects were asked about, each with its own delay. */
  each: boolean;
  /** Where the group it plays under opens, score ms; undefined for none. */
  opens: number | undefined;
  again(loop: number, subjects?: readonly Subject[]): VoiceTiming<Subject>;
}

/**
 * What each build's mix last said of its voices, and the subjects it was asked about. A score's
 * build is never written to after its compile, so an answer holds as long as the build does.
 */
const told = new WeakMap<
  Built,
  { subjects: readonly Subject[]; timings: WeakMap<Voice, VoiceTiming<Subject>> }
>();

/** The subjects `built`'s voices were last asked about; undefined before any were. */
export const askedOf = (built: Built): readonly Subject[] | undefined => told.get(built)?.subjects;

/**
 * Voice `v`'s timing in `built` over `subjects`, under a group that opens at `opens`. Asked again
 * about the same voice and the same array, it is what the mix said the first time.
 */
export function playedOf(
  built: Built,
  v: Voice,
  h: Handle<Subject>,
  subjects: () => readonly Subject[],
  opens: number | undefined,
): Played {
  const each = v.stagger !== undefined || v.target !== undefined;
  let all: readonly Subject[] | undefined;
  const asked = () => {
    all ??= v.stagger !== undefined ? subjects() : taken(built, h, subjects());
    return all;
  };
  const ask = (loop?: number, of?: readonly Subject[]) =>
    built.mix.timing(h, {
      ...(each ? { subjects: of ?? asked() } : {}),
      ...(loop ? { loop } : {}),
    });
  let t: VoiceTiming<Subject> | undefined;
  return {
    v,
    h,
    get t() {
      if (t !== undefined) return t;
      const over = subjects();
      let known = told.get(built);
      if (known?.subjects !== over) {
        known = { subjects: over, timings: new WeakMap() };
        told.set(built, known);
      }
      t = known.timings.get(v) ?? ask();
      known.timings.set(v, t);
      return t;
    },
    each,
    opens,
    again: ask,
  };
}

/**
 * One subject `h`'s voice takes, or none: with no stagger they all play alike, so one answers for
 * the rest. Asked about a few at first, then more, as most targets take one of the first.
 */
function taken(built: Built, h: Handle<Subject>, subjects: readonly Subject[]): readonly Subject[] {
  for (let from = 0, n = 1; from < subjects.length; from += n, n *= 8) {
    const [first] = built.mix.timing(h, { subjects: subjects.slice(from, from + n) }).subjects;
    if (first !== undefined) return [first.subject];
  }
  return [];
}

/** Whether subject timing was requested and resolved without any matching subject. */
const unmatched = (p: Played, timing = p.t): boolean =>
  p.each && timing.plays !== undefined && timing.subjects.length === 0;

/** Where the voice's passes start to show, score ms; undefined where none do. */
function enters(p: Played, at = p.t): number | undefined {
  if (unmatched(p, at)) return undefined;
  const { v } = p;
  if (at.shows !== undefined) return at.shows.from;
  // An end anchored at or before its start leaves an instant, drawn cut there.
  const ends = v.anchor?.end !== undefined || v.anchor?.out !== undefined;
  return ends && at.plays !== undefined && at.plays.to > at.plays.from ? at.plays.from : undefined;
}

/** The subjects asked about that have passes left where the voice first shows. */
const playing = (p: Played, at = p.t) => {
  const from = enters(p, at);
  return from === undefined ? [] : at.subjects.filter((s) => s.to > from);
};

/** The first of those to show. */
function firstIn(p: Played, at = p.t) {
  const from = enters(p, at) ?? Number.NEGATIVE_INFINITY;
  let first: (typeof at.subjects)[number] | undefined;
  for (const s of at.subjects)
    if (s.to > from && (first === undefined || Math.max(from, s.from) < Math.max(from, first.from)))
      first = s;
  return first;
}

/**
 * The passes from where a voice first shows to its last one's end, whatever cuts them; under a
 * group running back, to the end of the first subject's.
 */
function passesIn(p: Played, at = p.t, from = enters(p, at)): number {
  if (from === undefined || at.plays === undefined) return 0;
  if (at.pass === undefined || at.pass === Number.POSITIVE_INFINITY) return Infinity;
  const to = clockOf(p.h.owner) < 0 ? firstIn(p, at)?.to : undefined;
  return ((to ?? at.plays.to) - from) / at.pass;
}

/** Whether a group opening late, standing still or running back, sets where the clip is drawn from. */
const ownerPlaces = ({ h, opens }: Played, cue: number): boolean =>
  h.owner !== undefined && (clockOf(h.owner) <= 0 || (opens ?? cue) > cue);

/** Score ms a voice cued at `cue` is drawn from. */
export function drawnFrom(p: Played, cue: number): number {
  if (!ownerPlaces(p, cue)) return cue;
  return enters(p) ?? Math.max(p.opens ?? cue, cue);
}

/** The score ms on the voice's clock that follows its `start` as the clip is dragged. */
export function heldBy(p: Played, cue: number): number {
  const from = ownerPlaces(p, cue) ? p.t.plays?.from : undefined;
  return from !== undefined && Number.isFinite(from) ? from : cue;
}

/**
 * The fewest subjects whose passes decide where a voice shows from and to at any loop, given what
 * plays, one to a delay, at `one` pass and at the `most`: passes added to a voice only ever bring in subjects
 * delayed less, or more, than those playing already.
 */
function deciding(p: Played, one: VoiceTiming<Subject>, most: VoiceTiming<Subject>) {
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const { delay } of playing(p, one)) {
    if (delay < lo) lo = delay;
    if (delay > hi) hi = delay;
  }
  // Under a group running back a clip follows its first subject alone, so which one matters.
  const all = clockOf(p.h.owner) < 0;
  return playing(p, most)
    .filter((s) => all || s.delay <= lo || s.delay >= hi)
    .map((s) => s.subject);
}

/**
 * The passes a clip's right edge snaps to, with the loop each takes: what is left to play at each
 * finite loop up to `MAX_PASSES`, where that is not the loop itself. Two loops that leave the same
 * give one stop. Undefined where every whole number of passes is a stop. Under a span the stops
 * use the current fit; releasing the edit redraws the clip with its new fit.
 */
export function stopsOf(p: Played, cue: number) {
  const { v, t } = p;
  if (!(t.pass !== undefined && t.pass > 0 && Number.isFinite(t.pass))) return undefined;
  // A target alone delays nobody, so it changes the stops only where it takes nobody.
  const spread = v.stagger !== undefined || (p.each && t.subjects.length === 0);
  if (!startsPartway(v) && !spread && !ownerPlaces(p, cue)) return undefined;
  const out: { loop: number; passes: number; end: number }[] = [];
  const pass = t.pass;
  const delays = new Map<number, Subject>();
  for (const s of t.subjects) if (!delays.has(s.delay)) delays.set(s.delay, s.subject);
  const apart = [...delays.values()];
  const one = p.again(1, apart);
  const most = p.again(MAX_PASSES, apart);
  let of: readonly Subject[] | undefined;
  const measure = (timing: VoiceTiming<Subject>) => {
    const from = enters(p, timing);
    return { from, passes: passesIn(p, timing, from) };
  };
  const at = (loop: number) => {
    of ??= p.each ? deciding(p, one, most) : [];
    return measure(p.again(loop, of));
  };
  const stop = (loop: number, passes: number, from: number | undefined) => {
    if (from !== undefined && passes > (even ? (out.at(-1)?.passes ?? 0) : 0) + 1e-9)
      out.push({ loop, passes, end: from + pass * passes });
  };
  // Where the entry is fixed, adding a loop adds either one pass or none across the interval.
  // Under a reverse owner even the first subject can change, so ask about each candidate there.
  const even = !(p.each && clockOf(p.h.owner) < 0);
  type Measure = ReturnType<typeof measure>;
  const between = (a: number, left: Measure, b: number, right: Measure): void => {
    if (b - a < 2) return;
    if (even && left.from === right.from) {
      const added = right.passes - left.passes;
      if (Math.abs(added) < 1e-9) return;
      if (left.passes > 0 && Math.abs(added - (b - a)) < 1e-9) {
        for (let loop = a + 1; loop < b; loop++) stop(loop, left.passes + loop - a, left.from);
        return;
      }
    }
    const mid = (a + b) >> 1;
    const measured = at(mid);
    between(a, left, mid, measured);
    stop(mid, measured.passes, measured.from);
    between(mid, measured, b, right);
  };
  const first = measure(one);
  const last = measure(most);
  stop(1, first.passes, first.from);
  between(1, first, MAX_PASSES, last);
  stop(MAX_PASSES, last.passes, last.from);
  if (even) return out;
  out.sort((a, b) => a.passes - b.passes);
  const distinct: typeof out = [];
  for (const candidate of out) {
    const last = distinct.at(-1);
    if (last === undefined || candidate.passes - last.passes > 1e-9) distinct.push(candidate);
    else if (candidate.loop < last.loop) distinct[distinct.length - 1] = candidate;
  }
  return distinct;
}

/** The loop voice `v`'s right edge dragged to `passes` gives it; its own where that changes nothing. */
export function loopAt(p: Played, cue: number, passes: number): Voice['loop'] {
  const { v } = p;
  const stops = stopsOf(p, cue);
  const shown = stops === undefined ? passesOf(v) : passesIn(p);
  if (passes === shown || Math.abs(passes - shown) < 1e-9) return v.loop;
  if (stops === undefined) return Number.isFinite(passes) ? passes : true;
  return stops.find((s) => Math.abs(s.passes - passes) < 1e-9)?.loop ?? v.loop;
}

/** What a clip says of its voice whenever it plays; with `reduce`, the mix snaps its fades. */
function plainClip(v: Voice, lane: number, backward: boolean, reduce: boolean): Clip {
  const motion = isMotion(v.patch);
  return {
    id: v.id,
    lane,
    label: `${v.name} · ${v.patch.kind}${backward ? ' · backward' : ''}`,
    hue: v.hue,
    start: v.start,
    pass: 0,
    passes: Number.POSITIVE_INFINITY,
    fadeIn: reduce ? 0 : (v.fade.in ?? 0),
    fadeOut: reduce ? 0 : (v.fade.out ?? 0),
    spread: 0,
    freezeBefore: false,
    freezeAfter: false,
    ...(motion ? { canHatch: false as const } : {}),
    ...(v.role !== undefined ? { group: v.role } : {}),
    locked: v.anchor?.start !== undefined || v.anchor?.in !== undefined,
  };
}

/** Hatches `clip` with `freeze`, whose edges a clock running back plays the other way around. */
function hatch(clip: Clip, freeze: Hatch, backward: boolean): void {
  clip.freezeBefore = freeze === (backward ? 'after' : 'before') || freeze === 'both';
  clip.freezeAfter = freeze === (backward ? 'before' : 'after') || freeze === 'both';
  if (!backward) return;
  clip.backward = true;
  if (freeze !== null) clip.hatch = freeze;
}

/** Ends `clip` at `at`, its own fade out taking the last `fade` ms. */
function endAt(clip: Clip, at: number, fade: number): void {
  clip.cut = { at, fade };
  clip.ends = { at, fade };
}

/** A voice that failed to compile, which no mix holds: one pass at its own start, to move but not to loop. */
export function authoredClip(v: Voice, lane: number, reduce = false): Clip {
  const clip = plainClip(v, lane, v.rate < 0, reduce);
  const pass = (periodOf(v.patch) ?? 0) / Math.abs(v.rate);
  if (pass > 0 && Number.isFinite(pass)) Object.assign(clip, { pass, passes: 1, stops: [] });
  if (!isMotion(v.patch)) hatch(clip, freezeOf(v), v.rate < 0);
  return clip;
}

/** How far into its first pass the voice enters, score ms, by the phase of the first subject to show. */
function intoOf(p: Played, pass: number): number {
  const { v, t } = p;
  const period = periodOf(v.patch) ?? 0;
  const rest = (t.elapsed - (firstIn(p)?.delay ?? 0)) % period;
  const behind = rest < 0 ? rest + period : rest;
  if (behind < 1e-6 || behind > period - 1e-6) return 0;
  const into = behind / Math.abs(t.rate);
  return t.rate < 0 ? pass - into : into;
}

/**
 * Voice `v`'s clip, from what the mix says of when it plays and where it put its marks, `placed`.
 * Its start is its cue's mark, or where it first shows under a group that opens late or runs back.
 */
export function clipOf(
  p: Played,
  lane: number,
  placed: Placed,
  fitted: boolean,
  ownFall: Clip['ends'],
  reduce = false,
): Clip {
  const { v, h, t } = p;
  const back = t.rate < 0;
  const clip = plainClip(v, lane, back, reduce);
  hatch(clip, t.freeze ?? null, back);
  if (t.ownersFreeze !== undefined) clip.groupHatch = t.ownersFreeze;
  if (t.freeze !== undefined && v.freeze === undefined) clip.inheritedHatch = true;
  const pass = t.pass !== undefined && Number.isFinite(t.pass) ? t.pass : 0;
  clip.pass = pass;
  if (t.plays === undefined) {
    clip.passes = pass > 0 ? passesOf(v) : Number.POSITIVE_INFINITY;
    clip.pending = true;
    return clip;
  }
  const cue = placed.start ?? t.plays.from;
  const ownerClock = clockOf(h.owner);
  if (ownerClock === 0) clip.locked = true;
  const entry = ownerClock > 0 ? Math.max(cue, p.opens ?? cue) : Math.min(drawnFrom(p, cue), cue);
  clip.entry = entry;
  const hitFrom = ownerClock < 0 ? (p.opens ?? t.plays.from) : Math.max(cue, p.opens ?? cue);
  const inner = innerOf(v.marks, placed);
  if (inner.length > 0) clip.inner = inner;
  const marks = builtInOf(placed);
  if (Object.keys(marks).length > 0) clip.marks = marks;
  // A subject whose passes are over is still listed, so none means the voice takes nobody.
  if (unmatched(p)) clip.unmatched = true;
  const anchored = v.anchor?.end !== undefined || v.anchor?.out !== undefined;

  if (t.skipped) clip.skipped = true;
  if (t.skipped && pass > 0 && t.plays.to > t.plays.from) {
    clip.start = cue;
    clip.passes = (t.plays.to - t.plays.from) / pass;
    hitsOn(clip, v, t.rate, t.plays.from, t.elapsed, hitFrom);
    return clip;
  }

  clip.start = drawnFrom(p, cue);
  clip.passes = passesIn(p);
  const from = enters(p);
  const fadeFrom = clip.freezeBefore ? entry : (from ?? entry);
  clip.fadeFrom = fadeFrom;
  hitsOn(clip, v, t.rate, t.shows?.from ?? t.plays.from, t.elapsed, hitFrom);
  const stops = stopsOf(p, cue);
  if (stops !== undefined) {
    clip.stops = stops.map((s) => s.passes);
    // A backward resize can extend only the left edge. Keep the pass-based control there.
    if (!back && ownerClock >= 0 && p.each) clip.stopEnds = stops.map((s) => s.end);
  }
  if (from === undefined) {
    // One over as it starts still fades out from there.
    if (p.each || clip.fadeOut === 0 || ownerPlaces(p, cue)) clip.empty = true;
  } else {
    const lead = from - clip.start;
    if (lead > 0) clip.lead = lead;
    if (p.each) {
      const until = Math.min(
        t.shows?.to ?? t.plays.to,
        anchored ? (placed.end ?? Infinity) : Infinity,
      );
      clip.spread = playing(p).reduce(
        (most, s) => (s.from < until ? Math.max(most, s.from - from) : most),
        0,
      );
      if (lead > 0) clip.spreadAt = lead;
    }
    const into = pass > 0 ? intoOf(p, pass) : 0;
    if (into > 0) clip.into = into;
    // With no passes to end it, its bar runs open to where its clock leaves it.
    if (pass === 0 && Number.isFinite(t.plays.to))
      endAt(clip, t.plays.to + clip.fadeOut, clip.fadeOut);
    // An anchored end before its fade out is over stops it there, fading from its out; a later end
    // than its own, after an out blits put past its last pass, is where its fade out ends. The mark
    // of a voice that ends by its passes need not cover every staggered subject's.
    const ends = anchored || (!(clockOf(h.owner) < 0) && (!p.each || fitted));
    const end = ends ? (ownFall?.at ?? placed.end) : undefined;
    if (end !== undefined && end < clipEnd(clip) - 1e-6) endAt(clip, end, ownFall?.fade ?? 0);
    else if (end !== undefined && end > clipEnd(clip) + 1e-6) clip.fadeOut = end - outOf(clip);
  }
  const peak = fadePeakOf(placed, fadeFrom, clip.fadeIn, clip.fadeOut, v.fade.ease);
  if (peak !== undefined) {
    clip.fadePeak = peak;
    clip.fadeIn = peak.at - fadeFrom;
  }
  const factor = h.rate / v.rate;
  if (Number.isFinite(factor) && Math.abs(factor - 1) > 1e-9) clip.factor = factor;
  return clip;
}
