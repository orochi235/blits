import { SETTLE } from '../explainers/kit/settle-ms';

/** A mix a demo can settle: the gain a settle turns down. */
export interface Settles {
  gain: number;
  readonly reduced?: boolean;
}

export const settles = (m: object): m is Settles => typeof (m as Settles).gain === 'number';

/** A settle under way, as `fadeToRest` starts it. */
export interface Settling {
  /**
   * Called before each frame while it settles or rises: sets every mix's gain for the frame at
   * `now`, and says whether the ramp has ended, so the frame is the last a fall needs.
   */
  at(now: number): boolean;
  /** Turns the gain back down from where it stands, over `SETTLE` from `now`. */
  fall(now: number): void;
  /** Brings the gain back up from where it stands, over `SETTLE` from `now`. */
  rise(now: number): void;
  /** Puts every mix back at full gain at once, for a demo that stops. */
  clear(): void;
}

/**
 * Turns the gain of `mixes` down to 0 over `SETTLE` ms of frame time from `from`, for a demo
 * losing focus. The gain is the host's and the tape keeps no record of it, so a seek back into a
 * settle shows the demo at the gain it has now, and no voice is touched: each stops, rises or
 * seeks as it would have. A mix under reduced motion goes straight to the end of the ramp.
 */
export function fadeToRest(mixes: () => readonly Settles[], from: number): Settling {
  let start = from;
  let down = true;
  let begun = 1;
  let gain = 1;
  const set = (g: number) => {
    gain = g;
    const end = down ? 0 : 1;
    for (const mix of mixes()) {
      const to = mix.reduced ? end : g;
      if (mix.gain !== to) mix.gain = to;
    }
  };
  const turn = (now: number, falling: boolean) => {
    begun = gain;
    start = now;
    down = falling;
  };
  return {
    at(now) {
      const u = Math.min(1, Math.max(0, (now - start) / SETTLE));
      set(down ? begun * (1 - u) : begun + (1 - begun) * u);
      return u >= 1;
    },
    fall: (now) => turn(now, true),
    rise: (now) => turn(now, false),
    clear() {
      down = false;
      set(1);
    },
  };
}
