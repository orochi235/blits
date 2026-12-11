import type { Player } from './player';
import { FRAME, type Frame, HISTORY_MARGIN } from './scene';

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
  /** The last frame timestamp while walking backward over the tape. */
  private syncedAt: number | null = null;
  private reversingAt: number | null = null;

  constructor(
    private readonly player: Player<I, O, C>,
    private readonly duration: number,
  ) {}

  /** Explainer ms into the run. */
  get t(): number {
    return this.time;
  }

  /** Jumps to `to`, held within the run, and returns the frame there. */
  seek(to: number): Frame<I, O> {
    return this.seekTo(to, false);
  }

  private seekTo(to: number, preserveRate: boolean): Frame<I, O> {
    const t = this.within(to);
    // An end between two frames plays to the later, so the mix reaches the end mark.
    const ask = t >= this.duration ? Math.ceil(this.duration / FRAME - 1e-6) * FRAME : t;
    const reached = this.player.seek(ask, preserveRate);
    this.time = Math.abs(reached.t - ask) < 1e-6 ? t : this.within(reached.t);
    return reached.frame;
  }

  /**
   * Plays on to frame timestamp `now`, as far as the time since the last sync, however long, under
   * `repeat`. A loop's wrap and a boomerang's way back seek back on the mix's tape.
   */
  sync(now: number, repeat: Repeat): { frame: Frame<I, O>; ended: boolean } {
    const gap = this.syncedAt !== null && now - this.syncedAt > HISTORY_MARGIN;
    this.syncedAt = now;
    if (gap) {
      this.reversingAt = null;
      this.player.halt();
    }
    if (repeat === 'boomerang' && this.way === -1) {
      const dt = this.reversingAt === null ? 0 : Math.max(0, now - this.reversingAt);
      const step = advance(this.time, dt, -1, this.duration, repeat);
      this.way = step.way;
      this.reversingAt = this.way === -1 ? now : null;
      const frame = this.seek(step.t);
      if (this.way === 1) this.player.sync(now);
      return { frame, ended: false };
    }

    this.way = 1;
    const live = this.player.sync(now);
    const previous = this.time;
    const t = Math.abs(live.t - this.duration) < 1e-6 ? this.duration : live.t;
    this.time = this.within(t);
    if (
      this.duration <= 0 ||
      t < this.duration ||
      (previous === this.duration && t === this.duration)
    )
      return { frame: live.frame, ended: repeat === 'once' && this.time >= this.duration };
    if (repeat === 'once') return { frame: this.seekTo(this.duration, true), ended: true };

    const over = t - this.duration;
    const step =
      repeat === 'loop'
        ? { t: over % this.duration, way: 1 as const }
        : advance(this.duration, over, -1, this.duration, repeat);
    this.way = step.way;
    this.reversingAt = this.way === -1 ? now : null;
    const frame = this.seekTo(step.t, repeat === 'loop');
    if (this.way === 1) this.player.sync(now);
    return { frame, ended: false };
  }

  /** Stops counting time, so the next sync starts from where it stands, and hushes the scene. */
  pause(): void {
    this.syncedAt = null;
    this.reversingAt = null;
    this.player.halt();
  }

  /** The frame a debugger moved the mix to while paused, or null; the time follows it. */
  moved(): Frame<I, O> | null {
    const f = this.player.moved();
    if (f) this.time = this.within(f.t);
    return f;
  }

  /** Calls `fn` when a debugger seeks the mix, until the function returned. */
  onSought(fn: () => void): () => void {
    return this.player.onSought(fn);
  }

  private within(t: number): number {
    return Math.min(this.duration, Math.max(0, t));
  }
}
