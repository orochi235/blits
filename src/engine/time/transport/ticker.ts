import type { Ticked, Ticker, TickerOptions } from '../../../types.js';
import { timeRounding } from '../../trace/trace-time.js';
import { tickerNext } from '../grid-set.js';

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

/** Slack under a capped loop's interval that still counts as due, for a display whose frames jitter. */
const SLACK = 1;
/**
 * Whether a frame at `t` comes before `due`, a mix's next boundary, by more than rounding: a grid takes a
 * time a few ulps short of a cell as in it.
 */
function short(t: number, due: number): boolean {
  return due === Number.POSITIVE_INFINITY || t < due - 4 * timeRounding(t, due);
}

/**
 * How long before a mix's next boundary a ticker sleeping on animation frames wakes its timer, ms:
 * a timer runs late by a few ms, and the frame after it lands on the display's next refresh.
 */
const LEAD = 20;
/** The longest a `setTimeout` waits, ms: past it, one fires at once. */
const LONGEST = 2 ** 31 - 1;

/** Checks that an engine registration can move its own clock. */
export const tickerAdd = Symbol();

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
  const earliest = Math.max(0, interval - SLACK);

  /** Each mix's registration, in the order added, and how many of the removes `add` handed out for it are uncalled. */
  const unwakes = new Map<Ticked, { unwake: () => void; adds: number }>();
  /** One entry a call to `after`, so its unsubscribe takes that one off and no other. */
  const fns: { fn: (timestamp: number) => void; on: boolean }[] = [];
  let holds = 0;
  let closed = false;
  const open = (what: string) => {
    if (closed) throw new Error(`blits: ${what} on a closed ticker`);
  };
  let pending: unknown = null;
  let last = Number.NaN;
  /** The time of the last frame synced; a reading before it is of a clock that went back. */
  let synced = Number.NaN;

  const frameClock = byFrame && opts.raf !== undefined && opts.now === undefined;
  let latestFrame = Number.NaN;
  const now = opts.now ?? (frameClock ? () => latestFrame : perfNow);

  const request = byFrame
    ? (opts.raf ??
      ((cb: (t: number) => void) =>
        (g.requestAnimationFrame as NonNullable<Clocks['requestAnimationFrame']>)(cb)))
    : (cb: (t: number) => void) => {
        const at = Number.isNaN(last) ? last : now();
        const wait = at < synced || Number.isNaN(last) ? 0 : last + interval - at;
        return g.setTimeout(() => cb(now()), Math.min(LONGEST, Math.max(0, wait)));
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
  // The soonest of `dues` where no frame is needed before it, Infinity where no mix needs one again;
  // -Infinity while something needs the next frame, or one is under way. And the timer sleeping
  // toward it, which only `settle` sets.
  let until = Number.NEGATIVE_INFINITY;
  let timer: unknown = null;
  // Something woke the loop since the last frame, so the next one syncs and tells `after`. Not so
  // until an `add` or a `wake`: a `hold` alone asks for frames that show nothing.
  let woken = false;
  const unsleep = () => {
    if (timer !== null) g.clearTimeout(timer);
    timer = null;
  };
  /** Asks for the next frame, and starts a stopped loop, without saying anything new shows on it. */
  const rouse = () => {
    if (closed) return;
    schedule();
    stopped = false;
    until = Number.NEGATIVE_INFINITY;
    unsleep();
  };
  const wake = () => {
    if (closed) return;
    rouse();
    woken = true;
  };
  /** Waits on what comes next: a frame, a timer to just before `until`, or nothing. */
  const settle = () => {
    unsleep();
    if (stopped || closed || pending !== null) return;
    if (woken || holds > 0 || until === Number.NEGATIVE_INFINITY) {
      schedule();
      return;
    }
    if (until === Number.POSITIVE_INFINITY) return;
    // Frames given with no clock are the only reading of their time, so the next one is asked for.
    if (frameClock) {
      schedule();
      return;
    }
    const at = now();
    const wait = until - at - (byFrame ? LEAD : 0);
    // A clock that went back says nothing of `until`, so a frame reads both again.
    if (wait <= 0 || at < synced) schedule();
    else timer = g.setTimeout(settle, Math.min(wait, LONGEST));
  };
  /** Per mix, the host time it next shows something new, as it answered after the last frame. */
  const dues = new Map<Ticked, number>();
  /** The soonest of `dues`, which holds only mixes still on; Infinity with none. */
  const soonest = () => {
    let at = Number.POSITIVE_INFINITY;
    for (const due of dues.values()) if (due < at) at = due;
    return at;
  };
  function frame(stamp: number) {
    pending = null;
    // A timer's stamp is already a reading of `now`; read again, a scripted clock would lose one.
    const t = byFrame && opts.now !== undefined ? opts.now() : stamp;
    latestFrame = t;
    const back = t < synced;
    // Short of the boundary it sleeps toward, with nothing woken, a frame shows nothing new.
    if (!woken && holds === 0 && !back && short(t, until)) {
      settle();
      return;
    }
    // A capped loop skips a frame that comes early, and steps a grid so its rate does not drift
    // with the display's or with a timer's rounding. A long gap, as after sleeping, starts it again,
    // and so does a clock that went back.
    if (!back && interval > 0 && !Number.isNaN(last)) {
      const gap = t - last;
      if (gap < earliest) {
        ask();
        return;
      }
      last = gap >= 2 * interval ? t : last + interval;
    } else last = t;
    synced = t;
    until = Number.NEGATIVE_INFINITY;
    // Taken before any callback runs, so a wake one of them makes is the next frame's.
    let drawn = woken;
    woken = false;
    // Those on as the frame began: a callback can take one off, or close the ticker.
    const held = [...unwakes];
    for (const [mix, reg] of held)
      try {
        if (unwakes.get(mix) !== reg) continue;
        // A boundary on a clock that has since gone back says nothing.
        const due = dues.get(mix) ?? t;
        if (!short(t, due) || (back && due !== Number.POSITIVE_INFINITY)) drawn = true;
        mix.sync(t);
      } catch (err) {
        throwLater(err);
      }
    if (drawn)
      for (const entry of [...fns]) {
        if (closed) break;
        if (!entry.on) continue;
        try {
          entry.fn(t);
        } catch (err) {
          throwLater(err);
        }
      }
    // Each awake mix's next frame; one with no grid, or no `next`, needs every frame. All are asked,
    // even past one that decides it: once that one is removed, the rest are judged by their answers.
    for (const [mix, reg] of held) {
      if (unwakes.get(mix) !== reg) continue;
      let due = t;
      try {
        if (mix.inert) due = Number.POSITIVE_INFINITY;
        else {
          if (reg.adds === 0) continue;
          const ticked: Ticked & { [tickerNext]?(t: number): number } = mix;
          due = ticked[tickerNext]?.(t) ?? mix.next?.(t) ?? t;
        }
      } catch (err) {
        throwLater(err);
      }
      // Either callback may have taken it off.
      if (reg.adds !== 0) dues.set(mix, due);
    }
    // Once all have answered, since one's `next` may take off another.
    const at = soonest();
    // One asked for meanwhile, by a wake or a hold, is not to be skipped as short of a boundary.
    if (pending === null && holds === 0 && at > t) until = at;
    settle();
  }

  const stop = () => {
    unsleep();
    until = Number.NEGATIVE_INFINITY;
    const request = pending;
    pending = null;
    asked++;
    stopped = true;
    // Last, so one that throws leaves the ticker stopped.
    if (request !== null) cancel(request as number);
  };

  return {
    add(mix) {
      open('add');
      const ticked: Ticked & { [tickerAdd]?(): void } = mix;
      ticked[tickerAdd]?.();
      let held = unwakes.get(mix);
      if (held === undefined) {
        // On before its `onWake` runs, which may close the ticker or add the mix again.
        held = { unwake: () => {}, adds: 1 };
        unwakes.set(mix, held);
        try {
          const reg = held;
          held.unwake = mix.onWake(() => {
            if (unwakes.get(mix) === reg) wake();
          });
        } catch (err) {
          if (unwakes.get(mix) === held) unwakes.delete(mix);
          throw err;
        }
        // Closed meanwhile, with no unsubscribe yet for the close to call.
        if (closed) held.unwake();
      } else held.adds++;
      const mine = held;
      try {
        wake();
      } catch (err) {
        if (unwakes.get(mix) === mine && --mine.adds === 0) {
          unwakes.delete(mix);
          dues.delete(mix);
          try {
            mine.unwake();
          } catch (cleanup) {
            throwLater(cleanup);
          }
        }
        throw err;
      }
      let removed = false;
      return () => {
        if (removed || unwakes.get(mix) !== mine) return;
        removed = true;
        if (--mine.adds > 0) return;
        unwakes.delete(mix);
        dues.delete(mix);
        try {
          // Waiting on a boundary, which may have been this mix's; else the next frame settles it.
          if (until > Number.NEGATIVE_INFINITY) {
            until = soonest();
            settle();
          }
        } catch (err) {
          try {
            mine.unwake();
          } catch (cleanup) {
            throwLater(cleanup);
          }
          throw err;
        }
        mine.unwake();
      };
    },
    after(fn) {
      open('after');
      const entry = { fn, on: true };
      fns.push(entry);
      return () => {
        entry.on = false;
        const i = fns.indexOf(entry);
        if (i >= 0) fns.splice(i, 1);
      };
    },
    hold() {
      open('hold');
      rouse();
      holds++;
      let released = false;
      return () => {
        if (released || closed) return;
        released = true;
        holds--;
      };
    },
    stop,
    wake,
    now,
    close() {
      if (closed) return;
      closed = true;
      const registrations = [...unwakes.values()];
      for (const reg of registrations) reg.adds = 0;
      unwakes.clear();
      dues.clear();
      fns.length = 0;
      holds = 0;
      try {
        stop();
      } catch (err) {
        throwLater(err);
      }
      for (const { unwake } of registrations)
        try {
          unwake();
        } catch (err) {
          throwLater(err);
        }
    },
  };
}
