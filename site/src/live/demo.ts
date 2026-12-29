import type { MixOptions } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { claimClicks } from '../explainers/kit/click';
import { failDemo } from './failure';
import { type Clock, type Loop, type LoopOptions, loop } from './loop';

/** How far back a demo's mixes can seek unless it says otherwise, ms. */
export const KEPT = 10_000;

/** What a demo is handed to set itself up with; everything it registers is undone when it stops. */
export interface Demo {
  readonly root: HTMLElement;
  /**
   * A mix's options: its name, history to seek back `ms`, and `more`. A mix on a transport takes
   * the transport's history, so it gets none of its own.
   */
  options<H = unknown>(name: string, more?: MixOptions<H>, ms?: number): MixOptions<H>;
  /** History for a transport or a mix: `ms` of it, with a tape, so it can seek back. */
  history(ms?: number): NonNullable<MixOptions['history']>;
  /**
   * Takes input: calls `fn` on each event until the demo stops, and then paints what it changed, so
   * a paused demo shows it too. Every press, key, and slider of a demo comes in here. A scroll is
   * heard from any element inside `target`, though scrolls don't bubble; `capture` hears any other
   * type that way, before what is inside `target` does.
   */
  on<K extends keyof HTMLElementEventMap>(
    target: HTMLElement | Window,
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
    opts?: { capture?: boolean },
  ): void;
  /**
   * Runs the demo through `loop`: `sync` moves `clock`, its mix or transport, to each frame's time,
   * and `paint` draws what the mixes read. `paint` also runs after a seek and after input, so a demo
   * subscribes to neither. What it shows comes from the mix, so a seek back puts that back too.
   */
  frame(
    clock: Clock | readonly Clock[],
    sync: (now: number) => void,
    paint: () => void,
    opts?: LoopOptions,
  ): void;
  /** Paints again, for a change that is neither input nor a mix's, such as a resize. */
  repaint(): void;
  /** Closes each mix when the demo stops, so the debug panel no longer lists it. */
  closes(...mixes: { close(): void }[]): void;
  /** Runs `fn` when the demo stops. */
  stops(fn: () => void): void;
  /** Uses a loaded value while this mount owns the stage, reporting any load or callback failure. */
  load<T>(pending: PromiseLike<T>, use: (value: T) => void | undefined): void;
  /** Stops this scope and reports its failure to the host. */
  fail(err: unknown): void;
}

/** The loop a demo's input paints through, once it has one. */
export interface Stage {
  loop?: Loop;
}

/**
 * A live demo: `setup` builds it in `root`, and the function returned stops it and undoes it all,
 * taking out of `root` whatever was added since it started.
 */
export function demo(
  setup: (d: Demo) => void | undefined,
  report = failDemo,
  sharedStage?: Stage,
): (root: HTMLElement) => () => void {
  return (root) => {
    const stage = sharedStage ?? {};
    const existing = new Set(root.childNodes);
    const undo: (() => void)[] = [];
    let stopped = false;
    let drew = false;
    let clearFailure: (() => void) | undefined;
    const dispose = (fn: () => void) => {
      try {
        fn();
      } catch (err) {
        console.error(err);
      }
    };
    const register = (fn: () => void) => {
      if (stopped) dispose(fn);
      else undo.push(fn);
    };
    const history = (ms = KEPT) => ({ ms, tape: createHistory });
    const d: Demo = {
      root,
      history,
      options: (name, more = {}, ms = KEPT) => {
        const { history: own, ...rest } = more;
        return {
          ...rest,
          name,
          ...(rest.transport ? {} : { history: 'history' in more ? own : history(ms) }),
        };
      },
      on: (target, type, fn, { capture = type === 'scroll' } = {}) => {
        const release = claimClicks(target, type);
        const take = (e: Event) => {
          const act = () => fn(e as HTMLElementEventMap[typeof type]);
          if (stage.loop === undefined) act();
          else stage.loop.act(act, type === 'pointermove' || type === 'scroll');
        };
        target.addEventListener(type, take, { capture });
        register(() => {
          target.removeEventListener(type, take, { capture });
          release();
        });
      },
      frame: (clock, sync, paint, opts) => {
        if (stopped) return;
        const guard = (fn: () => void) => {
          if (stopped) return;
          try {
            fn();
          } catch (err) {
            fail(err);
          }
        };
        const mine = loop(
          clock,
          root,
          (now) => guard(() => sync(now)),
          () =>
            guard(() => {
              paint();
              drew = true;
            }),
          opts,
        );
        stage.loop = mine;
        register(() => {
          mine.stop();
          if (stage.loop === mine) stage.loop = undefined;
        });
      },
      repaint: () => stage.loop?.paint(),
      closes: (...mixes) => {
        for (const m of mixes) register(() => m.close());
      },
      stops: register,
      fail: (err) => fail(err),
      load(pending, use) {
        void Promise.resolve(pending)
          .then((value) => {
            if (!stopped) use(value);
          })
          .catch((err) => fail(err));
      },
    };
    // One undo that throws is reported, and the rest still run. What the demo added to `root` goes last.
    const stop = () => {
      if (stopped) return;
      stopped = true;
      for (const fn of undo.splice(0).reverse()) dispose(fn);
      for (const child of [...root.childNodes]) if (!existing.has(child)) child.remove();
    };
    const fail = (err: unknown) => {
      if (stopped) return;
      stop();
      console.error(err);
      clearFailure = report(root, err, drew ? 'running' : 'startup');
    };
    try {
      setup(d);
    } catch (err) {
      // A setup that fails partway, as WebGL refused does, undoes what it built and says so.
      fail(err);
    }
    return () => {
      stop();
      clearFailure?.();
      clearFailure = undefined;
    };
  };
}
