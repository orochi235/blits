import type { Sought } from '../../../types/mix.js';
import type { Slept } from '../../../values/motion/laws/stretch.js';
import type { Motions } from '../../../values/motion/motions.js';
import { recount } from '../../fold/roles/roster.js';
import { batchesOf, cutBatches } from '../../fold/step-batches.js';
import { type StepClock, stepClockOf } from '../../fold/step-clock.js';
import { isRebuild, rebuildMark, type SendLog } from '../../fold/step-sends.js';
import { settlePassed } from '../../fold/weigh.js';
import { unpull } from '../../lanes/pull/pull.js';
import { readingAt } from '../../marks/marks.js';
import { scoredJoin } from '../../marks/scored.js';
import { advances, landsWaiting, moveEach, passDepartures } from '../../mix/each.js';
import { laneHost } from '../../mix/hosts.js';
import type { Mixer } from '../../mix/mixer.js';
import { moveRestored, nextFrame } from '../../mix/move.js';
import { sift } from '../../mix/sent-frames.js';
import { rejoin } from '../../mix/signals/blend.js';
import { listBall } from '../../mix/signals/bound.js';
import type { Snap, Subject } from '../../subject/subject.js';
import { fixedStepOf } from '../../time/clock.js';
import { earliestSample, sampleOf } from '../../time/grid.js';
import { dropGrids } from '../../time/grid-set.js';
import { pinVoice, place } from '../../time/place.js';
import { trackBounds } from '../../time/span-staggers.js';
import { trackEndFit } from '../../time/spans.js';
import { announcedOnDrive, unfixAhead } from '../../time/transport/announce.js';
import { changedAsleep, type Dozed } from '../../time/transport/doze.js';
import { dropRemade, restoreJoinOrder } from '../../time/transport/joined.js';
import { HELD } from '../../time/transport/stamps.js';
import type { Frame, Transport } from '../../time/transport/transport.js';
import { refile, schedule } from '../../voice/due.js';
import { fadesThen } from '../../voice/fade.js';
import { departureReach } from '../../voice/gone/departed.js';
import { resetGoneIndex } from '../../voice/gone/gone.js';
import { unarchiveRuns } from '../../voice/gone/revive.js';
import { park as parkVoice } from '../../voice/phase.js';
import { heldAt } from '../../voice/records/chain.js';
import {
  freshOf,
  listEarly,
  meet,
  origin,
  originate,
  rememberKey,
} from '../../voice/records/held.js';
import { resweep, unchain } from '../../voice/records/idle.js';
import { isRested } from '../../voice/records/record.js';
import { writesStaggers } from '../../voice/stagger/ledger.js';
import type { Controls, Voice } from '../../voice/voice.js';
import {
  apart,
  bandsAt,
  controlsAt,
  copyHeld,
  copyHeldInto,
  restedBy,
  unread,
} from '../history.js';
import { watchLeavings } from '../leave-expiry.js';
import { byId, sampledIndex } from '../sorted.js';
import { hostAhead, hostAt, madeTo, nextStamp, record, replay } from '../tape/tape.js';
import { cover, coverFrame, cut, seekable } from '../unpage.js';
import { type Cut, clockOf, within } from './cut.js';
import { SeekEffects } from './effects.js';
import { carryLeaps, leapBack } from './leaps.js';
import { Leavings } from './leavings.js';
import { type Moment, Restored } from './restored.js';
import { Store } from './store.js';

/**
 * A spell still open at the cut becomes the current rest. Its recorded end and spells wholly
 * after the cut belong to the discarded branch.
 */
function restoreRest(
  h: Subject<unknown>,
  restedAt: number,
  restedSeq: number,
  rests: Subject<unknown>['rests'],
  at: Moment,
): void {
  restedBy(h, restedAt, restedSeq, rests, at.t, at.seq, false);
  if (rests === undefined) return;
  let keep = rests.length;
  while (keep > 0 && (rests[keep - 1]?.[2] ?? -Infinity) > at.seq) keep--;
  if (keep !== rests.length) h.rests = keep === 0 ? undefined : rests.slice(0, keep);
}

/**
 * A voice's record of one subject as it stood at mix time `t`, from the latest copy kept by then;
 * undefined for a stateful record first made after `t`, which is met afresh. A stateless record
 * holds nothing that moves with time, so it is copied whenever it was made, its `target` and
 * `stagger` answers with it, but one first made after `t` reads as unmet. The weight its last
 * probe by `t` read is not kept, and a lane holds it apart from the record, so the record reads 0
 * until the next probe.
 */
function restore<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  live: Subject<unknown>,
  at: Moment,
  every: number,
  mine: boolean,
  subject: I,
  clock?: StepClock,
): Subject<unknown> | undefined {
  // Read here, not passed: a double passed to a call is boxed, once per record put back.
  const t = at.t;
  const inputs = live.inputs?.filter((e) => e.at <= t && e.seq <= at.seq);
  const bandLog = live.bandLog;
  const snaps = live.snaps;
  if (live.metSeq > at.seq) {
    // Where the GPU met the subject by this cut, its earlier answer stands.
    if (
      snaps === undefined &&
      (mix.gpuAnswered?.(voice, subject) === true ||
        (live.reaches && voice.patch.state !== undefined && voice.spec.target === undefined))
    )
      return undefined;
    if (live.reaches && voice.patch.state !== undefined && voice.spec.target !== undefined) {
      const h = freshOf(voice, subject, true);
      h.delay = live.delay;
      h.metSeq = Infinity;
      h.inputs = inputs;
      originate(mix, voice, h);
      meet(mix, voice, h, t);
      return h;
    }
  }
  if (snaps === undefined) {
    // Nothing a step or `setting.keep` holds: what it keeps does not move with time. One record
    // stands for every subject a voice does not reach, so that one is copied.
    const wasStepped = live.stepped;
    const h = mine && live.reaches ? unread(live) : copyHeld(voice, live);
    if (h.stepped > t) h.stepped = h.since > t && !voice.freezesBefore ? h.since : t;
    restoreRest(h, live.restedAt, live.restedSeq, live.rests, at);
    h.weight = 0;
    h.inputs = inputs;
    bandsAt(h, bandLog, at.seq);
    if (!(h.since <= t)) origin(mix, voice, h);
    if (h.metSeq > at.seq) {
      h.metSeq = Number.POSITIVE_INFINITY;
      // A new life after a retained drop has had no sample in this gap.
      if (
        h.reaches &&
        voice.left?.of(subject).some((left) => left.seq <= at.seq && left.held !== null)
      )
        meet(mix, voice, h, t);
    }
    putBack(mix, voice, h, live, at.seq, Number.POSITIVE_INFINITY);
    const through = mix.frameResent?.get(h);
    if (through !== undefined && wasStepped > t && h.since <= t)
      h.stepped = Math.max(h.since, through);
    return h;
  }
  let i = sampledIndex(snaps, t, at.seq);
  if (at.dropOrder !== undefined)
    while (i >= 0 && snaps[i]?.seq === at.seq && (snaps[i]?.dropOrder ?? 0) > at.dropOrder) i--;
  if (i < 0) return undefined;
  const snap = snaps[i] as NonNullable<typeof snaps>[number];
  // What the record replaced held, which a record put back over it would lose.
  const { ticks, since, rebuilt, state, slot, restored, restedAt, restedSeq, rests } = live;
  const leftSent = lastSent(mix.sends?.get(live));
  const leftWeight = batchesOf(mix, live)?.weight;
  let h: Subject<unknown>;
  if (mine && live.reaches) {
    // Its chain may still read its number from it, and its store has just stamped it.
    h = copyHeldInto(voice, snap.held, live, true);
    h.slot = slot;
    h.restored = restored;
  } else h = copyHeld(voice, snap.held, true);
  h.weight = 0;
  restoreRest(h, restedAt, restedSeq, rests, at);
  if (snap.at < t) h.copied = true;
  const kept = i + 1;
  // The record replaced is let go, so its list is cut where it stands.
  if (mine) trim(voice, snaps, kept);
  else for (let i = 0; i < kept; i++) (snaps[i] as Snap<unknown>).shared = true;
  h.snaps = mine ? snaps : snaps.slice(0, kept);
  h.inputs = inputs;
  bandsAt(h, bandLog, at.seq);
  // A start still ahead when the copy was kept may have moved before `t`, with no copy between.
  if (!(h.since <= snap.at)) origin(mix, voice, h);
  putBack(mix, voice, h, live, at.seq, snap.seq);
  // The record a seek replaces, stepped on from this copy with nothing since rebuilding or moving
  // its start, holds the copy's state at its own `ticks`, which a probe there need not step to.
  const was = mine && ticks > h.ticks && since === h.since && rebuilt === h.rebuilt;
  if (voice.patch.step !== undefined && (snap.ahead !== undefined || t - snap.at >= every || was)) {
    let ahead = snap.ahead;
    // Steps counted from a start that has moved since are not this record's.
    if (ahead === undefined || ahead.since !== h.since) {
      ahead = {
        put: h,
        sought: t,
        since: h.since,
        at: snap.at,
        ticks: h.ticks,
        state: undefined,
        leftTicks: 0,
        left: undefined,
        sentTicks: 0,
        leftSent: 0,
      };
      snap.ahead = ahead;
    } else {
      ahead.put = h;
      ahead.sought = t;
    }
    if (was) {
      // Nothing else holds the record replaced, so its state is taken, not copied.
      ahead.leftTicks = ticks;
      ahead.left = state;
      ahead.leftSent = leftSent;
      ahead.leftWeight = leftWeight;
      ahead.leftClock = clock;
    }
  }
  return h;
}

/** The last step a record's log of sends noted, 0 where it sent none; Infinity where it let go. */
function lastSent(log: readonly number[] | undefined): number {
  if (log === undefined || log.length === 0) return 0;
  const n = log[log.length - 1] as number;
  return Number.isNaN(n) ? Number.POSITIVE_INFINITY : Math.max(0, n);
}

/**
 * Notes a record as put back from `live` at the end of frame `seq` with the count of steps play
 * had sent from by then, which send nothing again, NaN where `live`'s log of them has let go of
 * that frame, and keeps of the log what came by then. Copied at the end of frame `copied`, it is
 * noted as `redone` where play rebuilt it after that and by `seq`, and no handle seek since that
 * rebuild had it wait for another, whose steps were yet to be sent.
 */
function putBack<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  h: Subject<unknown>,
  live: Subject<unknown>,
  seq: number,
  copied: number,
): void {
  cutBatches(mix, h, live, seq);
  let sent = 0;
  let redone = false;
  const log = mix.sends?.get(live);
  if (log !== undefined) {
    let end = log.length;
    while (end > 0 && (log[end - 3] as number) > seq) end -= 3;
    if (end > 0)
      sent =
        log[0] === -1 && end === 3 && seq < (log[1] as number)
          ? 0
          : Math.max(0, log[end - 1] as number);
    const through = log.through;
    if (through !== undefined) {
      let reached =
        log[0] === -1 && seq >= (log[1] as number) ? undefined : Number.NEGATIVE_INFINITY;
      for (let i = end - 3; i >= 0 && log[i] !== -1; i -= 3) {
        if (isRebuild(log[i + 2])) {
          reached = Number.NEGATIVE_INFINITY;
          break;
        }
        const at = through.get(log[i] as number);
        if (at !== undefined) {
          reached = at;
          break;
        }
      }
      if (reached !== undefined) {
        mix.frameResent ??= new WeakMap();
        mix.frameResent.set(h, reached);
      } else mix.frameResent?.delete(h);
      sent = 0;
    }
    let rebuilt: number | undefined;
    const snapshotPrecedesRebuild = h.rebuilt !== voice.rebuilds;
    for (let i = end - 3; rebuilt === undefined && i >= 0; i -= 3) {
      const frame = log[i] as number;
      if (frame < copied || (frame === copied && !snapshotPrecedesRebuild)) break;
      if (isRebuild(log[i + 2])) rebuilt = log[i + 2];
    }
    const prior = log.priorRebuild;
    const kept: SendLog = h === live ? log : log.slice(0, end);
    kept.length = end;
    kept.priorRebuild = prior !== undefined && prior.seq <= seq ? prior : undefined;
    if (log.partial !== undefined) {
      const partial = kept === log ? log.partial : new Set(log.partial);
      for (const frame of partial) if (frame > seq) partial.delete(frame);
      if (partial.size > 0) kept.partial = partial;
    }
    if (kept !== log && log.lives !== undefined) kept.lives = new Map(log.lives);
    if (through !== undefined) {
      kept.through = kept === log ? through : new Map(through);
      for (const frame of kept.through.keys()) if (frame > seq) kept.through.delete(frame);
    }
    if (
      kept.priorRebuild !== undefined &&
      (kept.priorRebuild.seq > copied ||
        (kept.priorRebuild.seq === copied && snapshotPrecedesRebuild))
    )
      rebuilt ??= kept.priorRebuild.n ?? 0;
    redone = rebuilt === 0 || rebuilt === rebuildMark(voice.rebuilds);
    mix.sends?.set(h, kept);
  }
  if (mix.resent === null) mix.resent = new WeakMap();
  mix.resent.set(h, sent);
  if (redone) {
    mix.redone ??= new WeakMap();
    mix.redone.set(h, voice.seekJumps);
  } else mix.redone?.delete(h);
}

/** Cuts a record's list of copies to its first `kept`, keeping those no other list holds as spares. */
function trim<I, O>(voice: Voice<I, O>, snaps: Snap<unknown>[], kept: number): void {
  while (snaps.length > kept) {
    const snap = snaps.pop() as Snap<unknown>;
    if (snap.shared) continue;
    snap.ahead = undefined;
    voice.spares ??= [];
    voice.spares.push(snap);
  }
}

/** Takes a voice cued after the moment sought out of the mix, until the tape cues it again. */
function park<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const owner = voice.owner;
  if (owner?.holding) {
    if (!voice.cueBoundary) {
      owner.holding.kids--;
      if (voice.passed) owner.holding.played--;
    }
  }
  const motion = voice.motion;
  if (motion !== undefined && mix.owner !== null) {
    motion.playOff(mix.owner, voice.id, voice.named?.list ?? null);
    motion.passOut(mix.owner, voice.id);
  }
  parkVoice(mix.transport, voice);
}

/** Puts a voice's controls and records back as they stood at mix time `t`, the end of frame `seq`. */
function restoreVoice<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  t: number,
  cut: Cut,
  clock: StepClock | undefined,
): void {
  const { seq } = cut;
  const log = voice.log as Controls[];
  const c = controlsAt(log, cut);
  log.length = log.indexOf(c) + 1;
  voice.take(c);
  if (voice.sleep !== undefined && voice.begunSeq > seq) {
    voice.start = Number.POSITIVE_INFINITY;
    voice.anchorNow = voice.start;
    voice.waking = true;
    mix.waking = true;
  }
  if (voice.reopen(seq, cut.dropOrder) && voice.owner?.holding) voice.owner.holding.played--;
  voice.doneAt = Number.POSITIVE_INFINITY;
  voice.doneReading = undefined;
  voice.doneSeq = Number.POSITIVE_INFINITY;
  voice.doneDrop = 0;
  voice.seen = 0;
  voice.restedCount = 0;
  voice.restedRecords = null;
  voice.early = null;
  if (voice.metRead !== null) {
    const unread = voice.metRead.filter((e) => e.seq > seq).map((e) => e.subject);
    if (unread.length > 0) voice.met = new Set([...(voice.met ?? []), ...unread]);
    const kept = voice.metRead.filter((e) => e.seq <= seq);
    voice.metRead = kept.length === 0 ? null : kept;
  }
  voice.holder = null;
  voice.keepOn = null;
  voice.laned = false;
  voice.unreached = null;
  voice.unreachedBits = null;
  voice.seeks++;
  voice.seekJumps = voice.jumps;
  voice.spares = null;
  const left = voice.left?.all() ?? [];
  fadesThen(voice, voice.left?.after(cut) ?? [], cut);
  // Changed in a sleep the frame sought had yet to end, it wakes at the next sync again.
  voice.dozedSeq = Number.isNaN(voice.dozedAt) ? 0 : c.seq;
  voice.dozed = changedAsleep(voice);
  if (voice.dozed) mix.waking = true;
  voice.left = Leavings.from(left.filter((e) => within(cut, e.seq, e.sync, e.dropOrder)));
  const future = Leavings.from(left.filter((e) => !within(cut, e.seq, e.sync, e.dropOrder)));
  // Those that left after it are back, under the keys a store pages them by.
  const keys = mix.keys;
  if (keys !== null)
    for (const e of left) {
      if (!(e.seq > seq)) continue;
      rememberKey(voice, e.subject, keys.key(e.subject));
    }
  let records = voice.subjects;
  if (!(records instanceof Restored)) {
    const every = apart(mix.opts.history as { every?: number });
    const now = (subject: I, held: Subject<unknown> | undefined, at: Moment) =>
      heldAt(voice, subject, held, at.t, at.seq);
    const restored: Restored<I> = new Restored(
      records,
      now,
      (live, at, mine, subject, priorClock) => {
        const h = restore(mix, voice, live, at, every, mine, subject, priorClock);
        if (h === undefined) return h;
        if (h.reaches) voice.seen++;
        if (voice.out?.rest && isRested(h)) {
          voice.restedCount++;
          voice.restedRecords ??= new Set();
          voice.restedRecords.add(h);
        } else {
          h.restedAt = Number.NaN;
          h.restedSeq = Number.POSITIVE_INFINITY;
        }
        if (!(h.since <= restored.top) && listEarly(voice, subject, h)) refile(mix, voice);
        return h;
      },
      (h) =>
        h.reaches
          ? (voice.patch.state === undefined && h.snaps === undefined) ||
            voice.spec.target !== undefined
          : h.metSeq >= 0,
    );
    records = restored;
    voice.subjects = records;
  }
  if ((records as Restored<I>).back(t, cut, future, clock)) watchLeavings(mix, voice);
}

/**
 * Throws where `transport` cannot seek at all, wherever to; answers true for a clock alone, with no
 * history and no mix, which seeks to a time without them.
 */
export function checkSeek(transport: Transport, to: number | { readonly frame: number }): boolean {
  if (transport.projecting) throw new Error('blits: a projection does not seek');
  const history = transport.history;
  if (!history && transport.members.length === 0 && typeof to === 'number') return true;
  if (!history) throw new Error('blits: seeking needs a mix made with history');
  if (transport.tape === undefined)
    throw new Error('blits: seeking needs history.tape, which keeps the calls a seek plays again');
  if (Number.isNaN(transport.now))
    throw new Error('blits: a mix that has never synced has nothing to seek');
  return false;
}

interface Landing {
  sought: Sought;
  bookers?: readonly Mixer<unknown, unknown>[];
  remade?: readonly Mixer<unknown, unknown>[];
  failure?: { error: unknown } | undefined;
}

/** Moves every mix to `to`. The caller tells bookers and listeners once the landing is complete. */
export function seekTo(transport: Transport, to: number | { readonly frame: number }): Landing {
  if (checkSeek(transport, to)) return { sought: seekClock(transport, to as number) };
  const tape = transport.tape as NonNullable<Transport['tape']>;
  let t: number;
  let frame: Frame | undefined;
  if (typeof to === 'number') {
    t = to;
    seekable(transport, t);
    cover(transport, t);
    if (t < transport.now) {
      frame = transport.frames.at(t);
      if (frame === undefined)
        throw new Error(`blits: ${t} is older than this mix's history reaches`);
    }
  } else {
    const f = coverFrame(transport, to.frame);
    t = f.at;
    // The frame being played is where the mix stands; any other is behind it, whatever its time.
    if (f.seq === transport.seq) return { sought: { at: t, frame: f.seq, back: false } };
    frame = f;
  }
  // The clock the host gave it, which a seek that leaves the recorded run drives on at.
  const rate = transport.rate;
  const ramping = transport.ramping;
  let jumped = false;
  let remade: readonly Mixer<unknown, unknown>[] = [];
  let drives = false;
  let failure: Landing['failure'];
  if (frame === undefined) {
    // Ahead, under the rate the recorded calls up to `t` set, past any frames rate 0 held at `t`.
    // Which rate that is shows only once the calls are played; one that never reaches `t`, paused or
    // slowing to rest short of it, jumps there. A seek that throws puts the mix back where it stood.
    const saved = checkpoint(transport);
    const depth = tape.undoDepth();
    const before = transport.frames.numbered(saved.seq) as Frame;
    const effects = new SeekEffects();
    transport.seekEffects = effects;
    let u: number;
    let last = Number.NaN;
    try {
      if (!transport.driving) dropGrids(transport);
      last = replay(transport, (s) => s.at <= t);
      const ticked = transport.ticked;
      const paced = transport.pace !== null;
      transport.lag = 0;
      // Inverting the rate can land an ulp from where the host stood, which every later sync would carry.
      const at =
        saved.left !== null &&
        saved.left.t === t &&
        saved.left.u >= transport.u &&
        (transport.pace === null ? saved.left.u : transport.pace.reading(saved.left.u)) === t
          ? saved.left.u
          : hostAhead(transport, t);
      u = Number.isNaN(last) ? at : Math.max(last, at);
      if (!Number.isNaN(last) && last > transport.u) transport.u = last;
      const next = nextStamp(transport);
      if (next === undefined) {
        // At the end of the tape: a jump is the host's, taped so a replay jumps where it did. One
        // the tape played again may have landed there already.
        const landed = !Number.isNaN(last) && readingAt(transport, last) === t;
        if (landed) u = last;
        // A rate so slow that host time would land past where it can count a held step never gets there.
        else if (!(u + HELD > u) || (transport.jumps && !transport.driving)) {
          u = transport.jump(t);
          jumped = true;
        }
      } else if (!(u <= next.u && readingAt(transport, next.u) === next.at)) {
        // Off the recorded run, short of the calls ahead or past where they were made: it jumps,
        // and plays on by mix time until it has made them.
        u = transport.jump(t);
        drives = true;
      }
      transport.u = u;
      // A call played at `t` itself moved the mixes there before it, as a sync does. The move begins
      // a frame first, as a sync's does, so a voice that ends on the way is done in that frame.
      const replayed = transport.seq;
      const was = transport.now;
      transport.tick(t);
      const waiting = landsWaiting(u !== ticked, paced, false);
      if (Number.isNaN(last) || was !== t)
        moveEach(transport.members, t, (mix) => {
          if (advances(mix, was, t, waiting)) return true;
          carryLeaps(mix, replayed);
          return false;
        });
      else for (const mix of transport.members) carryLeaps(mix, replayed);
      // With no mix on it, its clock still moves, as a sync's does.
      transport.now = t;
    } catch (e) {
      try {
        if (transport.seq !== saved.seq || tape.undoDepth() !== depth) {
          tape.goto(depth);
          remade = backTo(transport, before.at, before, saved.reduced, saved);
        }
      } finally {
        saved.restore();
        transport.seekEffects = null;
        effects.rollback();
      }
      for (const m of remade) transport.unbook(m);
      throw e;
    } finally {
      transport.seekEffects = null;
    }
    failure = effects.finish();
  } else {
    const exact = t === frame.at;
    const reduced = new Map<Mixer<unknown, unknown>, boolean>();
    for (const mix of transport.members) reduced.set(mix, mix.reduced);
    for (const drop of transport.dropped)
      if (drop.seq >= frame.seq) reduced.set(drop.mix, drop.mix.reduced);
    const pager = transport.pager;
    if (pager !== null) pager.store.cut(frame.seq);
    if (!transport.driving) dropGrids(transport);
    transport.left = { t: transport.now, u: transport.u };
    const end = endOf(transport, frame);
    const stamp = Number.isNaN(end) ? hostBack(transport, t, frame) : end;
    const dropped = transport.dropped.find((d) => d.seq === frame.seq);
    const atEnd = () => {
      const endStamp = Number.isNaN(end) ? frame.u : end;
      tape.goto(
        tape.depthAt(dropped === undefined ? endStamp : Math.min(endStamp, dropped.before)),
      );
    };
    if (exact) atEnd();
    else tape.goto(tape.depthAt(stamp));
    try {
      remade = backTo(transport, t, frame, reduced);
      transport.tick(t);
      for (const mix of transport.members) carryLeaps(mix, frame.seq);
    } catch (e) {
      atEnd();
      backTo(transport, frame.at, frame, reduced, 'frame');
      transport.tick(frame.at);
      for (const mix of transport.members) carryLeaps(mix, frame.seq);
      transport.pin(frame.at);
      transport.offset = transport.last - transport.u;
      throw e;
    }
  }
  transport.pin(t);
  if (jumped) record(transport, 'jump', () => {}, true);
  if (drives) transport.driveFrom(t, rate, transport.jumps ? ramping : transport.ramping);
  // The host's clock reads on from here: its next sync reads `t` plus its time since its last.
  transport.offset = transport.last - transport.u;
  transport.kept();
  transport.parked.settle(transport);
  transport.begins(frame?.seq);
  for (const m of transport.members) m.stir();
  transport.sought(t);
  return {
    sought: { at: t, frame: frame?.seq ?? transport.seq, back: frame !== undefined },
    bookers: [...transport.members, ...remade],
    remade,
    failure,
  };
}

/**
 * Moves a transport with no history and no mix on it to mix time `t`: there is nothing to put back
 * or play again, so its clock alone moves there, keeping its rate and any ramp.
 */
function seekClock(transport: Transport, t: number): Sought {
  if (!Number.isFinite(t)) throw new RangeError('blits: a mix seeks to a finite time');
  if (Number.isNaN(transport.now))
    throw new Error('blits: a mix that has never synced has nothing to seek');
  const back = t < transport.now;
  transport.u = transport.jump(t);
  transport.offset = transport.last - transport.u;
  transport.tick(t);
  transport.now = t;
  transport.begins();
  transport.sought(t);
  return { at: t, frame: transport.seq, back };
}

/**
 * The stamp of the last call made by the end of `frame`: where the frame after it began on the
 * tape, or where the tape stands for the frame being played. NaN for a frame paged before frames
 * knew it, found by host time instead.
 */
function endOf(transport: Transport, frame: Frame): number {
  if (frame.end !== undefined) return frame.end;
  if (frame.seq === transport.seq) return madeTo(transport.tape);
  return transport.frames.all().find((f) => f.seq > frame.seq)?.k ?? Number.NaN;
}

/**
 * The host time a seek back to mix time `t` lands at, in `frame` or after it: never past where the
 * transport stands, or before the frame, though a time finer than host time holds reads as neither.
 */
function hostBack(transport: Transport, t: number, frame: Frame): number {
  if (frame.at === t) return frame.u;
  const u = hostAt(transport, t);
  return u > transport.u ? transport.u : u < frame.u ? frame.u : u;
}

/** The transport state an attempted replay can change before it lands. */
function checkpoint(transport: Transport) {
  const {
    seq,
    now,
    u,
    left,
    lag,
    ticked,
    pacedSeq,
    gridsHeld,
    pausedReplay,
    nextId,
    traceStaggers,
    offset,
    replayRebaseGap,
    replayRebaseSeq,
    dropOrder,
  } = transport;
  const pace = transport.pace?.until(Number.POSITIVE_INFINITY) ?? null;
  const frames = transport.frames.all();
  const current = transport.frames.numbered(seq) as Frame;
  const { end, passed } = current;
  const grids = transport.grids?.checkpoint() ?? null;
  const dropped = transport.dropped.slice();
  const announced = transport.announced.map((mark) => ({ ...mark }));
  const mixes = [...transport.members, ...dropped.map((drop) => drop.mix)];
  const mixGrids = mixes.map((mix) => ({
    mix,
    grid: mix.grids?.checkpoint() ?? null,
    returning: mix.returnGrids?.checkpoint() ?? null,
    reductions: mix.reducedFrames?.slice() ?? null,
  }));
  const reduced = new Map(mixes.map((mix) => [mix, mix.reducedNow]));
  const restoreStamps = transport.stamps.checkpoint();
  return {
    seq,
    left,
    reduced,
    dropped,
    restore() {
      Object.assign(transport, {
        seq,
        now,
        u,
        left,
        lag,
        ticked,
        pace,
        pacedSeq,
        gridsHeld,
        grids,
        pausedReplay,
        nextId,
        traceStaggers,
        offset,
        replayRebaseGap,
        replayRebaseSeq,
        dropOrder,
        announced,
      });
      transport.frames.set(frames);
      if (end === undefined) delete current.end;
      else current.end = end;
      if (passed === undefined) delete current.passed;
      else current.passed = passed;
      for (const { mix, grid, returning, reductions } of mixGrids) {
        mix.grids = grid;
        mix.returnGrids = returning;
        mix.reducedFrames = reductions;
      }
      restoreStamps();
    },
  };
}

/** Puts every mix back; answers those it let go of, as `dropRemade` does. */
function backTo(
  transport: Transport,
  t: number,
  frame: Frame,
  reduced: ReadonlyMap<Mixer<unknown, unknown>, boolean>,
  recovering?: ReturnType<typeof checkpoint> | 'frame',
): Mixer<unknown, unknown>[] {
  const rollback = typeof recovering === 'object' ? recovering : undefined;
  const remade = dropRemade(transport, frame.seq);
  // On the frame itself, its own host time: rate 0 may have held the clock there for several.
  const u = hostBack(transport, t, frame);
  const seq = frame.seq;
  if (rollback === undefined) restoreJoinOrder(transport, u, seq);
  // On the frame itself, the tape goes back to before the first drop in it, and makes again what was
  // announced from there on. The dropped mix's stopped clock tells which marks came before.
  const drop = t === frame.at ? transport.dropped.find((d) => d.seq === seq) : undefined;
  const stopped = drop?.mix.clock;
  const frameCut = { seq, strict: false, dropOrder: drop?.order };
  const stays = (a: { seq: number; order: number }) =>
    a.seq < seq || (a.seq === seq && (stopped === undefined || stopped.knew(a.order)));
  if (rollback !== undefined) {
    transport.restoreDrops(rollback.dropped);
    rollback.restore();
  } else {
    transport.undrop(seq, t === frame.at);
    // What history kept after the frame is let go; the tape holds the calls that made it.
    transport.announced = transport.announced.filter((mark) => {
      const kept = stays(mark) || (transport.driving && announcedOnDrive(mark, transport.drive));
      if (!kept && mark.seq === seq) transport.pager?.withdrawn.set(mark.order, seq);
      return kept;
    });
    unfixAhead(transport.announced, u, transport.driving);
    transport.frames.set(transport.frames.all().filter((f) => f.seq <= seq));
    if (stopped !== undefined) transport.restoreDropClock(stopped);
    else if (transport.pacedSeq > seq) {
      transport.pace = null;
      transport.pacedSeq = Number.POSITIVE_INFINITY;
    } else transport.pace?.cut(u, seq);
    // The tape makes a grid set after the frame again, as it does a rate.
    transport.grids?.cut(seq);
    for (const m of transport.members) {
      if (drop?.grids.has(m.slot)) m.grids = drop.grids.get(m.slot)?.copy() ?? null;
      else m.grids?.cut(seq);
    }
    transport.u = u;
    transport.now = t;
  }
  const asking = earliestSample(transport.members, t);
  const waiting = landsWaiting(u !== frame.u, transport.pace !== null, false);
  for (const m of transport.members)
    back(
      m,
      sampleOf(m, t),
      frame,
      frameCut,
      asking,
      reduced.get(m) ?? m.reducedNow,
      waiting,
      recovering !== undefined,
    );
  passDepartures(transport.members, asking);
  if (rollback === undefined) cut(transport, seq, stays);
  return remade;
}

/**
 * Puts one mix back as it stood at `t`, the time it samples at the end of frame `seq`, its
 * transport's clock already there. Any further move follows the same sampling rule as sync.
 */
function back<I, O>(
  mix: Mixer<I, O>,
  t: number,
  frame: Frame,
  cut: Cut,
  asking: number,
  reduced: boolean,
  waiting: boolean,
  recovering: boolean,
): void {
  const { seq } = frame;
  if (mix.reducedFrames !== null) {
    while ((mix.reducedFrames.at(-1)?.seq ?? -Infinity) > seq) mix.reducedFrames.pop();
    if (mix.reducedFrames.length === 0) mix.reducedFrames = null;
  }
  mix.places?.back(seq, cut.dropOrder);
  mix.departed.back(seq, departureReach(mix, asking), cut.dropOrder);
  const all = byId([...mix.cued, ...mix.gone]);
  settlePassed(mix, all);
  const kept: Voice<I, O>[] = [];
  const gone: Voice<I, O>[] = [];
  // Every motion patch takes back the changes made after `t`, which the tape makes again.
  const motions = new Set<Motions<I>>(mix.playedMotions);
  const voiced = new Set<Motions<I>>();
  for (const voice of all) if (voice.motion !== undefined) voiced.add(voice.motion);
  for (const motion of voiced) motions.add(motion);
  for (const journal of mix.staggerJournals.values()) {
    writesStaggers(mix, journal);
    journal.back(seq);
  }
  for (const voice of all) {
    // An empty journal loses its registry entry, but a later branch can fill the voice's journal.
    const journal = voice.staggers;
    if (journal !== null && mix.staggerJournals.get(voice.id) !== journal) {
      writesStaggers(mix, journal);
      journal.back(seq);
    }
    if (!within(cut, voice.cuedSeq, true, voice.cuedDrop)) park(mix, voice);
    else if (within(cut, voice.doneSeq, true, voice.doneDrop)) gone.push(voice);
    else kept.push(voice);
  }
  const clocks = new Map<Voice<I, O>, StepClock>();
  for (const voice of kept)
    if (voice.patch.step !== undefined && fixedStepOf(mix, voice) !== undefined)
      stepClockOf(voice, clocks);
  mix.owesFit = false;
  for (const voice of kept) {
    restoreVoice(mix, voice, t, cut, clocks.get(voice));
    const fitting = voice.fitting;
    if (fitting?.owed !== undefined) {
      if (fitting.owed.seq > seq) fitting.owed = undefined;
      else mix.owesFit = true;
    }
  }
  // Owners hold what is back; a voice that went live again counts its place in its owner anew.
  for (const voice of kept)
    if (voice.holding !== null) {
      voice.holding.children = kept.filter((v) => v.owner === voice);
      voice.holding.back(seq);
    }

  for (let i = kept.length - 1; i >= 0; i--) {
    const voice = kept[i] as Voice<I, O>;
    voice.state = voice.stateAt(t, cut);
    if (voice.begunSeq > seq) voice.begunSeq = Number.POSITIVE_INFINITY;
  }
  leapBack(mix, kept, seq);
  mix.cued = kept;
  mix.staggerFits = null;
  mix.endFits = null;
  for (const voice of kept) {
    trackBounds(mix, voice);
    if (voice.outSet) trackEndFit(mix, voice);
  }
  mix.gone = gone;
  resetGoneIndex(mix);
  scoredJoin(mix);
  mix.retired = [];
  mix.markIx.reset();

  // Rebuilt from the voices that are back: the lanes, the chains and every count the fold reads.
  // Subject numbers carry over, and with them the chains that hold them, each linked afresh.
  const oldLanes = mix.lanes;
  if (oldLanes !== null && mix.lanesOf !== null)
    mix.lanes = new mix.lanesOf<I, O>(laneHost(mix), oldLanes);
  else unchain(mix);
  resweep(mix);
  recount(mix);
  mix.parters.clear();
  for (const voice of [...kept, ...gone])
    if (voice.parts !== null || voice.parted !== null) mix.parters.add(voice);
  mix.relinks++;
  mix.steps.clear();
  mix.lastPoses = new Store();
  if (mix.restStamps !== null) mix.restStamps = new Store();
  unpull(mix);
  for (const voice of [...kept, ...gone]) {
    voice.unreached = null;
    voice.unreachedBits = null;
  }
  rejoin(kept, gone);
  if (mix.places !== null) mix.placeRevision++;

  // Each motion patch hears of the voices that play it again.
  const again = new Set(kept.map((voice) => voice.motion));
  for (const motion of mix.playing.keys()) if (!again.has(motion)) mix.playedMotions.add(motion);
  mix.playing.clear();
  for (const voice of kept) {
    listBall(mix, voice);
    const motion = voice.motion;
    if (motion === undefined) continue;
    unarchiveRuns(voice);
    mix.playing.set(motion, (mix.playing.get(motion) ?? 0) + 1);
    if (mix.owner !== null) motion.playAgain(mix.owner, voice.id);
  }
  // One a store gave back as it had left is read back at from here on.
  if (mix.owner !== null)
    for (const voice of gone) {
      voice.motion?.passOut(mix.owner, voice.id);
      voice.motion?.leftBehind(mix.owner, voice.id);
    }
  // Woken after the frame sought, a change is asleep again there, till the wake it had.
  const woken: Dozed<I>[] = [];
  for (const motion of motions) {
    if (oldLanes !== null) motion.unwatchLanes(oldLanes);
    const owner = motion.owner ?? motion.pagedBy;
    // Another mix on this clock that plays the patch now takes it back itself.
    if (
      !voiced.has(motion) &&
      owner !== null &&
      owner !== mix.owner &&
      owner.clock() === clockOf(mix.transport)
    )
      continue;
    for (const { subject, change } of motion.rewind(seq, clockOf(mix.transport))) {
      const { id, elapsed } = change.slept as Slept;
      woken.push({ id, motion, subject, change, elapsed });
    }
  }
  // A change made in a sleep and taken back here is the tape's to make again, not the wake's.
  const dozed = mix.dozed?.filter((d) => d.change.seq === undefined || d.change.seq <= seq) ?? [];
  dozed.push(...woken);
  if (woken.length > 0) mix.waking = true;
  mix.dozed = dozed.length > 0 ? dozed : null;

  // What history kept after `t` is let go; the tape holds the calls that made it.
  mix.hostLog = mix.hostLog.filter((e) => e.seq <= seq);
  // A seek that fails gives the numbers of its frames out again.
  mix.hostRead = -1;
  for (const frame of mix.hostTouches.keys()) if (frame > seq) mix.hostTouches.delete(frame);
  // An event stamped by `t` but first sent in a later frame goes too: playing on sends it again.
  sift(mix.sent, mix.sentIn, (e, frame) => e.timestamp <= t && frame <= seq);
  mix.sentTo = t;
  mix.heldTo = t;
  mix.movedTo = t;
  mix.moveOwed = false;
  mix.pins = null;
  for (const voice of kept) pinVoice(mix, voice);
  mix.due.clear();
  for (const voice of kept) schedule(mix, voice);
  mix.stir();
  mix.gpuBack?.(t, seq);
  // On the frame's own time its move is behind it: a second would land what the next frame does.
  // The move takes the exact clock, and rounds it onto the grid itself.
  if (frame.at < mix.now && advances(mix, frame.at, mix.now, waiting))
    moveRestored(mix, mix.now, reduced);
  else {
    mix.frame = nextFrame();
    mix.reducedNow = reduced;
    // A voice history let go of may have placed an anchor then: placed again from what it holds.
    const ms = (mix.opts.history as { ms: number }).ms;
    if (!recovering && mix.anchored > 0 && mix.transport.forgotTo >= t - ms) place(mix);
  }
}
