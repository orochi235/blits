import type { Columns } from '../../types.js';
import { laneOwnerWeights } from '../fold/weigh.js';
import { type PullRead, pull as pullAll } from '../lanes/pull/pull.js';
import { readEarly } from './debug/early-reads.js';
import type { Mixer } from './mixer.js';
import { reading } from './signals/reading.js';
import { stampRest } from './signals/rests.js';

export function probe<I, O>(this: Mixer<I, O>, subject: I, out?: O): O {
  this.looked = true;
  const restore = this.readDepth > 0 ? this.cued.map((voice) => voice.setting.save()) : undefined;
  const kept = reading.kept;
  const outer = reading.mix;
  const copies = reading.copies;
  if (copies !== null && !this.projecting) reading.copies = null;
  const sentVoice = this.sending.voice;
  const sentSubject = this.sending.subject;
  reading.mix = this;
  this.readDepth++;
  try {
    const head = this.linked(subject);
    const laned = this.linkedLaned;
    const folded = this.foldWith(subject, out ?? this.pose(), head, laned, false);
    const pose = (
      this.bounded.length === 0 ? folded : this.clamp(folded as Record<string, unknown>)
    ) as O;
    this.keep(subject, pose, out, head);
    if (head === null && Number.isNaN(this.sampled) && !this.projecting) readEarly(this, subject);
    // Kept where lanes serve it too: a later fill, after an input changed, is not this pose.
    stampRest(this, subject, pose);
    if (this.owners !== null && head !== null) laneOwnerWeights(this, subject, head.slot);
    return pose;
  } finally {
    // `endRead` called on every probe cost `tween` 10,000×1 16 B a probe on some machines, ~160 kB
    // a frame (`bench/runs/2026-12-08-probe-endread-guarded.tsv`): call it only with a wake to give.
    if (this.readDepth === 1 && this.unwoken) this.endRead();
    else this.readDepth--;
    if (restore !== undefined) {
      for (const setting of restore) setting();
    }
    reading.kept = kept;
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.mix = outer;
    if (copies !== null) reading.copies = copies;
  }
}

export function pull<I, O>(
  this: Mixer<I, O>,
  subjects: Iterable<I>,
  into: Columns<O>,
  read?: PullRead<I>,
): void {
  this.looked = true;
  const restore = this.readDepth > 0 ? this.cued.map((voice) => voice.setting.save()) : undefined;
  const kept = reading.kept;
  const outer = reading.mix;
  const copies = reading.copies;
  if (copies !== null && !this.projecting) reading.copies = null;
  const sentVoice = this.sending.voice;
  const sentSubject = this.sending.subject;
  reading.mix = this;
  try {
    pullAll(this, subjects, into, read);
  } finally {
    if (restore !== undefined) {
      for (const setting of restore) setting();
    }
    reading.kept = kept;
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.mix = outer;
    if (copies !== null) reading.copies = copies;
  }
}
