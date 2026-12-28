import { afterEach, describe, expect, it, vi } from 'vitest';
import { ticker } from '../../../../src/engine/time/transport/ticker.js';
import { kit, mix, patch, sum, transport } from '../../../../src/index.js';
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

  it.each([0, 1e12])('goes by injected frames alone, their clock starting at %s', (from) => {
    vi.useFakeTimers();
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const a = gridded(1000);
    t.add(a);
    const drawn: number[] = [];
    t.after((at) => drawn.push(at - from));
    for (const at of [0, 16, 500, 1000, 1016]) {
      // The clock is the test's, so there is no real time to wait out.
      expect(vi.getTimerCount()).toBe(0);
      for (const cb of queued.splice(0)) cb(from + at);
    }
    expect(drawn).toEqual([0, 1000]);
    expect(a.synced).toHaveLength(2);
    a.inert = true;
    for (const cb of queued.splice(0)) cb(from + 2000);
    expect(queued).toHaveLength(0);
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

  it.each([false, true])('skips a frame just short of a boundary (held %s)', (held) => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    t.add(gridded());
    if (held) t.hold();
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    for (const at of [0, 99.5, 116]) for (const cb of queued.splice(0)) cb(at);
    expect(drawn).toEqual([0, 116]);
  });

  it.each([false, true])('takes a clock that went back as a new start (its own now: %s)', (own) => {
    vi.useFakeTimers();
    let clock = 10_000;
    const queued: ((t: number) => void)[] = [];
    const raf = (cb: (t: number) => void) => queued.push(cb);
    const t = ticker(own ? { raf, now: () => clock } : { raf });
    const a = gridded();
    t.add(a);
    const step = (at: number) => {
      clock = at;
      vi.advanceTimersByTime(80);
      for (const cb of queued.splice(0)) cb(at);
    };
    for (const at of [10_000, 0, 16, 101]) step(at);
    expect(a.synced).toEqual([10_000, 0, 101]);
  });

  it('waits for the boundaries of a mix that moves, past one at rest with no grid', () => {
    const K = kit<{ x: number }>({ x: sum() });
    const line = patch<object, { x: number }>(1e6, (p) => ({ x: p }), { writes: ['x'] });
    const t = transport();
    const rests = mix<object, { x: number }>(K, { transport: t });
    const moves = mix<object, { x: number }>(K, { transport: t, grid: 100 });
    moves.cue({ patch: line });
    const queued: ((t: number) => void)[] = [];
    const ticks = ticker({ raf: (cb) => queued.push(cb) });
    ticks.hold();
    ticks.add(t);
    const drawn: number[] = [];
    ticks.after((at) => drawn.push(at));
    for (const at of [0, 16, 33, 50, 66, 83, 100, 116]) for (const cb of queued.splice(0)) cb(at);
    expect(drawn).toEqual([0, 100]);
    expect(t.next(116)).toBe(200);
    // One that moves with no grid needs every frame.
    rests.cue({ patch: line });
    expect(t.next(116)).toBe(116);
    t.sync(130);
    expect(t.next(130)).toBe(130);
  });

  it('leaves no timer after a close, where an after callback woke it before it slept', () => {
    vi.useFakeTimers();
    const t = ticker({ grain: 'timer' });
    t.add(gridded(1000));
    let wakes = 1;
    t.after(() => {
      if (wakes-- > 0) t.wake();
    });
    vi.advanceTimersByTime(50);
    expect(vi.getTimerCount()).toBe(1);
    t.close();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['frame', 'timer'] as const)('sleeps toward a boundary a month off, by %s', (grain) => {
    vi.useFakeTimers();
    const month = 30 * 24 * 3600 * 1000;
    let asked = 0;
    const now = () => performance.now();
    const raf = (cb: (t: number) => void) => {
      asked++;
      return setTimeout(() => cb(now()), 16) as unknown as number;
    };
    const t = ticker({ grain, now, raf });
    const a = gridded(month);
    const from = now();
    a.next = (at) => (at < from + month ? from + month : Number.POSITIVE_INFINITY);
    t.add(a);
    vi.advanceTimersByTime(month - 100);
    expect(a.synced).toHaveLength(1);
    expect(asked).toBeLessThan(2);
    vi.advanceTimersByTime(200);
    expect(a.synced).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('sleeps toward the soonest mix left, and toward none once the last is removed', () => {
    vi.useFakeTimers();
    const t = ticker({ grain: 'timer', now: () => performance.now() });
    const soon = gridded(1000);
    const later = gridded(60000);
    const offSoon = t.add(soon);
    const offLater = t.add(later);
    vi.advanceTimersByTime(20);
    expect(vi.getTimerCount()).toBe(1);
    offSoon();
    vi.advanceTimersByTime(50000);
    expect(later.synced).toHaveLength(1);
    vi.advanceTimersByTime(10100);
    expect(later.synced).toHaveLength(2);
    offLater();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe.each([true, false])('a mix left by one that needed every frame, held: %s', (held) => {
  /** Runs `first`, which needs every frame, ahead of `second`, then takes it off between frames. */
  function left(second: Ticked, before: () => void = () => {}) {
    const queued: ((t: number) => void)[] = [];
    const step = (at: number) => {
      for (const cb of queued.splice(0)) cb(at);
    };
    const t = ticker({ raf: (cb) => queued.push(cb) });
    if (held) t.hold();
    const first = { ...gridded(), next: undefined };
    const remove = t.add(first);
    t.add(second);
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    step(0);
    before();
    step(16);
    remove();
    return { step, drawn };
  }

  it('is not drawn while inert', () => {
    const { step, drawn } = left({ ...gridded(), inert: true });
    step(33);
    expect(drawn).toEqual([0, 16]);
  });

  it('is drawn at its next boundary and not before', () => {
    const { step, drawn } = left(gridded());
    for (const at of [33, 50, 101, 116]) step(at);
    expect(drawn).toEqual([0, 16, 101]);
  });

  it('is judged by its latest boundary, not one answered on an earlier frame', () => {
    const second = gridded(20);
    const { step, drawn } = left(second, () => {
      second.next = () => 100;
    });
    for (const at of [33, 50, 101]) step(at);
    expect(drawn).toEqual([0, 16, 101]);
  });
});

describe('a hold', () => {
  function held() {
    const queued: ((t: number) => void)[] = [];
    let clock = 0;
    const t = ticker({ raf: (cb) => queued.push(cb), now: () => clock });
    const a = gridded();
    t.add(a);
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    const step = (at: number) => {
      clock = at;
      for (const cb of queued.splice(0)) cb(at);
    };
    return { t, a, drawn, step, queued };
  }

  it('taken while asleep toward a boundary syncs, and draws only at the boundary', () => {
    vi.useFakeTimers();
    const { t, a, drawn, step } = held();
    step(0);
    t.hold();
    for (const at of [16, 33, 101]) step(at);
    expect(a.synced).toEqual([0, 16, 33, 101]);
    expect(drawn).toEqual([0, 101]);
  });

  it('taken on a fresh ticker draws nothing', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    t.hold();
    for (const at of [0, 16]) for (const cb of queued.splice(0)) cb(at);
    expect(drawn).toEqual([]);
    expect(queued).toHaveLength(1);
  });

  it('starts a stopped loop, and keeps a wake made before the stop', () => {
    vi.useFakeTimers();
    const { t, a, drawn, step } = held();
    step(0);
    t.stop();
    t.hold();
    step(16);
    expect(a.synced).toEqual([0, 16]);
    expect(drawn).toEqual([0]);
    t.wake();
    t.stop();
    t.hold();
    step(33);
    expect(drawn).toEqual([0, 33]);
  });

  it('released before its frame draws nothing, and the loop sleeps again', () => {
    vi.useFakeTimers();
    const { t, drawn, step, queued } = held();
    step(0);
    t.hold()();
    step(16);
    expect(drawn).toEqual([0]);
    expect(queued).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(1);
    t.close();
  });

  it('taken inside an after callback does not have the next frame drawn', () => {
    vi.useFakeTimers();
    const { t, a, drawn, step } = held();
    const off = t.after(() => {
      off();
      t.hold();
    });
    for (const at of [0, 16, 101]) step(at);
    expect(a.synced).toEqual([0, 16, 101]);
    expect(drawn).toEqual([0, 101]);
  });
});

it('keeps sampling a paused ungridded mix with a live weight', () => {
  const queued: ((t: number) => void)[] = [];
  const loop = ticker({ raf: (cb) => queued.push(cb) });
  const m = mix(kit({ x: sum() }));
  let weight = 1;
  m.cue({ patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }), weight: () => weight });
  loop.add(m);
  for (const cb of queued.splice(0)) cb(0);
  m.rate = 0;
  expect(m.next(0)).toBe(Infinity);
  weight = 0.5;
  for (const cb of queued.splice(0)) cb(16);
  expect(m.probe('a').x).toBe(0.5);
});
