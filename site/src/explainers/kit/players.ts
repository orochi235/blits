import { useEffect, useRef, useState } from 'react';
import type { Toggle } from './Explainer';
import { Player } from './player';
import { Playhead } from './playhead';
import { releaseAll } from './release';
import type { Scene } from './scene';
import { offAt, type Switched } from './voice-switches';

/** The players an explainer runs for one config, with the scenes and config they were made from. */
export interface Players<I, O, C> {
  main: Player<I, O, C>;
  /** Where the main player's run stands, which the frame loop syncs and a scrub seeks. */
  head: Playhead<I, O, C>;
  /** The twin's player, which follows the main one's time; null for an explainer with no twin. */
  twin: Playhead<I, O, C> | null;
  scene: Scene<I, O, C>;
  twinScene: Scene<I, O, C> | null;
  config: C;
}

/**
 * The players for `scene`, and `twin` if given, at `config`. They are made in an effect and closed
 * in its cleanup, as a mix under React has to be: a render React throws away, or StrictMode's
 * second run of an effect, then leaves no mix listed and no scene attached. Null until the first
 * effect runs. The voices `toggles` names start as they stood on the players replaced.
 */
export function usePlayers<I, O, C>(
  scene: Scene<I, O, C>,
  config: C,
  duration: number,
  names: { main: string; twin: string },
  twin?: (config: C) => Scene<I, O, C>,
  toggles?: readonly Toggle<C>[],
): Players<I, O, C> | null {
  const [made, setMade] = useState<Players<I, O, C> | null>(null);
  const { main: mainName, twin: twinName } = names;
  const switches = useRef(toggles);
  switches.current = toggles;
  const before = useRef<Switched<C> | null>(null);
  useEffect(() => {
    const off = offAt(switches.current, config, before.current);
    const main = new Player(scene, config, { name: mainName, duration, off });
    const close = [() => main.close()];
    try {
      const twinScene = twin?.(config) ?? null;
      const other = twinScene && new Player(twinScene, config, { name: twinName, duration });
      if (other) close.push(() => other.close());
      setMade({
        main,
        head: new Playhead(main, duration),
        twin: other && new Playhead(other, duration),
        scene,
        twinScene,
        config,
      });
    } catch (error) {
      try {
        releaseAll(close);
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'explainer setup and cleanup failed');
      }
      throw error;
    }
    return () => {
      before.current = { config, on: main.switched };
      releaseAll(close);
    };
  }, [scene, config, duration, mainName, twinName, twin]);
  return made;
}
