// @vitest-environment happy-dom
import { type Mix, watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';
import { mountLamps } from './app';
import type { GlowPose, Lamp } from './glow';

const point = (surface: HTMLElement, x: number, y: number, pointerId = 1) =>
  surface.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerId }));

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
    vi.advanceTimersByTime(1000);
    expect(m.gain).toBe(0);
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

/** Two lamps 300 px apart on a 500 px surface at the page's origin, and how each last glowed. */
function pair() {
  const undo = fakeClock();
  const surface = document.createElement('div');
  surface.getBoundingClientRect = () => new DOMRect(0, 0, 500, 500);
  const left = { x: 50, y: 50 };
  const right = { x: 350, y: 50 };
  const seen = new Map<Lamp, number>();
  const stop = mountLamps(surface, [left, right], (lamp, pose) => seen.set(lamp, pose.glow));
  /** How much more the left lamp glows than the right: the pulse on both cancels out. */
  const lean = () => (seen.get(left) as number) - (seen.get(right) as number);
  const finish = () => {
    stop();
    undo();
  };
  return { surface, lean, finish };
}

it('follows a still pointer once a replay reaches the present, and leaves the tape whole', () => {
  const { surface, lean, finish } = pair();
  try {
    vi.advanceTimersByTime(100);
    point(surface, 50, 50);
    vi.advanceTimersByTime(500);
    const m = lampMix();
    m.seek(m.now - 550);
    point(surface, 350, 50);
    const depth = m.tape?.undoDepth();
    vi.advanceTimersByTime(16);
    expect(m.tape?.undoDepth()).toBe(depth);
    expect(lean()).toBeCloseTo(1);
    vi.advanceTimersByTime(1000);
    expect(lean()).toBeCloseTo(-1);
  } finally {
    finish();
  }
});

it('follows a surface that moves under a still pointer, and records nothing while both stay', () => {
  const { surface, lean, finish } = pair();
  try {
    point(surface, 50, 50);
    vi.advanceTimersByTime(32);
    expect(lean()).toBeCloseTo(1);
    const m = lampMix();
    const depth = m.tape?.undoDepth();
    vi.advanceTimersByTime(320);
    expect(m.tape?.undoDepth()).toBe(depth);
    surface.getBoundingClientRect = () => new DOMRect(-300, 0, 500, 500);
    vi.advanceTimersByTime(32);
    expect(lean()).toBeCloseTo(-1);
  } finally {
    finish();
  }
});

it('follows the newest pointer over the surface, past a newer one outside it', () => {
  const { surface, lean, finish } = pair();
  try {
    point(surface, 50, 50, 1);
    point(surface, 350, 50, 2);
    vi.advanceTimersByTime(32);
    expect(lean()).toBeCloseTo(-1);
    point(surface, 900, 50, 2);
    vi.advanceTimersByTime(32);
    expect(lean()).toBeCloseTo(1);
  } finally {
    finish();
  }
});

it('draws one resting frame when mounted unfocused, after the caller has its cleanup', () => {
  const undo = fakeClock();
  vi.mocked(document.hasFocus).mockReturnValue(false);
  const glows: number[] = [];
  let stop: (() => void) | undefined;
  try {
    stop = mountLamps(document.createElement('div'), [{ x: 0, y: 0 }], (_lamp, pose) => {
      expect(stop).toBeDefined();
      glows.push(pose.glow);
    });
    expect(glows).toEqual([]);
    vi.advanceTimersByTime(500);
    expect(glows).toEqual([0]);
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(500);
    expect(glows.at(-1)).toBeGreaterThan(0);
  } finally {
    stop?.();
    undo();
  }
});
