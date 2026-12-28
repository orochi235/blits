import { type Kit, kit, mix, sum, tween } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { useEffect, useRef, useState } from 'react';
import type { Frame } from './scene';
import { SETTLE } from './settle-ms';

interface Shown {
  shown: number;
}

const HELD = {};

/**
 * How much of a held frame shows, 1 playing and 0 at rest, on a mix of its own: an explainer
 * settles over the frame it stopped on, so the run its player replays stays as it was played.
 */
export class Settle {
  readonly mix;
  private readonly move;
  /** Set where something else, such as a debugger, sought the mix since it last synced. */
  private sought = false;
  private own = false;

  constructor(name: string, now: number) {
    this.move = tween<object, Shown>('shown', { from: 1, to: 1, ms: SETTLE });
    this.mix = mix<object, Shown>(kit<Shown>({ shown: sum() }), {
      name,
      history: { ms: 2 * SETTLE, tape: createHistory },
    });
    this.mix.sync(now);
    this.mix.cue({ patch: this.move, subjects: [HELD], name: 'shown' });
    this.mix.onSeek(() => {
      if (!this.own) this.sought = true;
    });
  }

  /** Heads to rest, or back up, from wherever it stands; the time it stood still is not its own. */
  go(rest: boolean): void {
    this.own = true;
    try {
      this.mix.rebase();
      this.move.to(HELD, rest ? 0 : 1);
    } finally {
      this.own = false;
    }
  }

  /**
   * How much of the held frame shows at frame time `now`. From where a debugger sought it, it plays
   * on from there, not counting the time it stood still.
   */
  at(now: number): number {
    if (this.sought) {
      this.sought = false;
      this.mix.rebase();
    }
    this.mix.sync(now);
    return this.shown;
  }

  /** How much of the held frame shows where the mix stands, without moving it. */
  get shown(): number {
    return this.mix.probe(HELD).shown;
  }

  /**
   * Calls `fn` where something other than this settle moves the mix or sets it going, such as a
   * debugger's seek. Returns a function that stops listening.
   */
  onMoved(fn: () => void): () => void {
    const seek = this.mix.onSeek(() => {
      if (!this.own) fn();
    });
    const wake = this.mix.onWake(() => {
      if (!this.own) fn();
    });
    return () => {
      seek();
      wake();
    };
  }

  /** Where it has nowhere left to go, so nothing need sync it. */
  get still(): boolean {
    return this.mix.inert;
  }

  close(): void {
    this.mix.close();
  }
}

/**
 * How much of the frame shows while `rest` holds and after: it settles to rest over `SETTLE` as
 * `rest` turns on, and rises as it turns off. Its mix, `name`, is made in the browser.
 */
export function useSettle(name: string, rest: boolean): number {
  const settle = useRef<Settle | null>(null);
  const [shown, setShown] = useState(1);
  useEffect(() => {
    const s = new Settle(name, performance.now());
    settle.current = s;
    return () => {
      s.close();
      settle.current = null;
    };
  }, [name]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `name` remakes the Settle this reads.
  useEffect(() => {
    const s = settle.current;
    if (s === null) return;
    s.go(rest);
    let id = 0;
    const tick = (now: number) => {
      setShown(s.at(now));
      id = s.still ? 0 : requestAnimationFrame(tick);
    };
    const run = () => {
      if (id === 0) id = requestAnimationFrame(tick);
    };
    run();
    // Idle at rest, it still shows where a debugger seeks the mix, and plays on from there.
    const stop = s.onMoved(() => {
      setShown(s.shown);
      run();
    });
    return () => {
      stop();
      cancelAnimationFrame(id);
    };
  }, [name, rest]);
  return shown;
}

/**
 * `frame` with each pose, the solo poses the ledger shows included, weighed toward rest by `w`
 * through each channel's own `scale`. A channel with no `scale`, such as `last()`, drops out at
 * `off` or below, as the mix drops it: `off` is the mix's `band.off`, 0 by default. Its `played`
 * poses and `history` stay as they were.
 *
 * Settled factors no longer multiply to the settled product, so where the `focus` subject's solo
 * values multiplied to its `mul` value, its settled value is the product of the settled ones, as the
 * ledger lists them. Voices that fold another way, as in one role, settle from the value they made.
 */
export function settled<I, O>(
  kitOf: Kit<O>,
  frame: Frame<I, O>,
  w: number,
  off = 0,
  focus = -1,
): Frame<I, O> {
  if (w >= 1) return frame;
  const channels = kitOf as Record<
    string,
    {
      kind?: string;
      rest?: unknown;
      merge(a: unknown, b: unknown): unknown;
      scale?(v: unknown, w: number): unknown;
    }
  >;
  const weigh = (pose: O): O => {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(pose as Record<string, unknown>)) {
      const channel = channels[key];
      if (v === undefined) out[key] = v;
      else if (channel?.scale !== undefined) out[key] = channel.scale(v, w);
      else if (w > off) out[key] = v;
    }
    return out as O;
  };
  const poses = frame.poses.map(weigh);
  const alone = frame.alone.map(weigh);
  const ledgerPose = poses[focus] as Record<string, unknown> | undefined;
  if (ledgerPose) {
    for (const key of Object.keys(ledgerPose)) {
      const channel = channels[key];
      if (channel?.kind !== 'mul' || ledgerPose[key] === undefined) continue;
      const product = (solos: O[]) => {
        let value = channel.rest;
        for (const solo of solos as Record<string, unknown>[]) {
          if (solo[key] !== undefined) value = channel.merge(value, solo[key]);
        }
        return value as number;
      };
      const fold = (frame.poses[focus] as Record<string, unknown>)[key] as number;
      if (Math.abs(product(frame.alone) - fold) <= 1e-9 * Math.max(1, Math.abs(fold))) {
        ledgerPose[key] = product(alone);
      }
    }
  }
  return {
    ...frame,
    fade: (frame.fade ?? 1) * w,
    poses,
    alone,
  };
}
