import type { Handle } from '@msb235/blits';
import { SETTLE } from '../explainers/kit/settle-ms';

/** A mix a demo can settle: its voices, and its clock. */
export interface Settles {
  voices(): Handle<never>[];
  readonly now: number;
}

export const settles = (m: object): m is Settles => typeof (m as Settles).voices === 'function';

/** A settle under way, as `fadeToRest` starts it. */
export interface Settling {
  /**
   * Called after each frame while it settles: fades out any voice that came up since, and says
   * whether to stop, which is where one more frame like the last would end the fades.
   */
  over(now: number): boolean;
  /** Brings back every voice it faded, over `SETTLE`. */
  rise(): void;
}

/**
 * Fades every live voice of `mixes` out over `SETTLE`, for a demo losing focus, timed on the first
 * mix's clock. Frames should keep coming until `over` says stop: a voice whose fade ends is done,
 * and cannot rise.
 */
export function fadeToRest(mixes: () => readonly Settles[]): Settling {
  const list = mixes();
  let faded: Handle<never>[] = list.flatMap((x) =>
    x.voices().filter((h) => h.owner === undefined && h.state === 'live'),
  );
  for (const h of faded) h.fade({ over: SETTLE });
  const clock = list[0];
  // The mix time it stops at, and the frame time it stops by whatever that clock does.
  const until = (clock?.now ?? 0) + SETTLE;
  const latest = performance.now() + 2 * SETTLE;
  let last = Number.NaN;
  return {
    over(now) {
      const at = clock?.now ?? Number.NaN;
      // One that comes up while settling, as a voice anchored to start then does, settles with the rest.
      for (const x of mixes())
        for (const h of x.voices())
          if (h.owner === undefined && h.state === 'live' && !faded.includes(h)) {
            // At least 1 ms: a fade over none retires the voice at once, and it could not rise.
            h.fade({ over: Math.max(1, until - at) });
            faded.push(h);
          }
      const step = Number.isNaN(last) ? 0 : at - last;
      last = at;
      return at + 1.5 * step >= until || now >= latest;
    },
    rise() {
      for (const h of faded) h.rise({ over: SETTLE });
      faded = [];
    },
  };
}
