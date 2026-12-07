import type { Mix } from '@msb235/blits';

/**
 * The show's frame: syncs the mix, and returns the seconds of mix time played since the last frame,
 * which is how far the sparks age. It counts what the panel's step played between frames too; a
 * hold, a pause, a seek or a `rebase` plays none.
 */
export function createFrame<I, O>(m: Mix<I, O>): (now: number) => number {
  let played = m.played;
  return (now) => {
    m.sync(now);
    const gone = m.played - played;
    played = m.played;
    return gone > 0 ? gone / 1000 : 0;
  };
}
