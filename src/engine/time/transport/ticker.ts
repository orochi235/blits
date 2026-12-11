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
  /** Stands in for `requestAnimationFrame`, as in a test. */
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
   * for a mix it already holds. Returns a remove.
   */
  add(mix: Ticked): () => void;
  /** Calls `fn` each frame, after every mix has synced, with the frame's timestamp. Returns an unsubscribe. */
  after(fn: (timestamp: number) => void): () => void;
  /** Keeps frames coming whatever the mixes say, until the returned release is called. */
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
  /** What the ticker's clock reads now. */
  now(): number;
}

interface Clocks {
  requestAnimationFrame?: (callback: (timestamp: number) => void) => number;
  cancelAnimationFrame?: (id: number) => void;
  setTimeout: (callback: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
  performance?: { now(): number };
  queueMicrotask: (callback: () => void) => void;
}

/** Throws `err` again on a microtask, so a caller running several callbacks goes on to the rest. */
export function throwLater(err: unknown): void {
  (globalThis as unknown as Clocks).queueMicrotask(() => {
    throw err;
  });
}

/** A mix's `next`, where one that throws counts as needing every frame. */
function nextOf(mix: Ticked, t: number): number {
  try {
    return (mix.next as (timestamp: number) => number)(t);
  } catch (err) {
    throwLater(err);
    return t;
  }
}

/** Slack under the interval that still counts as due, for a display whose frames jitter. */
const SLACK = 1;
/**
 * How long before a mix's next boundary a ticker sleeping on animation frames wakes its timer, ms:
 * a timer runs late by a few ms, and the frame after it lands on the display's next refresh.
 */
const LEAD = 20;

/**
 * One frame loop for any number of mixes. It runs while a mix would still change or something
 * holds it, and sleeps otherwise, until a mix wakes it. A mix or `after` callback that throws stops
 * neither the loop nor the others: its error is thrown again on a microtask.
 *
 * @category mix
 */
export function ticker(opts: TickerOptions = {}): Ticker {
  const g = globalThis as unknown as Clocks;
  const perfNow = () => (g.performance === undefined ? Date.now() : g.performance.now());
  const byFrame =
    opts.grain !== 'timer' &&
    (opts.raf !== undefined || typeof g.requestAnimationFrame === 'function');
  const fps = opts.fps ?? (byFrame ? undefined : 60);
  if (fps !== undefined && !(fps > 0 && fps < Number.POSITIVE_INFINITY))
    throw new RangeError(`blits: a ticker's fps is a finite number above 0, not ${fps}`);
  const interval = fps === undefined ? 0 : 1000 / fps;

  const mixes: Ticked[] = [];
  /** Each mix's registration, which only the removes `add` handed out for it undo. */
  const unwakes = new Map<Ticked, { unwake: () => void }>();
  /** One entry a call to `after`, so its unsubscribe takes that one off and no other. */
  const fns: { fn: (timestamp: number) => void }[] = [];
  let holds = 0;
  let pending: unknown = null;
  let last = Number.NaN;

  const now = opts.now ?? perfNow;

  const request = byFrame
    ? (opts.raf ??
      ((cb: (t: number) => void) =>
        (g.requestAnimationFrame as NonNullable<Clocks['requestAnimationFrame']>)(cb)))
    : (cb: (t: number) => void) => {
        // Over a whole interval to wait, the clock went back past the grid: due at once.
        const wait = Number.isNaN(last) ? 0 : last + interval - now();
        return g.setTimeout(() => cb(now()), wait > interval ? 0 : Math.max(0, wait));
      };
  const cancel = byFrame
    ? (opts.caf ??
      ((id: number) => {
        if (opts.raf === undefined) g.cancelAnimationFrame?.(id);
      }))
    : (id: unknown) => g.clearTimeout(id);

  // Counts requests, so a frame `stop` could not cancel, with no `caf` to do it, runs nothing.
  let asked = 0;
  const ask = () => {
    const id = ++asked;
    pending = request((stamp) => {
      if (id === asked) frame(stamp);
    });
  };
  const schedule = () => {
    if (pending === null) ask();
  };
  // Set by `stop`, so a stop made inside a frame keeps that frame from asking for the next.
  let stopped = false;
  // While every mix it runs waits on a grid: the host time the soonest needs a frame, and the
  // timer sleeping toward it.
  let until = Number.NEGATIVE_INFINITY;
  let timer: unknown = null;
  // Something woke the loop since the last frame, so the next one syncs and tells `after`.
  let woken = true;
  const unsleep = () => {
    if (timer !== null) g.clearTimeout(timer);
    timer = null;
    until = Number.NEGATIVE_INFINITY;
  };
  const wake = () => {
    stopped = false;
    woken = true;
    if (timer !== null) unsleep();
    schedule();
  };
  /** Sleeps until host time `at`: a timer to just before it, then a frame. */
  const sleepUntil = (at: number) => {
    until = at;
    const wait = at - now() - (byFrame ? LEAD : 0);
    if (wait <= 0) {
      schedule();
      return;
    }
    timer = g.setTimeout(() => {
      timer = null;
      schedule();
    }, wait);
  };
  /** Per mix, the host time it next shows something new, as it answered after the last frame. */
  const dues = new Map<Ticked, number>();
  function frame(stamp: number) {
    pending = null;
    // A timer's stamp is already a reading of `now`; read again, a scripted clock would lose one.
    const t = byFrame && opts.now !== undefined ? opts.now() : stamp;
    // Short of the boundary it sleeps toward, with nothing woken, a frame shows nothing new.
    if (!woken && holds === 0 && t < until - SLACK) {
      ask();
      return;
    }
    // A capped loop skips a frame that comes early, and steps a grid so its rate does not drift
    // with the display's or with a timer's rounding. A long gap, as after sleeping, starts it again,
    // and so does a clock that went back.
    if (interval > 0 && !Number.isNaN(last)) {
      const gap = t - last;
      if (gap >= 0 && gap < interval - SLACK) {
        ask();
        return;
      }
      last = gap < 0 || gap >= 2 * interval ? t : last + interval;
    } else last = t;
    for (const [mix, held] of [...unwakes])
      try {
        if (unwakes.get(mix) !== held) continue;
        mix.sync(t);
      } catch (err) {
        throwLater(err);
      }
    // A frame that reached no mix's next boundary, and that nothing woke, drew nothing new.
    let drawn = woken;
    for (const mix of mixes) if (!(t < (dues.get(mix) ?? t) - SLACK)) drawn = true;
    woken = false;
    until = Number.NEGATIVE_INFINITY;
    if (drawn)
      for (const { fn } of [...fns])
        try {
          fn(t);
        } catch (err) {
          throwLater(err);
        }
    // Each awake mix's next frame; one with no grid, or no `next`, needs every frame.
    let at = Number.POSITIVE_INFINITY;
    for (const mix of mixes) {
      const due = mix.inert
        ? Number.POSITIVE_INFINITY
        : mix.next === undefined
          ? t
          : nextOf(mix, t);
      dues.set(mix, due);
      if (due < at) at = due;
      // One mix needing every frame decides it: the rest are not asked, as before grids.
      if (!(at > t)) break;
    }
    if (stopped) return;
    if (holds > 0 || !(at > t)) schedule();
    else if (at < Number.POSITIVE_INFINITY) sleepUntil(at);
  }

  return {
    add(mix) {
      let held = unwakes.get(mix);
      if (held === undefined) {
        mixes.push(mix);
        held = { unwake: mix.onWake(wake) };
        unwakes.set(mix, held);
      }
      wake();
      const mine = held;
      return () => {
        if (unwakes.get(mix) !== mine) return;
        mine.unwake();
        unwakes.delete(mix);
        dues.delete(mix);
        mixes.splice(mixes.indexOf(mix), 1);
      };
    },
    after(fn) {
      const entry = { fn };
      fns.push(entry);
      return () => {
        const i = fns.indexOf(entry);
        if (i >= 0) fns.splice(i, 1);
      };
    },
    hold() {
      holds++;
      wake();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        holds--;
      };
    },
    stop() {
      unsleep();
      if (pending !== null) cancel(pending as number);
      pending = null;
      asked++;
      stopped = true;
    },
    wake,
    now,
  };
}
