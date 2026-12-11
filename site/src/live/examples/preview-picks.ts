import type { Mix, Transport } from '@msb235/blits';
import { hasFuture } from '../loop';

interface Preview {
  // biome-ignore lint/suspicious/noExplicitAny: any mix's preview
  mix: Mix<any, any, any>;
}

/**
 * Shows the pick whose mix the transport has in the frame it stands at, so a seek back brings
 * back the preview that played there without cueing another mix. A pick's mix is let go once it
 * is off the transport and no seek can reach back to it.
 */
export function previewPicks<P extends Preview>(
  clock: Transport,
  show: (pick: P) => void,
  release: (pick: P) => void,
) {
  // `until` is the mix time a later pick replaced it at.
  let kept: { pick: P; until: number }[] = [];
  let current: P | undefined;
  const display = (pick: P) => {
    current = pick;
    show(pick);
  };
  const follow = () => {
    const replaying = hasFuture(clock);
    const gone = kept.filter(
      ({ pick, until }) =>
        pick !== current &&
        ((until < clock.horizon && !clock.has(pick.mix)) ||
          (!replaying && pick.mix.voices().length === 0)),
    );
    if (gone.length > 0) {
      kept = kept.filter((k) => !gone.includes(k));
      for (const { pick } of gone) {
        if (clock.has(pick.mix)) clock.drop(pick.mix);
        release(pick);
      }
    }
    const entry = kept.findLast((k) => clock.has(k.pick.mix));
    if (entry !== undefined && entry.pick !== current) display(entry.pick);
  };
  const stop = clock.onSeek(() => follow());
  return {
    keep(pick: P) {
      const now = Number.isNaN(clock.now) ? Number.NEGATIVE_INFINITY : clock.now;
      for (const k of kept) k.until = Math.min(k.until, now);
      kept.push({ pick, until: Number.POSITIVE_INFINITY });
      display(pick);
    },
    follow,
    /** Stops following, and lets go of every pick's mix. */
    close() {
      stop();
      for (const k of kept) release(k.pick);
      kept = [];
    },
  };
}
