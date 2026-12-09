import { kit, mix, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { frameTime, hasFuture, loop } from '../../../live/loop';
import { type GlowHost, type GlowPose, glowChannels, type Lamp, near, pulse } from './glow';

interface Pose extends GlowPose {
  x: number;
}

const K = kit<Pose>({ ...glowChannels, x: sum() });

export function mountLamps(
  surface: HTMLElement,
  lamps: readonly Lamp[],
  draw: (lamp: Lamp, pose: Pose) => void,
): () => void {
  // The host object is the app's: the mix hands it to every patch as `setting.host`.
  const host: GlowHost = { pointer: null };
  const m = mix<Lamp, Pose, GlowHost>(K, {
    name: 'lamps',
    host,
    history: { ms: 10_000, tape: createHistory, inputs: true },
  });
  m.sync(frameTime());
  m.cue({ patch: pulse, loop: true });
  m.cue({ patch: near });

  const point = (e: PointerEvent) => {
    const { left, top } = surface.getBoundingClientRect();
    host.pointer = { x: e.clientX - left, y: e.clientY - top };
    m.touch(); // something a patch reads changed: ask it again at the next probe
  };
  const leave = () => {
    host.pointer = null;
    m.touch();
  };
  surface.addEventListener('pointermove', point);
  surface.addEventListener('pointerleave', leave);

  let stopped = false;
  const stop = loop(
    m,
    surface,
    (now) => {
      m.sync(now);
      for (const lamp of lamps) {
        if (stopped) break;
        draw(lamp, m.probe(lamp));
      }
    },
    { settle: () => (hasFuture(m) ? [] : [m]) },
  );
  return () => {
    if (stopped) return;
    stopped = true;
    stop();
    surface.removeEventListener('pointermove', point);
    surface.removeEventListener('pointerleave', leave);
    m.close();
  };
}
