// @vitest-environment happy-dom
import { type Mix, watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';
import { mountLamps } from './app';
import type { GlowPose, Lamp } from './glow';

const point = (surface: HTMLElement, x: number, y: number) =>
  surface.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));

function lampMix(): Mix<Lamp, GlowPose> {
  const mix = watched()
    .entries()
    .find((entry) => entry.name === 'lamps')?.mix;
  if (!mix) throw new Error('missing lamps mix');
  return mix as unknown as Mix<Lamp, GlowPose>;
}

it('draws new lamps in surface coordinates and records pointer inputs for projection', () => {
  const undo = fakeClock();
  const surface = document.createElement('div');
  surface.getBoundingClientRect = () => new DOMRect(300, 200, 500, 500);
  const first = { x: 50, y: 0 };
  const next = { x: 50, y: 50 };
  const lamps = [first];
  const seen = new Map<Lamp, number>();
  const stop = mountLamps(surface, lamps, (lamp, pose) => seen.set(lamp, pose.glow));
  try {
    vi.advanceTimersByTime(16);
    expect(seen.get(first)).toBeLessThan(0.05);
    lamps.push(next);
    point(surface, 350, 250);
    vi.advanceTimersByTime(32);
    const glow = seen.get(next);
    expect(glow).toBeGreaterThan(1);
    const m = lampMix();
    const at = m.now;
    vi.advanceTimersByTime(16);
    point(surface, 700, 600);
    vi.advanceTimersByTime(32);
    expect(seen.get(next)).toBeLessThan(0.1);
    expect(m.project(at).probe(next).glow).toBeCloseTo(glow as number);
  } finally {
    stop();
    undo();
  }
});

it('settles and rebases through blur and focus', () => {
  const undo = fakeClock();
  const stop = mountLamps(document.createElement('div'), [{ x: 0, y: 0 }], () => {});
  try {
    vi.advanceTimersByTime(100);
    const m = lampMix();
    window.dispatchEvent(new Event('blur'));
    expect(m.voices().some((voice) => voice.state === 'fading')).toBe(true);
    vi.advanceTimersByTime(1000);
    const rested = m.now;
    vi.advanceTimersByTime(1000);
    expect(m.now).toBe(rested);
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(100);
    expect(m.now - rested).toBeLessThan(150);
    expect(m.now).toBeGreaterThan(rested);
  } finally {
    stop();
    undo();
  }
});

it('stops even when draw unmounts the surface', () => {
  const undo = fakeClock();
  let reads = 0;
  const stop = mountLamps(
    document.createElement('div'),
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
    () => {
      reads++;
      stop();
    },
  );
  try {
    vi.advanceTimersByTime(100);
    expect(reads).toBe(1);
  } finally {
    stop();
    undo();
  }
});
