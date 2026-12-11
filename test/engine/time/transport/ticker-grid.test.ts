import { afterEach, describe, expect, it, vi } from 'vitest';
import { ticker } from '../../../../src/engine/time/transport/ticker.js';
import type { Ticked } from '../../../../src/types.js';

/** A stand-in mix on a 100 ms grid that never sleeps, and counts syncs. */
function gridded(grid = 100) {
  const m = {
    inert: false,
    synced: [] as number[],
    sync(at: number) {
      m.synced.push(at);
    },
    onWake: () => () => {},
    next: (t: number) => Math.floor(t / grid) * grid + grid,
  };
  return m satisfies Ticked;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('ticker over gridded mixes', () => {
  it('sleeps on a timer until the next boundary, then syncs on the first frame past it', () => {
    vi.useFakeTimers();
    let clock = 0;
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb), now: () => clock });
    const a = gridded();
    t.add(a);
    const run = () => {
      for (const cb of queued.splice(0)) cb(clock);
    };
    run();
    expect(a.synced).toEqual([0]);
    // Asleep: no frame asked for until the timer near the boundary.
    expect(queued).toHaveLength(0);
    clock = 80;
    vi.advanceTimersByTime(80);
    expect(queued).toHaveLength(1);
    clock = 90;
    run();
    expect(a.synced).toEqual([0]);
    clock = 101;
    run();
    expect(a.synced).toEqual([0, 101]);
  });

  it('runs every frame while one mix has no grid', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const a = gridded();
    const b = { ...gridded(), next: undefined };
    t.add(a);
    t.add(b);
    for (const at of [0, 16, 33]) for (const cb of queued.splice(0)) cb(at);
    expect(a.synced).toEqual([0, 16, 33]);
  });

  it('skips after callbacks on frames where no boundary passed and nothing woke', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    t.add(gridded());
    t.hold();
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    for (const at of [0, 16, 33, 50, 66, 83, 100, 116]) for (const cb of queued.splice(0)) cb(at);
    expect(drawn).toEqual([0, 100]);
  });
});
