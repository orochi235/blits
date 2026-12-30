import type { Mixer } from '../../mix/mixer.js';
import { descendants } from '../../time/owner.js';
import type { Voice } from '../../voice/voice.js';

/**
 * Under history, keeps an owner's first seek forward since the last frame, with the voices under it
 * yet to start: the next frame starts those the seek crossed in order, and a seek back to this frame
 * must leave them waiting for it, not started from the owner's clock as sought.
 */
export function leap<I, O>(mix: Mixer<I, O>, owner: Voice<I, O>): void {
  const pending: Voice<I, O>[] = [];
  descendants(owner, (v) => {
    if (v.state === 'pending') pending.push(v);
  });
  const leaps = surviving(mix, owner);
  leaps.push({ seq: mix.transport.seq, at: mix.transport.now, pending });
  owner.leaps = leaps;
}

function surviving<I, O>(mix: Mixer<I, O>, owner: Voice<I, O>) {
  const { frames, pager } = mix.transport;
  const reach = mix.transport.keepsFrom();
  const oldest = frames.first;
  return (
    owner.leaps?.filter(
      (l) =>
        l.at >= reach &&
        (frames.numbered(l.seq) !== undefined ||
          (pager !== null && oldest !== undefined && l.seq < oldest.seq && l.at < oldest.at)),
    ) ?? []
  );
}

/**
 * On a seek back to the end of frame `seq`, after each voice's state is put back: the owners sought
 * forward after that frame are leapt again, and what they held yet to start waits once more.
 */
export function leapBack<I, O>(mix: Mixer<I, O>, kept: readonly Voice<I, O>[], seq: number): void {
  mix.leapt = null;
  for (const owner of kept) {
    const leaps = owner.leaps;
    if (leaps === null) continue;
    const before = leaps.filter((l) => l.seq <= seq);
    owner.leaps = before.length === 0 ? null : before;
    const l = before[before.length - 1];
    if (l === undefined || l.seq !== seq) continue;
    mix.leapt ??= new Set();
    mix.leapt.add(owner);
    // A part the seek took its owner to started in that frame, and stays started.
    for (const v of l.pending)
      if (v.out === null && v.begunSeq > seq && kept.includes(v)) v.state = 'pending';
  }
}

/** Carries the restored waiting children onto the new frame a rewind begins. */
export function carryLeaps<I, O>(mix: Mixer<I, O>, from: number): void {
  if (mix.leapt === null) return;
  for (const owner of mix.leapt) {
    const leap = owner.leaps?.at(-1);
    if (leap?.seq === from) {
      const leaps = surviving(mix, owner);
      const { seq, frames, now } = mix.transport;
      leaps.push({ ...leap, seq, at: frames.numbered(seq)?.at ?? now });
      owner.leaps = leaps;
    }
  }
}
