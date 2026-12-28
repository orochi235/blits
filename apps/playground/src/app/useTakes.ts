import type { Level } from '@pg/blits/composition';
import { createTake } from '@pg/blits/moves';
import type { Player } from '@pg/blits/player';
import { useLayoutEffect, useMemo } from 'react';

/** The pending level drags for one opening, with their original slider overrides. */
export function useTakes(player: Player, opened: number, levels: readonly Level[], on: boolean) {
  const drags = useMemo(
    () => new Map<string, { prior: number | undefined; take: ReturnType<typeof createTake> }>(),
    [player, opened],
  );
  const cancel = (name: string) => {
    const drag = drags.get(name);
    if (!drag) return;
    drags.delete(name);
    if (drag.prior === undefined) player.release(name);
    else player.setLevel(name, drag.prior);
  };
  useLayoutEffect(() => {
    const off = player.onJump((from, to) => {
      for (const { take } of drags.values()) take.jump(from, to);
    });
    return () => {
      off();
      for (const name of drags.keys()) {
        const drag = drags.get(name);
        if (drag?.prior === undefined) player.release(name);
        else player.setLevel(name, drag.prior);
      }
      drags.clear();
    };
  }, [player, drags]);
  useLayoutEffect(() => {
    for (const name of drags.keys()) if (!levels.some((level) => level.name === name)) drags.delete(name);
  }, [drags, levels]);

  return {
    cancel,
    change(name: string, value: number, done: boolean) {
      let drag = drags.get(name);
      if (!drag) {
        drag = { prior: player.moved.get(name), take: createTake() };
        drags.set(name, drag);
      }
      player.setLevel(name, value);
      if (on) drag.take.add(player.t, value);
      if (!done) return null;
      drags.delete(name);
      return drag.take.segments[0]?.length ? drag.take.segments : null;
    },
  };
}
