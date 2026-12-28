import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import type { Subject } from '@pg/blits/stage';
import { useEffect, useMemo, useRef } from 'react';

/**
 * The player of `comp`, rebuilt where the score stands on every edit, and whenever `opened` changes, so
 * opening the composition already showing plays what it holds, without the changes made live to it.
 * `tick` is called whenever what it plays may have changed.
 */
export function usePlayer(
  comp: Composition,
  subjects: readonly Subject[],
  opened: number,
  tick: () => void,
): Player {
  const now = useRef({ comp, opened });
  now.current = { comp, opened };
  const last = useRef<Player | null>(null);
  /** What the player was last built for. */
  const built = useRef(now.current);
  // A new stage needs new columns, so a new player; it takes over the old one's playhead and sliders.
  // It is made unlisted, since a render can be thrown away, and listed once mounted.
  const player = useMemo(() => {
    const build = (listed: boolean) =>
      compile(now.current.comp, subjects, { solos: true, name: 'playground', listed });
    const p = new Player(build, subjects, {
      levels: now.current.comp.levels,
      from: last.current,
      length: now.current.comp.length,
      listed: false,
    });
    built.current = now.current;
    return p;
  }, [subjects]);
  useEffect(() => {
    last.current = player;
    player.list(true);
    return () => player.list(false);
  }, [player]);
  useEffect(() => player.subscribe(tick), [player, tick]);
  // Every edit recompiles and replays to the playhead.
  useEffect(() => {
    if (built.current.comp !== comp || built.current.opened !== opened)
      player.rebuild(comp.levels, comp.length);
    built.current = { comp, opened };
    tick();
  }, [comp, opened, player, tick]);
  return player;
}
