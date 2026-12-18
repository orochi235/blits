import { noteControls, noted } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { fadeMsFor } from '../time/clock.js';
import { crossing, originOf } from '../time/map.js';
import { elapsedAt } from '../time/origin.js';
import { heading, ownerReading } from '../time/owner.js';
import { startAt, startOf } from '../time/place.js';
import { refit } from '../time/spans.js';
import { doze, dozes } from '../time/transport/doze.js';
import { schedule } from '../voice/due.js';
import { retire } from '../voice/fade.js';
import type { Voice } from '../voice/voice.js';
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

/** Where each part an arc has starts and ends on its clock, for a hold of `hold`; null for a part it lacks. */
function segments(arc: Arc, hold: number): ([number, number] | null)[] {
  const bounds = [0, arc.enter, arc.enter + hold, arc.enter + hold + arc.exit];
  const end = bounds[3] as number;
  const out: ([number, number] | null)[] = [null, null, null];
  for (let p = 0; p < 3; p++) {
    if (!arc.has[p]) continue;
    let next = p + 1;
    while (next < 3 && !arc.has[next]) next++;
    out[p] = [bounds[p] as number, next < 3 ? (bounds[next] as number) : end];
  }
  return out;
}

/** The enter can hold its last pose through a fade begun before the active part. */
function playingSegments<I, O>(
  voice: Voice<I, O>,
  hold: number,
  part = voice.out === null ? 2 : fadePart(voice, voice.out.at),
): ([number, number] | null)[] {
  const arc = voice.arc as Arc;
  return arc.has[0] && part === 0
    ? [[0, Number.POSITIVE_INFINITY], null, null]
    : segments(arc, hold);
}

/** Where an arc ends on its own clock: Infinity while its hold is open. */
export function arcEnd<I, O>(voice: Voice<I, O>): number {
  const arc = voice.arc as Arc;
  return arc.enter + voice.hold + arc.exit;
}

/** Whether a fade begun at mix time `cut` takes an arc out before its hold ends, with no exit. */
export function arcFadePart<I, O>(voice: Voice<I, O>, at: number): 0 | 1 | 2 {
  const arc = voice.arc as Arc;
  const classify = (local: number) =>
    local < arc.enter ? 0 : local < arc.enter + voice.hold ? 1 : 2;
  const part = classify(elapsedAt(voice, at));
  // Without history an earlier part may already be gone. Fade the part still available in that case.
  return arc.has[part] && !voice.holding?.children.some((child) => child.part === part)
    ? classify(voice.elapsedAt(at))
    : part;
}

function fadePart<I, O>(voice: Voice<I, O>, cut: number): 0 | 1 | 2 {
  return voice.out?.arcPart ?? arcFadePart(voice, cut);
}

/**
 * The hold an arc plays out: its own, or one with no end where a fade begun before it ended takes
 * the arc out, so the part it was in plays on through the fade.
 */
function heldOf<I, O>(voice: Voice<I, O>): number {
  const out = voice.out;
  return out !== null && fadePart(voice, out.at) < 2 ? Number.POSITIVE_INFINITY : voice.hold;
}

/**
 * A part's weight at `t` on its arc's clock, klieg's: up over the blend centered on where it
 * starts and down over the one where it ends, except at the arc's own start and end, where it
 * holds full weight.
 */
function rampOf(s: number, e: number, end: number, blend: number, t: number): number {
  if (e <= s) return 0;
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
  for (const child of voice.holding?.children ?? [])
    if (child.part === 2 && child.state !== 'done' && startAt(mix, child, at)) schedule(mix, child);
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
    if (arc === null || voice.state === 'done' || voice.state === 'pending') continue;
    const local = ownerReading(voice, now);
    if (!Number.isFinite(local)) continue;
    const hold = heldOf(voice);
    const end = arc.enter + hold + arc.exit;
    if (local >= end) {
      retireArc(mix, voice, Number.POSITIVE_INFINITY);
      continue;
    }
    if (Number.isFinite(end) && (voice.turns || heading(voice, now) < 0)) {
      const reached = crossing(voice, end, -Infinity, now, 1, true);
      if (Number.isFinite(reached) && reached >= startOf(voice, true)) {
        voice.play(true, reached, mix.transport.seq, mix.transport.seekEffects);
        retire(mix, voice, reached);
        continue;
      }
    }
    if (local <= 0 && heading(voice, now) < 0) {
      const reached = voice.reaches(0);
      const at = Number.isFinite(reached)
        ? Math.max(startOf(voice, true), Math.min(now, reached))
        : now;
      voice.play(true, at, mix.transport.seq, mix.transport.seekEffects);
      retire(mix, voice, at);
      continue;
    }
    // Under history a part stays with its arc, quiet, so a seek of the arc back can bring it in.
    if (mix.opts.history !== undefined) continue;
    const segs = playingSegments(voice, hold);
    const half = arc.blend / 2;
    for (const child of [...(voice.holding?.children ?? [])]) {
      const s = segs[child.part];
      if (s == null || s[1] === end || child.state === 'done') continue;
      if (local >= s[1] + half) retire(mix, child, voice.timeAt(s[1] + half));
    }
  }
}

/** When a part leaves, at its own blend boundary or the arc's earlier end. */
export function partEnd<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): number {
  const owner = child.owner;
  const arc = owner?.arc;
  if (child.part < 0 || owner == null || arc == null) return Number.POSITIVE_INFINITY;
  const end = arcMark(mix, owner, startOf(owner), 'end') ?? Number.POSITIVE_INFINITY;
  const cut = owner.out?.at ?? owner.outAt;
  const part = Number.isFinite(cut) ? fadePart(owner, cut) : 2;
  if (child.part > part) return Math.min(cut, end);
  const hold = part < 2 ? Infinity : owner.hold;
  const s = playingSegments(owner, hold, part)[child.part];
  if (s == null) return Math.min(cut, end);
  if (s[1] <= s[0]) return -Infinity;
  if (s[1] === arc.enter + hold + arc.exit) return end;
  const boundary = s[1] + (mix.reducedNow ? 0 : arc.blend / 2);
  return Math.min(end, markTime(mix, owner, boundary));
}

/**
 * Retires an arc whose fade ends at mix time `at`, or at its own end where that comes first, played
 * there, so it leaves at one time whichever a frame notices first.
 */
export function retireArc<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, at: number): void {
  const arc = voice.arc as Arc;
  const end = Math.max(
    startOf(voice, true),
    markTime(mix, voice, arc.enter + heldOf(voice) + arc.exit),
  );
  if (!Number.isFinite(end) || end > at) {
    retire(mix, voice, at);
    return;
  }
  voice.play(true, end, mix.transport.seq, mix.transport.seekEffects);
  retire(mix, voice, end);
}

/** The reached boundary survives later clock changes. */
function markTime<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, elapsed: number): number {
  if (!Number.isFinite(elapsed)) return Infinity;
  const reached = originOf(voice, elapsed, true);
  return Number.isFinite(reached) && reached <= mix.sampled ? reached : voice.timeAt(elapsed);
}

/** An arc's marks: when its enter ends, its hold ends and its exit begins and ends. */
export function arcMark<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
  mark: 'in' | 'coast' | 'out' | 'end',
): number | undefined {
  const arc = voice.arc as Arc;
  const at = (t: number) => {
    const u = markTime(mix, voice, t);
    return Number.isFinite(u) ? Math.max(start, u) : undefined;
  };
  const coast = at(arc.enter + voice.hold);
  const done = voice.state === 'done' ? voice.doneAt : Number.POSITIVE_INFINITY;
  const out = voice.out;
  const cut = out !== null ? out.at : Number.isFinite(voice.outAt) ? voice.outAt : undefined;
  const cutShort = cut !== undefined && fadePart(voice, cut) < 2;
  if (mark === 'in') {
    const entered = at(arc.enter);
    if (entered === undefined) return undefined;
    const t = Math.max(entered, fullIn(mix, voice, start));
    const end = at(arcEnd(voice)) ?? Infinity;
    return t <= Math.min(cut ?? Infinity, done, end) ? t : undefined;
  }
  const reachedCoast = coast !== undefined && coast <= done ? coast : undefined;
  if (mark === 'coast') return cutShort ? undefined : reachedCoast;
  if (mark === 'out') {
    if (cutShort) return cut <= done ? cut : undefined;
    return reachedCoast;
  }
  if (voice.state === 'done') return voice.doneAt;
  const back = heading(voice, mix.sampled) < 0 ? voice.reaches(0) : Infinity;
  const natural = Number.isFinite(back) ? Math.max(start, back) : at(arcEnd(voice));
  if (cut === undefined) return natural;
  // A fade begun in the exit ends it early where it ends before the exit does.
  const over = Number.isNaN(voice.outOver) ? (voice.fade.out ?? 0) : voice.outOver;
  const faded = out !== null ? out.at + out.over : cut + fadeMsFor(mix, over);
  return (cutShort && back === Infinity) || natural === undefined || faded < natural
    ? faded
    : natural;
}
