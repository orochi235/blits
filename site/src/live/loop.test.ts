// @vitest-environment happy-dom
import { kit, mix, patch, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasFuture, loop, setHeld } from './loop';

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

const looping = (reduce = false) => {
  const m = mix<Dot, { x: number }>(DOT, { name: 'loop test', reduce });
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
    const { stop } = loop(
      m,
      root,
      (now) => m.sync(now),
      () => {},
      { sleep: false },
    );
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
    const { stop } = loop(
      m,
      root,
      (now) => {
        frames++;
        m.sync(now);
        if (frames === 2) setHeld(root, true);
      },
      () => {},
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
    const { stop } = loop(
      m,
      root,
      () => frames++,
      () => {},
      { sleep: false },
    );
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
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
    { sleep: false },
  );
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

it('keeps one request when a running frame holds and resumes the loop', () => {
  const { m } = looping();
  const { stop } = loop(
    m,
    root,
    (now) => {
      m.sync(now);
      setHeld(root, true);
      setHeld(root, false);
    },
    () => {},
    { sleep: false },
  );
  step(16);
  expect(queue.size).toBe(1);
  stop();
  expect(queue.size).toBe(0);
  m.close();
});

it('discards time spent blurred before the next frame', () => {
  const { m, h } = looping();
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
    { sleep: false },
  );
  step(16);
  const elapsed = h.elapsed;
  blur();
  clock = 1500;
  regain();
  step(1516);
  expect(h.elapsed).toBe(elapsed);
  stop();
  m.close();
});

it('puts the gain back when stopped during a settle', () => {
  const { m, h } = looping();
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
    { sleep: false },
  );
  step(16);
  blur();
  step(116);
  expect(m.gain).toBeCloseTo(0.75, 9);
  expect(h.state).toBe('live');
  stop();
  expect(m.gain).toBe(1);
  m.close();
});

it('rises the whole way back over a clock at rate 0, and only then sleeps', () => {
  const m = mix<Dot, { x: number }>(DOT, { name: 'paused rise' });
  m.sync(0);
  m.cue({ patch: sweep, subjects: [{ i: 0 }], loop: true });
  m.rate = 0;
  const playing = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
  );
  for (let t = 16; t <= 64; t += 16) step(t);
  focused = false;
  window.dispatchEvent(new Event('blur'));
  for (let t = 80; t <= 600; t += 16) step(t);
  expect(m.gain).toBe(0);
  focused = true;
  window.dispatchEvent(new Event('focus'));
  for (let t = 616; t <= 1200; t += 16) step(t);
  expect(m.gain).toBe(1);
  expect(queue.size).toBe(0);
  playing.stop();
  m.close();
});

it('settles after a seek back without cutting the calls recorded ahead', () => {
  const m = mix<Dot, { x: number }>(DOT, {
    name: 'taped settle',
    history: { ms: Number.POSITIVE_INFINITY, tape: createHistory },
  });
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
    { sleep: false },
  );
  step(16);
  step(3000);
  // Recorded well past where the settle and the rise below carry the clock from 100.
  m.cue({ patch: sweep, subjects: [{ i: 0 }], loop: true });
  step(4000);
  m.seek(100);
  expect(hasFuture(m)).toBe(true);
  blur();
  for (const t of [4016, 4200, 4500]) step(t);
  expect(m.gain).toBe(0);
  regain();
  for (const t of [4516, 4700, 5000]) step(t);
  expect(m.gain).toBe(1);
  expect(hasFuture(m)).toBe(true);
  stop();
  m.close();
});

it('keeps voices alive when blur disables a reduced-motion loop', () => {
  const { m, h } = looping(true);
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
    { sleep: false },
  );
  step(16);
  blur();
  step(32);
  expect(h.state).toBe('live');
  regain();
  step(1500);
  expect(h.state).toBe('live');
  stop();
  m.close();
});

it('settles on frame time whatever the rate does', () => {
  const { m, h } = looping();
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
    { sleep: false },
  );
  step(16);
  m.ramp(10, 100);
  blur();
  step(116);
  expect(m.gain).toBeCloseTo(0.75, 9);
  expect(h.state).toBe('live');
  stop();
  m.close();
});

it('can settle when blur lands before the first sync', () => {
  const m = mix<Dot, { x: number }>(DOT, { name: 'unsynced loop' });
  const h = m.cue({ patch: sweep, subjects: [{ i: 0 }], loop: true });
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
    { sleep: false },
  );
  blur();
  expect(() => step(16)).not.toThrow();
  expect(m.gain).toBeLessThan(1);
  expect(h.state).toBe('live');
  stop();
  m.close();
});

it('draws the held setup pose at the setup time', () => {
  const { m } = looping();
  const draw = vi.fn((now: number) => m.sync(now));
  setHeld(root, true);
  const { stop } = loop(m, root, draw, () => {}, { sleep: false });
  step(16);
  expect(draw).toHaveBeenCalledWith(0);
  expect(m.now).toBe(0);
  stop();
  m.close();
});

describe('what makes it paint', () => {
  const rig = () => {
    const m = mix<Dot, { x: number }>(DOT, {
      name: 'painted',
      history: { ms: 10_000, tape: createHistory },
    });
    m.sync(0);
    const subject = { i: 0 };
    const h = m.cue({ patch: sweep, subjects: [subject], loop: true });
    const seen: number[] = [];
    const on = loop(
      m,
      root,
      (now) => m.sync(now),
      () => seen.push(m.probe(subject).x),
    );
    for (const t of [100, 200, 300]) step(t);
    return { m, h, on, seen };
  };

  it('paints a seek at once, playing or paused', () => {
    const { m, on, seen } = rig();
    m.seek(100);
    expect(seen.at(-1)).toBeCloseTo(0.1);
    setHeld(root, true);
    m.seek(50);
    expect(seen.at(-1)).toBeCloseTo(0.05);
    on.stop();
  });

  it('paints each call made on a paused mix, and leaves its clock where it was', () => {
    const { m, h, on, seen } = rig();
    setHeld(root, true);
    for (const to of [700, 900]) {
      h.seek(to);
      step(5000 + to);
      expect(seen.at(-1)).toBeCloseTo(to / 1000);
    }
    expect(m.now).toBe(300);
    on.stop();
  });

  it('paints an input once, however many seeks it made', () => {
    const { m, on, seen } = rig();
    const before = seen.length;
    on.act(() => {
      m.seek(100);
      m.seek(250);
    });
    expect(seen.slice(before)).toEqual([expect.closeTo(0.25)]);
    on.act(() => {}, true);
    expect(seen).toHaveLength(before + 1);
    on.stop();
  });

  it('paints once a frame while the mix runs backward', () => {
    const { m, on, seen } = rig();
    m.rate = -1;
    const before = seen.length;
    step(400);
    expect(seen).toHaveLength(before + 1);
    on.stop();
  });

  it('paints nothing before the first frame or after it stops', () => {
    const m = mix<Dot, { x: number }>(DOT, { name: 'unpainted' });
    const paint = vi.fn();
    const on = loop(m, root, (now) => m.sync(now), paint);
    on.act(() => {});
    on.paint();
    expect(paint).not.toHaveBeenCalled();
    step(16);
    on.stop();
    on.act(() => {});
    on.paint();
    expect(paint).toHaveBeenCalledOnce();
  });
});

it('settles when opened away and rises when focused', () => {
  focused = false;
  const { m } = looping();
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
  );
  step(400);
  expect(m.gain).toBe(0);
  expect(queue.size).toBe(0);
  regain();
  step(800);
  expect(m.gain).toBe(1);
  stop();
  m.close();
});

it.each([true, false])('settles after hold and blur in either order (%s)', (holdFirst) => {
  const { m } = looping();
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
  );
  step(16);
  if (holdFirst) setHeld(root, true);
  blur();
  if (!holdFirst) {
    step(116);
    setHeld(root, true);
    expect(m.gain).toBeLessThan(1);
  }
  setHeld(root, false);
  step(516);
  expect(m.gain).toBe(0);
  regain();
  step(916);
  expect(m.gain).toBe(1);
  stop();
  m.close();
});

it('draws the setup pose when held before the opening frame', () => {
  const { m } = looping();
  const paint = vi.fn();
  const { stop } = loop(m, root, (now) => m.sync(now), paint);
  setHeld(root, true);
  step(16);
  expect(paint).toHaveBeenCalledOnce();
  expect(m.now).toBe(0);
  stop();
  m.close();
});

it('rebases a sleeping clock when blur wakes it to settle', () => {
  const m = mix<Dot, { x: number }>(DOT);
  m.sync(0);
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
  );
  step(16);
  expect(queue.size).toBe(0);
  clock = 5000;
  blur();
  step(5016);
  expect(m.timestamp).toBe(5016);
  expect(m.now).toBe(16);
  stop();
  m.close();
});

it('plays on when resumed before a paused redraw', () => {
  const { m, h } = looping();
  const { stop } = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
  );
  step(16);
  setHeld(root, true);
  h.seek(500);
  setHeld(root, false);
  step(100);
  step(132);
  expect(h.elapsed).toBe(532);
  stop();
  m.close();
});

it('wakes a sleeping clock from a wrapped input', () => {
  const m = mix<Dot, { x: number }>(DOT);
  const stage = loop(
    m,
    root,
    (now) => m.sync(now),
    () => {},
  );
  step(16);
  expect(queue.size).toBe(0);
  stage.act(() => m.cue({ patch: sweep, subjects: [{ i: 0 }], loop: true }));
  step(32);
  step(48);
  expect(m.now).toBe(32);
  stage.stop();
  m.close();
});
