import { insertByAt } from '../../../values/motion/laws/changes.js';
import {
  type Change,
  type MotionOwner,
  sameClock,
  stampEvent,
} from '../../../values/motion/laws/stretch.js';
import type { Motions } from '../../../values/motion/motions.js';
import type { releasing } from '../../history/history.js';
import { pageOut } from '../../history/paging.js';
import { beforeRead, clockOf } from '../../history/seek/cut.js';
import { forkEnded } from '../../history/tape/stagger-branches.js';
import { forkStaggers, record, taping, unplayable } from '../../history/tape/tape.js';
import type { Mixer } from '../../mix/mixer.js';
import { refuseInRead } from '../../mix/refuse.js';
import { reading } from '../../mix/signals/reading.js';
import type { Subject } from '../../subject/subject.js';
import { nowFor } from '../../time/now.js';
import { awaitProjectedWake, dozing, motionWake, motionWakeAt } from '../../time/transport/doze.js';
import { partAhead, unpart } from '../fade.js';
import { archiveRuns } from '../gone/revive.js';
import { slotOf } from '../records/chain.js';
import { probedSlot } from '../records/everyone.js';
import { startsOver } from '../replaces.js';
import type { Voice } from '../voice.js';
import { delayAhead, staggerKept } from './delay.js';
import type { StrayMotions } from './stray-motions.js';

const askingLeast = new WeakSet<object>();

/** The fewest entries of motions that left before they are looked over for ones to let go. */
const SWEEP = 32;

/**
 * Every motion patch a mix has played that is still held somewhere, as its runs can outlive its
 * voices. One a live voice plays is found in `playing`, and is filed here, weakly, only as it leaves.
 * A plain list of references, lighter than a `StraySubjects`, which adds a table entry and a registry cell
 * to each. So one that left twice is listed twice, and one collected stays as an empty reference, until
 * the list doubles or is next iterated.
 * A read ahead's copy shares the live mix's, its own `playing` being empty.
 */
export class PlayedMotions<I> {
  private left: WeakRef<Motions<I>>[] = [];
  /** How long `left` was once last swept: it repeats nothing up to there. */
  private swept = 0;

  constructor(private readonly playing: ReadonlyMap<Motions<I>, number>) {}

  /** Files a motion no live voice plays. */
  add(motion: Motions<I>): void {
    this.left.push(motion.filing?.motion ?? new WeakRef(motion));
    if (this.left.length >= Math.max(SWEEP, this.swept * 2)) this.sweep();
  }

  /** Lets go of repeats and of motions collected, in a list of its own, as the old one may be being read. */
  private sweep(): void {
    const seen = new Set<Motions<I>>();
    const kept: WeakRef<Motions<I>>[] = [];
    for (const ref of this.left) {
      const motion = ref.deref();
      if (motion === undefined || seen.has(motion)) continue;
      seen.add(motion);
      kept.push(ref);
    }
    this.left = kept;
    this.swept = kept.length;
  }

  /**
   * Each once, as long as nothing is cued or leaves meanwhile: a motion cued again before its turn would be
   * missed, and one leaving after its turn given twice. A caller that runs host code in its loop copies this first.
   */
  *[Symbol.iterator](): IterableIterator<Motions<I>> {
    yield* this.playing.keys();
    if (this.left.length !== this.swept) this.sweep();
    const left = this.left;
    const count = left.length;
    let gone = 0;
    for (let i = 0; i < count; i++) {
      const motion = (left[i] as WeakRef<Motions<I>>).deref();
      if (motion === undefined) gone++;
      else if (!this.playing.has(motion)) yield motion;
    }
    if (gone > count / 2 && this.left === left) this.sweep();
  }
}

/** Lets a dropped subject go from the motions its voices did not lead `drop` to. */
export function dropFromPlayed<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  kept: ReturnType<typeof releasing>,
): void {
  if (!mix.projecting) {
    mix.strays.drop(mix, subject, kept);
    return;
  }
  // A read ahead's own voices leave without filing in the live mix's strays, so it asks every motion.
  for (const patch of mix.playedMotions) mix.releaseIn(patch, subject, kept);
}

/** Removes a motion voice from its mix’s playing count. */
export function unplay<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const motion = voice.motion;
  if (motion === undefined) return;
  const left = (mix.playing.get(motion) ?? 1) - 1;
  if (left <= 0) {
    mix.playing.delete(motion);
    if (!mix.projecting) mix.playedMotions.add(motion);
    return;
  }
  mix.playing.set(motion, left);
}

/**
 * What a motion patch asks of the mix playing it, by its voice's id. It holds the mix weakly, so a
 * patch the host keeps does not keep a mix it has let go of alive; a retired voice's patch no
 * longer asks.
 */
export function motionOwner<I, O>(mix: WeakRef<Mixer<I, O>>): MotionOwner {
  return {
    frame(id, subject, waiting) {
      const m = mix.deref();
      if (m === undefined) return Number.NaN;
      const copy = reading.copies?.get(m) as Mixer<I, O> | undefined;
      const stood = copy ?? m;
      const v = cuedById(stood, id);
      return v === undefined ? Number.NaN : frameOf(stood, v, subject as I, waiting);
    },
    back(id, subject) {
      const m = mix.deref();
      const v = m === undefined ? undefined : cuedById(m, id);
      if (m === undefined || v === undefined || v.state === 'done') return false;
      return v.directionAt(nowFor(m, v)) < 0 && m.aims(v, subject as I);
    },
    reaches(id, subject) {
      const m = mix.deref();
      const v = m === undefined ? undefined : cuedById(m, id);
      return m !== undefined && v !== undefined && v.state !== 'done' && m.aims(v, subject as I);
    },
    parted(id, subject) {
      const m = mix.deref();
      return m !== undefined && cuedById(m, id)?.parted?.has(subject as I) === true;
    },
    firstTime(id, subject) {
      const m = mix.deref();
      const v = m === undefined ? undefined : cuedById(m, id);
      return m === undefined || v === undefined ? undefined : firstTime(m, v, subject as I);
    },
    clock() {
      const m = mix.deref();
      return m === undefined ? undefined : clockOf(m.transport);
    },
    least(id, subject, hold) {
      const m = mix.deref();
      if (m === undefined) return Number.POSITIVE_INFINITY;
      let v = cuedById(m, id);
      // Asked of the last to leave first, so from the end.
      for (let i = m.gone.length - 1; v === undefined && i >= 0; i--)
        if (m.gone[i]?.id === id) v = m.gone[i];
      const held = v?.subjects.get(subject as I);
      if (v === undefined || held?.reaches === false || v.named?.has(subject as I) === false)
        return Number.POSITIVE_INFINITY;
      if (m.opts.history === undefined && v.state === 'done') return Number.POSITIVE_INFINITY;
      let delay = held?.delay ?? v.named?.delayOf(subject as I);
      if (delay === undefined && v.spec.stagger !== undefined && v.named === null) {
        // A delay already observed for another subject says nothing about this one.
        if (hold && !askingLeast.has(v)) {
          askingLeast.add(v);
          try {
            delay = delayAhead(m, v, subject as I, true);
          } catch {
            // Leave the stretch available. The first meeting can report the callback error.
          } finally {
            askingLeast.delete(v);
          }
        } else delay = staggerKept(m, v, subject as I);
        if (delay === undefined) return Number.NEGATIVE_INFINITY;
      }
      delay ??= 0;
      if (m.opts.history !== undefined) return m.horizonFor(v, delay, m.sampled);
      return v.state === 'done' ? Number.POSITIVE_INFINITY : v.elapsedAt(m.sampled) - delay;
    },
    now() {
      return mix.deref()?.now ?? Number.NaN;
    },
    since() {
      const m = mix.deref();
      const ms = m?.opts.history?.ms;
      return m === undefined || ms === undefined ? Number.POSITIVE_INFINITY : m.sampled - ms;
    },
    versionsFrom() {
      const m = mix.deref();
      return m !== undefined && m.transport.pager !== null
        ? Number.NEGATIVE_INFINITY
        : (m?.transport.keepsFrom() ?? Number.POSITIVE_INFINITY);
    },
    versionPageFrom() {
      const m = mix.deref();
      return m?.transport.pager != null ? m.transport.memoryFrom() : undefined;
    },
    firstFrame(at) {
      return mix.deref()?.transport.frames.firstAt(at)?.seq;
    },
    seq() {
      return mix.deref()?.transport.seq ?? Number.NaN;
    },
    early() {
      const m = mix.deref();
      return m !== undefined && beforeRead(m);
    },
    doze(id, motion, subject, change) {
      const m = mix.deref();
      const v = m === undefined || !dozing(m) ? undefined : cuedById(m, id);
      if (m === undefined || v === undefined) return false;
      m.dozed ??= [];
      const sleep = { id, elapsed: v.elapsedAt(m.sampled), at: change.at };
      change.sleep = sleep;
      m.dozed.push({
        ...sleep,
        motion: motion as unknown as Motions<I>,
        subject: subject as unknown as I,
        change,
      });
      m.waking = true;
      return true;
    },
    changed(id, motion, subject, change) {
      const m = mix.deref();
      if (m === undefined) return;
      if (taping(m)) recordChange(m, id, motion, subject, change);
      unshow(m, motion, subject as unknown as I);
      m.stir();
    },
    archive(id) {
      const m = mix.deref();
      if (m !== undefined) archiveRuns(m, id);
    },
    page(id, stream, subject, out) {
      const m = mix.deref();
      const ms = m?.opts.history?.ms;
      if (m === undefined || m.keys === null || ms === undefined) return;
      const from = Number.isNaN(m.sampled) ? m.sampled : m.transport.memoryFrom();
      pageOut(m, stream, id, m.keys.key(subject), out, (e) => e.data, from);
    },
    writable(motion, what) {
      const m = mix.deref();
      if (m?.playing.has(motion as Motions<I>)) refuseInRead(m, what);
    },
    beginRead(motion) {
      const m = mix.deref();
      if (m === undefined || !m.playing.has(motion as Motions<I>)) return false;
      m.readDepth++;
      return true;
    },
    endRead() {
      mix.deref()?.endRead();
    },
    playing(motion) {
      return mix.deref()?.playing.get(motion as Motions<I>) ?? 0;
    },
    replaced(motion, subject) {
      return (
        mix.deref()?.cued.some((v) => v.motion === motion && startsOver(v, subject as I)) === true
      );
    },
    covers(id, subject) {
      const m = mix.deref();
      const v = m === undefined ? undefined : cuedById(m, id);
      return v !== undefined && (v.named === null || v.named.has(subject as I));
    },
    strays<S>() {
      const m = mix.deref();
      // A motion's subjects are its mix's.
      return m === undefined || m.projecting ? undefined : (m.strays as unknown as StrayMotions<S>);
    },
    revive(id, subject) {
      const m = mix.deref();
      if (m === undefined) return Number.NaN;
      const v = cuedById(m, id);
      if (v === undefined) return Number.NaN;
      if (v.parted?.has(subject as I) !== true) return Number.NaN;
      forkStaggers(m);
      let delay: number;
      try {
        // Its record is gone until it is next read, so its stagger is asked here as it will be there,
        // and before it is back: a change the ask throws out of leaves it faded out.
        delay = delayAhead(m, v, subject as I, true);
      } catch (e) {
        forkEnded(m.transport);
        throw e;
      }
      unpart(m, v, subject as I);
      return timeIn(m, v, delay);
    },
  };
}

/**
 * A motion change to a subject its voice's record read at the time the clock stands at: let go of
 * that read now where nothing was read this frame, else at the next frame, so a probe this frame
 * keeps what it read and a clock held at that time still shows the change, as a seek there does.
 * The lanes, which keep a read in their rows rather than on the record, start a frame of their own
 * at the same moment, whether or not the record holds one. A laned read reaches the record only
 * when a later fill this frame settles it there, so with lanes the record is held back either way.
 */
function unshow<I, O>(m: Mixer<I, O>, motion: object, subject: I): void {
  const early = beforeRead(m);
  if (early) m.lanes?.restart();
  else m.unshown ??= new Set();
  for (const voice of m.cued) {
    if (voice.motion !== motion || voice.state === 'done') continue;
    const held = voice.subjects.get(subject);
    if (held === undefined) continue;
    if (early) {
      if (held.delta !== null && held.probed === m.sampled) held.delta = null;
    } else if (m.lanes !== null || (held.delta !== null && held.probed === m.sampled))
      m.unshown?.add(held);
  }
}

/**
 * At the start of a frame at mix time `at`: lets go of the reads `unshow` held back for it, and
 * has the lanes fill again, since a fill since the change may have kept those reads in its rows.
 */
export function letGo<I, O>(m: Mixer<I, O>, at: number): void {
  const list = m.unshown as Set<Subject<unknown>>;
  m.unshown = null;
  m.lanes?.restart();
  m.lanes?.refill();
  for (const held of list) if (held.probed === at) held.delta = null;
}

// Apart from `changed`, whose body would otherwise make this closure's context on every change.
function recordChange<I, O, S>(
  m: Mixer<I, O>,
  id: number,
  motion: Motions<S>,
  subject: S,
  change: Change,
): void {
  record(m, 'motion', (stage) => {
    const to = stage.mix(m);
    if (to === undefined) return;
    if (to !== m) return changeAhead(to, id, motion, subject, change);
    const v = cuedById(m, id) ?? m.gone.find((g) => g.id === id);
    const sleep = change.sleep ?? change.slept;
    const again = sameClock(
      change,
      change.at === undefined || sleep !== undefined ? { ...change, taped: change } : { ...change },
    );
    const own = (v?.motion as typeof motion | undefined) ?? motion;
    if (sleep === undefined) {
      again.wokeSeq = wakeFrame(change, m.seq);
      own.change(subject, again);
      return;
    }
    // A seek may land short of its wake, where it is asleep yet.
    again.at = sleep.at;
    again.dozing = true;
    delete again.wokeSeq;
    own.change(subject, again);
    m.dozed ??= [];
    m.dozed.push({ ...sleep, motion: own as never, subject: subject as never, change: again });
    m.waking = true;
  });
}

/** Translates a recorded wake frame to the replay's numbering. */
function wakeFrame(change: Change, seq: number): number | undefined {
  return change.wokeSeq === undefined ? undefined : seq + (change.wokeSeq - (change.seq ?? seq));
}

/**
 * A retarget or push the tape holds, made for a read ahead: kept on its transport for the patch
 * to apply as it reads, since the patch's own state is the live mix's.
 */
function changeAhead<I, O>(
  to: Mixer<I, O>,
  id: number,
  motion: object,
  given: unknown,
  change: Change,
): void {
  const subject = given as I;
  const v = cuedById(to, id);
  const slept = motionWake(to, change);
  const sleep = change.sleep;
  let at = slept?.lands ?? sleep?.at ?? change.at;
  if (v !== undefined) {
    const ramp = v.parts?.get(subject);
    if (ramp !== undefined && to.sampled - ramp.at >= ramp.over)
      partAhead(to, v, subject, to.sampled);
    const parted = v.parted?.has(subject) === true;
    if (parted) {
      unpart(to, v, subject);
      v.subjects.delete(subject);
      // The starting cut may already be after a release. The tape records whether it
      // actually left the write to open a run.
      if (
        change.opensRun === true &&
        to.transport.aheadRuns?.get(motion)?.get(subject) === undefined
      )
        freshAheadRun(to, motion as Motions<I>, subject);
    }
    if (at === undefined && (sleep === undefined || slept !== undefined)) {
      const frame = frameOf(to, v, subject);
      const back = parted ? timeIn(to, v, delayAhead(to, v, subject, false)) : frame;
      if (!Number.isNaN(frame)) at = frame;
      else if (!Number.isNaN(back)) at = back;
      else at = change.firstAt ?? firstTime(to, v, subject)?.at;
    }
  }
  if (slept === undefined && sleep !== undefined) {
    const life = to.transport.aheadRuns?.get(motion)?.get(subject)?.make;
    awaitProjectedWake(to, (mix, now) => {
      if (mix.transport.aheadRuns?.get(motion)?.get(subject)?.make !== life) return;
      const voice = cuedById(mix, id);
      const pending: Change = {
        ...change,
        sleep: undefined,
        slept: undefined,
        wokeSeq: undefined,
        at: sleep.at,
      };
      // Woken ahead, it lands after whatever was made before the wake.
      stampEvent(pending);
      const lands =
        voice === undefined
          ? pending.at
          : motionWakeAt({ change: pending, elapsed: sleep.elapsed }, voice, now);
      fileAhead(mix, motion, subject, pending, lands, undefined);
    });
    return;
  }
  fileAhead(to, motion, subject, change, at, slept);
}

/** A projected release ends the old run and starts the next life at its initial value. */
export function freshAheadRun<I, O>(to: Mixer<I, O>, motion: Motions<I>, subject: I): void {
  let run: ReturnType<typeof motion.fresh> | undefined;
  const transport = to.transport;
  const bySubject = new Map(transport.aheadRuns?.get(motion));
  bySubject.set(subject, { make: () => (run ??= motion.fresh(subject)), changes: [] });
  transport.aheadRuns = new Map(transport.aheadRuns);
  transport.aheadRuns.set(motion, bySubject);
}

function fileAhead<I, O>(
  to: Mixer<I, O>,
  motion: object,
  subject: I,
  change: Change,
  at: number | undefined,
  slept: Change['slept'],
): void {
  if (at === undefined || Number.isNaN(at))
    unplayable('a change to a motion made before its voice met the subject');
  const stamped = at;
  const c = sameClock(change, {
    at,
    to: change.to,
    x: change.x,
    v: change.v,
    seq: to.seq,
    ord: change.ord,
    wokeSeq: wakeFrame(change, to.seq),
    slept,
    asked: change.asked,
  });
  const transport = to.transport;
  const fresh = transport.aheadRuns?.get(motion);
  const previous = fresh?.get(subject);
  if (previous !== undefined) {
    const changes = [...previous.changes];
    insertByAt(changes, c, stamped);
    const bySubject = new Map(fresh);
    bySubject.set(subject, { make: previous.make, changes });
    transport.aheadRuns = new Map(transport.aheadRuns);
    transport.aheadRuns.set(motion, bySubject);
    return;
  }
  const made = to.transport.ahead;
  let bySubject = made.get(motion);
  if (bySubject === undefined) {
    bySubject = new Map();
    made.set(motion, bySubject);
  }
  const list = bySubject.get(subject) as Change[] | undefined;
  if (list === undefined) bySubject.set(subject, [c]);
  else insertByAt(list, c, stamped);
}

/** The voice in the list with this id, which is in id order. */
export function cuedById<I, O>(mix: Mixer<I, O>, id: number): Voice<I, O> | undefined {
  const cued = mix.cued;
  let lo = 0;
  let hi = cued.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const v = cued[mid] as Voice<I, O>;
    if (v.id === id) return v;
    if (v.id < id) lo = mid + 1;
    else hi = mid - 1;
  }
  return undefined;
}

/**
 * A subject's voice time at the latest frame, where a motion patch places an untimed change and a
 * `read` with no time; NaN until the voice has started and met the subject, and while the
 * subject's own time is still short of its stagger. A retired voice's patch no longer asks.
 */
export function frameOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  before = false,
): number {
  const held = voice.subjects.get(subject);
  if (held === undefined) {
    if (voice.sharing && probedSlot(voice, slotOf(mix, subject)))
      return timeIn(mix, voice, 0, before);
    const delay = mix.unheld?.(voice, subject);
    return delay === undefined ? Number.NaN : timeIn(mix, voice, delay, before);
  }
  if (!held.reaches || unmet(held)) return Number.NaN;
  return timeIn(mix, voice, held.delay, before);
}

/** The voice time at the latest frame of a subject staggered by `delay`; NaN before it has any. */
export function timeIn<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  delay: number,
  before = false,
): number {
  if (Number.isNaN(mix.sampled) || voice.unstarted(mix.sampled)) return Number.NaN;
  const t = voice.elapsedAt(mix.sampled) - delay;
  return t < 0 && !voice.beginless && !before ? Number.NaN : t;
}

function firstTime<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I) {
  if (!Number.isFinite(mix.sampled)) return undefined;
  const delay =
    voice.named === null
      ? delayAhead(mix, voice, subject, false)
      : (voice.named.delayOf(subject) ?? 0);
  const t = voice.elapsedAt(mix.sampled) - delay;
  return voice.beginless ? { at: t } : { at: Math.max(0, t), unclamped: t };
}

/** Whether a seek back put a record back from after its subject was first met, with no read since. */
export const unmet = (held: Subject<unknown>): boolean =>
  held.metSeq === Number.POSITIVE_INFINITY && Number.isNaN(held.probed);
