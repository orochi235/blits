import type { Player } from './player';
import { FRAME, type Frame } from './scene';

/** At the end, play back to the start, start over from it, or stop there. */
export type Repeat = 'boomerang' | 'loop' | 'once';
export const REPEATS: readonly Repeat[] = ['boomerang', 'loop', 'once'];

export interface Step {
  t: number;
  /** 1 playing forward, -1 playing back to the start, as a boomerang does. */
  way: 1 | -1;
  /** True where a run played once has reached its end. */
  ended: boolean;
}

/** Where a run `duration` ms long, at `t` and heading `way`, stands `dt` ms on under `repeat`. */
export function advance(
  t: number,
  dt: number,
  way: 1 | -1,
  duration: number,
  repeat: Repeat,
): Step {
  if (!(duration > 0)) return { t: 0, way: 1, ended: repeat === 'once' };
  if (repeat === 'once') {
    const next = t + dt;
    return next >= duration
      ? { t: duration, way: 1, ended: true }
      : { t: next, way: 1, ended: false };
  }
  if (dt === 0) return { t, way, ended: false };
  if (repeat === 'loop') return { t: (t + dt) % duration, way: 1, ended: false };
  // There and back is one lap twice the run's length.
  const lap = 2 * duration;
  const along = ((way === 1 ? t : lap - t) + dt) % lap;
  return along < duration
    ? { t: along, way: 1, ended: false }
    : { t: lap - along, way: -1, ended: false };
}

/**
 * Where an explainer's run stands. The frame loop syncs it with each frame's timestamp and draws
 * the frame it returns; a scrub seeks it. Paused, nothing syncs it, and the first sync after
 * resuming only notes where time counts from.
 */
export class Playhead<I, O, C> {
  private time = 0;
  private way: 1 | -1 = 1;
  /** The timestamp of the last sync; null before the first, and after a pause. */
  private last: number | null = null;

  constructor(
    private readonly player: Player<I, O, C>,
    private readonly duration: number,
  ) {}

  /** Explainer ms into the run. */
  get t(): number {
    return this.time;
  }

  /**
   * Jumps to `to`, held within the run, and returns the frame there. `playing` says play goes on
   * in time rather than jumping, as a scrub or a step does.
   */
  seek(to: number, playing = false): Frame<I, O> {
    const t = this.within(to);
    // An end between two frames plays to the later, so the mix reaches the `end` it announces.
    const ask = t >= this.duration ? Math.ceil(this.duration / FRAME - 1e-6) * FRAME : t;
    const f = this.player.at(ask, playing);
    // The mix was elsewhere, held or moved by a debugger, and the player followed it. The time into
    // the frame stays, or a mix followed every frame (a rate a debugger set) syncs only on some.
    const on = Math.floor(ask / FRAME + 1e-6) * FRAME;
    this.time =
      Math.abs(f.t - on) > 1e-6
        ? this.within(f.t + Math.min(Math.max(0, t - on), FRAME * 0.99))
        : t;
    return f;
  }

  /**
   * Plays on to frame timestamp `now`, as far as the time since the last sync, however long, under
   * `repeat`. A loop's wrap and a boomerang's way back seek back on the mix's tape.
   */
  sync(now: number, repeat: Repeat): { frame: Frame<I, O>; ended: boolean } {
    const dt = this.last === null ? 0 : Math.max(0, now - this.last);
    this.last = now;
    const way = repeat === 'boomerang' ? this.way : 1;
    const step = advance(this.time, dt, way, this.duration, repeat);
    const crossesEnd =
      this.duration > 0 &&
      dt > 0 &&
      (repeat === 'loop'
        ? this.time + dt >= this.duration
        : repeat === 'boomerang' &&
          dt >= (way === 1 ? this.duration - this.time : this.time + this.duration));
    if (crossesEnd) {
      const frame = this.seek(this.duration, true);
      if (this.time < this.duration) return { frame, ended: false };
    }
    this.way = step.way;
    const frame = this.seek(step.t, true);
    return { frame, ended: step.ended && this.time >= this.duration };
  }

  /** Stops counting time, so the next sync starts from where it stands, and hushes the scene. */
  pause(): void {
    this.last = null;
    this.player.halt();
  }

  /** The frame a debugger moved the mix to while paused, or null; the time follows it. */
  moved(): Frame<I, O> | null {
    const f = this.player.moved();
    if (f) this.time = this.within(f.t);
    return f;
  }

  private within(t: number): number {
    return Math.min(this.duration, Math.max(0, t));
  }
}
