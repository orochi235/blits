import type { Handle } from '@msb235/blits';
import { SETTLE } from '../explainers/kit/settle-ms';

/** A mix a demo can settle: its voices, and its clock. */
export interface Settles {
  voices(): Handle<never>[];
  readonly now: number;
  /** How fast its clock runs against frame time. Default 1. */
  readonly rate?: number;
  readonly reduced?: boolean;
  time?(timestamp: number): number;
}

export const settles = (m: object): m is Settles => typeof (m as Settles).voices === 'function';

/** A settle under way, as `fadeToRest` starts it. */
export interface Settling {
  /**
   * Called before each frame while it settles: whether syncing to `now` would carry the clock to
   * where the fades end, as after a stalled frame or a hidden tab. Then stop without the frame, so
   * the voices stay mid-fade and can rise.
   */
  ends(now: number): boolean;
  /**
   * Called after each frame while it settles: fades out any voice that came up since, and says
   * whether to stop, which is where one more frame like the last would end the fades.
   */
  over(now: number): boolean;
  /** Brings back every voice it faded, over `SETTLE`. */
  rise(): void;
}

/**
 * Fades every live or frozen voice of `mixes` on its own clock, for a demo losing focus.
 * Frames should keep coming until `ends` or
 * `over` says stop: a voice whose fade ends is done, and cannot rise.
 */
export function fadeToRest(
  mixes: () => readonly Settles[],
  from: number,
  canRise: (voice: Handle<never>) => boolean = () => true,
): Settling {
  const faded = new Set<Handle<never>>();
  const clocks = new Map<Settles, { until: number; synced: number; last: number }>();
  const latest = performance.now() + 2 * SETTLE;
  const add = (now: number): void => {
    for (const mix of mixes()) {
      if (mix.reduced || mix.rate === 0 || !Number.isFinite(mix.now)) continue;
      let clock = clocks.get(mix);
      if (clock === undefined) {
        clock = { until: mix.now + SETTLE, synced: now, last: mix.now };
        clocks.set(mix, clock);
      }
      const over = clock.until - mix.now;
      if (!(over > 0)) continue;
      for (const h of mix.voices()) {
        if (h.owner !== undefined || (h.state !== 'live' && h.state !== 'frozen') || faded.has(h))
          continue;
        h.fade({ over });
        faded.add(h);
      }
    }
  };

  add(from);
  return {
    ends(now) {
      if (now >= latest) return true;
      if (clocks.size === 0 && mixes().every((mix) => mix.reduced || mix.rate === 0)) return true;
      for (const [mix, clock] of clocks) {
        const then =
          mix.time?.(now) ?? mix.now + Math.max(0, now - clock.synced) * Math.max(0, mix.rate ?? 1);
        if (then >= clock.until) return true;
      }
      return false;
    },
    over(now) {
      add(now);
      for (const [mix, clock] of clocks) {
        const step = mix.now - clock.last;
        if (step !== 0) clock.synced = now;
        clock.last = mix.now;
        if (mix.now + 1.5 * step >= clock.until) return true;
      }
      return now >= latest;
    },
    rise() {
      for (const h of faded) if (canRise(h)) h.rise({ over: SETTLE });
      faded.clear();
    },
  };
}
