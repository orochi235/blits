import type { Move } from '@pg/blits/composition';
import { createTake } from '@pg/blits/moves';
import type { Player } from '@pg/blits/player';
import { useRef } from 'react';

/**
 * Records slider moves against the score while `on`: each call notes level `name` at `v` at the
 * score's ms, and the call that ends a drag (`done`) answers the drag's take, to lay over the
 * level's moves as one edit; null while not recording or for a take that caught nothing.
 */
export function useTakes(player: Player, on: boolean) {
  const takes = useRef(new Map<string, ReturnType<typeof createTake>>());
  return (name: string, v: number, done: boolean): Move[] | null => {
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
    return take && take.moves.length > 0 ? take.moves : null;
  };
}
