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

  const pointers = new Map<number, { x: number; y: number }>();
  const aim = () => {
    if (hasFuture(m)) return;
    const pointer = [...pointers.values()].at(-1);
    const box = surface.getBoundingClientRect();
    const next = pointer && {
      x: pointer.x - box.left,
      y: pointer.y - box.top,
    };
    const inside = next && next.x >= 0 && next.y >= 0 && next.x < box.width && next.y < box.height;
    const position = inside ? next : null;
    if (position?.x === host.pointer?.x && position?.y === host.pointer?.y) return;
    host.pointer = position;
    m.touch();
  };
  const point = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    aim();
  };
  const leave = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    aim();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') leave(e);
  };
  surface.addEventListener('pointermove', point);
  surface.addEventListener('pointerdown', point);
  surface.addEventListener('pointerleave', leave);
  surface.addEventListener('pointercancel', leave);
  window.addEventListener('pointerup', up);
  window.addEventListener('scroll', aim, true);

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
    surface.removeEventListener('pointerdown', point);
    surface.removeEventListener('pointerleave', leave);
    surface.removeEventListener('pointercancel', leave);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('scroll', aim, true);
    m.close();
  };
}
