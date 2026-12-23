/**
 * What `mix.trace` takes besides its window.
 *
 * @category mix
 */
export interface TraceOptions {
  /**
   * Sampling interval for a run that cannot be known exactly, in ms of mix time. Default 5.
   * A window and grid giving more than a million points are refused. On a mix with a
   * `grid` (see `MixOptions.grid`), a trace given none reads on the mix's grid instead: each run
   * is the steps the mix shows, a point at each boundary where the value changes, and exact where
   * the window starts at or after the mix's time and the grid is on all through it. With recorded
   * calls ahead, as after a seek back, those are the steps they play to.
   */
  grid?: number;
  /**
   * Gives a stretch whose shape is known but not straight, such as an eased stop of a `keys` voice
   * or a tween's stretch, as its two ends and a {@link Bend}, where it would otherwise be read on
   * the grid. Default false.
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
   * at the points. Where they are not, the run samples on the {@link TraceOptions.grid | `grid`} and at
   * endpoints and any known breakpoints. The lines between points approximate the mix.
   */
  readonly exact: boolean;
  /**
   * The stretches that bend off their line, by the index of the point each starts at, ascending;
   * present only for a trace asked for {@link TraceOptions.bends | `bends`}.
   */
  readonly bends?: readonly Bend[];
}

/**
 * The channels of `O` that hold one number.
 *
 * @category mix
 */
export type NumberChannel<O> = {
  [K in keyof O]-?: NonNullable<O[K]> extends number ? K : never;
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
