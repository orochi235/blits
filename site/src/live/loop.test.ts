// @vitest-environment happy-dom
import { kit, mix, patch, sum } from '@msb235/blits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loop, setHeld } from './loop';

interface Dot {
  i: number;
}
const DOT = kit<{ x: number }>({ x: sum() });
const sweep = patch<Dot, { x: number }>(1000, (phase) => ({ x: phase }), { writes: ['x'] });

// Frames come only when a test steps them, at the time it names, so a test can stall one.
let queue = new Map<number, (t: number) => void>();
let next = 1;
let clock = 0;
let focused = true;
const step = (t: number) => {
  clock = t;
  const due = [...queue.values()];
  queue = new Map();
  for (const fn of due) fn(t);
};
let root: HTMLElement;
beforeEach(() => {
  queue = new Map();
  clock = 0;
  focused = true;
  vi.stubGlobal('requestAnimationFrame', (fn: (t: number) => void) => {
    queue.set(next, fn);
    return next++;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => queue.delete(id));
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.spyOn(document, 'hasFocus').mockImplementation(() => focused);
  Object.defineProperty(document, 'timeline', {
    configurable: true,
    value: {
      get currentTime() {
        return clock;
      },
    },
  });
  root = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const looping = () => {
  const m = mix<Dot, { x: number }>(DOT, { name: 'loop test' });
  m.sync(0);
  const h = m.cue({ patch: sweep, subjects: [{ i: 0 }], loop: true });
  return { m, h };
};
const blur = () => {
  focused = false;
  window.dispatchEvent(new Event('blur'));
};
const regain = () => {
  focused = true;
  window.dispatchEvent(new Event('focus'));
};

describe('loop', () => {
  it('keeps a settling voice able to rise when the next frame comes after a long stall', () => {
    const { m, h } = looping();
    const stop = loop(m, root, (now) => m.sync(now), { sleep: false });
    for (const t of [16, 32, 48]) step(t);
    blur();
    step(1500);
    regain();
    expect(h.state).toBe('live');
    for (const t of [1516, 1532, 1548]) step(t);
    expect(h.state).toBe('live');
    stop();
  });

  it('stops when its own frame pauses the demo', () => {
    const { m } = looping();
    let frames = 0;
    const stop = loop(
      m,
      root,
      (now) => {
        frames++;
        m.sync(now);
        if (frames === 2) setHeld(root, true);
      },
      { sleep: false },
    );
    for (const t of [16, 32, 48, 64]) step(t);
    expect(frames).toBe(2);
    stop();
  });

  it('draws nothing after it stops, when focus came before its first frame', () => {
    focused = false;
    const { m } = looping();
    let frames = 0;
    const stop = loop(m, root, () => frames++, { sleep: false });
    regain();
    stop();
    step(16);
    expect(frames).toBe(0);
  });
});

it('settles a frozen voice that is still showing its last frame on blur', () => {
  const subject = { i: 0 };
  const m = mix<Dot, { x: number }>(DOT, { name: 'frozen settle' });
  m.sync(0);
  const h = m.cue({ patch: sweep, subjects: [subject], freeze: 'after' });
  const stop = loop(m, root, (now) => m.sync(now), { sleep: false });
  try {
    step(1100);
    expect(h.state).toBe('frozen');
    expect(m.probe(subject).x).toBe(1);
    blur();
    step(1250);
    expect(m.probe(subject).x).toBeLessThan(1);
    regain();
    step(1500);
    expect(m.probe(subject).x).toBeGreaterThan(0);
  } finally {
    stop();
    m.close();
  }
});
