import { kit, mix, sum, tween } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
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
  const start = Number(document.timeline.currentTime ?? performance.now());
  m.sync(start);
  m.cue({ patch: pulse, loop: true });
  m.cue({ patch: near });

  // Each pointer's client coordinates, the last moved at the end.
  const pointers = new Map<number, { x: number; y: number }>();
  // Read once a frame, since the surface can move or a replay can end under a still pointer.
  const aim = () => {
    // A touch while recorded calls lie ahead would cut them off.
    const tape = m.tape;
    if (tape?.timestampAt(tape.undoDepth()) !== undefined) return;
    const box = surface.getBoundingClientRect();
    let position: GlowHost['pointer'] = null;
    for (const pointer of pointers.values()) {
      const x = pointer.x - box.left;
      const y = pointer.y - box.top;
      if (x >= 0 && y >= 0 && x < box.width && y < box.height) position = { x, y };
    }
    if (position?.x === host.pointer?.x && position?.y === host.pointer?.y) return;
    host.pointer = position;
    m.touch();
  };
  const point = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const leave = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') leave(e);
  };
  surface.addEventListener('pointermove', point);
  surface.addEventListener('pointerdown', point);
  surface.addEventListener('pointerleave', leave);
  surface.addEventListener('pointercancel', leave);
  window.addEventListener('pointerup', up);

  const settle = mix<HTMLElement, { gain: number }>(kit({ gain: sum() }), {
    name: 'lamps focus',
    listed: false,
  });
  settle.sync(start);
  let away = !document.hasFocus();
  const initial = away ? 0 : 1;
  const gain = tween<HTMLElement, { gain: number }>('gain', {
    from: initial,
    to: initial,
    ms: 400,
  });
  settle.cue({ patch: gain, subjects: [surface] });
  let stopped = false;
  let frameId: number | null = null;
  const paint = () => {
    for (const lamp of lamps) {
      if (stopped) break;
      draw(lamp, m.probe(lamp));
    }
  };
  const wake = () => {
    if (stopped || frameId !== null) return;
    frameId = requestAnimationFrame((now) => {
      frameId = null;
      settle.sync(now);
      m.gain = settle.probe(surface).gain;
      m.sync(now);
      aim();
      paint();
      if (!away || m.gain > 0) wake();
    });
  };
  const focus = (on: boolean) => {
    if (away === !on) return;
    away = !on;
    if (on) m.rebase();
    settle.rebase();
    gain.to(surface, on ? 1 : 0);
    wake();
  };
  const blur = () => focus(false);
  const regain = () => focus(true);
  window.addEventListener('blur', blur);
  window.addEventListener('focus', regain);
  const unseek = m.onSeek(paint);
  m.gain = initial;
  // Drawn first in a frame, focused or not, so `draw` never runs before the caller has the cleanup.
  wake();
  return () => {
    if (stopped) return;
    stopped = true;
    if (frameId !== null) cancelAnimationFrame(frameId);
    unseek();
    window.removeEventListener('blur', blur);
    window.removeEventListener('focus', regain);
    settle.close();
    surface.removeEventListener('pointermove', point);
    surface.removeEventListener('pointerdown', point);
    surface.removeEventListener('pointerleave', leave);
    surface.removeEventListener('pointercancel', leave);
    window.removeEventListener('pointerup', up);
    m.close();
  };
}
