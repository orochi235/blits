import { kit, mix, sum, tween } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { useEffect, useRef, useState } from 'react';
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
  private target = 1;
  private lastShown = 1;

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
      this.target = rest ? 0 : 1;
      this.move.to(HELD, this.target);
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
    this.lastShown = this.shown;
    return this.lastShown;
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
    return this.mix.inert && (this.sought ? this.shown : this.lastShown) === this.target;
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
