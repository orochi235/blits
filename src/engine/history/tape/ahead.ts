import { isMean } from '../../fold/mean.js';
import { customMarksOf, freezesAtExit, markOf, voiceMarks } from '../../marks/marks.js';
import { advances, landsWaiting, moveEach } from '../../mix/each.js';
import type { Mixer } from '../../mix/mixer.js';
import { latestFrame } from '../../mix/move.js';
import { nextBoundary, sampleOf } from '../../time/grid.js';
import { commitGrids } from '../../time/grid-set.js';
import { placeFrame, repin } from '../../time/place.js';
import { staggerFitAt } from '../../time/span-staggers.js';
import { markAt } from '../../time/transport/pace.js';
import { held, jumpFrom, type Stamp } from '../../time/transport/stamps.js';
import { Transport } from '../../time/transport/transport.js';
import { voiceKeeps } from '../../voice/records/held.js';
import { anchoredEarliest, type Voice } from '../../voice/voice.js';
import { Store } from '../seek/store.js';
import { copyAhead, copyMix } from './copy.js';
import { branchAhead } from './stagger-branches.js';
import {
  hostAhead,
  muteHeldTape,
  nextStamp,
  type ReplayReads,
  replay,
  replayingTape,
} from './tape.js';
import { copyWakeClock } from './wakes.js';

/** A live mix's copies at each known event a read ahead stopped at, and the subjects read there. */
export interface Stages {
  at: Mixer<unknown, unknown>[];
  /** Copies available for cross-mix reads, whose own mix did not sample at this stop. */
  skipped?: WeakSet<Mixer<unknown, unknown>>;
  /** How many of `at` each subject has been read at. */
  met: Store<unknown, number>;
}

/**
 * Moves a read ahead's copies to mix time `t`, making the calls the tape holds on the way as a seek
 * there makes them on the mixes. While a voice could carry state across it, it stops at each known
 * event: a call, and every mark of a voice or announced. At each stop the copies are kept for
 * subjects to be read there and copied on, so `copies` ends holding those at `t`. Answers the
 * transport they stand on, and puts the tape back where it stood.
 */
export function playAhead(
  transport: Transport,
  c: Transport,
  copies: Map<Mixer<unknown, unknown>, Mixer<unknown, unknown>>,
  t: number,
  earlier: Map<Mixer<unknown, unknown>, Stages>,
): Transport {
  if (replayingTape(transport)) {
    playTo(transport, c, copies, t, false);
    return c;
  }
  // Event marks must read starts as the next sync would place them.
  placeFrame(c.members);
  const tape = transport.tape;
  const depth = tape?.undoDepth() ?? 0;
  let stood = latestFrame();
  try {
    for (;;) {
      const from = carriesFrom(transport, c, t);
      const e = nextEvent(transport, c, t, from);
      // At `t` itself, a frame's read between its calls stops too.
      const to = e < t ? e : t;
      // Where a call there came before its frame's read, `to` was a frame of its mix.
      const reads: ReplayReads | undefined =
        tape === undefined ? undefined : { frame: new Set(), late: new Map() };
      const frame = reads?.frame;
      const short = playTo(transport, c, copies, to, true, reads);
      if (to === t && !short) {
        // Read at `t` after calls made there once the frame was read, it is no frame of their mix.
        if (reads !== undefined)
          for (const [mix, copy] of copies)
            if (reads.late.get(mix)?.at === t && !reads.frame.has(mix)) copy.stop = true;
        break;
      }
      // A cue that just started can need the stop it was waiting for to take its base.
      if (
        from === Number.POSITIVE_INFINITY &&
        carriesFrom(transport, c, t) === Number.POSITIVE_INFINITY &&
        !(frame !== undefined && frame.size > 0 && resting(c))
      )
        continue;
      // Placed now, as the next move would place them, while a target that has just left is here.
      placeFrame(c.members);
      const next = restage(c);
      for (const [mix, copy] of copies) {
        // A copy the tape dropped on the way stands where it was dropped; a stage would join it.
        if (copy.dropped) continue;
        const on = copyMix(copy, next);
        const recorded = frame?.has(mix) === true;
        const read = recorded || (copy.frame > stood && !reads?.waiting?.has(mix));
        copyAhead(copy, on, true, !read);
        on.asleep = copy.asleep;
        copy.stop = !recorded;
        let stages = earlier.get(mix);
        if (stages === undefined) {
          stages = { at: [], met: new Store() };
          earlier.set(mix, stages);
        }
        stages.at.push(copy);
        if (!read) {
          stages.skipped ??= new WeakSet();
          stages.skipped.add(copy);
        }
        copies.set(mix, on);
      }
      c = next;
      stood = latestFrame();
    }
  } finally {
    // A call that throws partway has moved the tape already, so this asks the tape, not `playTo`.
    if (tape !== undefined && tape.undoDepth() !== depth) tape.goto(depth);
  }
  return c;
}

/**
 * The mix time from which a read ahead's copies need a read at each known event on the way to `t`:
 * -Infinity where a voice could carry state across any of them, and Infinity where none could, so a
 * read crosses the events in one go, as fast as one with none.
 */
function carriesFrom(transport: Transport, c: Transport, t: number): number {
  let samplers = false;
  for (const m of c.members)
    for (const v of m.cued) {
      if (v.state === 'done') continue;
      if (carries(m, v)) return Number.NEGATIVE_INFINITY;
      samplers ||= mayKeep(v);
    }
  if (!samplers) return Number.POSITIVE_INFINITY;
  const call = nextStamp(transport);
  // A call or a fit still to come can move the marks the reads are chosen by.
  if ((call !== undefined && call.at <= t) || c.members.some((m) => m.owesFit))
    return Number.NEGATIVE_INFINITY;
  return samplersFrom(c, t);
}

/** Whether a voice is known to carry state from one read to the next, or needs placing at an event. */
function carries(m: Mixer<unknown, unknown>, v: Voice<unknown, unknown>): boolean {
  return (
    voiceKeeps(v) ||
    (m.band.on > m.band.off &&
      v.slots.some((slot) => {
        const channel = m.channels[slot];
        return channel !== undefined && channel.rest === undefined && !isMean(channel);
      })) ||
    typeof v.spec.weight === 'function' ||
    (v.state === 'pending' && (v.spec.from === 'current' || anchoredEarliest(v.spec)))
  );
}

/** Whether a voice plays a sampler of the host's, which can call `keep` on any read. */
function mayKeep(v: Voice<unknown, unknown>): boolean {
  const { keys, wave, motion } = v.patch;
  return keys === undefined && wave === undefined && motion === undefined && v.holding === null;
}

/**
 * Where the reads that samplers playing at `t` could depend on begin. What a sampler keeps goes with
 * its voice, so it reaches `t` only through voices that overlap, back from one still playing there.
 */
function samplersFrom(c: Transport, t: number): number {
  const spans: { from: number; to: number }[] = [];
  for (const m of c.members)
    for (const v of m.cued) {
      if (v.state === 'done' || !mayKeep(v)) continue;
      const start = markOf(m, v, 'start');
      const from =
        v.state !== 'pending' || start === undefined || v.part >= 0
          ? Number.NEGATIVE_INFINITY
          : readFrom(c, m, start);
      const end =
        v.out !== null || v.part >= 0 || freezesAtExit(v) ? undefined : markOf(m, v, 'end');
      const to = end === undefined ? Number.POSITIVE_INFINITY : readFrom(c, m, end);
      if (from < t) spans.push({ from, to });
    }
  spans.sort((a, b) => b.to - a.to);
  let need = t;
  let found = false;
  for (const { from, to } of spans) {
    // One that ends as the next starts is not read there.
    if (found ? to <= need : to <= t) break;
    found = true;
    need = Math.min(need, from);
  }
  return found ? need : Number.POSITIVE_INFINITY;
}

/** The first mix time at which a frame of `m` samples `at` or later. */
function readFrom(c: Transport, m: Mixer<unknown, unknown>, at: number): number {
  return Number.isFinite(at) && sampleOf(m, at) < at ? nextBoundary(c.grids, m.grids, at, 1) : at;
}

/** Whether a voice on a read ahead's copies takes a subject out at its first resting frame. */
function resting(c: Transport): boolean {
  for (const m of c.members) for (const v of m.cued) if (v.out?.rest === true) return true;
  return false;
}

/**
 * The earliest known event a read ahead's copies have yet to reach before `t`, mix time: the next
 * call the tape holds, and `from` where a voice could carry state on, a mark of a voice or one
 * announced. Infinity where there is none.
 */
function nextEvent(transport: Transport, c: Transport, t: number, from: number): number {
  // Before the first sync the clock reads NaN, and every known event is still ahead.
  const now = Number.isNaN(c.now) ? Number.NEGATIVE_INFINITY : c.now;
  let e = Number.POSITIVE_INFINITY;
  const call = nextStamp(transport);
  if (call !== undefined) e = call.at;
  for (const m of c.members) e = Math.min(e, staggerFitAt(m, now));
  if (from === Number.POSITIVE_INFINITY) return e < t ? e : Number.POSITIVE_INFINITY;
  // Play never reaches the mix time a jump passes over: an event there, a start pinned to host time
  // before the jump moves it, comes after the jump plays again.
  let reach = e;
  if (call?.jump === true) {
    const jump = jumpFrom(call);
    reach = Math.min(e, c.pace === null ? jump : c.pace.reading(jump));
  }
  const sooner = (at: number | undefined): void => {
    if (at !== undefined && at > now && at >= from && at < e && at <= reach) e = at;
  };
  for (const m of c.members) {
    const sample = (at: number | undefined): void => {
      if (at !== undefined && Number.isFinite(at)) sooner(readFrom(c, m, at));
    };
    for (const v of m.cued) {
      if (v.state === 'done') continue;
      for (const mark of voiceMarks) sample(markOf(m, v, mark));
      for (const mark of customMarksOf(v)) sample(markOf(m, v, mark));
    }
  }
  for (const a of c.announced) if (c.keeps(a)) sooner(markAt(c.pace, a, c.u));
  return e < t ? e : Number.POSITIVE_INFINITY;
}

/**
 * Makes the calls the tape holds up to mix time `to` on a read ahead's copies and moves them
 * there, stopping short where `replay` does. Answers whether it stopped short.
 */
function playTo(
  transport: Transport,
  c: Transport,
  copies: Map<Mixer<unknown, unknown>, Mixer<unknown, unknown>>,
  to: number,
  walk = true,
  reads?: ReplayReads,
): boolean {
  const due = (s: Stamp) => s.at <= to;
  const next = walk ? nextStamp(transport) : undefined;
  if (next !== undefined && due(next)) {
    const stage = {
      transport: () => c,
      mix: <I, O>(of: Mixer<I, O>) =>
        copies.get(of as unknown as Mixer<unknown, unknown>) as Mixer<I, O> | undefined,
    };
    const last = replay(transport, due, c, stage, false, () => resting(c), reads);
    c.lag = 0;
    c.branch = branchAhead(transport, nextStamp(transport), c.branch);
    if (!Number.isNaN(last)) c.u = last;
    // Put pinned starts on the replayed clock before deciding where the next frame lands.
    repinStarts(c);
  }
  const rest = walk ? nextStamp(transport) : undefined;
  const promote =
    walk &&
    rest === undefined &&
    transport.gridsHeld &&
    transport.drive === null &&
    !muteHeldTape.get(transport)?.();
  if (promote && next !== undefined) commitGrids(c);
  const u = hostAhead(c, to);
  if (Number.isFinite(u)) c.u = u;
  else {
    // A clock that never reaches `to` jumps there a held step on, as a seek there does.
    const at = c.u + held(c.u);
    c.pace?.hold(c.u, at, c.seq + 1, to);
    c.u = at;
  }
  // A call played at `to` itself moved the copies there before it, as a sync does.
  if (!(c.now >= to)) {
    const was = c.now;
    const lands = landsWaiting(true, c.pace !== null, false);
    moveEach(c.members, to, (m) => advances(m, was, to, lands));
    c.now = to;
  }
  if (promote && (next === undefined || c.gridsHeld)) commitGrids(c);
  return rest !== undefined && due(rest);
}

function repinStarts(c: Transport): void {
  for (const m of c.members) if (m.pins !== null && m.pins.size > 0) repin(m);
}

/** A transport for a read ahead's copies to go on from where those on `c` stand. */
export function restage(c: Transport): Transport {
  const next = new Transport(undefined, true);
  copyWakeClock(c, next);
  next.offset = c.offset;
  next.heard = c.heard;
  next.stored = c.stored;
  next.u = c.u;
  next.nextId = c.nextId;
  next.seq = c.seq;
  next.pausedReplay = c.pausedReplay;
  next.branch = c.branch;
  next.projectedCall = c.projectedCall;
  next.ticked = c.ticked;
  next.now = c.now;
  // Shared until a call played on a stage sets the grid, which gives that stage its own: see `setGrid`.
  next.grids = c.grids;
  next.past = c.past;
  next.pace = c.pace === null ? null : c.pace.until(Number.POSITIVE_INFINITY);
  next.announced = c.announced.map((a) => ({ ...a }));
  // The retargets and pushes the tape made carry their times, so every stop shares one list.
  next.ahead = c.ahead;
  next.aheadRuns = c.aheadRuns;
  return next;
}
