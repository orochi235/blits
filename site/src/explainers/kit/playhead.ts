import type { Player } from './player';
import { FRAME, type Frame } from './scene';

/** Within this of a time in ms, the run is at it. */
const AT = 1e-6;

/** At the end, play back to the start, start over from it, or stop there. */
export type Repeat = 'boomerang' | 'loop' | 'once';
export const REPEATS: readonly Repeat[] = ['boomerang', 'loop', 'once'];

/** Where a replacement run takes over, including the rate it will turn forward at. */
export interface RunPosition {
  t: number;
  way: 1 | -1;
  rate: number;
  forward: number;
}

interface Synced<I, O> {
  frame: Frame<I, O>;
  /** True where a run played once has reached its end. */
  ended: boolean;
}

/**
 * Where an explainer's run stands. The frame loop syncs it with each frame's timestamp and draws
 * the frame it returns; a scrub seeks it. Paused, nothing syncs it, and the first sync after
 * resuming only notes where time counts from.
 */
export class Playhead<I, O, C> {
  private time = 0;
  /** Which way it last ran, which a rate of 0 leaves as it was; otherwise the mix's rate says. */
  private way: 1 | -1 = 1;
  /** The rate it last played forward at, which a turn at the start takes up again. */
  private forward = 1;
  /** How the last sync repeated. */
  private repeat: Repeat | undefined;

  constructor(
    private readonly player: Player<I, O, C>,
    private readonly duration: number,
  ) {}

  /** Explainer ms into the run. */
  get t(): number {
    return this.time;
  }

  position(): RunPosition {
    this.readWay();
    return { t: this.time, way: this.way, rate: this.player.rate, forward: this.forward };
  }

  resume(position: RunPosition): Frame<I, O> {
    const frame = this.seek(position.t);
    this.forward = position.forward;
    this.way = position.way;
    this.player.turn(position.rate);
    return frame;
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
    this.time = Math.abs(reached.t - ask) < AT ? t : this.within(reached.t);
    return this.shown(reached.frame);
  }

  /** `frame` at the exact time this stands at, which its newest sample is stamped with. */
  private shown(frame: Frame<I, O>): Frame<I, O> {
    return { ...frame, t: this.time };
  }

  settled(frame: Frame<I, O>, gain: number): Frame<I, O> {
    return this.player.settled(frame, gain);
  }

  /** Switches the voices called `name` where this stands, and returns the frame there. */
  setVoiceEnabled(name: string, on: boolean): Frame<I, O> {
    return this.shown(this.player.setVoiceEnabled(name, on));
  }

  /**
   * Plays on to frame timestamp `now`, as far as the time since the last sync, however long, under
   * `repeat`. A frame that crosses an end of the run is split there: the mix stops at the end, turns,
   * and plays the rest of the frame from it. A loop's wrap seeks back on the mix's tape; a
   * boomerang's way back runs the mix at the negative of its rate, which replays its tape backward.
   * The mix's rate alone says which way the run goes, so a debugger's rate and hold reach it.
   */
  sync(now: number, repeat: Repeat): Synced<I, O> {
    const { player, duration } = this;
    const switched = this.repeat !== undefined && this.repeat !== repeat;
    this.repeat = repeat;
    // Asked to stop turning back, it plays on forward from where it stands.
    if (switched && repeat !== 'boomerang' && player.rate < 0) player.turn(this.forward);
    this.readWay();
    // The first sync after a pause or a seek only notes where time counts from.
    if (!player.anchored || !(duration > 0)) return this.play(now);
    let last: Synced<I, O> | undefined;
    for (;;) {
      this.readWay();
      const from = player.timestamp;
      if (from >= now) return last ?? this.play(now);
      const back = this.way === -1;
      const t = player.place();
      const rate = Math.abs(player.rate);
      let turnAt: number;
      if (back ? t > AT : t < duration - AT) {
        // Held, the mix may not reach the end when its clock says, so the frame goes to it whole.
        const to = player.holding
          ? now
          : Math.min(now, back ? from + t / rate : player.when(duration));
        last = this.play(to);
        const at = player.place();
        if (back ? at > AT && !(rate > 0 && player.spent) : this.time < duration) {
          if (to >= now) return last;
          if (at === t) return this.play(now);
          continue;
        }
        // The tape can run out short of the start, and a debugger can step past the end.
        turnAt = back ? from + (t - at) / rate : to - Math.max(0, at - duration) / rate;
      } else {
        // It stands at the end already, and turns once time passes there.
        if (rate === 0 && !(back && player.spent)) return this.play(now);
        turnAt = from;
        if (!back && player.holding) {
          last = this.play(now);
          const moved = Math.abs(player.place() - t);
          if (moved === 0) return last;
          turnAt = now - moved / rate;
        }
      }
      if (!back && repeat === 'once') return { frame: this.seekTo(duration, true), ended: true };
      this.turn(repeat);
      // Whole laps within one frame end where they began.
      const lap = ((repeat === 'boomerang' ? 2 : 1) * duration) / Math.abs(player.rate);
      last = this.play(now - (Math.max(0, now - turnAt) % lap));
      // A debugger ran the mix so far that its history no longer holds the run to turn back into.
      if (this.way === 1 && player.place() >= duration - AT) return last;
    }
  }

  /** Reads which way the run goes from the mix's rate. */
  private readWay(): void {
    const { rate } = this.player;
    if (rate === 0) return;
    this.way = rate > 0 ? 1 : -1;
    if (rate > 0) this.forward = rate;
  }

  /** Plays the mix to `timestamp` the way it goes. */
  private play(timestamp: number): Synced<I, O> {
    const { frame, t } =
      this.way === -1 ? this.player.reverse(timestamp) : this.player.sync(timestamp);
    this.time = Math.abs(t - this.duration) < AT ? this.duration : this.within(t);
    return {
      frame: this.shown(frame),
      ended: this.repeat === 'once' && this.way === 1 && this.time >= this.duration,
    };
  }

  /** Turns the run at the end it stands at, leaving the next sync to note where time counts from. */
  private turn(repeat: Repeat): void {
    if (this.way === -1) {
      this.seek(0);
      this.player.turn(this.forward);
    } else {
      // The last frame plays first, so an event or a mark between two frames is reached.
      this.seekTo(this.duration, true);
      if (repeat === 'loop') this.seekTo(0, true);
      else {
        this.player.seek(this.duration);
        this.player.turn(-this.forward);
      }
    }
    this.readWay();
  }

  /** Stops counting time, so the next sync starts from where it stands, and hushes the scene. */
  pause(): void {
    this.player.halt();
  }

  /** The frame a debugger moved the mix to while paused, or null; the time follows it. */
  moved(): Frame<I, O> | null {
    const f = this.player.moved();
    if (f) this.time = this.within(f.t);
    return f;
  }

  /** Calls `fn` when a debugger wakes the mix, as `Player.onWoken` says, until the returned function runs. */
  onWoken(fn: () => void): () => void {
    return this.player.onWoken(fn);
  }

  /** Calls `fn` when a debugger seeks the mix, until the returned function runs. */
  onSought(fn: () => void): () => void {
    return this.player.onSought(fn);
  }

  private within(t: number): number {
    return Math.min(this.duration, Math.max(0, t));
  }
}
