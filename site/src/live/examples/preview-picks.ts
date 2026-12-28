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
  // The mix times each pick was made at, and replaced at by a later one.
  let kept: { pick: P; from: number; until: number }[] = [];
  let current: P | undefined;
  // The pick `show` was last called with, which `current` runs ahead of from a `keep` to the next paint.
  let shown: P | undefined;
  let held = () => false;
  const on = (pick: P) => clock.has(pick.mixes[0]);
  const take = (pick: P) => {
    // The focus gain belongs to the displayed preview. A restored mix may have parked mid-ramp.
    const gain = current?.mixes[0].gain;
    current = pick;
    if (gain !== undefined)
      for (const mix of pick.mixes) if (mix.gain !== gain) mix.gain = gain;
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
      if (current !== undefined) drop(current);
      const now = Number.isNaN(clock.now) ? Number.NEGATIVE_INFINITY : clock.now;
      for (const k of kept) k.until = Math.min(k.until, now);
      // A seek to a time lands on the last pick made at it, so one replaced at the time it was made,
      // as every pick is while the clock is paused, never shows again.
      const passed = kept.filter((k) => k.from >= k.until);
      kept = kept.filter((k) => k.from < k.until);
      kept.push({ pick, from: now, until: Number.POSITIVE_INFINITY });
      take(pick);
      for (const k of passed) release(k.pick);
    },
    /** Shows the pick the transport stands at, where that is another; a demo's paint calls it first. */
    follow() {
      // A pick made later than now, with nothing recorded ahead, is on a branch that was replaced.
      const live = !hasFuture(clock);
      const gone = kept.filter(
        ({ pick, from, until }) =>
          pick !== current && !on(pick) && (until < clock.horizon || (live && from > clock.now)),
      );
      if (gone.length > 0) {
        kept = kept.filter((k) => !gone.includes(k));
        for (const { pick } of gone) release(pick);
      }
      const entry = kept.findLast((k) => on(k.pick));
      if (entry !== undefined && entry.pick !== current) take(entry.pick);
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
