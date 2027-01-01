import type { Motions } from '../../values/motion/motions.js';
import { noteControls, releasing } from '../history/history.js';
import { beforeRead } from '../history/seek/cut.js';
import { Masked } from '../history/seek/masked.js';
import { type PlacementOp, placementCall } from '../history/seek/places.js';
import { settleOutstanding } from '../history/tape/outstanding.js';
import { placementOp, rememberPlacement } from '../history/tape/placement-ops.js';
import { forkStaggers, record, taping, unplayable } from '../history/tape/tape.js';
import { forgetEarlySubject } from '../mix/debug/early-reads.js';
import type { Mixer } from '../mix/mixer.js';
import { nextFrame } from '../mix/move.js';
import { prunePlaces } from '../mix/plot.js';
import { refuseInRead } from '../mix/refuse.js';
import { unread } from '../mix/signals/blend.js';
import type { Subject } from '../subject/subject.js';
import { leaveVoice, unrecord } from './fade.js';
import { goneIndex } from './gone/gone.js';
import { sameSubject } from './gone/lives.js';
import { headOf, unlink } from './records/chain.js';
import { unkey, unmeet } from './records/held.js';
import { dropFromPlayed } from './stagger/strays.js';
import type { Voice } from './voice.js';

const maskedPoses = new WeakSet<object>();

export function drop<I, O>(this: Mixer<I, O>, subject: I, recorded?: PlacementOp): void {
  refuseInRead(this, 'drop');
  this.attached();
  if (this.transport.outstanding !== null && !this.projecting) settleOutstanding(this, subject);
  forkStaggers(this);
  const transport = this.transport;
  recorded ??= placementOp(this, 'drop', subject);
  if (recorded !== undefined && !this.replaying) recorded.index = this.places?.at.get(subject);
  const superseded = recorded?.superseded === true;
  transport.hushed++;
  try {
    this.frame = nextFrame();
    const head = headOf(this, subject);
    // Nothing that kept this head, such as `pull`'s remembered list, may take it as current again.
    if (head !== undefined) unlink(this, head);
    const chained = this.chains.get(subject);
    if (chained !== undefined && !this.projecting) this.probes?.release(chained);
    // A number a seek carried over is released even where its chain is not linked since.
    const slot = this.chains.get(subject)?.slot ?? -1;
    if (slot >= 0 && this.lanes !== null) this.lanes.release(slot);
    // A read ahead's copy reads the live mix's poses, and so hides one where the mix deletes it.
    if (this.projecting && !maskedPoses.has(this)) {
      this.lastPoses = new Masked(this.lastPoses);
      maskedPoses.add(this);
    }
    // A read's copy shares its indices, so it hides the subject from its own view instead.
    if (this.projecting && this.places !== null && !superseded)
      this.places = this.places.without(subject, transport.now);
    if (!this.projecting) {
      const places = this.places;
      if (places !== null) {
        this.placeRevision++;
        if (superseded) {
          if (slot >= 0) places.forgot(slot);
        } else if (this.opts.history === undefined || Number.isNaN(transport.now))
          places.drop(subject);
        else {
          prunePlaces(this);
          places.drop(subject, {
            seq: transport.seq,
            t: transport.now,
            early: beforeRead(this),
            dropOrder: transport.dropOrder,
          });
        }
      }
      this.unmet?.(subject);
      this.pullTrail?.forget(subject);
    }
    this.lastPoses.delete(subject);
    this.restStamps?.delete(subject);
    if (chained !== undefined) this.chained--;
    this.chains.delete(subject);
    forgetEarlySubject(this, subject);
    if (this.opts.history === undefined) this.unnumbered?.delete(subject);
    this.stir();
    // A record of it is only in a voice over every subject, one naming it, or one gone; a ramp out
    // of a voice that does not name it is in `parters`, and a patch's own state in `motions`.
    const kept = releasing(this);
    for (const voice of this.general) {
      if (slot >= 0 && !this.projecting) voice.bound?.reads?.delete(slot);
      this.dropIn(voice, subject, kept);
    }
    const named = this.named.get(subject);
    if (named !== undefined) for (const voice of [...named]) this.dropIn(voice, subject, kept);
    const gone = goneIndex(this);
    for (const voice of gone.general) this.dropIn(voice, subject, kept);
    const goneNaming = gone.named.get(subject);
    if (goneNaming !== undefined) for (const voice of goneNaming) this.dropIn(voice, subject, kept);
    this.named.forget(subject);
    gone.named.forget(subject);
    if (this.owners !== null) for (const voice of this.owners) this.dropIn(voice, subject, kept);
    for (const voice of this.parters) {
      this.dropIn(voice, subject, kept);
      if (voice.parts?.size === 0) voice.parts = null;
      if (voice.parted?.size === 0) voice.parted = null;
      if (voice.parts === null && voice.parted === null) this.parters.delete(voice);
    }
    dropFromPlayed(this, subject, kept);
    if (this.opts.history === undefined && this.dozed !== null) {
      const wakes = this.dozed;
      let next = 0;
      for (const wake of wakes)
        if (!sameSubject(wake.subject, subject) || wake.motion.holds(subject)) wakes[next++] = wake;
      wakes.length = next;
      if (next === 0) this.dozed = null;
    }
    if (taping(this)) recordDrop(this, subject);
  } finally {
    transport.unhush();
  }
}

/** Lets `voice` go of a dropped subject. Methods rather than closures, so a drop makes neither. */
export function dropIn<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  kept: ReturnType<typeof releasing>,
): void {
  // Asked once: a copy's or a sought voice's store makes the record it is asked for.
  const held = voice.subjects.get(subject) as Subject<unknown> | undefined;
  leaveVoice(this, voice, subject, held, true, true);
  if (held === undefined) voice.subjects.delete(subject);
  else {
    const out = voice.out;
    unrecord(this, voice, subject, held);
    if (voice.out !== out) noteControls(this, voice);
  }
  if (!this.projecting) unkey(this, voice, subject);
  unmeet(this, voice, subject, held);
  if (!this.projecting) this.forgot?.(voice, subject);
  if (voice.motion !== undefined) this.releaseIn(voice.motion, subject, kept);
  if (voice.motionLoan?.velocities.has(subject)) {
    const velocities = new Map(voice.motionLoan.velocities);
    velocities.delete(subject);
    voice.motionLoan = { velocities, rotations: voice.motionLoan.rotations };
  }
  voice.parts?.delete(subject);
  voice.parted?.delete(subject);
  if (voice.blend !== null) unread(voice.blend.of, subject);
}

// A motion patch's state is the live mix's alone: a read ahead cannot start a subject afresh in it.
export function releaseIn<I, O>(
  this: Mixer<I, O>,
  motion: Motions<I>,
  subject: I,
  kept: ReturnType<typeof releasing>,
): void {
  if (this.projecting) {
    const owner = motion.owner ?? motion.pagedBy;
    if (owner !== null && owner !== this.playedBy) return;
    if (motion.holds(subject)) unplayable('a drop of a subject a motion patch holds');
    return;
  }
  if (!motion.heldOutside(subject, this.owner)) releaseMotion(this, motion, subject, kept);
}

export function releaseMotion<I, O>(
  mix: Mixer<I, O>,
  motion: Motions<I>,
  subject: I,
  kept: ReturnType<typeof releasing>,
): void {
  motion.release(subject, ...kept);
  if (kept[0] !== undefined && motion.released.length !== 0) mix.releasedMotions.add(motion);
}

function recordDrop<I, O>(mix: Mixer<I, O>, subject: I): void {
  const call = placementCall(mix.slot, subject);
  const entry: PlacementOp = { kind: 'drop', slot: mix.slot, owner: call, call };
  call.made = record(mix, 'drop', (stage) => {
    const target = stage.mix(mix);
    if (target !== undefined) (drop<I, O>).call(target, subject, entry);
  });
  if (call.made !== undefined) rememberPlacement(mix, entry);
}
