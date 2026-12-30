/**
 * What a ticker runs. A mix, or anything that syncs, sleeps on `inert` and wakes by `onWake`.
 *
 * @category mix
 */
export interface Ticked {
  sync(timestamp: number): void;
  readonly inert: boolean;
  onWake(fn: () => void): () => void;
  /**
   * The host timestamp from `timestamp` on at which it next shows something new; `timestamp`
   * itself where every frame may. A ticker whose every mix answers later sleeps until the soonest,
   * as a mix on a {@link MixOptions.grid | `grid`} does. Without it, every frame.
   */
  next?(timestamp: number): number;
}

/**
 * How a ticker paces its frames and reads its clock.
 *
 * @category mix
 */
export interface TickerOptions {
  /**
   * The most frames a second it syncs. Under animation frames it skips a frame that comes sooner
   * than that, on a grid, so a 60 Hz display capped at 30 runs every other frame. Under a timer it
   * is the timer's rate, 60 unless given.
   */
  fps?: number;
  /**
   * Where frames come from. `'frame'` is `requestAnimationFrame`, and `'timer'` is `setTimeout`. By
   * default animation frames where they exist, and a timer where they don't, as in a worker without
   * them or in Node.
   */
  grain?: 'frame' | 'timer';
  /**
   * The clock every mix is synced by. By default an animation frame's own timestamp, or
   * `performance.now()` under a timer. A worker's `performance.now()` counts from its own origin,
   * not the page's.
   */
  now?: () => number;
  /**
   * Stands in for `requestAnimationFrame`, as in a test. Mixes sync by the timestamps it hands over,
   * unless `now` is given: each frame then reads that instead, and the timestamp handed over goes unused.
   * With no `now` beside it nothing says what that clock reads between frames, so the ticker asks for
   * every frame while a mix has one to come. Give `now` to read the clock before the first frame
   * or to have the ticker sleep until the next
   * {@link MixOptions.grid | `grid`} boundary.
   */
  raf?: (callback: (timestamp: number) => void) => number;
  /** Stands in for `cancelAnimationFrame`. */
  caf?: (id: number) => void;
}

/**
 * One frame loop that syncs the mixes added to it.
 *
 * @category mix
 */
export interface Ticker {
  /**
   * Syncs `mix` every frame from now on, and wakes the loop on its {@link Ticked.onWake | `onWake`}. Asks for a frame, even
   * for a mix it already holds. Returns a remove. Each `add` hands out its own, so a mix added
   * twice stays until both are called. Throws once the ticker is closed. To tick a mix on a shared
   * transport, add its transport. Adding the mix itself throws.
   */
  add(mix: Ticked): () => void;
  /**
   * Calls `fn` with the frame's timestamp once every mix has synced, on each frame where a mix may
   * show something new or that something woke. It skips a frame that reaches no mix's
   * {@link Ticked.next | `next`} boundary, as between the lines of a {@link MixOptions.grid | `grid`},
   * and one where every mix is inert, even while a `hold` keeps frames coming. Returns an
   * unsubscribe. Throws once the ticker is closed.
   */
  after(fn: (timestamp: number) => void): () => void;
  /**
   * Keeps frames and their syncs coming whatever the mixes say, until the returned release is
   * called. It does not have {@link Ticker.after | `after`} called on a frame that shows nothing new;
   * `wake` does, for one frame. Throws once the ticker is closed.
   */
  hold(): () => void;
  /**
   * Cancels the waiting frame, or, called during a frame, the one it would ask for; `wake`, a mix
   * waking, `hold` or `add` starts the loop again.
   */
  stop(): void;
  /**
   * Asks for a frame, after which the loop runs or sleeps as the mixes say. A mix changed before
   * `stop` and not synced since does not wake the loop by itself, since it fires {@link Ticked.onWake | `onWake`} once
   * between syncs.
   */
  wake(): void;
  /**
   * What the ticker's clock reads now. With injected animation frames and no `now`, this is the
   * latest accepted frame timestamp, or NaN before the first frame.
   */
  now(): number;
  /**
   * Ends the loop for good: cancels the waiting frame, and lets go of every mix it syncs, every
   * `after` callback and every hold. A second call does nothing. After it, `add`, `after` and
   * `hold` throw, `wake` and `stop` do nothing, and the removes it handed out do nothing.
   */
  close(): void;
}
