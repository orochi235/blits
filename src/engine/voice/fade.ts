import { leave, noteControls, noted, releasing } from '../history/history.js';
import { beforeRead, type Cut, doneEarly, noteDone, within } from '../history/seek/cut.js';
import { settleOutstanding } from '../history/tape/outstanding.js';
import { forkStaggers } from '../history/tape/tape.js';
import { arcFadePart, cutMoved, retireArc } from '../marks/arcs.js';
import { markOf, ownerEnd } from '../marks/marks.js';
import { lastChildReading, playedReading, rememberFade } from '../marks/readings.js';
import { scoreTouched } from '../marks/scored.js';
import type { Mixer } from '../mix/mixer.js';
import { type Left, type Parting, rampThen, type Subject } from '../subject/subject.js';
import {
  clampWeight,
  envelope,
  fadeInAt,
  fadeMsFor,
  heldBy,
  rampTime,
  riseWeight,
} from '../time/clock.js';
import { headed, mixTime } from '../time/map.js';
import { nowFor, nowSoFar } from '../time/now.js';
import { ownerReadingAt } from '../time/origin.js';
import {
  type Holding,
  heading,
  keeps,
  orphan,
  ownerReading,
  starts,
  turnedBack,
} from '../time/owner.js';
import { startOf } from '../time/place.js';
import { leftAt, lingers, refit, trackEndFit } from '../time/spans.js';
import { stalled } from '../time/stalls.js';
import { startedAt } from '../time/started.js';
import { doze, dozes } from '../time/transport/doze.js';
import { drivePoint } from '../time/transport/drive.js';
import { paceUpTo } from '../time/transport/pace.js';
import { releaseMotion } from './drop.js';
import { refile, schedule } from './due.js';
import type { Fade } from './fade-options.js';
import { PartedSubjects } from './parted.js';
import { end } from './phase.js';
import { changed, headOf, slotOf, unlink } from './records/chain.js';
import { begin, unkey, unmeet } from './records/held.js';
import { isRested } from './records/record.js';
import { unreach } from './records/unreached.js';
import { reservedDelay } from './stagger/delay.js';
import { freshAheadRun } from './stagger/strays.js';
import type { Ramp, Voice } from './voice.js';

/** The length this request gives a voice's own fade. Rest fades use its authored length. */
function fadeLength<I, O>(voice: Voice<I, O>, fade: Fade<I>): number {
  return (fade.kind === 'rest' ? undefined : fade.over) ?? voice.fade.out ?? 0;
}

function leftAlone<I, O>(voice: Voice<I, O>, now: number): boolean {
  return voice.state === 'done' || voice.state === 'fading' || voice.quietAt(now);
}

function fadesSubject<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): boolean {
  return (
    voice.state !== 'done' &&
    !voice.parted?.has(subject) &&
    !voice.parts?.has(subject) &&
    mix.aims(voice, subject)
  );
}

/** A retirement can date natural ends and refit spans even when its own fade is immediate. */
function markFades<I, O>(voice: Voice<I, O>): boolean {
  if (voice.state === 'done') return false;
  if ((voice.fade.in ?? 0) !== 0 || (voice.fade.out ?? 0) !== 0) return true;
  if (Number.isFinite(voice.outAt) && (voice.outOver || 0) !== 0) return true;
  return voice.holding?.children.some(markFades) ?? false;
}

/** Whether carrying out a host fade needs an answer from the reducer. */
export function fadeAsks<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, fade: Fade<I>): boolean {
  if (fade.kind === 'subject')
    return fadesSubject(mix, voice, fade.subject) && fadeLength(voice, fade) !== 0;
  if (voice.outSet) return false;
  const now = nowFor(mix, voice);
  if (leftAlone(voice, now)) return false;
  if (fade.kind === 'voice' && fade.at !== undefined && fade.at > nowSoFar(mix)) return false;
  if (
    (Number.isFinite(now) || (fade.kind === 'voice' && fade.at !== undefined)) &&
    fadeLength(voice, fade) !== 0
  )
    return true;
  if (fade.kind === 'rest' && Number.isFinite(now)) return false;
  if (voice.holding?.children.some(markFades)) return true;
  // A child can retire its parent or make a span refit at the departure.
  for (let owner = voice.owner; owner !== null; owner = owner.owner) {
    if (owner.fitting !== null && markFades(owner)) return true;
  }
  return false;
}

// An unplaced voice can retire from a host fade before it has a clock for a ramp.
const fadedBeforePlacement = new WeakSet<object>();

export function hostSetOut<I, O>(voice: Voice<I, O>): boolean {
  return (
    voice.outSet ||
    voice.out?.host === true ||
    (voice.state === 'done' && !Number.isFinite(voice.doneAt) && fadedBeforePlacement.has(voice))
  );
}

/** Fades a voice, or one subject out of it. */
export function fadeVoice<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, fade: Fade<I>): void {
  if (fade.kind === 'subject') {
    forkStaggers(mix);
    fadeSubject(mix, voice, fade.subject, fade.over);
    return;
  }
  if (voice.outSet) return;
  if (voice.state !== 'done' && voice.state !== 'fading') {
    if (fade.onDrive === undefined) fade.onDrive = drivePoint(mix.clock.drive) ?? null;
    voice.outOnDrive = fade.onDrive ?? undefined;
  }
  forkStaggers(mix);
  const changed =
    fade.kind === 'rest'
      ? beginFade(mix, voice, { at: 'rest', deadline: fade.deadline, host: true })
      : fade.at !== undefined
        ? fadeAt(mix, voice, fade.at, fade.over)
        : beginFade(mix, voice, { over: fade.over, host: true });
  if (changed) voice.written = true;
}

/** Starts one subject's ramp out of a voice, or takes it out at once for a ramp of 0. */
export function fadeSubject<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  over?: number,
): void {
  if (!fadesSubject(mix, voice, subject)) return;
  const ms = fadeMsFor(mix, over ?? voice.fade.out ?? 0);
  const at = nowFor(mix, voice);
  const immediate = ms === 0 || !Number.isFinite(at);
  if (immediate && !mix.projecting && mix.transport.outstanding !== null)
    settleOutstanding(mix, subject);
  mix.share?.unshare(mix, voice);
  mix.stir();
  // An immediate fade belongs to the mix's current frame, even before the voice starts.
  if (immediate) {
    const at = nowSoFar(mix);
    if (mix.projecting) partAhead(mix, voice, subject, at);
    else part(mix, voice, subject, at);
    return;
  }
  voice.parts ??= new Map();
  voice.parts.set(subject, {
    at,
    over: ms,
    seq: mix.transport.seq,
    early: beforeRead(mix),
    waking: dozes(mix),
  });
  mix.parters.add(voice);
  schedule(mix, voice);
  mix.lanes?.refill();
  doze(mix, voice);
}

/**
 * What a subject's own ramp out of a voice leaves of its weight this frame. It also holds the
 * voice's fade in, and its climb back from a fade out, where the ramp began, as a fade out of the
 * whole voice does, so it is a ratio to what the voice's envelope gives of each.
 */
export function parting<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  shownAhead?: number,
): number {
  const r = voice.parts?.get(subject);
  if (r === undefined) return 1;
  if (now >= r.at + r.over) return 0;
  const reduced = this.reducedNow;
  let w = envelope(0, { at: r.at, over: r.over, rest: false }, voice.ease, reduced, now, 0);
  const { out, back } = voice;
  if (back !== null && !reduced) {
    const read = heldBy(out, now);
    const risen = r.at < read ? riseWeight(back, voice.ease, read) : 0;
    if (risen > 0) w *= riseWeight(back, voice.ease, r.at) / risen;
  }
  const fadeIn = voice.fade.in ?? 0;
  const since = shownAhead ?? voice.subjects.get(subject)?.shown;
  if (!(fadeIn > 0) || reduced || since === undefined || !(r.at < now)) return w;
  const climbing = fadeInAt(fadeIn, out, voice.ease, now, since, voice.stalls);
  if (!(climbing > 0)) return w;
  return w * (fadeInAt(fadeIn, out, voice.ease, now, since, voice.stalls, r.at) / climbing);
}

/**
 * Takes a subject out of one voice for good, as of mix time `at`: the voice forgets its record,
 * its lane position and a motion patch's state for it, and reaches it no more.
 */
export function part<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I, at: number): void {
  const motion = voice.motion;
  const owner = mix.owner;
  const release =
    motion !== undefined &&
    owner !== null &&
    motion.owner === owner &&
    !motion.playedElsewhere(subject, owner, voice.id);
  const ramp = voice.parts?.get(subject);
  voice.parts?.delete(subject);
  if (voice.parts?.size === 0) voice.parts = null;
  voice.parted ??= new PartedSubjects();
  const delay =
    voice.subjects.get(subject)?.delay ??
    voice.staggers?.next(subject) ??
    reservedDelay(mix.transport, voice, subject);
  voice.parted.set(subject, {
    at,
    seq: mix.transport.seq,
    early: beforeRead(mix),
    ramp,
    ...(delay === undefined ? {} : { delay }),
  });
  mix.parters.add(voice);
  letGo(mix, voice, subject);
  if (release) releaseMotion(mix, motion, subject, releasing(mix));
}

/** A projection parts a voice on its copy and ends the run if no voice can still read it. */
export function partAhead<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  at: number,
): void {
  part(mix, voice, subject, at);
  const motion = voice.motion;
  const clock = mix.playedBy?.clock();
  if (motion === undefined || (motion.owner !== null && motion.owner.clock() !== clock)) return;
  if (motion.playedAwayFrom(subject, clock)) return;
  const retained = mix.transport.members.some((member) => {
    const copy = member as unknown as Mixer<I, O>;
    return copy.cued.some((other) => {
      const ramp = other.parts?.get(subject);
      return (
        other.motion === motion &&
        other.state !== 'done' &&
        (ramp === undefined || copy.sampled - ramp.at < ramp.over) &&
        copy.aims(other, subject)
      );
    });
  });
  if (!retained) freshAheadRun(mix, motion, subject);
}

/** Brings a subject faded out of a voice back, to be met afresh on its next probe. */
export function unpart<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I): void {
  if (voice.parted?.has(subject) !== true) return;
  // `letGo` keeps the subject's own record for a read back; without one, keep the voice's.
  if (voice.subjects.get(subject) === undefined) leaveVoice(mix, voice, subject, undefined, false);
  // Left with its parting still on, which a seek back to before this puts back.
  letGo(mix, voice, subject, false);
  voice.parted.delete(subject);
  if (voice.parted.size === 0) voice.parted = null;
  if (!mix.projecting) mix.forgot?.(voice, subject);
  const slot = slotOf(mix, subject);
  if (slot >= 0) mix.lanes?.rejoin(slot);
}

/**
 * Keeps, under history, the record a subject leaves a voice with as it is let go of: for one faded
 * out before the voice met it, a record saying it is not reached.
 */
export function leaveVoice<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held = voice.subjects.get(subject) as Subject<unknown> | undefined,
  departing = true,
  drop = false,
): void {
  if (held !== undefined || voice.parted?.has(subject) !== true)
    leave(mix, voice, subject, held, departing, drop);
  else
    leave(
      mix,
      voice,
      subject,
      voice.unreached ?? mix.unreachedOf(voice, mix.sampled),
      departing,
      drop,
    );
}

/**
 * Puts back into a voice's fades, or a copy's, those of the subjects that left it after frame `seq`
 * as they stood then: `leave` keeps them, since a drop or a subject brought back forgets them.
 */
export function fadesAt<I>(
  fades: { parts: Map<I, Parting> | null; parted: PartedSubjects<I> | null },
  left: readonly Left<I>[],
  cut: Cut,
): void {
  for (const e of left) {
    const parted = e.parted;
    if (parted !== null && within(cut, parted.seq, parted.early ?? e.sync)) {
      fades.parted ??= new PartedSubjects();
      fades.parted.set(e.subject, parted);
      continue;
    }
    const ramp = e.ramp ?? parted?.ramp;
    if (ramp === undefined || ramp === null || !within(cut, ramp.seq, ramp.early !== false))
      continue;
    fades.parts ??= new Map();
    fades.parts.set(e.subject, rampThen(ramp, cut));
  }
}

/** Deletes a voice's record of a subject, and takes it out of the voice's counts of records. */
export function unrecord<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
): void {
  voice.subjects.delete(subject);
  if (voice.followersRebuilt === held.rebuilt) voice.followersMoving -= held.followersMoving ?? 0;
  if (voice.keepOn === held) {
    voice.keepOn = null;
    voice.setting.state = undefined;
  }
  const due = voice.early?.delete(held) === true;
  if (voice.early?.size === 0) voice.early = null;
  else if (due) refile(mix, voice);
  if (held.reaches) {
    voice.seen--;
    if (voice.seen === 0 && voice.out?.rest) voice.out = { ...voice.out, restEmptied: true };
  }
  if (isRested(held)) voice.restedCount--;
  voice.restedRecords?.delete(held);
  if (voice.holder === held) voice.holder = null;
}

/**
 * Puts a voice's own fades back as they stood at the end of frame `seq`: those begun after it are
 * taken out, a ramp then still running is put back where its subject has left since, and so are
 * the fades of the subjects in `left`, as `fadesAt` puts them.
 */
export function fadesThen<I, O>(voice: Voice<I, O>, left: readonly Left<I>[], cut: Cut): void {
  if (voice.parts !== null) {
    for (const [subject, r] of voice.parts)
      if (!within(cut, r.seq, r.early !== false)) voice.parts.delete(subject);
      else if (r.asked !== undefined) voice.parts.set(subject, rampThen(r, cut));
    if (voice.parts.size === 0) voice.parts = null;
  }
  if (voice.parted !== null) {
    for (const [subject, p] of voice.parted) {
      if (within(cut, p.seq, p.early !== false)) continue;
      voice.parted.delete(subject);
      if (p.ramp === undefined || !within(cut, p.ramp.seq, p.ramp.early !== false)) continue;
      voice.parts ??= new Map();
      voice.parts.set(subject, rampThen(p.ramp, cut));
    }
    if (voice.parted.size === 0) voice.parted = null;
  }
  fadesAt(voice, left, cut);
}

/** Drops a voice's record of a subject and relinks the subject's chain without it. */
function letGo<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I, departing = true): void {
  const head = headOf(mix, subject);
  if (head !== undefined && head.slot >= 0) {
    unreach(voice, head.slot, false);
    if (!mix.projecting) voice.bound?.reads?.delete(head.slot);
    // What the voice kept for the subject while it shared one record, which `weightOf` reads.
    mix.share?.unsight(voice, head.slot);
  }
  const held = voice.subjects.get(subject) as Subject<unknown> | undefined;
  if (held !== undefined || departing) leave(mix, voice, subject, held, departing);
  if (held !== undefined) {
    const out = voice.out;
    unrecord(mix, voice, subject, held);
    if (voice.out !== out) noteControls(mix, voice);
  }
  if (!mix.projecting) unkey(mix, voice, subject);
  unmeet(mix, voice, subject, held);
  if (head === undefined) return;
  unlink(mix, head);
  if (voice.laned && head.slot >= 0) mix.lanes?.part(voice.id, head.slot);
  mix.lanes?.refill();
}

export function beginFade<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  opts: {
    over?: number;
    at?: 'rest';
    deadline?: number;
    back?: boolean;
    opening?: boolean;
    stays?: boolean;
    authored?: boolean;
    host?: boolean;
    afterWrites?: boolean;
    deferEnd?: boolean;
    ran?: boolean;
  },
  at?: number,
): boolean {
  // Under history an owner can keep a quiet voice whose last frame a fade would bring back.
  if (leftAlone(voice, nowFor(mix, voice))) return false;
  // Before the first sync, a voice no anchor has placed yet has shown nothing: it leaves at once,
  // since a fade stamped at its unknown start would never end.
  if (at === undefined && !Number.isFinite(nowFor(mix, voice))) {
    if (opts.host) fadedBeforePlacement.add(voice);
    retire(mix, voice);
    return true;
  }
  const over = fadeMsFor(mix, opts.over ?? voice.fade.out ?? 0);
  // A voice is linked into its subjects' chains once it plays, and a fading one plays.
  const waiting = voice.state === 'pending';
  if (waiting) changed(mix, voice);
  // A fade at rest marks each subject's record as it comes to rest, at its next read: one already
  // read this frame is read again, as after `touch`.
  if (opts.at === 'rest') {
    mix.share?.unshare(mix, voice);
    voice.seeks++;
  }
  voice.state = 'fading';
  const from = at ?? nowFor(mix, voice);
  if (voice.back !== null && from < voice.back.at) voice.back = null;
  voice.out = {
    from: 1,
    at: from,
    ...(voice.arc === null ? {} : { arcPart: arcFadePart(mix, voice, from) }),
    over,
    rest: opts.at === 'rest',
    deadline: opts.deadline,
  };
  if (at === undefined && dozes(mix)) voice.out.waking = true;
  if (opts.back) voice.out.back = true;
  if (opts.opening) voice.out.opening = true;
  if (opts.stays) {
    voice.out.stays = true;
    voice.out.soon = voice.soonest;
    voice.out.late = voice.latest;
  }
  if (opts.authored) {
    voice.out.authored = true;
    trackEndFit(mix, voice);
  }
  if (opts.host) voice.out.host = true;
  if (opts.ran) voice.out.ran = true;
  rememberFade(mix, voice, voice.out, opts.afterWrites === true || at === undefined);
  cutMoved(mix, voice);
  noted(mix, voice);
  // A fade at rest, from a voice's start, or of a voice yet to start takes it off its lane.
  if (opts.at === 'rest' || opts.back || waiting) mix.lanes?.invalidate();
  else mix.lanes?.refill();
  if (voice.out.waking) doze(mix, voice);
  const end = from + over;
  if (
    !opts.deferEnd &&
    opts.at !== 'rest' &&
    (over === 0 || (opts.authored && mix.sampled >= end))
  ) {
    if (opts.stays) stay(mix, voice, end);
    else if (voice.arc !== null) retireArc(mix, voice, end);
    else retire(mix, voice, end);
  }
  return true;
}

/**
 * Keeps a voice faded at the end of its passes with its owner, live and quiet, rather than letting
 * it leave; the owner, where it holds no child still playing, leaves at `at`, or stays quiet in
 * turn where an owner holds it.
 */
export function stay<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, at: number): void {
  voice.state = 'live';
  voice.returnFrom = Infinity;
  mix.lanes?.refill();
  const owner = voice.owner as Voice<I, O>;
  if (owner.state === 'done') return;
  // At an instantaneous natural exit this child has just stopped playing, even if its clock
  // comes back before the frame ends.
  const crossed = voice.out?.ran === true && voice.out.over === 0;
  const now = crossed ? at : nowSoFar(mix);
  if (keeps(owner, now, crossed ? voice : undefined) || lingers(owner, at)) {
    if (owner.fitting !== null && !voice.skipped) refit(mix, owner, at, false, true);
  } else release(mix, owner, at);
}

/**
 * Lets an owner holding no child still playing leave at `at`; under history one an owner holds
 * stays with it instead, quiet while its children are.
 */
export function release<I, O>(mix: Mixer<I, O>, owner: Voice<I, O>, at: number): void {
  if (owner.owner !== null && owner.state === 'live' && mix.holdsQuiet) {
    closed(mix, owner);
    beginFade(mix, owner, { over: 0, stays: true, ran: true }, at);
  } else retire(mix, owner, at);
}

/**
 * A live span whose coast `now` has reached plays there, though no child leaving released it: one
 * whose children froze after their passes stays on, and `release` never runs for it.
 */
export function coasted<I, O>(mix: Mixer<I, O>, span: Voice<I, O>, now: number): void {
  if (span.fitting === null || span.state !== 'live' || span.passed) return;
  const h = span.holding;
  if (h === null || h.kids === 0 || h.played !== h.kids) return;
  const coast = markOf(mix, span, 'coast');
  if (coast !== undefined && coast <= now) closed(mix, span);
}

/**
 * A span takes no more children: it has played, at its coast, where every child it held played
 * and it has one. Before this a late child could still join its budget and be cut short. One that
 * `leaves` before its coast settles as it leaves.
 */
function closed<I, O>(
  mix: Mixer<I, O>,
  owner: Voice<I, O>,
  leaves = Number.POSITIVE_INFINITY,
): void {
  const h = owner.holding;
  if (h === null || owner.fitting === null || h.kids === 0 || h.played !== h.kids) return;
  const coast = markOf(mix, owner, 'coast');
  const at = coast === undefined ? leaves : Math.min(coast, leaves);
  if (Number.isFinite(at)) owner.play(true, at, mix.transport.seq, mix.transport.seekEffects);
}

/**
 * Turns a fading voice around: it climbs back from where its fade out had got to, up the same
 * curve, at the whole curve per `over` ms. A fade waiting for rest is taken back at once. A voice
 * not fading is left as it is.
 */
export function beginRise<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  opts: { over?: number },
): boolean {
  if (opts.over !== undefined) rampTime(opts.over);
  const out = voice.out;
  if (voice.state !== 'fading' && voice.outSet) {
    // A fade set ahead and not begun is taken back, and the weight never moved.
    voice.outAt = Number.POSITIVE_INFINITY;
    voice.outOver = Number.NaN;
    voice.outSet = false;
    cutMoved(mix, voice);
    noted(mix, voice);
    return true;
  }
  if (voice.state !== 'fading' || out === null) return false;
  const at = nowFor(mix, voice);
  const over = fadeMsFor(mix, opts.over ?? voice.fade.in ?? voice.fade.out ?? 0);
  const left = out.rest || out.over === 0 ? 1 : 1 - (at - out.at) / out.over;
  const from = clampWeight(left);
  // A voice faded before its start waits for it again, as a seek back finds it.
  const waiting =
    Number.isNaN(mix.sampled) ||
    !starts(voice, voice.owner === null ? at : ownerReading(voice.owner, at), at);
  voice.out = null;
  voice.outAt = Number.POSITIVE_INFINITY;
  voice.outOver = Number.NaN;
  voice.outSet = false;
  if (out.rest) {
    if (mix.projecting) voice.restEpoch++;
    if (voice.restedRecords !== null)
      for (const record of voice.restedRecords) {
        if (mix.opts.history !== undefined && !mix.projecting) {
          const cut = { seq: mix.transport.seq, strict: false };
          const reach = mix.transport.memoryFrom();
          const kept =
            record.rests?.filter(
              ([, until, seq, early]) => until >= reach && within(cut, seq, early),
            ) ?? [];
          const early = beforeRead(mix);
          const last = kept.at(-1);
          if (
            last?.[0] !== record.restedAt ||
            last[1] !== at ||
            last[2] !== cut.seq ||
            last[3] !== early ||
            last[4] !== record.restedSeq
          )
            kept.push([record.restedAt, at, cut.seq, early, record.restedSeq]);
          record.rests = kept;
        }
        record.restedAt = Number.NaN;
        record.restedSeq = Number.POSITIVE_INFINITY;
      }
    voice.restedRecords = null;
    voice.restedCount = 0;
  }
  voice.state = waiting ? 'pending' : voice.stateAt(at) === 'frozen' ? 'frozen' : 'live';
  if (waiting) voice.begunSeq = Number.POSITIVE_INFINITY;
  const unseen = waiting && !voice.freezesBefore;
  if (!out.rest) {
    // As the fade out held it, or the weight would jump as the voice turns around.
    const gain = riseWeight(voice.back, voice.ease, heldBy(out, at));
    voice.back =
      !unseen && over > 0 && (from < 1 || gain < 1)
        ? { from, at, over, waking: dozes(mix), ...(gain === 1 ? {} : { gain }) }
        : null;
  }
  // Its fade in stood still from where the fade out began, and climbs on from where it stood.
  const fadeIn = voice.fade.in ?? 0;
  if (fadeIn > 0 && !out.rest && !unseen) voice.stalls = stalled(voice.stalls, out.at, at);
  if (waiting) changed(mix, voice);
  // One faded before its start and raised after it begins now, as it would have unfaded.
  else if (voice.begunSeq === Number.POSITIVE_INFINITY) begin(mix, voice, mix.sampled);
  cutMoved(mix, voice);
  noted(mix, voice);
  if (waiting) mix.lanes?.invalidate();
  else mix.lanes?.refill();
  if (voice.back?.waking) doze(mix, voice);
  return true;
}

/**
 * Fades a voice out from mix time `at`: ahead, it plays untouched until then and begins its fade
 * exactly there; at or behind now, the fade began then and is partway.
 */
export function fadeAt<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  at: number,
  over: number | undefined,
): boolean {
  if (voice.state === 'done' || voice.state === 'fading') return false;
  const now = nowSoFar(mix);
  if (at <= now) {
    // Not before it started; one yet to start fades from `at`, as from now.
    const from = voice.state === 'pending' ? at : Math.max(startedAt(voice, now), at);
    const changed = beginFade(
      mix,
      voice,
      { over, authored: true, host: true, afterWrites: from === now },
      from,
    );
    mix.stir();
    return changed;
  }
  voice.outAt = at;
  voice.outOver = over ?? Number.NaN;
  voice.outSet = true;
  trackEndFit(mix, voice);
  cutMoved(mix, voice);
  noted(mix, voice);
  return true;
}

/**
 * Brings back a voice kept quiet past its passes, its clock back in them by mix time `now`: it
 * climbs from nothing over the fade it left over, from when its clock reached them.
 */
export function rouse<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, now: number): void {
  const out = voice.out as Ramp;
  const at = Math.max(out.at + out.over, cameBack(voice, now));
  const over = fadeMsFor(mix, out.over);
  voice.out = null;
  voice.back = over > 0 ? { from: 0, at, over } : null;
  cutMoved(mix, voice);
  noted(mix, voice);
  mix.lanes?.refill();
}

/**
 * The mix time by `now` its clock came back into its passes: where it ran in across the edge it
 * runs from, or, already in them there, at its anchor, where a seek or a rate change put it.
 */
function cameBack<I, O>(voice: Voice<I, O>, now: number): number {
  const back = voice.backs !== (voice.owner !== null && turnedBack(voice));
  const ran = voice.reaches(back ? voice.span + voice.latest : voice.soonest);
  const anchor = voice.owner === null ? voice.anchorNow : mixTime(voice.owner, voice.anchorNow);
  return Math.min(now, Math.max(ran, anchor));
}

/** What a child leaving tells its owner of when the owner coasts. */
function leaving<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): void {
  const h = (child.owner as Voice<I, O>).holding as Holding<Voice<I, O>>;
  if (!child.cueBoundary)
    h.left(child.passed ? markOf(mix, child, 'coast') : undefined, child.doneSeq, doneEarly(child));
  // Without history nothing seeks back; with it, nothing seeks behind the oldest frame it keeps.
  const t = mix.transport;
  h.trim(
    t.history === undefined
      ? Number.POSITIVE_INFINITY
      : (t.frames.at(t.keepsFrom())?.seq ?? Number.NEGATIVE_INFINITY),
  );
}

/** Removes a voice, recording that it left at `at`, default now. */
export function retire<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  at?: number,
  reading?: number,
): void {
  const now = nowSoFar(mix);
  const date = at ?? now;
  if (reading === undefined && voice.owner !== null) {
    const read = playedReading(mix, voice, 'end', date);
    const local = typeof read === 'number' ? read : ownerReadingAt(voice.owner, date);
    if (Number.isFinite(local)) reading = local;
  }
  if (voice.holding === null) mix.lanes?.touch(voice);
  const motion = voice.motion;
  const out = voice.out;
  if (
    voice.holding !== null &&
    voice.fitting === null &&
    voice.arc === null &&
    out !== null &&
    !out.ran
  )
    voice.out = { ...out, ownerEnd: ownerEnd(mix, voice, startOf(voice, true), true) ?? Infinity };
  if (voice.state !== 'done') mix.due.retired(voice);
  end(voice);
  mix.gpuRetired?.(voice);
  if (motion !== undefined && mix.owner !== null) {
    motion.playOff(mix.owner, voice.id, voice.named?.list ?? null);
    if (mix.opts.history !== undefined) motion.leftBehind(mix.owner, voice.id);
  }
  scoreTouched(mix, voice);
  // The record its setting last wrote to, which a retired voice no longer calls for.
  voice.keepOn = null;
  voice.restedRecords = null;
  mix.retired.push(voice);
  // Another mix's voice has the patch from here, so this one's runs are saved as they stand.
  if (motion !== undefined && mix.owner !== null && motion.pagedBy !== mix.owner)
    mix.owner.archive(voice.id);
  mix.markIx.touch(mix, voice);
  voice.doneAt = date;
  voice.doneReading = reading;
  voice.leftOn = paceUpTo(mix.pace, voice.doneAt);
  voice.decidedAt = now;
  voice.doneSeq = mix.transport.seq;
  voice.doneDrop = mix.transport.dropOrder;
  noteDone(voice, beforeRead(mix));
  // The frames up to this one showed it, though its fade ended before: it leaves the list now.
  mix.transport.settle();
  closed(mix, voice, voice.doneAt);
  voice.play(false, voice.doneAt, voice.doneSeq, mix.transport.seekEffects);
  voice.resolve(mix.transport.seekEffects);
  // An owner takes what it holds with it, and leaves with its last child; one staying quiet
  // after its fade left where the fade ended, as it would have without history.
  if (voice.holding !== null)
    for (const child of [...voice.holding.children])
      if (child.state !== 'done') {
        const out = child.out;
        const quiet = out !== null && out.stays === true ? out.at + out.over : Infinity;
        retire(mix, child, Math.min(voice.doneAt, quiet));
      }
  if (voice.owner !== null) {
    const span = voice.owner;
    const h = span.holding as Holding<Voice<I, O>>;
    const landed = lastChildReading(span, voice.doneAt, voice.doneReading);
    if (landed !== undefined && !voice.cueBoundary) {
      const last = h.lastExit;
      if (
        last?.seq !== voice.doneSeq ||
        last.at < voice.doneAt ||
        (last.at === voice.doneAt &&
          (landed - last.read) * headed(span.owner ?? span, voice.doneAt, false) > 0)
      )
        h.lastExit = { seq: voice.doneSeq, at: voice.doneAt, read: landed };
    }
    leaving(mix, voice);
    const owner = orphan(voice, now);
    if (owner !== null && !lingers(owner, voice.doneAt)) {
      const last = h.lastExit;
      const same = last?.seq === voice.doneSeq && last.at === voice.doneAt;
      retire(mix, owner, voice.doneAt, same ? last.read : landed);
    }
    // A child the fit skipped had no time in it, so the rest of the fit stands: fitting again
    // between siblings skipped together would play the ones still to leave. One running back keeps
    // the layout it runs back over, where a fit would pull in to now a child still behind its clock.
    else if (
      span.fitting !== null &&
      span.state !== 'done' &&
      !voice.skipped &&
      heading(span, now, true) >= 0
    ) {
      const historical = voice.out?.authored === true;
      leftAt(span, voice, voice.doneAt, historical);
      refit(mix, span, voice.doneAt, historical, true);
    }
  }
}
