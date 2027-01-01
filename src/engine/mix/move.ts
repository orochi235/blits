import { warnOnce } from '../../warn.js';
import { delist, detour } from '../fold/roles/roster.js';
import { noted, noteFrameReduction, sweepMovedControls } from '../history/history.js';
import { pruneHostTouches } from '../history/host-touches.js';
import { expireLeavings } from '../history/leave-expiry.js';
import { byId } from '../history/sorted.js';
import { retireArc, settleArcs } from '../marks/arcs.js';
import { outrunsFade } from '../marks/marks.js';
import { scoredLeft, scoredRemove } from '../marks/scored.js';
import { elapsedWith, rampTurn } from '../time/clock.js';
import { sampleOf } from '../time/grid.js';
import { nextBackward, nextForward } from '../time/map.js';
import { localAt } from '../time/origin.js';
import {
  descendants,
  type Holding,
  heading,
  keeps,
  leftUnstarted,
  ownerReading,
  starts,
} from '../time/owner.js';
import { place, placeFrame, placeTogether, startAt, startOf } from '../time/place.js';
import { unfit } from '../time/span-clock.js';
import { lapse, lapseAt, lapses } from '../time/spans.js';
import { forgetStart, holdStart, startedAt } from '../time/started.js';
import { restate, shifts, standing, stintCount, stintsAt, turned } from '../time/stints.js';
import { stampAnnounced } from '../time/transport/announce.js';
import {
  noteWake,
  wakeAt,
  wakeMotions,
  wakeProjectedMotions,
  wakeVoice,
} from '../time/transport/doze.js';
import type { Transport } from '../time/transport/transport.js';
import { popDue, risenAt, schedule } from '../voice/due.js';
import { beginFade, coasted, part, release, retire, rouse, stay } from '../voice/fade.js';
import { expireGone } from '../voice/gone/gone.js';
import { releaseLeft } from '../voice/gone/release.js';
import { pageVoice } from '../voice/gone/revive.js';
import { changed } from '../voice/records/chain.js';
import { begin, openWaiting, reorigin, trimMeetings, unearly } from '../voice/records/held.js';
import { sweepIdle } from '../voice/records/idle.js';
import { unplay } from '../voice/stagger/strays.js';
import type { Voice } from '../voice/voice.js';
import { forgetEarly } from './debug/early-reads.js';
import type { Mixer } from './mixer.js';
import { prunePlaces } from './plot.js';
import { unjoin } from './signals/blend.js';
import { reading } from './signals/reading.js';

/** Numbers every mix's frames apart, so a blend's read is never taken for another mix's or frame's. */
let frames = 0;

/** The next frame among every mix's. */
export function nextFrame(): number {
  return ++frames;
}

/** The highest frame number already assigned to a mix. */
export function latestFrame(): number {
  return frames;
}

/** Whether a sync that leaves the mix clock where it was still has something to land. */
export function waits<I, O>(mix: Mixer<I, O>): boolean {
  return mix.stirred || mix.owesFit || mix.anchored > 0 || (mix.pins !== null && mix.pins.size > 0);
}

/** Moves one restored mix using the reduction preference read before the rewind began. */
export function moveRestored<I, O>(mix: Mixer<I, O>, clock: number, reduced: boolean): void {
  mix.moving = true;
  mix.readDepth++;
  const mixes = [mix];
  let failed = false;
  try {
    mix.reducedNow = reduced;
    visitTogether(mixes, clock, false);
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    endMoves(mixes, failed);
  }
}

/** Prepare every mix and resolve shared placements before any of their voices are visited. */
export function moveTogether<I, O>(
  mixes: readonly Mixer<I, O>[],
  clock: number,
  frame?: Transport,
): void {
  for (const mix of mixes) {
    mix.moving = true;
    mix.readDepth++;
  }
  let failed = false;
  try {
    // A throwing reduce callback leaves every mix at its previous time.
    for (const mix of mixes) mix.reducedNow = mix.askReduced();
    frame?.tick(clock);
    visitTogether(mixes, clock, true);
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    endMoves(mixes, failed);
  }
}

function endMoves<I, O>(mixes: readonly Mixer<I, O>[], failed: boolean): void {
  let failure: { error: unknown } | undefined;
  for (const mix of mixes) {
    mix.moving = false;
    try {
      sweepMovedControls(mix);
    } catch (error) {
      failure ??= { error };
    }
    try {
      mix.endRead();
    } catch (error) {
      failure ??= { error };
    }
  }
  if (!failed && failure !== undefined) throw failure.error;
}

function visitTogether<I, O>(
  mixes: readonly Mixer<I, O>[],
  clock: number,
  recordReduction: boolean,
): void {
  let anchored = 0;
  let changedMarks = false;
  const sharedScore = mixes.length > 1 && (mixes[0]?.transport.holders.size ?? 0) > 0;
  let visited = 0;
  try {
    for (const mix of mixes) {
      prepareMove(mix, clock);
      if (mix.anchored > 0) anchored += mix.cued.length;
      if (recordReduction) noteFrameReduction(mix, mix.sampled);
    }
    placeFrame(mixes);
    for (const mix of mixes) {
      const before = mix.markIx.moves;
      visitMove(mix, mix.sampled);
      const retired = mix.retired.length > 0;
      finishMove(mix, mix.sampled);
      visited++;
      if (anchored > 0 && (retired || (sharedScore && mix.markIx.moves !== before)))
        changedMarks = true;
    }
    if (changedMarks) {
      visited = 0;
      visitPlaced(mixes, anchored);
    }
  } catch (error) {
    for (let i = visited; i < mixes.length; i++) (mixes[i] as Mixer<I, O>).moveOwed = true;
    throw error;
  }
}

/** Lands newly due placements against the frame's updated score. */
function visitPlaced<I, O>(mixes: readonly Mixer<I, O>[], bound: number): void {
  for (let round = 0; round <= bound; round++) {
    // Publish retired voices through history or the departed index before resolving their marks.
    for (const mix of mixes) pruneRetired(mix);
    const changed = new Map<Mixer<I, O>, Set<Voice<I, O>>>();
    placeTogether(mixes, (mix, voice) => {
      let voices = changed.get(mix);
      if (voices === undefined) {
        voices = new Set();
        changed.set(mix, voices);
      }
      voices.add(voice);
    });
    let moved = false;
    for (const mix of mixes) {
      const voices = changed.get(mix);
      if (voices === undefined) continue;
      const now = mix.sampled;
      const due: Voice<I, O>[] = [];
      for (const voice of voices) {
        if (
          (voice.state === 'pending' && starts(voice, localAt(voice, now), now)) ||
          ((voice.state === 'pending' || voice.state === 'live' || voice.state === 'frozen') &&
            voice.outAt <= now)
        )
          due.push(voice);
      }
      if (due.length === 0) continue;
      const before = mix.markIx.moves;
      visitMove(mix, now, byId(due));
      moved ||= mix.markIx.moves !== before;
    }
    if (!moved) break;
  }
}

function prepareMove<I, O>(mix: Mixer<I, O>, clock: number): void {
  // The time the mix samples at, which a grid rounds; the clock itself is set exact.
  const now = sampleOf(mix, clock);
  // Its own, not whether the clock reads NaN: a mix moved before it has already set the shared clock.
  if (mix.unmoved) {
    mix.unmoved = false;
    early(mix, now);
    forgetEarly(mix);
    stampAnnounced(mix.transport);
  }
  mix.now = clock;
  mix.looked = false;
  if (mix.unshared) {
    mix.unshared = false;
    detour(mix);
  }
  mix.frame = nextFrame();
  if (mix.waking) wake(mix, now);
}

function visitMove<I, O>(mix: Mixer<I, O>, now: number, placed?: Voice<I, O>[]): void {
  // A live mix visits only the voices due by now; a projection, which copies few, visits all.
  const rewound = placed === undefined && !mix.projecting && now < mix.movedTo;
  if (rewound) mix.due.clear();
  const queued = placed === undefined && !mix.projecting && !mix.walkAll && !rewound;
  const visit = placed ?? (queued ? popDue(mix, now) : mix.cued);
  let held: Voice<I, O>[] | null = null;
  try {
    for (const voice of visit) {
      if (voice.state === 'done') continue;
      if (visitOne(mix, voice, now, voice.owner !== null && voice.owner.fitting !== null)) {
        held ??= [];
        held.push(voice);
      }
    }
    const back =
      mix.leapt === null && held === null ? null : turnedBack(mix, held, now, mix.leapt !== null);
    if (back === null) settle(mix, held, now);
    else ahead(mix, back, held, now);
    mix.leapt = null;
  } catch (error) {
    // A span's fit can throw while its children wait their turn, so those are filed again too.
    if (queued || rewound)
      for (const voice of visit) if (voice.state !== 'done') schedule(mix, voice);
    throw error;
  } finally {
    if (queued) mix.due.finishEvery();
  }
}

function finishMove<I, O>(mix: Mixer<I, O>, now: number): void {
  mix.movedTo = now;
  mix.moveOwed = false;
  if (mix.sharers.length > 0 && !mix.projecting) mix.share?.outgrow(mix);
  mix.stirred = false;
  if (mix.asleep) mix.roused();
  mix.asleep = false;
  mix.inputs = reading.inputs;
  pruneRetired(mix);
  const effects = mix.transport.seekEffects;
  if (effects === null) forget(mix);
  else
    effects.defer(() => {
      mix.readDepth++;
      try {
        forget(mix);
      } finally {
        mix.endRead();
      }
    });
  sweepFiled(mix);
}

function pruneRetired<I, O>(mix: Mixer<I, O>): void {
  if (mix.retired.length === 0) return;
  prune(mix);
  mix.due.pruneRetired();
}

/** Continues incremental removal of dead subject groups and of voices let go of, even when the pose holds. */
export function sweepFiled<I, O>(mix: Mixer<I, O>): void {
  mix.named.sweep();
  mix.goneIx.named.sweep();
  sweepIdle(mix);
}

/** Takes the span children waiting their turn, then lets go of spans and arcs that are over. */
function settle<I, O>(mix: Mixer<I, O>, held: Voice<I, O>[] | null, now: number): void {
  if (held !== null) inTurn(mix, held, now);
  if (mix.owners !== null) {
    lapse(mix, now);
    settleArcs(mix, now);
  }
}

/**
 * The owners sought forward since the last frame, or above the span children waiting their turn,
 * whose clocks do not run forward at `now`, with those above them that do not either; null where
 * there are none.
 */
function turnedBack<I, O>(
  mix: Mixer<I, O>,
  held: Voice<I, O>[] | null,
  now: number,
  leapt: boolean,
): Voice<I, O>[] | null {
  let back: Voice<I, O>[] | null = null;
  if (mix.leapt !== null) for (const o of mix.leapt) back = up(o, now, back);
  // With no seek, a clock running back took none of them ahead: they play back from where it opened.
  if (held !== null)
    for (const v of held)
      if (leapt || heading(v.owner as Voice<I, O>, now, true) >= 0) back = up(v.owner, now, back);
  return back;
}

/** Adds to `back` the owners from `from` up that `turnedBack` takes. */
function up<I, O>(
  from: Voice<I, O> | null,
  now: number,
  back: Voice<I, O>[] | null,
): Voice<I, O>[] | null {
  for (let o = from; o !== null; o = o.owner) {
    if (o.state === 'done' || back?.includes(o)) continue;
    if (o.rateAt(o.owner === null ? now : ownerReading(o.owner, now)) > 0) continue;
    back ??= [];
    back.push(o);
  }
  return back;
}

/**
 * Settles a frame in which a seek took owners whose clocks do not run forward ahead: the span
 * children and spans it passed start and end in order, as played straight through, with those
 * clocks run forward to where they read now, then back on their own.
 */
function ahead<I, O>(
  mix: Mixer<I, O>,
  back: Voice<I, O>[],
  held: Voice<I, O>[] | null,
  now: number,
): void {
  // Read before any of their clocks move, as one's start is worked out from those above it.
  const began = back.map((o) => startedAt(o, now));
  back.forEach((o, i) => {
    holdStart(o, began[i]);
  });
  const kept = back.map((o) => {
    const { anchorNow, anchorElapsed, rate, ramp, start } = o;
    const at = o.owner === null ? now : ownerReading(o.owner, now);
    o.anchorElapsed = elapsedWith(o, at);
    o.anchorNow = at;
    o.rate = 1;
    o.ramp = null;
    // Started where the clock run forward reads 0, so a time on it before now maps back to it.
    o.start = at - o.anchorElapsed;
    return {
      clock: { anchorNow, anchorElapsed, rate, ramp },
      start,
      stints: stintCount(o.stints),
      stint: o.stint,
      logged: o.log?.at(-1),
    };
  });
  try {
    // Anchors are placed on those clocks too, and a plain child placed behind them starts there:
    // on a clock standing still, an owner's time maps to the seek's moment and back to where it
    // was sought, so a later frame would place it again past it.
    if (mix.anchored > 0) place(mix);
    const waiting = new Set(held ?? []);
    for (const o of back)
      descendants(o, (v) => {
        if (v.owner?.fitting !== null && v.owner !== null) {
          if (!waiting.has(v) && eventDue(mix, eventAfterFit(mix, v, now), now)) waiting.add(v);
        } else if (v.state === 'pending' && v.spec.anchor !== undefined) visitOne(mix, v, now);
      });
    settle(mix, waiting.size === 0 ? null : [...waiting], now);
  } finally {
    back.forEach((o, i) => {
      const { clock, start, stints, stint, logged } = kept[i] as (typeof kept)[number];
      o.start = start;
      holdStart(o, undefined);
      // A seek moves a clock, never turns it: a fit made on the clock run forward is let go, as a
      // span's refit leaves a child its handle turned back alone.
      Object.assign(o, clock);
      if (o.stints !== null) o.stints = stintsAt(o.stints, stints);
      o.stint = stint;
      const log = o.log;
      if (log !== null)
        for (let k = log.length - 1; k >= 0; k--) {
          const c = log[k];
          if (c === undefined || c === logged) break;
          c.start = start;
          c.given = stints;
          c.stint = stint;
          Object.assign(c, clock);
          restate(o, c);
        }
    });
  }
  // What was worked out in mix time from the clocks run forward is worked out again on their own.
  mix.frame = nextFrame();
  if (mix.anchored > 0) place(mix);
  for (const o of back) {
    if (o.state !== 'done') schedule(mix, o);
    descendants(o, (v) => {
      if (v.state === 'done') return;
      // Begun on the clock run forward, it was dated there, not at the seek that opened it.
      if (v.begunSeq === mix.transport.seq) forgetStart(v);
      reorigin(mix, v, now);
      schedule(mix, v);
    });
  }
  mix.lanes?.refill();
}

/**
 * Starts, ends and fades one voice as of `now`; with `wait`, a span's child, it does none of that
 * and answers true where the child `meets` now, to wait its turn.
 */
function visitOne<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  now: number,
  wait = false,
  fadeThrough = now,
): boolean {
  if (Number.isNaN(voice.opened)) {
    voice.opened = now;
    if (voice.freezesBefore) openWaiting(mix, voice);
  }
  if (shifts(voice)) unfit(mix, voice, now);
  const owner = voice.owner;
  const aboveBends = owner?.bendsClock === true;
  const turns = voice.turns;
  if (voice.holding !== null) {
    // The owner is visited before its children. A child reads this flag even after the owner's
    // turn has been entered into its clock, so there is no search up the chain to qualify it.
    const ramp = voice.ramp;
    voice.bendsClock =
      aboveBends ||
      turns ||
      (ramp !== null &&
        ramp.to === 0 &&
        ramp.from !== 0 &&
        (owner === null ? mix.movedTo : ownerReading(owner, mix.movedTo)) <
          voice.anchorNow + ramp.over);
  }
  const t = localAt(voice, now);
  const willStart = voice.state === 'pending' && starts(voice, t, now);
  if (wait && mix.leapt === null && spanEvent(mix, voice, t, now) <= now) return true;
  if (
    voice.state === 'pending' &&
    voice.outAt <= now &&
    (!willStart || voice.outAt < startOf(voice))
  )
    beginFade(
      mix,
      voice,
      { over: Number.isNaN(voice.outOver) ? undefined : voice.outOver, authored: voice.outSet },
      voice.outAt,
    );
  else {
    if (wait && mix.leapt !== null && spanSeekEvent(voice, t, now, true) < Infinity) return true;
    if (willStart) begin(mix, voice, now);
    // Under history a child leaves only with its owner: here, one held by nothing that keeps it.
    else if (
      !mix.holdsQuiet ||
      (voice.owner?.owner === null && !keeps(voice.owner as Voice<I, O>, now))
    ) {
      const left = leftUnstarted(voice, t, now);
      if (!Number.isNaN(left)) retire(mix, voice, left);
    }
  }
  let exit = Infinity;
  if (
    voice.state !== 'pending' &&
    voice.state !== 'done' &&
    voice.holding === null &&
    (turns || aboveBends)
  ) {
    // A turning clock can have been outside its passes earlier in the frame, through any owner.
    const from = willStart ? Math.max(mix.movedTo, startedAt(voice, now)) : mix.movedTo;
    if (from < now) {
      const end = voice.edge(false);
      const startEdge = voice.edge(true);
      const forward = Number.isFinite(end) ? nextForward(voice, end, from, now) : Infinity;
      const backward = Number.isFinite(startEdge)
        ? nextBackward(voice, startEdge, from, now)
        : Infinity;
      exit = Math.min(forward, backward);
      if (exit < voice.outAt && voice.out === null) {
        voice.play(true, now, mix.transport.seq, mix.transport.seekEffects);
        const forwardFade = voice.freezesAfter ? Infinity : forward;
        const backwardFade = voice.freezesBefore ? Infinity : backward;
        const fade = Math.min(forwardFade, backwardFade);
        if (fade < voice.outAt) {
          const back = backwardFade < forwardFade;
          beginFade(
            mix,
            voice,
            {
              back,
              ran: true,
              opening: !back && owner !== null && heading(owner, fade, true) < 0,
              stays: owner !== null && mix.holdsQuiet,
            },
            fade,
          );
        }
      }
    }
  }
  // After it starts, so a fade due by now on a voice that started since the last frame begins.
  // Not one set for after its passes run out, where a move across both would begin it first.
  if (
    (voice.state === 'live' || voice.state === 'frozen') &&
    voice.outAt <= now &&
    !(voice.state === 'live' && outrunsFade(mix, voice))
  )
    beginFade(
      mix,
      voice,
      {
        over: Number.isNaN(voice.outOver) ? undefined : voice.outOver,
        authored: voice.outSet,
        deferEnd: true,
      },
      Math.max(startedAt(voice, now), voice.outAt),
    );
  if (voice.state !== 'pending' && voice.state !== 'done') {
    if (voice.turns) turn(mix, voice, now);
    if (voice.state === 'live' && voice.out !== null && !voice.quietAt(now)) rouse(mix, voice, now);
    // Its passes run out at its end running forward, and at its start running back. A clock
    // standing still at or before its start is where it was: waiting, or frozen there.
    const owned = voice.owner === null ? 1 : heading(voice.owner, now, true);
    const heads = Math.sign(voice.rateAt(t)) * owned;
    const at = t === Number.NEGATIVE_INFINITY ? t : elapsedWith(voice, t);
    const back = heads < 0 || (heads === 0 && voice.directionAt(now) < 0);
    // One with no first pass has no start to run back to, but goes where its owner's owner runs back
    // past that owner's start, and reads no time from then on.
    const atStart = voice.beginless
      ? at === Number.NEGATIVE_INFINITY && heading(voice.owner?.owner ?? null, now, true) < 0
      : voice.spent(at, true);
    // An owner run back to its start stays for what it holds, and leaves with its last child.
    const holds = voice.holding !== null && keeps(voice, now);
    // One its fit skipped has no pass to play back: it was put at its end where it starts.
    const over = back
      ? (atStart || (voice.skipped && !voice.rateWritten && voice.holding === null)) && !holds
      : voice.spent(at, false);
    if (over || exit <= now) {
      const out = voice.out;
      const fadeEnd =
        out === null ? Infinity : out.at + (out.rest ? (out.deadline ?? Infinity) : out.over);
      if (
        fadeEnd >= now ||
        fadeEnd >= (exit <= now ? exit : Math.max(startOf(voice), Math.min(now, voice.endsAt(now))))
      )
        voice.play(true, now, mix.transport.seq, mix.transport.seekEffects);
    }
    if (over) {
      // The fade starts when its passes ran out, not at the frame that noticed, so it plays
      // the same at any frame rate and a read at another time can find it.
      if ((voice.state === 'live' || voice.state === 'frozen') && voice.out === null) {
        if (back ? voice.freezesBefore : voice.freezesAfter) voice.state = 'frozen';
        else
          beginFade(
            mix,
            voice,
            {
              back,
              ran: true,
              opening: !back && owned < 0,
              stays: voice.owner !== null && mix.holdsQuiet,
            },
            Math.max(startOf(voice), Math.min(now, voice.endsAt(now))),
          );
      }
    } else if (voice.state === 'frozen' && !(atStart && heads === 0)) voice.state = 'live';
  }
  // A projection reads a finished ramp as weight 0, and leaves the live voice's subjects be.
  if (voice.parts !== null && !mix.projecting)
    for (const [subject, r] of voice.parts)
      if (now >= r.at + r.over) part(mix, voice, subject, r.at + r.over);
  if (voice.back !== null && now >= risenAt(voice) && !mix.projecting) {
    voice.back = null;
    mix.lanes?.refill();
  }
  if (voice.state === 'fading' && voice.out) {
    const { at, over, rest, deadline, restEmptied } = voice.out;
    if (rest) {
      const out = deadline !== undefined && fadeThrough >= at + deadline;
      const settled = (voice.seen > 0 || restEmptied) && voice.restedCount >= voice.seen;
      if (out) retire(mix, voice, at + (deadline as number));
      else if (settled) retire(mix, voice);
    } else if (fadeThrough >= at + over) {
      if (voice.out.stays) {
        stay(mix, voice, at + over);
        // A seek during the fade put its clock back in its passes: it comes back from the fade's end.
        if (!voice.quietAt(now)) rouse(mix, voice, now);
      } else if (voice.arc !== null) retireArc(mix, voice, at + over);
      else retire(mix, voice, at + over);
    }
  }
  // An owner run back past a fading child's start has it wait, which keeps it off lanes (`unfit`).
  if (voice.state === 'fading' && voice.owner !== null && !mix.projecting) {
    const waits = voice.unstarted(now);
    if (waits ? voice.laned : voice.offLane === 'wait') mix.lanes?.invalidate();
  }
  if (voice.fitting !== null) coasted(mix, voice, now);
  // Due then: the records listed while their origin was ahead, those that have one, have passed it.
  if (voice.early !== null && !(now < voice.early.until)) unearly(voice, now);
  if (!mix.projecting) schedule(mix, voice);
  return false;
}

/** The next ordered event of a span child, or Infinity if none is due in this frame. */
function spanEvent<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, t: number, now: number): number {
  const out = voice.out;
  if (voice.state === 'pending')
    return Math.min(voice.outAt, starts(voice, t, now) ? startOf(voice) : Infinity);
  if (voice.state === 'fading' && out !== null) {
    if (!out.rest) return out.at + out.over;
    const deadline = out.at + (out.deadline ?? Infinity);
    if (deadline <= now) return deadline;
    return (voice.seen > 0 || out.restEmptied) && voice.restedCount >= voice.seen ? now : Infinity;
  }
  if (voice.state !== 'live' && voice.state !== 'frozen') return Infinity;
  if (voice.fitting !== null) return lapses(voice, now) ? lapseAt(voice, now) : Infinity;
  const owner = voice.owner as Voice<I, O>;
  const owned = heading(owner, now, true);
  const heads = Math.sign(voice.rateAt(t)) * owned;
  const back = heads < 0 || (heads === 0 && voice.directionAt(now) < 0);
  const at = t === -Infinity ? t : elapsedWith(voice, t);
  if (out !== null) {
    if (!out.stays) return Infinity;
    const edge = out.back ? voice.soonest : voice.span + voice.latest;
    if (out.back ? heads <= 0 || at < edge : heads >= 0 || at > edge) return Infinity;
    return Math.min(now, Math.max(out.at + out.over, voice.reaches(edge)));
  }
  let when = voice.outAt;
  if (
    (back ? !voice.freezesBefore && !voice.beginless : !voice.freezesAfter) &&
    voice.spent(at, back) &&
    (heads !== 0 || at !== voice.edge(back)) &&
    !(back && voice.holding !== null && keeps(voice, now))
  )
    when = Math.min(when, Math.max(startOf(voice), Math.min(now, voice.endsAt(now))));
  if (voice.holding === null && (voice.turns || owner.bendsClock) && mix.movedTo < now) {
    const end = voice.edge(false);
    const start = voice.edge(true);
    if (!voice.freezesAfter && Number.isFinite(end))
      when = Math.min(when, nextForward(voice, end, mix.movedTo, now));
    if (!voice.freezesBefore && Number.isFinite(start))
      when = Math.min(when, nextBackward(voice, start, mix.movedTo, now));
  }
  return when;
}

/** The opening and exhaustion events that a forward seek settles on its temporary clocks. */
function spanSeekEvent<I, O>(voice: Voice<I, O>, t: number, now: number, leapt = false): number {
  if (voice.state === 'pending') return starts(voice, t, now) ? startOf(voice) : Infinity;
  if (voice.state !== 'live') return Infinity;
  const out = voice.out;
  if (voice.fitting !== null) return lapses(voice, now) ? lapseAt(voice, now) : Infinity;
  if (!Number.isFinite(voice.span) || (out !== null && !(out.stays && out.back))) return Infinity;
  const at = t === -Infinity ? t : elapsedWith(voice, t);
  const edge = out === null ? voice.span + voice.latest : voice.soonest;
  if (!(at >= edge)) return Infinity;
  const way = heading(voice, now);
  if (!(way > 0 || ((leapt || way === 0) && at > edge))) return Infinity;
  return out === null ? voice.endsAt(now) : voice.reaches(edge);
}

function eventAfterFit<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): number {
  if (shifts(voice)) unfit(mix, voice, now);
  return mix.leapt === null
    ? spanEvent(mix, voice, localAt(voice, now), now)
    : spanSeekEvent(voice, ownerReading(voice.owner as Voice<I, O>, now), now);
}

function eventDue<I, O>(mix: Mixer<I, O>, at: number, now: number): boolean {
  return mix.leapt === null ? at <= now : at < Infinity;
}

/** A refit from an end can change any event after it, so choose again after each visit. */
function inTurn<I, O>(mix: Mixer<I, O>, waiting: Voice<I, O>[], now: number): void {
  const lone = waiting.length === 1 ? waiting[0] : undefined;
  if (
    lone !== undefined &&
    lone.state === 'pending' &&
    lone.holding === null &&
    (mix.leapt !== null || lone.outAt > now)
  ) {
    begin(mix, lone, now);
    if (!eventDue(mix, eventAfterFit(mix, lone, now), now)) {
      visitOne(mix, lone, now);
      return;
    }
  }
  // An event at a mathematical edge can round to the interior. Visit it at the frame's
  // time in the final pass if visiting its date did not change its state or fade.
  let blocked: Voice<I, O>[] | undefined;
  const ended: Voice<I, O>[] = [];
  for (;;) {
    let next: Voice<I, O> | undefined;
    let when = Infinity;
    for (const v of waiting) {
      if (v.state === 'done' || blocked?.includes(v) || (mix.leapt !== null && ended.includes(v)))
        continue;
      const at = eventAfterFit(mix, v, now);
      if (!eventDue(mix, at, now)) continue;
      if (next === undefined || at < when || (at === when && rank(v) < rank(next))) {
        next = v;
        when = at;
      }
    }
    if (next === undefined) break;
    const state = next.state;
    const out = next.out;
    const returning = state === 'live' && out?.stays;
    if (state === 'pending' && (mix.leapt !== null || startOf(next) <= when)) {
      begin(mix, next, now);
      if (next.holding !== null) join(mix, next, now, waiting);
    } else if (returning) rouse(mix, next, now);
    else if (next.fitting !== null && lapses(next, now) && lapseAt(next, now) === when)
      release(mix, next, when);
    else visitOne(mix, next, now, false, mix.leapt === null ? when : now);
    if (
      (next.state === state && next.out === out) ||
      (mix.leapt !== null && !returning && next.state === 'live' && next.out?.stays)
    ) {
      blocked ??= [];
      blocked.push(next);
    }
    if (state !== 'pending' && !returning) {
      ended.push(next);
      for (let o = next.owner; o?.fitting; o = o.owner) join(mix, o, now, waiting);
    }
  }
  for (const v of byId(waiting))
    if (!ended.includes(v) && v.state !== 'done') visitOne(mix, v, now);
}

/** Adds newly eligible siblings and descendants after their span starts or refits. */
function join<I, O>(mix: Mixer<I, O>, o: Voice<I, O>, now: number, waiting: Voice<I, O>[]): void {
  const children = (o.holding as Holding<Voice<I, O>>).children;
  for (const child of children)
    if (
      child.state !== 'done' &&
      !waiting.includes(child) &&
      eventDue(mix, eventAfterFit(mix, child, now), now)
    )
      waiting.push(child);
}

/** Ends come before starts and returns at the same time, then cue order. */
function rank<I, O>(v: Voice<I, O>): number {
  return (v.state === 'pending' || (v.state === 'live' && v.out !== null) ? 2 ** 40 : 0) + v.id;
}

/** Starts each voice cued while the mix slept at `now`, the first sync after its cue. */
function wake<I, O>(mix: Mixer<I, O>, now: number): void {
  mix.waking = false;
  for (const voice of mix.cued) {
    if (voice.dozed) wakeVoice(mix, voice, now);
    if (!voice.waking) continue;
    const sleep = voice.sleep;
    const recorded = sleep === undefined ? Number.NaN : wakeAt(mix, sleep);
    if (recorded > now) {
      mix.waking = true;
      continue;
    }
    voice.waking = false;
    const fading = voice.state === 'fading' && voice.start === Number.POSITIVE_INFINITY;
    if (voice.state !== 'pending' && !fading) continue;
    const at = Number.isNaN(recorded) ? now : recorded;
    if (sleep !== undefined && Number.isNaN(recorded) && !mix.projecting) noteWake(mix, sleep, at);
    startAt(mix, voice, at);
    if (fading) {
      begin(mix, voice, now);
      voice.state = 'fading';
    }
    // Where a seek back before the cue puts it, so the tape's cue again starts it here.
    const first = voice.first;
    if (first !== null) {
      first.start = at;
      first.anchorNow = at;
    }
    if (!mix.projecting) schedule(mix, voice);
  }
  if (mix.projecting) wakeProjectedMotions(mix, now);
  else wakeMotions(mix);
}

/**
 * A ramp through 0 has turned a voice's clock around by `now`: the clock is anchored again where
 * it turned, so it runs one way from there and the time it reads any position is one time.
 */
function turn<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): void {
  const r = voice.ramp as NonNullable<Voice<I, O>['ramp']>;
  const at = rampTurn(voice, r);
  if (localAt(voice, now) < at) return;
  const was = standing(voice);
  if (voice.owner !== null) voice.clockSince = at;
  voice.anchorElapsed = elapsedWith(voice, at);
  voice.ramp = {
    from: 0,
    to: r.to,
    over: voice.anchorNow + r.over - at,
  };
  if (voice.owner !== null) voice.ramp.opening = was;
  voice.anchorNow = at;
  voice.lastWay = Math.sign(r.to);
  turned(voice, was, at, now);
  // Before the turn, its clock could not say when it would reach a time still ahead after it.
  reorigin(mix, voice, now);
  if (voice.holding !== null) descendants(voice, (v) => reorigin(mix, v, now));
  mix.markIx.clockMoved(mix, voice);
  noted(mix, voice);
}

/**
 * Past this many voices retiring in one frame, and more than one in `SPARSE` of the list, one pass
 * over the list beats a search for each.
 */
const SEARCHED = 8;
const SPARSE = 32;
/** The most retired voices `prune` splices out one at a time, rather than closing up in one pass. */
const SPLICED = 4;

/**
 * Takes the voices retired since the last prune out of the list, in list order. A few, or a small
 * share of a long list, are found by their id, which the list is in order of, so the voices still
 * in it are not read.
 */
function prune<I, O>(mix: Mixer<I, O>): void {
  const retired = mix.retired;
  mix.retired = [];
  if (mix.bookers !== null) for (const voice of retired) mix.unbooked.push(voice);
  const voices = mix.cued;
  let at: number[] | null = null;
  // A projection's list holds copies of voices gone before it, which only a pass takes out.
  if ((retired.length <= SEARCHED || retired.length * SPARSE <= voices.length) && !mix.projecting) {
    byId(retired);
    at = [];
    for (let k = 0; k < retired.length; k++) {
      const voice = retired[k] as Voice<I, O>;
      const i = voice === retired[k - 1] ? -1 : indexOf(voices, voice);
      if (i < 0) {
        at = null;
        break;
      }
      at.push(i);
    }
  }
  let pruned = false;
  if (at !== null) {
    for (const voice of retired) pruned = leave(mix, voice) || pruned;
    // A splice moves the tail natively, several times faster than a loop, but once a voice.
    if (at.length <= SPLICED)
      for (let k = at.length - 1; k >= 0; k--) voices.splice(at[k] as number, 1);
    else {
      let kept = at[0] as number;
      let k = 0;
      for (let i = kept; i < voices.length; i++) {
        if (at[k] === i) k++;
        else voices[kept++] = voices[i] as Voice<I, O>;
      }
      voices.length = kept;
    }
  } else {
    let kept = 0;
    for (let i = 0; i < voices.length; i++) {
      const voice = voices[i] as Voice<I, O>;
      if (voice.state !== 'done') voices[kept++] = voice;
      else pruned = leave(mix, voice) || pruned;
    }
    voices.length = kept;
  }
  if (pruned) {
    mix.general = mix.general.filter((v) => v.state !== 'done');
    if (mix.sharers.length > 0) mix.sharers = mix.sharers.filter((v) => v.state !== 'done');
    detour(mix);
  }
}

/** The voice's place in a list in id order, or -1 where it is not there. */
function indexOf<I, O>(voices: readonly Voice<I, O>[], voice: Voice<I, O>): number {
  let lo = 0;
  let hi = voices.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const id = (voices[mid] as Voice<I, O>).id;
    if (id === voice.id) return voices[mid] === voice ? mid : -1;
    if (id < voice.id) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

/** Lets go of a retired voice's place in the mix; whether it was among the voices naming no subject. */
function leave<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): boolean {
  scoredRemove(mix, voice);
  if (mix.opts.history) {
    mix.gone.push(voice);
    scoredLeft(mix, voice);
  } else releaseLeft(mix, voice);
  unplay(mix, voice);
  changed(mix, voice);
  delist(mix, voice);
  if (voice.blend !== null) unjoin(voice);
  return voice.named === null;
}

/** Lets go of the voices that have left and that history no longer reaches. */
export function forget<I, O>(mix: Mixer<I, O>, shortened = false): void {
  const history = mix.opts.history;
  if (history && !mix.projecting) {
    prunePlaces(mix);
    const paused = mix.sampledPause();
    const reach = mix.sampled - history.ms;
    expireLeavings(mix, reach, paused);
    pruneHostTouches(mix, reach);
    for (const voice of mix.cued) trimMeetings(mix, voice);
    for (const voice of mix.gone) trimMeetings(mix, voice);
  }
  forgetGone(mix, shortened);
}

/** Expires the history a held sync has aged out without moving its mix. */
export function forgetHeld<I, O>(mix: Mixer<I, O>): void {
  const history = mix.opts.history;
  if (history === undefined) return;
  prunePlaces(mix, true);
  expireLeavings(mix, mix.sampled - history.ms, mix.sampledPause());
  forgetGone(mix);
}

/** Expires gone voices even on a held frame that had no work to move. */
export function forgetGone<I, O>(mix: Mixer<I, O>, shortened = false): void {
  const history = mix.opts.history;
  if (history === undefined || mix.gone.length === 0) return;
  expireGone(
    mix,
    mix.transport.memoryFrom(),
    mix.transport.pager === null ? undefined : pageVoice,
    shortened,
  );
}

/** Warns when the first sync lands past the end of a voice cued before it with no start of its own. */
function early<I, O>(mix: Mixer<I, O>, now: number): void {
  for (const v of mix.cued) {
    if (v.owner !== null || v.spec.start !== undefined || v.cuedAt !== Number.NEGATIVE_INFINITY)
      continue;
    if (v.start !== 0 || v.endsAt(now) > now) continue;
    warnOnce(
      mix,
      `${mix.name ?? 'a mix'}: ${v.spec.name ?? `voice ${v.id}`} was cued before the first sync, so it started at 0 and sync(${now}) finds it already past its end; cue it after the first sync, or give it a start`,
      'cued early',
    );
    return;
  }
}
