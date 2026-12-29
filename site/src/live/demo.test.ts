// @vitest-environment happy-dom
import { kit, mix, transport } from '@msb235/blits';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { demo } from './demo';
import { gpuDemo } from './gpu-demo';
import { fakeClock } from './test-clock';

afterEach(() => vi.restoreAllMocks());

describe('a live demo whose setup throws', () => {
  it('undoes what it registered, says why, and still hands back a stop', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const root = document.createElement('div');
    const undone: string[] = [];
    const run = demo((d) => {
      root.append(document.createElement('canvas'));
      d.stops(() => undone.push('canvas'));
      throw new Error('no WebGL');
    });
    const stop = run(root);
    expect(undone).toEqual(['canvas']);
    expect(root.querySelector('canvas')).toBeNull();
    expect(root.querySelector('[role=alert]')?.textContent).toContain('no WebGL');
    expect(root.dataset.failed).toBe('');
    stop();
    expect(undone).toEqual(['canvas']);
    expect(root.querySelector('.live-failed')).toBeNull();
    expect(root.dataset.failed).toBeUndefined();
    quiet.mockRestore();
  });
});

describe('a live demo stopping', () => {
  it('runs every undo when one of them throws', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const undone: string[] = [];
    const stop = demo((d) => {
      d.stops(() => undone.push('loop'));
      d.stops(() => {
        throw new Error('renderer');
      });
      d.stops(() => undone.push('canvas'));
    })(document.createElement('div'));
    stop();
    expect(undone).toEqual(['canvas', 'loop']);
    expect(quiet).toHaveBeenCalledTimes(1);
    quiet.mockRestore();
  });
});

it('removes standalone history when an options object is reused on a transport', () => {
  const clock = transport();
  const root = document.createElement('div');
  const stop = demo((d) => {
    const standalone = d.options('demo');
    expect(standalone.history).toBeDefined();
    const shared = d.options('right', { ...standalone, transport: clock });
    expect(shared.name).toBe('right');
    expect(shared).not.toHaveProperty('history');
    expect(shared.transport).toBe(clock);
  })(root);
  expect(root.querySelector('.live-failed')).toBeNull();
  stop();
});

it('unwinds a failed first draw and leaves a notice until stopped', () => {
  const undo = fakeClock();
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const root = document.createElement('div');
  const closed = vi.fn();
  const draw = vi.fn(() => {
    throw new Error('no canvas');
  });
  const stop = demo((d) => {
    d.closes({ close: closed });
    d.frame(mix(kit({})), () => {}, draw);
  })(root);
  try {
    vi.advanceTimersByTime(80);
    expect(draw).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
    expect(error).toHaveBeenCalledOnce();
    expect(root.querySelector('[role=alert]')?.textContent).toContain('no canvas');
  } finally {
    stop();
    undo();
  }
  expect(root.dataset.failed).toBeUndefined();
});

it('takes out what it added on stopping, and leaves what was there', () => {
  const root = document.createElement('div');
  const kept = root.appendChild(document.createElement('p'));
  const run = demo((d) => {
    d.root.append(document.createElement('canvas'));
  });
  const stop = run(root);
  expect(root.childElementCount).toBe(2);
  stop();
  expect([...root.childNodes]).toEqual([kept]);
  run(root)();
  expect([...root.childNodes]).toEqual([kept]);
});

it('repaints each mount through its own loop', () => {
  const undo = fakeClock();
  const painted = vi.fn();
  const run = demo((d) => {
    const m = mix(kit({}));
    d.closes(m);
    d.on(d.root, 'input', () => {});
    d.frame(
      m,
      (now) => m.sync(now),
      () => painted(d.root),
    );
  });
  const first = document.body.appendChild(document.createElement('div'));
  const second = document.body.appendChild(document.createElement('div'));
  const stopFirst = run(first);
  const stopSecond = run(second);
  try {
    vi.advanceTimersToNextFrame();
    painted.mockClear();
    first.dispatchEvent(new Event('input'));
    expect(painted.mock.calls).toEqual([[first]]);
    stopSecond();
    first.dispatchEvent(new Event('input'));
    expect(painted.mock.calls).toEqual([[first], [first]]);
  } finally {
    stopSecond();
    stopFirst();
    first.remove();
    second.remove();
    undo();
  }
});

it('releases only its own click claims on persistent elements', () => {
  const root = document.createElement('div');
  const marked = root.appendChild(document.createElement('div'));
  marked.dataset.clicks = '';
  const first = demo((d) => {
    d.on(root, 'click', () => {});
    d.on(marked, 'pointerdown', () => {});
  })(root);
  const second = demo((d) => {
    d.on(root, 'pointerdown', () => {});
  })(root);
  first();
  first();
  expect(root.hasAttribute('data-clicks')).toBe(true);
  second();
  expect(root.hasAttribute('data-clicks')).toBe(false);
  expect(marked.hasAttribute('data-clicks')).toBe(true);
});

it('keeps a stopped load from appending into a reused root', async () => {
  const root = document.createElement('div');
  const { promise, resolve } = Promise.withResolvers<void>();
  const stop = demo((d) => {
    d.load(promise, () => {
      d.root.append(document.createElement('canvas'));
    });
  })(root);
  stop();
  root.append(document.createElement('button'));
  resolve();
  await promise;
  expect([...root.children].map((el) => el.tagName)).toEqual(['BUTTON']);
});

it.each([demo, gpuDemo])('unwinds a rejected load before a demo becomes ready', async (mount) => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const root = document.createElement('div');
  const stop = mount((d) => {
    root.append(document.createElement('canvas'));
    d.load(Promise.reject(new Error('asset missing')), () => {});
  })(root);
  try {
    await Promise.resolve();
    await Promise.resolve();
    expect(root.dataset.failed).toBe('');
    expect(root.querySelector('[role=alert]')?.textContent).toContain('asset missing');
    expect(root.querySelector('canvas')).toBeNull();
  } finally {
    stop();
  }
});

it('requires async work to enter through a mount-scoped load', () => {
  type Async = () => Promise<void>;
  type DemoSetup = Parameters<typeof demo>[0];
  type GpuSetup = Parameters<typeof gpuDemo>[0];
  type Start = Parameters<Parameters<GpuSetup>[1]>[0];
  expectTypeOf<Async>().not.toExtend<DemoSetup>();
  expectTypeOf<Async>().not.toExtend<GpuSetup>();
  expectTypeOf<Async>().not.toExtend<Start>();
});
