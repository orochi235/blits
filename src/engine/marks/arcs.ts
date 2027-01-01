import { noteControls, noted } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { fadeMsFor } from '../time/clock.js';
import {
  forwardMark,
  mixTime,
  nextBackward,
  nextForward,
  openedAt,
  originOf,
} from '../time/map.js';
import { nowSoFar } from '../time/now.js';
import { elapsedAt } from '../time/origin.js';
import { heading, ownerReading } from '../time/owner.js';
import { startAt, startOf } from '../time/place.js';
import { switchedAt, switchesBefore } from '../time/reduced.js';
import { unfit } from '../time/span-clock.js';
import { refit } from '../time/spans.js';
import { shifts } from '../time/stints.js';
import { stopChanged } from '../time/stops.js';
import { doze, dozes } from '../time/transport/doze.js';
import { schedule } from '../voice/due.js';
import { retire } from '../voice/fade.js';
import { reorigin } from '../voice/records/held.js';
import type { Ramp, Voice } from '../voice/voice.js';
import { fullIn } from './marks.js';

/** What an arc keeps beside its owner: how long its enter and exit last, which parts it has, its blend. */
export class Arc {
  constructor(
    readonly enter: number,
    readonly exit: number,
    readonly blend: number,
    /** By part, whether it has one. */
    readonly has: readonly boolean[],
    /** How long its hold lasts as cued; Infinity for one held open. */
    readonly hold: number,
  ) {}
}

/** Where a part or the whole arc ends, given the bounds of its hold. */
function segmentEnd(arc: Arc, coast: number, part: number): number {
  return part === 0 && arc.has[1] ? arc.enter : part < 2 && arc.has[2] ? coast : coast + arc.exit;
}

/** The end of a blend centered on a part boundary. */
function afterBlend(arc: Arc, edge: number): number {
  return edge + arc.blend / 2;
}

/** Clock edges read by arc marks and part handoffs, and whether the hold sets each one. */
export function arcBoundaries(arc: Arc, hold: number): Map<number, boolean> {
  const coast = arc.enter + hold;
  const end = coast + arc.exit;
  const edges = new Map<number, boolean>([
    [arc.enter, false],
    [coast, true],
    [end, true],
  ]);
  for (let part = 0; part < 2; part++) {
    if (!arc.has[part]) continue;
    const edge = segmentEnd(arc, coast, part);
    if (edge === end || !Number.isFinite(edge)) continue;
    const held = heldPart(arc, part);
    const over = afterBlend(arc, edge);
    edges.set(edge, held || edges.get(edge) === true);
    edges.set(over, held || edges.get(over) === true);
  }
  return edges;
}

function segmentStart(arc: Arc, coast: number, part: number): number {
  return part === 0 ? 0 : part === 1 ? arc.enter : coast;
}

const playsSegment = (start: number, end: number): boolean => start < end;

/** Where each part an arc has starts and ends on its clock, for a hold of `hold`; null for a part it lacks. */
function segments(arc: Arc, hold: number): ([number, number] | null)[] {
  const coast = arc.enter + hold;
  const out: ([number, number] | null)[] = [null, null, null];
  for (let p = 0; p < 3; p++)
    if (arc.has[p]) out[p] = [segmentStart(arc, coast, p), segmentEnd(arc, coast, p)];
  return out;
}

/** Whether the same bounds used for blending leave any time for this part to play. */
export function playsPart(arc: Arc, hold: number, part: number): boolean {
  const coast = arc.enter + hold;
  return (
    arc.has[part] === true &&
    playsSegment(segmentStart(arc, coast, part), segmentEnd(arc, coast, part))
  );
}

/** Whether an arc part can replace a donor at cue time. */
export function replacementPart(
  arc: Arc,
  hold: number,
  part: number,
  elapsed: number,
  half: number,
  backward: boolean,
): 'skipped' | 'later' | 'now' {
  const coast = arc.enter + hold;
  const start = segmentStart(arc, coast, part);
  const end = segmentEnd(arc, coast, part);
  if (part === 2 && start === Infinity) return arc.exit > 0 ? 'later' : 'skipped';
  if (!playsSegment(start, end) || (!backward && elapsed >= end + half)) return 'skipped';
  return start < elapsed || (start === elapsed && !backward) ? 'now' : 'later';
}

/** The parts an arc plays on a hold of `hold`; the enter alone, for good, through a fade that carries no more. */
function playingSegments<I, O>(
  voice: Voice<I, O>,
  hold: number,
  part = voice.out === null ? 2 : fadedPart(voice, voice.out),
): ([number, number] | null)[] {
  const arc = voice.arc as Arc;
  return arc.has[0] && part === 0
    ? [[0, Number.POSITIVE_INFINITY], null, null]
    : segments(arc, hold);
}

/**
 * Where an arc stops one of its voices to hold its pose: an enter whose patch outlasts it, at the enter's end
 * where no active follows. Infinity for any other.
 */
export function stopOf<I, O>(arcVoice: Voice<I, O>, child: Voice<I, O>): number {
  const arc = arcVoice.arc as Arc;
  const rate = child.spec.rate ?? 1;
  const seek = child.spec.seek;
  const remaining = rate < 0 ? (seek ?? child.span) : child.span - (seek ?? 0);
  const outlasts = remaining > arc.enter * Math.abs(rate);
  return child.part === 0 && !arc.has[1] && outlasts ? arc.enter : Number.POSITIVE_INFINITY;
}

/**
 * An owner's fade was begun, set, moved or taken back: the marks of what it holds stop elsewhere, and an
 * enter an arc would hold plays on through a fade begun in it.
 */
export function cutMoved<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  if (voice.arc?.has[0] && !voice.arc.has[1])
    for (const child of voice.holding?.children ?? []) {
      const stop = voice.out?.arcPart === 0 ? Number.POSITIVE_INFINITY : stopOf(voice, child);
      if (stop === child.stopsAt) continue;
      const at = nowSoFar(mix);
      if (child.log !== null && Number.isFinite(at)) {
        const from = mix.transport.memoryFrom();
        child.stopChanges = [
          ...(child.stopChanges?.filter((change) => change.at >= from && change.at <= at) ?? []),
          { at, stop: child.stopsAt === Infinity ? null : child.stopsAt },
        ];
      }
      child.stopsAt = stop;
      stopChanged();
      child.seeks++;
      reorigin(mix, child, mix.sampled);
      noted(mix, child);
      // Its clock reads elsewhere at once, which can be on another of those it was given.
      if (shifts(child)) unfit(mix, child, mix.sampled);
    }
  mix.markIx.cutMoved(mix, voice);
}

/** Where an arc ends on its own clock: Infinity while its hold is open. */
export function arcEnd<I, O>(voice: Voice<I, O>): number {
  const arc = voice.arc as Arc;
  return arc.enter + voice.hold + arc.exit;
}

/**
 * The last part an arc shows with its clock at `t`: the one a fade begun there carries on, a blend into it
 * included, since what comes after had yet to show. `half` is half the blend.
 */
function shownPart<I, O>(voice: Voice<I, O>, t: number, half: number): 0 | 1 | 2 {
  const arc = voice.arc as Arc;
  const shows = (part: 1 | 2, edge: number) => {
    // An enter with no active after it stands through the hold, with no blend into it.
    if (part === 1 && !arc.has[1]) return voice.hold > 0 && t >= edge;
    return playsPart(arc, voice.hold, part) && (half > 0 ? t > edge - half : t >= edge);
  };
  return shows(2, arc.enter + voice.hold) ? 2 : shows(1, arc.enter) ? 1 : 0;
}

/** A pending arc with no enter first shows its active part. */
function firstShown(arc: Arc, part: 0 | 1 | 2): 0 | 1 | 2 {
  return part === 0 && !arc.has[0] && arc.has[1] ? 1 : part;
}

/**
 * The part a fade begun at mix time `at` carries on, by what the arc showed then. Without history it may
 * have left since, and the fade then carries the held part playing now. Below 2, the hold never ends.
 */
export function arcFadePart<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, at: number): 0 | 1 | 2 {
  const arc = voice.arc as Arc;
  const half = (t: number) => (reducedSince(mix, voice, t) === undefined ? arc.blend / 2 : 0);
  const part = firstShown(arc, shownPart(voice, elapsedAt(voice, at), half(at)));
  // An enter standing in for the hold remains stopped if selected there.
  const carried = part === 1 && !arc.has[1] ? 0 : part;
  const held = voice.holding?.children ?? [];
  if (held.some((child) => child.state !== 'done' && child.part === carried)) return part;
  const now = firstShown(
    arc,
    shownPart(voice, ownerReading(voice, mix.sampled), half(mix.sampled)),
  );
  let last = -1;
  for (const child of held)
    if (child.state !== 'done' && child.part <= now) last = Math.max(last, child.part);
  if (last === 0 && now === 1 && !arc.has[1]) return 1;
  return last < 0 ? part : (last as 0 | 1 | 2);
}

/** The part a fade already begun carries on. */
function fadedPart<I, O>(voice: Voice<I, O>, out: Ramp): 0 | 1 | 2 {
  // A store written before a fade kept it.
  return firstShown(voice.arc as Arc, out.arcPart ?? shownPart(voice, elapsedAt(voice, out.at), 0));
}

/** The part an arc's fade begun, or set for mix time `cut`, carries on. */
function fadePart<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, cut: number): 0 | 1 | 2 {
  return voice.out === null ? arcFadePart(mix, voice, cut) : fadedPart(voice, voice.out);
}

/**
 * The hold an arc plays out: its own, or one with no end where a fade begun before its exit showed takes
 * the arc out, so the part it was in plays on through the fade.
 */
function heldOf<I, O>(voice: Voice<I, O>): number {
  const out = voice.out;
  return out !== null && fadedPart(voice, out) < 2 ? Number.POSITIVE_INFINITY : voice.hold;
}

/**
 * A part's weight at `t` on its arc's clock, klieg's: up over the blend centered on where it
 * starts and down over the one where it ends, except at the arc's own start and end, where it
 * holds full weight.
 */
function rampOf(s: number, e: number, end: number, blend: number, t: number): number {
  if (!playsSegment(s, e)) return 0;
  const half = blend / 2;
  const first = s === 0;
  const last = e === end;
  if ((!first && t < s - half) || (!last && t >= e + half)) return 0;
  const up = first ? 1 : blend > 0 ? Math.min(1, (t - s + half) / blend) : 1;
  const down = last ? 1 : blend > 0 ? Math.min(1, (e + half - t) / blend) : 1;
  return Math.min(up, down);
}

/**
 * What an arc multiplies into the weight of a voice it holds at mix time `now`: its part's ramp,
 * scaled down where a hold shorter than the blend leaves all three ramps up at once and their sum
 * would pass 1.
 */
export function arcShare<I, O>(
  arcVoice: Voice<I, O>,
  child: Voice<I, O>,
  now: number,
  reduced: boolean,
): number {
  const arc = arcVoice.arc as Arc;
  const t = ownerReading(arcVoice, now);
  // Its parts freeze on their first frames, so an arc yet to start has to silence them itself.
  if (!(t >= 0)) return 0;
  const hold = heldOf(arcVoice);
  const segs = playingSegments(arcVoice, hold);
  const end = arc.enter + hold + arc.exit;
  const blend = reduced ? 0 : arc.blend;
  const mine = segs[child.part];
  if (mine == null) return 0;
  const own = rampOf(mine[0], mine[1], end, blend, t);
  if (own <= 0) return 0;
  let total = 0;
  for (const s of segs) if (s !== null) total += rampOf(s[0], s[1], end, blend, t);
  return total > 1 ? own / total : own;
}

/**
 * Ends an arc's hold at mix time now, so its exit begins half a blend later and its blend starts
 * now; where the enter is still playing, the exit follows it. Nothing where the exit has begun.
 */
export function release<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now?: number): void {
  const arc = voice.arc;
  if (arc === null) throw new Error('blits: release ends an arc’s hold, and this is no arc');
  if (voice.state === 'done' || voice.state === 'fading') return;
  if (now === undefined && dozes(mix)) {
    voice.releaseOnWake = mix.transport.seq;
    noteControls(mix, voice);
    doze(mix, voice);
    return;
  }
  const local = ownerReading(voice, now ?? mix.sampled);
  const lead = arc.exit > 0 && !mix.reduced ? arc.blend / 2 : 0;
  const at = Math.max(arc.enter, local + lead);
  if (!(at < arc.enter + voice.hold)) return;
  voice.hold = at - arc.enter;
  const since = now ?? mix.sampled;
  if (!Number.isNaN(since)) {
    const back = heading(voice, since, true) < 0;
    voice.released = { at: since, past: local >= at, ...(back && { back: true }) };
  }
  for (const child of voice.holding?.children ?? []) {
    if (child.part !== 2 || child.state === 'done') continue;
    // A clock standing at the release, or running back from it, read that time before.
    child.startFloor = mixTime(voice, at, true) < since ? since : Number.NEGATIVE_INFINITY;
    if (startAt(mix, child, at)) schedule(mix, child);
  }
  noteArc(mix, voice);
}

/** Records an arc's new hold, and has the span holding it fit again. */
function noteArc<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  noted(mix, voice);
  if (voice.owner?.fitting) refit(mix, voice.owner);
  mix.lanes?.refill();
}

/**
 * Lets each arc's parts leave once the blend after them is over, except under history, and the arc
 * itself at its end: played, as a voice that ran its passes is.
 */
export function settleArcs<I, O>(mix: Mixer<I, O>, now: number): void {
  for (const voice of mix.owners ?? []) {
    const arc = voice.arc;
    if (arc === null || voice.state === 'done') continue;
    if (arc.blend > 0 && ((voice.stilled?.n ?? 0) % 2 === 1) !== mix.reducedNow) {
      const at = mix.movedTo;
      voice.stilled = switchedAt(voice.stilled, at === now ? { at } : at);
      noteControls(mix, voice);
    }
    if (voice.state === 'pending') continue;
    const local = ownerReading(voice, now);
    const hold = heldOf(voice);
    const end = arc.enter + hold + arc.exit;
    // Between two frames only a ramp can take a clock out of the arc and back in.
    const turned = rampTurns(voice, now);
    // One released with no exit on its way back is over there, though its clock now reads less.
    const over = arc.exit === 0 && (voice.released?.past === true || voice.released?.back === true);
    if (turned || over || !(local > 0 && local < end)) {
      const at = leavesAt(mix, voice, hold);
      const run = Number.isFinite(local) && local <= 0 && heading(voice, now) < 0;
      if (at <= now || local >= end || run) {
        retireAs(mix, voice, Number.isFinite(at) ? at : now);
        continue;
      }
    }
    // Under history a part stays with its arc, quiet, so a seek of the arc back can bring it in.
    if (mix.opts.history !== undefined || !Number.isFinite(local)) continue;
    const segs = playingSegments(voice, hold);
    for (const child of [...(voice.holding?.children ?? [])]) {
      const s = segs[child.part];
      if (s == null || s[1] === end || child.state === 'done') continue;
      const edge = afterBlend(arc, s[1]);
      if (!turned && local < edge) continue;
      const at = edgeTime(mix, voice, edge, endsHold(arc, child));
      if (local >= edge || at <= now) retire(mix, child, at);
    }
  }
}

/** Whether an arc still needs a frame at its own end or to retire one of its parts. */
export function awaitsArc<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): boolean {
  const arc = voice.arc as Arc;
  const hold = heldOf(voice);
  const end = leavesAt(mix, voice, hold);
  if (Number.isFinite(end) && end >= now) return true;
  if (mix.opts.history !== undefined) return false;
  // At most the first two parts have a handoff. An open hold has only the enter's edge ahead.
  const coast = arc.enter + hold;
  const localEnd = coast + arc.exit;
  if (arc.has[0] && voice.out !== null && fadedPart(voice, voice.out) === 0) return false;
  for (let part = 0; part < 2; part++) {
    if (!arc.has[part]) continue;
    const edge = segmentEnd(arc, coast, part);
    if (edge === localEnd || !Number.isFinite(edge)) continue;
    const at = edgeTime(mix, voice, afterBlend(arc, edge), heldPart(arc, part));
    if (Number.isFinite(at) && at >= now) return true;
  }
  return false;
}

/** Whether a ramp turns a voice's clock around, or one above it, or did in the frame at mix time `now`. */
function rampTurns<I, O>(voice: Voice<I, O>, now: number): boolean {
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    // The frame past a turn has the clock run on from it, on a stint of its own.
    if (v.turns || (v.stints !== null && v.stints[v.stints.length - 1]?.since === now)) return true;
  }
  return false;
}

/**
 * The mix time an arc holding for `hold` leaves at by its own clock, gone by or ahead by its controls
 * now: the first it runs on to its end or back to its start, and never before it opened. Infinity where
 * it does neither.
 */
export function leavesAt<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, hold: number): number {
  const arc = voice.arc as Arc;
  const on = edgeTime(mix, voice, arc.enter + hold + arc.exit, true);
  return Math.max(openOf(voice), Math.min(on, nextBackward(voice, 0, -Infinity)));
}

/** When an arc opened. An owner turned back comes to its start again, which is later. */
function openOf<I, O>(voice: Voice<I, O>): number {
  return Math.min(startOf(voice, true), openedAt(voice));
}

/**
 * The mix time from which motion has been reduced at mix time `t`; undefined where it was not. Up to the last
 * frame it goes by what each frame the arc played in sampled, and past it by what the host answers now.
 */
function reducedSince<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  t: number,
  departed = false,
): number | undefined {
  const ahead = !departed && !(t <= mix.movedTo);
  const switches = voice.stilled;
  const n = switches === null ? 0 : ahead ? switches.n : switchesBefore(switches, t);
  const recorded = n % 2 === 1;
  if (!(ahead ? mix.reduced : recorded)) return undefined;
  const change = switches?.list[n - 1];
  return recorded ? (typeof change === 'number' ? change : change?.at) : mix.movedTo;
}

/** Retires an arc at mix time `at`, played: its clock took it to one of its ends then. */
function retireAs<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, at: number): void {
  voice.play(true, at, mix.transport.seq, mix.transport.seekEffects);
  retire(mix, voice, at);
}

/** An arc's natural departure takes precedence over a fade scheduled at the same time. */
export function arcLeavesBeforeFade<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): boolean {
  return leavesAt(mix, voice, voice.hold) <= voice.outAt;
}

/** The fade that takes an arc out, if it begins before the arc leaves by its clock. */
export function arcCut<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): number | undefined {
  if (voice.out !== null) return voice.out.at;
  const at = voice.outAt;
  return Number.isFinite(at) && !arcLeavesBeforeFade(mix, voice) ? at : undefined;
}

/** An enter held at its end plays on if its arc has a fade set to begin in that enter. */
export function partStop<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): number {
  const { owner, stopsAt } = voice;
  if (stopsAt < Infinity && owner?.out === null) {
    const cut = arcCut(mix, owner);
    if (cut !== undefined && arcFadePart(mix, owner, cut) === 0) return Infinity;
  }
  return stopsAt;
}

/** When a part leaves, at its own blend boundary or the arc's earlier end. */
export function partEnd<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): number {
  const owner = child.owner;
  const arc = owner?.arc;
  if (child.part < 0 || owner == null || arc == null) return Number.POSITIVE_INFINITY;
  const end = arcMark(mix, owner, startOf(owner), 'end') ?? Number.POSITIVE_INFINITY;
  const cut = arcCut(mix, owner) ?? Infinity;
  const part = Number.isFinite(cut) ? fadePart(mix, owner, cut) : 2;
  if (child.part > part) return Math.min(cut, end);
  const hold = part < 2 ? Infinity : owner.hold;
  const s = playingSegments(owner, hold, part)[child.part];
  if (s == null) return Math.min(cut, end);
  if (!playsSegment(s[0], s[1])) return -Infinity;
  if (s[1] === arc.enter + hold + arc.exit) return end;
  return Math.min(end, handoff(mix, owner, s[1], endsHold(arc, child), end));
}

/**
 * The mix time a part is gone at whose blend out is centered on `edge` of its arc's clock: as the blend is
 * over, or where motion was reduced by then, as that ended the blend, or at `edge` itself.
 */
function handoff<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  edge: number,
  held: boolean,
  end: number,
): number {
  const half = (voice.arc as Arc).blend / 2;
  const over = edgeTime(mix, voice, afterBlend(voice.arc as Arc, edge), held);
  if (half === 0) return over;
  const since = reducedSince(mix, voice, Math.min(over, end), voice.state === 'done');
  if (since === undefined) return over;
  return Math.max(edgeTime(mix, voice, edge, held), since);
}

/**
 * Retires an arc whose fade ends at mix time `at`, or where its own clock takes it out first, played
 * there, so it leaves at one time whichever a frame notices first.
 */
export function retireArc<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, at: number): void {
  const left = leavesAt(mix, voice, heldOf(voice));
  if (left <= at) retireAs(mix, voice, left);
  else retire(mix, voice, at);
}

/** The reached boundary survives later clock changes. */
function markTime<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, elapsed: number): number {
  if (!Number.isFinite(elapsed)) return Infinity;
  const reached = originOf(voice, elapsed, true);
  if (Number.isFinite(reached) && reached <= mix.sampled) return reached;
  if (voice.backs) {
    if (voice.unstarted(mix.sampled) && Number.isFinite(reached)) return reached;
    return nextForward(voice, elapsed, mix.sampled);
  }
  return voice.timeAt(elapsed);
}

/** Whether a part ends as its arc's hold does: its active, or its enter where it has no active. */
function endsHold<I, O>(arc: Arc, child: Voice<I, O>): boolean {
  return heldPart(arc, child.part);
}

function heldPart(arc: Arc, part: number): boolean {
  return part === 1 || !arc.has[1];
}

/** For a hold-dependent edge, whether it can take its date directly from the release. */
export function datesAtRelease<I, O>(voice: Voice<I, O>, elapsed: number): boolean {
  const by = voice.released;
  if (by === null) return false;
  const arc = voice.arc as Arc;
  const coast = arc.enter + voice.hold;
  return (by.back === true && arc.exit === 0 && elapsed === coast) || (by.past && elapsed <= coast);
}

/** As `markTime`, for a boundary the hold sets where `held`: a release brings none in before it was made. */
function edgeTime<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  elapsed: number,
  held: boolean,
): number {
  const by = voice.released;
  const arc = voice.arc as Arc;
  if (held && by?.back && arc.exit === 0 && elapsed === arc.enter + voice.hold) return by.at;
  const t = markTime(mix, voice, elapsed);
  if (!held || by === null || t >= by.at) return t;
  return datesAtRelease(voice, elapsed) ? by.at : forwardMark(voice, elapsed, by.at);
}

/** An arc's marks: when its enter ends, its hold ends and its exit begins and ends. */
export function arcMark<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
  mark: 'in' | 'coast' | 'out' | 'end',
): number | undefined {
  const arc = voice.arc as Arc;
  const open = Math.min(start, openedAt(voice));
  const at = (t: number, held = false) => {
    const u = edgeTime(mix, voice, t, held);
    return Number.isFinite(u) ? Math.max(open, u) : undefined;
  };
  const done = voice.state === 'done' ? voice.doneAt : Number.POSITIVE_INFINITY;
  const out = voice.out;
  const cut = arcCut(mix, voice);
  const skips = cut !== undefined && fadePart(mix, voice, cut) < 2;
  const natural = leavesAt(mix, voice, skips ? Number.POSITIVE_INFINITY : voice.hold);
  const last = Math.min(done, natural);
  if (mark === 'in') {
    const entered = at(arc.enter);
    if (entered === undefined) return undefined;
    const t = Math.max(entered, fullIn(mix, voice, start));
    return t <= Math.min(cut ?? Infinity, last) ? t : undefined;
  }
  if (mark !== 'end') {
    // One begun as its exit blends in still comes before the hold ends.
    const coast = skips ? undefined : at(arc.enter + voice.hold, true);
    const by = cut !== undefined && !((coast ?? Infinity) <= cut) ? cut : coast;
    if (by === undefined || by > last || (mark === 'coast' && by !== coast)) return undefined;
    return by;
  }
  if (voice.state === 'done') return voice.doneAt;
  let end = natural;
  if (cut !== undefined) {
    // A fade begun in the exit ends it early where it ends before the exit does.
    const over = Number.isNaN(voice.outOver) ? (voice.fade.out ?? 0) : voice.outOver;
    end = Math.min(end, out !== null ? out.at + out.over : cut + fadeMsFor(mix, over));
  }
  return Number.isFinite(end) ? end : undefined;
}
