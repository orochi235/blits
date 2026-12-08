import { kit, mix, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { type GlowHost, type GlowPose, glowChannels, type Lamp, near, pulse } from './glow';

interface Pose extends GlowPose {
  x: number;
}

const K = kit<Pose>({ ...glowChannels, x: sum() });

export function mountLamps(lamps: Lamp[], draw: (lamp: Lamp, pose: Pose) => void): () => void {
  // The host object is the app's: the mix hands it to every patch as `setting.host`.
  const host: GlowHost = { pointer: { x: 0, y: 0 } };
  const m = mix<Lamp, Pose, GlowHost>(K, {
    name: 'lamps',
    host,
    history: { ms: 10_000, tape: createHistory },
  });
  m.sync(performance.now());
  m.cue({ patch: pulse, loop: true });
  m.cue({ patch: near, subjects: lamps });

  const point = (e: PointerEvent) => {
    host.pointer.x = e.clientX;
    host.pointer.y = e.clientY;
    m.touch(); // something a patch reads changed: ask it again at the next probe
  };
  window.addEventListener('pointermove', point);

  let id = requestAnimationFrame(function frame(now) {
    m.sync(now);
    for (const lamp of lamps) draw(lamp, m.probe(lamp));
    id = requestAnimationFrame(frame);
  });

  return () => {
    cancelAnimationFrame(id);
    window.removeEventListener('pointermove', point);
    m.close();
  };
}
