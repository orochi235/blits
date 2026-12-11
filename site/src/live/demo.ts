import type { MixOptions } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { claimClicks } from '../explainers/kit/click';
import { failDemo } from './failure';
import { type LoopOptions, loop } from './loop';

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
  /** Adds a listener, taken off when the demo stops. */
  on<K extends keyof HTMLElementEventMap>(
    target: HTMLElement | Window,
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
  ): void;
  /** Runs `frame` on every animation frame through `loop`, with `clock` its mix or transport. */
  frame(clock: { rebase(): void }, frame: (now: number) => void, opts?: LoopOptions): void;
  /** Closes each mix when the demo stops, so the debug panel no longer lists it. */
  closes(...mixes: { close(): void }[]): void;
  /** Runs `fn` when the demo stops. */
  stops(fn: () => void): void;
}

/** A live demo: `setup` builds it in `root`, and the function returned stops it and undoes it all. */
export function demo(
  setup: (d: Demo) => void | PromiseLike<void>,
  report = failDemo,
): (root: HTMLElement) => () => void {
  return (root) => {
    const existing = new Set(root.childNodes);
    const undo: (() => void)[] = [];
    let stopped = false;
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
      on: (target, type, fn) => {
        claimClicks(target, type);
        target.addEventListener(type, fn as EventListener);
        register(() => target.removeEventListener(type, fn as EventListener));
      },
      frame: (clock, frame, opts) => {
        if (stopped) return;
        let drew = false;
        register(
          loop(
            clock,
            root,
            (now) => {
              try {
                frame(now);
                drew = true;
              } catch (err) {
                fail(err, drew ? 'running' : 'startup');
              }
            },
            opts,
          ),
        );
      },
      closes: (...mixes) => {
        for (const m of mixes) register(() => m.close());
      },
      stops: register,
    };
    // One undo that throws is reported, and the rest still run.
    const stop = () => {
      if (stopped) return;
      stopped = true;
      for (const fn of undo.splice(0).reverse()) dispose(fn);
    };
    const fail = (err: unknown, phase: 'startup' | 'running' = 'startup') => {
      if (stopped) return;
      stop();
      console.error(err);
      for (const child of [...root.childNodes]) {
        if (!existing.has(child)) child.remove();
      }
      clearFailure = report(root, err, phase);
    };
    try {
      void Promise.resolve(setup(d)).catch((err) => fail(err));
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
