import type { Columns } from '../../types.js';
import { laneOwnerWeights } from '../fold/weigh.js';
import { type PullRead, pull as pullAll } from '../lanes/pull/pull.js';
import { readEarly } from './debug/early-reads.js';
import type { Mixer } from './mixer.js';
import { reading } from './signals/reading.js';

export function probe<I, O>(this: Mixer<I, O>, subject: I, out?: O): O {
  this.looked = true;
  const outer = reading.mix;
  const sentVoice = this.sending.voice;
  const sentSubject = this.sending.subject;
  reading.mix = this;
  this.readDepth++;
  try {
    const head = this.linked(subject);
    const folded = this.foldWith(subject, out ?? this.pose(), head, this.linkedLaned, false);
    const pose = (
      this.bounded.length === 0 ? folded : this.clamp(folded as Record<string, unknown>)
    ) as O;
    this.keep(subject, pose, out, head);
    // Out of line, so `probe` stays small enough for its caller to inline what it calls.
    if (head === null || this.restStamps !== null || this.owners !== null)
      probedAfter(this, subject, pose, head);
    return pose;
  } finally {
    // `endRead` called on every probe cost `tween` 10,000×1 16 B a probe on some machines, ~160 kB
    // a frame (`bench/runs/2026-12-08-probe-endread-guarded.tsv`): call it only with a wake to give.
    if (this.readDepth === 1 && this.unwoken) this.endRead();
    else this.readDepth--;
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.mix = outer;
  }
}

function probedAfter<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  pose: O,
  head: ReturnType<Mixer<I, O>['linked']>,
): void {
  if (head === null && Number.isNaN(mix.now) && !mix.projecting) readEarly(mix, subject);
  // Kept where lanes serve it too: a later fill, after an input changed, is not this pose.
  if (mix.restStamps !== null) {
    const key = mix.restsKey();
    mix.restStamps.set(subject, 2 * key + (mix.rests(pose) ? 1 : 0));
    mix.restsStamped = key;
  }
  if (mix.owners !== null && head !== null) laneOwnerWeights(mix, subject, head.slot);
}

export function pull<I, O>(
  this: Mixer<I, O>,
  subjects: Iterable<I>,
  into: Columns<O>,
  read?: PullRead<I>,
): void {
  this.looked = true;
  const outer = reading.mix;
  const sentVoice = this.sending.voice;
  const sentSubject = this.sending.subject;
  reading.mix = this;
  try {
    pullAll(this, subjects, into, read);
  } finally {
    this.sending.voice = sentVoice;
    this.sending.subject = sentSubject;
    reading.mix = outer;
  }
}
