/** What a check found. `undecided` is behavior blits has not settled; `gap` is something the scenario had to do itself. */
export interface Finding {
  kind: 'fail' | 'undecided' | 'gap';
  /** Frame the finding was seen at, when it has one. */
  at?: number;
  what: string;
  /** Names a finding that stays the same across runs, so `known.ts` can list it. */
  key?: string;
}

export interface Scenario {
  readonly name: string;
  /** Nominal simulated ms per frame. */
  readonly frameMs: number;
  /** Numbers `read` writes. */
  readonly width: number;
  /** Feeds frame `f`'s workload, and syncs the mix on its own clock. Frames arrive in order from 0. */
  step(f: number): void;
  /** Reads every subject into `out`, `width` numbers. */
  read(out: Float64Array): void;
  /**
   * Checks a just-read frame outside the step and read measurements. After step, read, and
   * optional verify, runners must yield for queued promise handlers before stepping again.
   */
  verify?(f: number): void;
  /** Counts worth recording each window: voices, subjects, anything the demo cares about. */
  stats(): Record<string, number>;
  /** The headless runner calls this after playback. The browser loops without calling it. */
  check(): Finding[] | Promise<Finding[]>;
  /** Draws the current state, scaled to the canvas. Only the page calls it. */
  draw?(ctx: CanvasRenderingContext2D, w: number, h: number): void;
  close(): void;
}

export interface MakeOptions {
  seed: number;
  /** Scales the workload; each demo says what 1 unit means. */
  size: number;
  /** `false` runs the general path. Use `--lanes off` in stress or `BLITS_LANES=off` in tests. */
  lanes?: boolean;
  /** Frames the run will play, for demos that spread checks across it. */
  frames?: number;
  /** Keep extra debug state when the browser opens the panel. */
  debug?: boolean;
  /** The scenario is being played in the browser, where a panel can attach at any time. */
  browser?: boolean;
}

export type Make = (opts: MakeOptions) => Scenario;

export interface Entry {
  make: Make;
  /** Size and frames the page and a plain run use. */
  size: number;
  maxSize?: number;
  fixedSize?: boolean;
  frames: number;
  /** Frames per aggregate record when `--window` isn't given; unset writes one record per frame. */
  window?: number;
  /** Frames for a given size when `--frames` isn't given, for demos whose length follows their size. */
  framesFor?(size: number): number;
  /** One line for the picker and the README. */
  blurb: string;
}
