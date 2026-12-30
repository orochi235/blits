import type { Mix, Transport } from '@msb235/blits';
import { hasFuture } from '../loop';
import { unrecorded } from '../play';

interface Pick {
  /** What the pick plays, on mixes made for it. */
  // biome-ignore lint/suspicious/noExplicitAny: any mix's pick
  mixes: readonly [Mix<any, any, any>, ...Mix<any, any, any>[]];
}

/**
 * For a demo that makes its mixes again for each choice: the choice is shown from the mixes the
 * transport has in the frame it stands at, so a seek back brings back the pick that played there.
 * `show` is called with each pick as it comes up, from `follow` alone. A pick's mixes are closed once they are off the
 * transport and no seek to a time can reach back to them.
 */
export function previewPicks<P extends Pick>(clock: Transport, show: (pick: P) => void) {
  // The mix time each pick was replaced at, or Infinity if it was never dropped.
  let kept: { pick: P; until: number }[] = [];
  let current: P | undefined;
  // The pick `show` was last called with, which `current` runs ahead of from a `keep` to the next paint.
  let shown: P | undefined;
  let held = () => false;
  const on = (pick: P) => clock.has(pick.mixes[0]);
  const take = (pick: P) => {
    // The focus gain belongs to the displayed preview. A restored mix may have parked mid-ramp.
    const gain = current?.mixes[0].gain;
    current = pick;
    if (gain !== undefined) for (const mix of pick.mixes) if (mix.gain !== gain) mix.gain = gain;
    held = unrecorded(pick.mixes[0]);
  };
  const drop = (pick: P) => {
    for (const m of pick.mixes) if (clock.has(m)) clock.drop(m);
  };
  const release = (pick: P) => {
    drop(pick);
    for (const m of pick.mixes) m.close();
  };
  return {
    /** The pick on the transport: the last kept, or the one a seek found playing. */
    get current() {
      return current;
    },
    /**
     * Whether a pick made now would be lost, as `unrecorded` says of any call: a demo's paint turns
     * its pick buttons off by this, and their handlers return early on it, before they make a mix.
     */
    locked: () => held(),
    /**
     * Takes the current pick's mixes off the transport for those of `pick`, which are on it. The next
     * `follow` shows it.
     */
    keep(pick: P) {
      const outgoing = kept.findLast((entry) => entry.pick === current);
      if (outgoing !== undefined) {
        drop(outgoing.pick);
        outgoing.until = Number.isNaN(clock.now) ? Number.NEGATIVE_INFINITY : clock.now;
      }
      kept.push({ pick, until: Number.POSITIVE_INFINITY });
      take(pick);
    },
    /** Shows the pick the transport stands at, where that is another; a demo's paint calls it first. */
    follow() {
      const entry = kept.findLast((k) => on(k.pick));
      if (entry !== undefined && entry.pick !== current) take(entry.pick);
      const live = !hasFuture(clock);
      if (live && entry !== undefined) entry.until = Number.POSITIVE_INFINITY;
      const gone = kept.filter(
        (k) =>
          k !== entry &&
          !on(k.pick) &&
          (k.until < clock.horizon || (live && k.until === Number.POSITIVE_INFINITY)),
      );
      if (gone.length > 0) {
        kept = kept.filter((k) => !gone.includes(k));
        for (const { pick } of gone) release(pick);
      }
      if (current === undefined || current === shown) return;
      shown = current;
      show(current);
    },
    /** Lets go of every pick's mixes. */
    close() {
      for (const k of kept) release(k.pick);
      kept = [];
    },
  };
}
