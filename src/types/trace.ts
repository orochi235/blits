/**
 * What `mix.trace` takes besides its window.
 *
 * @category mix
 */
export interface TraceOptions {
  /**
   * How often a run is sampled where it cannot be known exactly, in ms of mix time. Default 5.
   *
   * What a run reads depends on the mix's own `grid` (see `MixOptions.grid`), or its transport's:
   *
   * - Off all through the window: the stretches {@link Mix.trace | `trace`} can know come as their
   *   breakpoints, and the rest is sampled at this interval.
   * - On all through it, with no `grid` given here: nothing is sampled. The run is the steps the mix
   *   shows, with points at the window's ends and wherever the value changes, at a boundary of the
   *   mix's grid or at a recorded call. It is exact where the window starts at or after the mix's
   *   time; behind that it is the same steps, not known to be all of them. With recorded calls
   *   ahead, as after a seek back, those are the steps they play to.
   * - On for only part of it, or on at all with a `grid` given here: the whole window is sampled at
   *   this interval, and is not exact.
   *
   * A window covering one time gives one exact point regardless of either grid.
   *
   * A trace of more than a million times is refused, the window's two ends counted. Between them it
   * counts the samples this interval gives, or, where the mix's steps are read, the boundaries of its
   * grid and the times of its recorded calls. A jump puts two or three points at one time, so a run
   * can hold more points than that.
   */
  grid?: number;
  /**
   * Gives a stretch whose shape is known but not straight, such as an eased stop of a `keys` voice
   * or a tween's stretch, as its two ends and a {@link Bend}, where it would otherwise be sampled.
   * {@link Mix.trace | `trace`} lists what such a stretch needs, at most eight overlapping bends
   * among it; any other is still read as {@link TraceOptions.grid | `grid`} says. Default false.
   */
  bends?: boolean;
}

/**
 * How a run's stretch between two points stands off the straight line between them, for a stretch
 * whose shape is known but not straight.
 *
 * @category mix
 */
export interface Bend {
  /** The index in `at` of the point the stretch starts at; it ends at the next. */
  readonly index: number;
  /**
   * How far the value stands off the line `u` of the way along the stretch, `u` from 0 to 1 in
   * time: the value there is the line's plus this. 0 at both ends.
   */
  off(u: number): number;
}

/**
 * One channel of one subject over a trace's window. Interpolate between points with a straight
 * line, then add the matching bend's `off(u)` if one starts at the left point. Here `u` is the
 * fraction of time between the points. At an interior jump, two points give the left limit and
 * the value at and to the right of the jump. Three points give the left limit, the value at the
 * jump, and the right limit, in that order. At the window edges, the first and last points give
 * the values at those times.
 *
 * @category mix
 */
export interface Run {
  /** Mix times in ascending order. A jump can have two or three points at its time. */
  readonly at: readonly number[];
  /** The channel's value at each of `at`; NaN where it holds no number. */
  readonly value: readonly number[];
  /**
   * Whether the lines, with any bends, are the mix's own values everywhere in the window, not only
   * at the points. Where they are not known to be, the lines approximate the mix between the points
   * {@link TraceOptions.grid | `grid`} says it is read at.
   */
  readonly exact: boolean;
  /**
   * The stretches that bend off their line, by the index of the point each starts at, ascending;
   * present only for a trace asked for {@link TraceOptions.bends | `bends`}.
   */
  readonly bends?: readonly Bend[];
}

/**
 * The channels of `O` that hold one number. One typed only `null` or `undefined` is left out.
 *
 * @category mix
 */
export type NumberChannel<O> = {
  // `never` extends everything, so a channel with nothing left once null is taken off is told first.
  [K in keyof O]-?: [NonNullable<O[K]>] extends [never]
    ? never
    : NonNullable<O[K]> extends number
      ? K
      : never;
}[keyof O];

/**
 * The mix read over a window of mix time, with nothing in the live mix moved. Valid until the mix
 * is next synced, cued, or touched. A `gain` write does not end it: the next run is read at the new gain.
 *
 * @category mix
 */
export interface Trace<I, O> {
  /** The window's start, in mix time. */
  readonly from: number;
  /** The window's end, in mix time. */
  readonly to: number;
  /** One subject's channel over the window. */
  of(subject: I, channel: NumberChannel<O>): Run;
}
