import { refuse } from '../../refuse.js';
import type { Handle, Stretch, SubjectTiming, Timing, TimingOptions } from '../../types.js';
import { asPlaced, type Placed } from '../history/tape/placed.js';
import type { Mixer } from '../mix/mixer.js';
import { exitBeforeTurn } from '../mix/turn-exit.js';
import { absent } from '../subject/numbers.js';
import { fadeMsFor, passesOf, spanOf } from '../time/clock.js';
import { mixTime } from '../time/map.js';
import { nowSoFar } from '../time/now.js';

import { outTarget, startOf } from '../time/place.js';
import { VoiceHandle } from '../voice/handle.js';
import { phaseOf } from '../voice/phase.js';
import { aimsAt } from '../voice/records/chain.js';
import { sighted } from '../voice/records/everyone.js';
import { delayAhead } from '../voice/stagger/delay.js';
import type { Voice } from '../voice/voice.js';
import { partEnd } from './arcs.js';
import {
  type Course,
  courseOf,
  type Leg,
  meet,
  movedBy,
  onceTurned,
  opening,
  paceAt,
  pastStart,
  reachStage,
  readStage,
  running,
  type Span,
  stageAt,
  straight,
} from './course.js';
import { hostOf, markOf, ownerEnd } from './marks.js';
import { reachOf, stampOf, stretchStamps } from './stamp.js';

/** `mix.timing`: see `Mix.timing`. */
export function timingOf<I, O>(
  mix: Mixer<I, O>,
  handle: Handle<I>,
  opts: TimingOptions<I> = {},
): Timing<I> {
  const voice = voiceIn(mix, handle, 'timing');
  const loop = opts.loop;
  if (loop !== undefined && typeof loop !== 'boolean' && !(Number.isInteger(loop) && loop >= 1))
    refuse('timing', 'loop', 'a boolean or a whole number of passes', loop);
  mix.readDepth++;
  try {
    return work(asPlaced(mix, voice), opts, { mix, voice });
  } finally {
    mix.endRead();
  }
}

/** The voice behind a handle of `mix`'s; throws, naming the read `what`, for another's or one paged out. */
export function voiceIn<I, O>(mix: Mixer<I, O>, handle: Handle<I>, what: string): Voice<I, O> {
  const voice =
    handle instanceof VoiceHandle
      ? (VoiceHandle.voiceOf(handle as VoiceHandle<I, O>) as Voice<I, O> | null)
      : undefined;
  if (voice === null)
    throw new Error(`blits: ${what} cannot answer for a voice that left and was paged out`);
  if (voice === undefined || VoiceHandle.hostOf(handle as VoiceHandle<I, O>) !== mix.handles)
    throw new Error(`blits: ${what} takes a handle this mix returned`);
  return voice;
}

/**
 * What `timing` answers for a voice as the next sync will place it. Its `live` self is asked its
 * subjects' staggers, which keeps the answers for when it meets them, and its mix the rate it runs at.
 */
function work<I, O>(
  { mix, voice }: Placed<I, O>,
  opts: TimingOptions<I>,
  live: Placed<I, O>,
): Timing<I> {
  const owner = voice.owner;
  const now = nowSoFar(mix);
  const still = {
    skipped: jumped(voice),
    freeze: freezeOf(voice),
    ownersFreeze: owner === null || voice.motion !== undefined ? undefined : freezeOf(owner),
  };
  const passes = opts.loop === undefined ? voice.passes : passesOf(opts.loop);
  const owns = voice.holding !== null;
  const span = spanOf(voice.duration, passes);
  /** Asked as if it looped otherwise. */
  const other = span !== voice.span;
  const endless = beginless(voice, span);
  const { own, by } = clockFor(voice, span, now);
  const course = courseOf(voice, own, by, mix);
  const { stages } = course;

  const opens = opening(mix, course, now);
  // An owner that opens past its start, and stands still there, never marks that start.
  const marked = Number.isFinite(voice.start) ? startOf(voice, true) : Number.POSITIVE_INFINITY;
  const begun = Number.isFinite(marked) ? marked : opens;
  const reach = reachOf(live.mix);
  const stamp = (at: number): number =>
    reach === null ? hostOf(mix.clock, at) : stampOf(live.mix, at, reach, voice.cuedOnDrive);
  const stretch = (from: number, to: number): Stretch =>
    reach === null
      ? { from: stamp(from), to: stamp(to) }
      : stretchStamps(live.mix, from, to, reach, voice);
  const start = stamp(begun);
  // One that has left plays at the rate it left at, whatever its clocks have done since.
  const left = voice.state === 'done';
  const pace = paceAt(
    live.mix,
    course,
    Math.max(
      Number.isFinite(opens) ? opens : Number.isFinite(begun) ? begun : 0,
      left ? Math.min(now, voice.doneAt) : now,
    ),
    left,
  );
  const pass =
    owns || pace.bent || !(voice.duration > 0 && voice.duration < Number.POSITIVE_INFINITY)
      ? undefined
      : voice.duration / Math.abs(pace.rate);
  if (!Number.isFinite(start))
    return {
      state: 'waiting',
      ...still,
      rate: pace.rate,
      pass,
      plays: undefined,
      shows: undefined,
      elapsed: Number.NaN,
      subjects: [],
    };

  // Its start cuts it, but for an owner running back, which plays it on through its start.
  const started = course.above === null ? null : pastStart(voice, course.above);
  let least = started === null ? begun : (started[0]?.[0] ?? Number.POSITIVE_INFINITY);
  if (least === Number.POSITIVE_INFINITY || (least === Number.NEGATIVE_INFINITY && held(course)))
    least = Number.isFinite(opens) ? opens : begun;
  else if (voice.startFloor > least) least = voice.startFloor;
  // A write can start one at a time its owner's clock then leaves again.
  if (opens < least) least = opens;

  const asked = owns ? undefined : (opts.subjects ?? voice.named?.list);
  const met = asked === undefined ? undefined : delaysOf(live.mix, live.voice, asked);
  // One its owner keeps quiet past its passes has met none it would come back for.
  const quiet = voice.state === 'live' && voice.out?.stays === true && voice.quietAt(now);
  let soon = voice.soonest;
  let late = voice.latest;
  if (met !== undefined && (!quiet || still.skipped))
    for (const { delay } of met) {
      if (delay < soon) soon = delay;
      if (delay > late) late = delay;
    }

  // Where its clock takes it past its passes it leaves, whatever the clock does after. One playing
  // has not yet, whatever is made of how it got here.
  let exit = Number.POSITIVE_INFINITY;
  const playing = voice.state === 'live' || voice.state === 'frozen';
  const since = other || !playing ? opens : Math.max(opens, now);
  const fading = ranOut(voice) || (other && spentOnly(voice)) ? undefined : voice.out?.at;
  const fades = fading ?? outOf(mix, course)?.at ?? Number.POSITIVE_INFINITY;
  const spent =
    (other || !playing) &&
    !(voice.out !== null && fades < opens) &&
    // A ramp that took its clock out of its passes and turned before its owner opened counts too.
    (spentAt(course, opens, span, endless) ||
      exitBeforeTurn(voice, opens, span, endless, movedBy(voice.stints?.at(-1), by)) !==
        undefined) &&
    // By the staggers it knows as it opens, as it decides then.
    !returns(course, opens, quietTo(mix, voice, opens), voice.soonest, span + voice.latest);
  // A fade begun in its passes, which it shows through to the end.
  let fadesOn = false;
  if (!owns && !spent && Number.isFinite(opens)) {
    exit = exitOf(course, since, endless ? Infinity : soon, endless ? Infinity : span + late);
    // One already fading stays through its fade, its clock in its passes or not.
    fadesOn = fades < exit;
    if (fadesOn || returns(course, exit, quietTo(mix, voice, exit), soon, span + late))
      exit = Number.POSITIVE_INFINITY;
  }

  const on = running(owns ? course : course.above);
  let until = spent ? opens : Math.min(exit, cutAt(mix, course, started, opens, other));
  if (!owns) {
    const taken = takenAt(course, on, since);
    if (taken < until && !(keptTo(mix, voice, taken) > taken)) until = taken;
  }
  let shown: readonly Span[] = until > opens ? [[Math.max(opens, least), until]] : [];
  if (on !== null) shown = meet(shown, on);
  // One kept quiet past its passes shows nothing until its clock takes it back into them.
  if (quiet)
    shown = meet(shown, [
      [-Infinity, voice.out?.at ?? now],
      [now, Infinity],
    ]);

  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  let enters = Number.POSITIVE_INFINITY;
  let leaves = Number.NEGATIVE_INFINITY;
  /** When what is being taken in shows last, and when a fade of its own takes it out. */
  let fadesDuring = false;
  let shownTo = Number.NEGATIVE_INFINITY;
  let gone = Number.POSITIVE_INFINITY;
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  const visit = (a: number, b: number): void => {
    const lo = a > least ? a : least;
    const hi = b < exit ? b : exit;
    if (!(hi > lo) || stamp(lo) === Infinity) return;
    if (lo < from) from = lo;
    if (hi > to) to = hi;
    for (const [x, y] of shown) {
      const shownLo = lo > x ? lo : x;
      const shownHi = Math.min(hi, y, gone);
      if (!(shownHi > shownLo) || stamp(shownLo) === Infinity) continue;
      if (shownLo < enters) enters = shownLo;
      if (shownLo <= fades && fades < shownHi) fadesDuring = true;
      if (shownHi > shownTo) shownTo = shownHi;
    }
  };
  /**
   * Counts what `visit` took in. Past its last pass it shows on through a fade begun before that ended,
   * as far as nothing else cuts it; one begun after, as over a frozen frame, fades no pass.
   */
  const count = (): void => {
    if (fadesOn && fadesDuring)
      for (const [x, y] of shown)
        if (x <= shownTo && y > shownTo) shownTo = Math.max(shownTo, Math.min(y, gone));
    if (shownTo > leaves) leaves = shownTo;
  };
  /** Takes in the passes of subjects `soon` to `late` into the voice, leaving theirs in `from` and `to`. */
  const take = (soonest: number, latest: number): void => {
    fadesDuring = false;
    shownTo = Number.NEGATIVE_INFINITY;
    from = Number.POSITIVE_INFINITY;
    to = Number.NEGATIVE_INFINITY;
    const lo = endless ? Number.NEGATIVE_INFINITY : soonest;
    const hi = endless ? Number.POSITIVE_INFINITY : latest + span;
    for (const s of stages) {
      if (s.way === 0) {
        const e = readStage(s, s.from === -Infinity ? s.to : s.from);
        // Standing at the edge it last ran toward, it is over; at the one it ran from, yet to play.
        if (s.turn > 0 ? lo <= e && e < hi : lo < e && e <= hi) visit(s.from, s.to);
        continue;
      }
      const a = reachStage(s, s.way > 0 ? lo : hi);
      const b = reachStage(s, s.way > 0 ? hi : lo);
      visit(a > s.from ? a : s.from, b < s.to ? b : s.to);
    }
    count();
    if (from < first) first = from;
    if (to > last) last = to;
  };

  const subjects: SubjectTiming<I>[] = [];
  if (owns) {
    visit(least, ownerEnd(mix, voice, begun, true) ?? Number.POSITIVE_INFINITY);
    count();
    first = from;
    last = to;
  } else if (met === undefined) {
    if (voice.parts === null && voice.parted === null) take(voice.soonest, voice.latest);
    else {
      const takeMet = (subject: I, delay: number): void => {
        if (voice.parted?.has(subject)) return;
        gone = partedAt(voice, subject);
        take(delay, delay);
      };
      for (const [subject, record] of live.voice.subjects.valuesById())
        if (record.reaches) takeMet(subject, record.delay);
      const lanes = live.mix.lanes;
      if (lanes !== null)
        for (let slot = 0; slot < lanes.numbers.size; slot++) {
          const subject = lanes.numbers.subject(slot);
          if (subject === absent) continue;
          if (live.voice.sharing && sighted(live.voice, slot)) takeMet(subject, 0);
          else if (
            (typeof subject === 'object' && subject !== null) ||
            typeof subject === 'function'
          ) {
            const record = live.voice.subjects.get(subject);
            if (record?.reaches) takeMet(subject, record.delay);
          }
        }
      for (const subject of live.mix.unnumbered ?? []) {
        const record = live.voice.subjects.get(subject);
        if (record?.reaches) takeMet(subject, record.delay);
      }
      for (const [subject, departure] of voice.parted ?? []) {
        const delay = departure.delay ?? voice.subjects.get(subject)?.delay;
        if (delay === undefined) continue;
        gone = departure.at;
        take(delay, delay);
      }
    }
  } else
    for (const { subject, delay } of met) {
      gone = partedAt(voice, subject);
      take(delay, delay);
      const none = !(to > from);
      subjects.push({
        subject,
        delay,
        ...(none ? { from: start, to: start } : stretch(from, to)),
      });
    }

  const reached = met === undefined || met.length > 0;
  const shows: Stretch | undefined =
    reached && leaves > enters ? stretch(enters, leaves) : undefined;
  const none = !(last > first);
  const plays: Stretch = none ? { from: start, to: start } : stretch(first, last);
  const read = shows !== undefined ? enters : none ? begun : first;
  return {
    state: shows === undefined ? 'never' : 'shows',
    ...still,
    rate: pace.rate,
    pass,
    plays,
    shows,
    elapsed: readStage(stageAt(stages, read), read),
    subjects,
  };
}

/** When a subject's own fade out of a voice is over, mix time; Infinity for none. */
function partedAt<I, O>(voice: Voice<I, O>, subject: I): number {
  const ramp = voice.parts?.get(subject);
  if (ramp !== undefined) return ramp.at + ramp.over;
  return voice.parted?.get(subject)?.at ?? Number.POSITIVE_INFINITY;
}

/** The subjects of `asked` the voice reaches, or did until they faded out of it, each with its `stagger`. */
function delaysOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  asked: readonly I[],
): { subject: I; delay: number }[] {
  const out: { subject: I; delay: number }[] = [];
  const staggers = voice.spec.stagger !== undefined;
  // One asked before the first frame is kept for it, where a trace's would be swept as it comes.
  const hold = Number.isNaN(mix.sampled) ? true : 'trace';
  let swept = false;
  for (const subject of asked) {
    const met = voice.subjects.get(subject);
    const departure = voice.parted?.get(subject);
    const parted = departure !== undefined;
    if (
      !(
        met?.reaches ?? (parted ? aimsAt(mix, voice, subject, -Infinity) : mix.aims(voice, subject))
      )
    )
      continue;
    let delay = departure?.delay ?? (voice.sharing ? undefined : met?.delay);
    if (delay === undefined) {
      delay = staggers ? delayAhead(mix, voice, subject, parted ? false : hold, swept) : 0;
      swept ||= !parted;
    }
    out.push({ subject, delay });
  }
  return out;
}

/**
 * Whether the fade a voice is in, or left by, began as its passes ran out. It is put where its clock
 * now says they did, which a seek past its end puts before frames it showed.
 */
const ranOut = <I, O>(voice: Voice<I, O>): boolean =>
  voice.out?.ran === true &&
  voice.out.at === Math.max(startOf(voice), voice.endsAt(voice.out.at)) &&
  voice.out.at !== voice.outAt;

/**
 * Whether a voice is leaving, or left, only as its passes ran out, or its children's did, which one
 * asked about as if it looped otherwise has not. One fading for another reason as they ran out leaves by that.
 */
const spentOnly = <I, O>(voice: Voice<I, O>): boolean =>
  voice.out === null ? voice.passed : voice.out.ran === true;

/** Whether a fit jumped a voice to its end, where the host has not moved its clock since. */
const jumped = <I, O>(voice: Voice<I, O>): boolean =>
  voice.skipped && !voice.rateWritten && !(voice.anchorElapsed < voice.span);

/** The freeze a voice plays with, by its two edges. */
function freezeOf<I, O>(voice: Voice<I, O>): Timing<I>['freeze'] {
  if (voice.freezesBefore) return voice.freezesAfter ? 'both' : 'before';
  return voice.freezesAfter ? 'after' : undefined;
}

/** Whether the voice, its passes lasting `span`, has no first pass to start from: see `Voice.beginless`. */
const beginless = <I, O>(voice: Voice<I, O>, span: number): boolean =>
  span === voice.span
    ? voice.beginless
    : voice.opensBack && !Number.isFinite(span) && voice.motion === undefined;

/** What the voice asked about runs on, its passes lasting `span`: a clock in place of its own, or its own read further on. */
function clockFor<I, O>(voice: Voice<I, O>, span: number, now: number): { own?: Leg; by: number } {
  const ends = (ms: number): number => (Number.isFinite(ms) ? ms : 0);
  if (jumped(voice) && voice.holding === null) {
    const e = voice.openingElapsed;
    return { own: straight(voice.start, e, voice.spec.rate ?? 1), by: 0 };
  }
  // A clock that starts backward starts at its last pass's end, wherever the loop asked about puts
  // that: one cued so with no seek, or one whose rate a write turned back before it started, which
  // nothing had sought. What else the host wrote to it since says nothing of where it started.
  const first = voice.unstarted(now) ? voice : (voice.stints?.[0] ?? voice);
  const atEnd =
    (first.ramp?.from ?? first.rate) < 0 && !first.pendingSeek && !(voice.written && first.skipped);
  return { by: atEnd && span !== voice.span ? ends(span) - ends(voice.span) : 0 };
}

/** Whether an owner's clock stands still for good, so what it holds has no time to start from but its own. */
function held<I, O>(course: Course<I, O>): boolean {
  for (let c = course.above; c !== null; c = c.above)
    if (c.stages.every((s) => s.leg.rate === 0)) return true;
  return false;
}

/**
 * Whether a voice leaves as it goes live, at mix time `opens`: its clock is past the last pass it
 * knows of, at an edge it does not freeze at. A subject staggered later that its spec doesn't name is
 * met only after.
 */
function spentAt<I, O>(
  course: Course<I, O>,
  opens: number,
  span: number,
  endless: boolean,
): boolean {
  const { voice } = course;
  if (voice.holding !== null || !Number.isFinite(opens)) return false;
  return exitOf(course, opens, endless ? Infinity : voice.soonest, span + voice.latest) === opens;
}

/**
 * The first mix time from `from` on that the voice's clock takes it out of its passes: back to
 * `soon` or on to `late`. One that freezes there stays, for its clock to bring back.
 */
function exitOf<I, O>(
  { voice, stages }: Course<I, O>,
  from: number,
  soon: number,
  late: number,
): number {
  for (const s of stages) {
    if (!(s.to > from) || (s.turn < 0 ? voice.freezesBefore : voice.freezesAfter)) continue;
    const edge = s.turn < 0 ? soon : late;
    if (!Number.isFinite(edge)) continue;
    const a = Math.max(s.from, from);
    if ((readStage(s, a) - edge) * s.turn >= 0) return a;
    if (s.way !== 0 && (readStage(s, s.to) - edge) * s.turn >= 0)
      return Math.max(a, reachStage(s, edge));
  }
  return Number.POSITIVE_INFINITY;
}

/**
 * The first mix time from `from` on that an owner's owner is back before that owner's start with the
 * voice's clock running back, which takes the voice with it: it reads no time from then on.
 */
function takenAt<I, O>(
  { voice, stages }: Course<I, O>,
  on: readonly Span[] | null,
  from: number,
): number {
  if (on === null || voice.freezesBefore) return Number.POSITIVE_INFINITY;
  for (const s of stages) {
    if (!(s.to > from) || s.turn > 0) continue;
    let off = Math.max(s.from, from);
    for (const [lo, hi] of on) if (lo <= off && hi > off) off = hi;
    if (off < s.to) return off;
  }
  return Number.POSITIVE_INFINITY;
}

/**
 * The mix time until which a voice out of its passes at `at` stays quiet with its owner, for its
 * clock to bring back, rather than leave: under history, while its owner holds another still to
 * end, or its budget runs.
 */
function keptTo<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, at: number): number {
  const owner = voice.owner;
  if (!mix.holdsQuiet || owner === null || !Number.isFinite(at)) return Number.NEGATIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (const c of owner.holding?.children ?? [])
    if (c !== voice && c.state !== 'done')
      to = Math.max(to, markOf(mix, c, 'end', true) ?? Infinity);
  const budget = owner.fitting?.budget ?? Infinity;
  if (Number.isFinite(budget)) to = Math.max(to, owner.timeAt(budget));
  // An owner let go quiet stays as long as its own owner keeps it.
  return to > at ? to : keptTo(mix, owner, at);
}

/**
 * The mix time until which a voice out of its passes at `at` can come back into them. Under history its
 * owner stays for one its clocks will bring back, however long that takes, as `keeps` has it.
 */
function quietTo<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, at: number): number {
  return mix.holdsQuiet && voice.owner !== null && !voice.skipped
    ? Number.POSITIVE_INFINITY
    : keptTo(mix, voice, at);
}

/**
 * Whether a voice out of its passes at mix time `at` comes back into them by `to`, or for as long as
 * its clock runs back toward its end.
 */
function returns<I, O>(
  { stages }: Course<I, O>,
  at: number,
  to: number,
  soon: number,
  late: number,
): boolean {
  for (const s of stages) {
    if (!(s.to > at) || s.way === 0) continue;
    const a = Math.max(s.from, at);
    if (a > to) return false;
    const e = readStage(s, a);
    if (s.way > 0 ? e >= late : e <= soon) continue;
    const outside = s.way > 0 ? e < soon : e > late;
    if (!outside || (s.way < 0 && Number.isFinite(late))) {
      if (!outside || (readStage(s, s.to) - late) * s.way > 0) return true;
      to = Infinity;
    } else if ((readStage(s, s.to) - soon) * s.way > 0) return reachStage(s, soon) <= to;
  }
  return false;
}

/**
 * The fade out set for a voice and not begun, where the host or its anchor puts it. While a ramp has
 * yet to turn its owner back, an anchored one can have no time, and is put where the turn will.
 */
function outOf<I, O>(
  mix: Mixer<I, O>,
  { voice, above }: Course<I, O>,
): { at: number; end: number } | undefined {
  const { outAt, outOver } = voice;
  const over = fadeMsFor(mix, voice.fade.out ?? 0);
  if (Number.isFinite(outAt))
    return { at: outAt, end: outAt + (Number.isNaN(outOver) ? over : fadeMsFor(mix, outOver)) };
  const anchor = voice.spec.anchor;
  // What was set stands: by the host, by a fade begun, or by leaving.
  if (anchor === undefined || above === null || voice.outSet || voice.out !== null)
    return undefined;
  if (voice.state === 'done') return undefined;
  const { time: t, at } = outTarget(mix, voice, anchor, false);
  if (t === undefined || t === null) return undefined;
  const turned = onceTurned(above, [t, voice.start]);
  const by = at !== undefined && Number.isFinite(at) ? at : turned?.[0];
  if (by === undefined) return undefined;
  const begins = turned?.[1] ?? startOf(voice);
  // As `place` sets it: no earlier than the start, and an `end` is where the fade is over.
  const start = Number.isFinite(begins) ? begins : by;
  const out = Math.max(start, anchor.out === undefined ? by - over : by);
  return { at: out, end: anchor.out === undefined ? Math.max(by, start) : out + over };
}

/**
 * The mix time at which a voice is gone for another reason than its passes running out: a fade
 * set or under way, its arc's blend, or its leaving, or the same of any owner. With `other`, asked as
 * if it looped otherwise, one that left as its passes ran out, or its children's did, has not; one
 * whose passes ran out during another fade still leaves by that.
 */
function cutAt<I, O>(
  mix: Mixer<I, O>,
  course: Course<I, O>,
  started: readonly Span[] | null,
  opens: number,
  other: boolean,
): number {
  const { voice } = course;
  let cut = Number.POSITIVE_INFINITY;
  const by = (t: number | undefined): void => {
    if (t !== undefined && t < cut) cut = t;
  };
  /** A fade from `at` to `end`: one begun before its voice does shows only while its owner's clock is past its start. */
  const fades = (v: Voice<I, O>, at: number, end: number): void => {
    if (v !== voice || started === null || at >= opens) by(end);
    else by(Math.min(end, started.find(([lo, hi]) => lo <= opens && hi > opens)?.[1] ?? opens));
  };
  for (let c: Course<I, O> | null = course; c !== null; c = c.above) {
    const v = c.voice;
    if (v.parked && phaseOf(v) === 'over') return Number.NEGATIVE_INFINITY;
    if (v.arc !== null && v !== voice) by(markOf(mix, v, 'end', true));
    if (v.part >= 0) by(partEnd(mix, v));
    const out = v.out;
    const ran = other && spentOnly(v);
    const faded = out !== null && !ran && !ranOut(v);
    // It showed until the frame that decided it, though a seek can put its leaving further back.
    // An owner the host fades leaves early with its last child, and that child might play on.
    const early = other && v.passed && faded && !out.rest;
    if (v.state === 'done' && !ran && !early)
      by(Number.isFinite(v.decidedAt) ? v.decidedAt : v.doneAt);
    if (faded) {
      // One kept past its passes is brought back by its clock, and one out of them has left already.
      if (!out.stays) fades(v, out.at, out.at + (out.rest ? (out.deadline ?? Infinity) : out.over));
    } else if (out === null || ran) {
      const set = outOf(mix, c);
      if (set !== undefined) fades(v, set.at, set.end);
    }
  }
  // A fit jumps a voice to its end where its clock is anchored, or before it plays at all.
  if (jumped(voice) && voice.owner !== null)
    by(
      voice.anchorNow === voice.start
        ? Number.NEGATIVE_INFINITY
        : mixTime(voice.owner, voice.anchorNow, true),
    );
  return cut;
}
