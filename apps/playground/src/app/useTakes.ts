import { createTake, type Take } from '@pg/blits/moves';
import type { Player } from '@pg/blits/player';
import { useCallback, useRef } from 'react';

/**
 * Records slider moves against the score while `on`: each call notes level `name` at `v` at the
 * score's ms, and the call that ends a drag (`done`) answers the drag's take, to lay over the
 * level's moves as one edit; null while not recording or for a take that caught nothing.
 */
export function useTakes(player: Player) {
  const takes = useRef(new Map<string, ReturnType<typeof createTake>>());
  const lap = useCallback((length: number) => {
    for (const take of takes.current.values()) take.lap(length);
  }, []);
  const record = (name: string, v: number, done: boolean, on: boolean): Take | null => {
    let take = takes.current.get(name);
    if (on) {
      if (!take) {
        take = createTake();
        takes.current.set(name, take);
      }
      take.add(player.t, v);
    }
    if (!done) return null;
    takes.current.delete(name);
    return take?.passes.some((pass) => pass.length > 0) ? take.passes : null;
  };
  return { lap, record };
}
