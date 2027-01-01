import type { Columns, ProbeOptions } from '../../types.js';
import { laneOwnerWeights } from '../fold/weigh.js';
import { projectAll, projectStopped } from '../history/tape/project.js';
import { pull as pullAll } from '../lanes/pull/pull.js';
import type { Subject } from '../subject/subject.js';
import { enter, leave, saveRead } from './aside.js';
import { readEarly } from './debug/early-reads.js';
import { copyHeld, HeldPoses } from './held-poses.js';
import type { Mixer } from './mixer.js';
import { takeBalls } from './signals/bound.js';
import { reading, readLive, roleCopy } from './signals/reading.js';
import { stampRest } from './signals/rests.js';
import { outdate } from './touch.js';

export function probe<I, O>(this: Mixer<I, O>, subject: I, out?: O, opts?: ProbeOptions): O {
  const copy = roleCopy(this);
  if (copy !== undefined) return copy.probe(subject, out, opts);
  if (opts !== undefined) {
    if (opts.role !== undefined) opts.roleWeights?.clear();
    else if (opts.roleWeights !== undefined)
      throw new Error('blits: a probe takes roleWeights only with the role they are for');
  }
  // A watcher sees the host's own reads, not those made inside another.
  const watched = this.watching !== null && this.readDepth === 0 && reading.mix === null;
  // A live role probe with a role to read is served by copies; one with none, or before the first
  // sync, is its rest pose, read below inside the same read frame as every other probe.
  const copied =
    opts?.role !== undefined && !this.projecting && !Number.isNaN(this.now) && this.roleVoices > 0;
  if (copied) {
    const projection = this.dropped
      ? projectStopped(this, opts)
      : projectAll(this.transport, this.now, undefined, undefined, opts, 'engine').of<
          I,
          O,
          unknown
        >(this);
    const alone = projection.probe(subject, out);
    if (watched) this.watching?.probed(subject, alone, opts.role);
    return alone;
  }
  const restore = saveRead(this);
  // A callback's read is not the host's: a change made after it still shows in this frame.
  const outer = reading.mix;
  const hostRead = opts?.role === undefined && restore === undefined && outer === null;
  const looked = this.looked;
  if (hostRead) this.looked = true;
  const kept = reading.kept;
  const resume = reading.copies !== null && !this.projecting ? readLive() : null;
  const sentVoice = this.sending.voice;
  const sentSubject = this.sending.subject;
  reading.mix = this;
  const aside = this.aside;
  this.aside = restore !== undefined && enter(this, subject);
  // Only a host's own probe of a gridded mix keeps its pose: one from inside a read may see a
  // setting saved for it, and an ungridded mix moves every frame.
  const holds =
    restore === undefined &&
    !this.projecting &&
    ((this.clock.grids?.current.grid ?? 0) > 0 || (this.grids?.current.grid ?? 0) > 0);
  let pose: O;
  this.readDepth++;
  try {
    if (opts?.role !== undefined) {
      const head = this.projecting ? this.linked(subject) : null;
      pose = roleOf(this, subject, out ?? this.pose(), head, opts.role, opts.roleWeights);
    } else {
      const head = this.linked(subject);
      if (holds && this.heldPoses === null) this.heldPoses = new HeldPoses();
      // Lanes serve a laned subject's held frame from their last fill already.
      const poses = holds && head !== null && !this.linkedLaned ? this.heldPoses : null;
      const epoch = poses === null ? -1 : poses.epochOf(this);
      const held = poses === null ? undefined : poses.at(head as Subject<unknown>, epoch);
      if (held !== undefined) pose = copyHeld(this, held, out ?? this.pose());
      else {
        const laned = this.linkedLaned;
        const folded = this.foldWith(subject, out ?? this.pose(), head, laned, false);
        pose = (
          this.bounded.length === 0 ? folded : this.clamp(folded as Record<string, unknown>)
        ) as O;
        if (poses !== null && !Number.isNaN(this.sampled))
          poses.hold(this, head as Subject<unknown>, pose as Record<string, unknown>, epoch);
      }
      if (!this.aside) this.keep(subject, pose, out, head);
      // Read from inside a move, a voice it has yet to reach still stands where the last frame left it.
      else if (this.moving) outdate(this, head);
      if (head === null && Number.isNaN(this.sampled) && !this.projecting) readEarly(this, subject);
      // Keep the host's delivered rest state, including poses served by lanes.
      if (outer === null && this.readDepth === 1) stampRest(this, subject, pose);
      if (this.owners !== null && head !== null) laneOwnerWeights(this, subject, head.slot);
    }
  } catch (error) {
    if (hostRead) this.looked = looked;
    throw error;
  } finally {
    this.aside = aside;
    if (restore !== undefined) {
      leave(this);
      restore();
    }
    reading.kept = kept;
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.mix = outer;
    if (resume !== null) resume();
    // `endRead` called on every probe cost `tween` 10,000×1 16 B a probe on some machines, ~160 kB
    // a frame (`bench/runs/2026-12-08-probe-endread-guarded.tsv`): call it only with a wake to give.
    if (this.readDepth === 1 && this.unwoken) this.endRead();
    else this.readDepth--;
  }
  if (watched) this.watching?.probed(subject, pose, opts?.role);
  return pose;
}

/**
 * One role's blend alone over the rest pose, at the weights the whole fold gives its members, read
 * through the general path and keeping nothing a probe keeps for later frames.
 */
function roleOf<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  out: O,
  head: Subject<unknown> | null,
  role: string,
  weights?: Map<number, number>,
): O {
  const rest = mix.foldWith(subject, out, null, false, false);
  const chain = head === null || head.version === mix.version ? head : mix.chain(subject);
  const pose =
    chain === null || mix.roleVoices === 0
      ? rest
      : mix.foldRoles(
          subject,
          rest as Record<string, unknown>,
          chain,
          false,
          false,
          undefined,
          -1,
          role,
          weights,
        );
  return (mix.bounded.length === 0 ? pose : mix.clamp(pose as Record<string, unknown>)) as O;
}

export function pull<I, O>(this: Mixer<I, O>, subjects: Iterable<I>, into: Columns<O>): void {
  const copy = roleCopy(this);
  if (copy !== undefined) {
    copy.pull(subjects, into);
    return;
  }
  const { watching } = this;
  const read = this.readDepth === 0 && reading.mix === null ? watching?.pulled : undefined;
  const restore = saveRead(this);
  const { kept, horizon } = reading;
  const outer = reading.mix;
  const resume = reading.copies !== null && !this.projecting ? readLive() : null;
  const sentVoice = this.sending.voice;
  const sentSubject = this.sending.subject;
  reading.mix = this;
  try {
    if (this.balls.length > 0 && this.ballsAt !== this.frame) takeBalls(this);
    pullAll(this, subjects, into, restore === undefined && outer === null, read);
  } finally {
    restore?.();
    reading.kept = kept;
    reading.horizon = horizon;
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.mix = outer;
    if (resume !== null) resume();
    if (this.readDepth === 0 && this.unwoken) this.wakeAfterRead();
  }
}
