import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Ticked, ticker } from '../../../../src/engine/time/transport/ticker.js';

/** A stand-in mix that never sleeps, and counts syncs. */
function busy() {
  const m = {
    inert: false,
    synced: [] as number[],
    sync(at: number) {
      m.synced.push(at);
    },
    onWake: () => () => {},
  };
  return m satisfies Ticked;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('ticker', () => {
  it('runs on a timer when told to, though given an animation frame', () => {
    vi.useFakeTimers();
    const raf = vi.fn(() => 0);
    const t = ticker({ grain: 'timer', raf });
    const a = busy();
    t.add(a);
    vi.advanceTimersByTime(100);
    expect(a.synced.length).toBeGreaterThan(0);
    expect(raf).not.toHaveBeenCalled();
  });

  it('syncs a timer frame at the one reading of its clock it took', () => {
    vi.useFakeTimers();
    let reads = 0;
    const t = ticker({ grain: 'timer', now: () => 10 * reads++ });
    const a = busy();
    t.add(a);
    vi.advanceTimersByTime(0);
    expect(a.synced).toEqual([0]);
  });

  it('runs no frame it asked for before a stop it had no cancel for', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({
      raf: (cb) => queued.push(cb),
    });
    const a = busy();
    t.add(a);
    t.stop();
    t.wake();
    for (const cb of queued.splice(0)) cb(16);
    expect(a.synced).toEqual([16]);
    expect(queued).toHaveLength(1);
  });

  it('starts its grid again where a capped clock went back, by frame or by timer', () => {
    const queued: ((t: number) => void)[] = [];
    const framed = ticker({ fps: 60, raf: (cb) => queued.push(cb) });
    const a = busy();
    framed.add(a);
    for (const at of [10000, 0, 17]) for (const cb of queued.splice(0)) cb(at);
    expect(a.synced).toEqual([10000, 0, 17]);

    vi.useFakeTimers();
    let clock = 10000;
    const timed = ticker({ grain: 'timer', now: () => clock });
    const b = busy();
    timed.add(b);
    vi.advanceTimersByTime(0);
    clock = 0;
    vi.advanceTimersByTime(17);
    clock = 17;
    vi.advanceTimersByTime(17);
    expect(b.synced).toEqual([10000, 0, 17]);
  });

  it('keeps a mix added again when the remove from before is called again', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const a = busy();
    const first = t.add(a);
    first();
    t.add(a);
    first();
    for (const cb of queued.splice(0)) cb(16);
    expect(a.synced).toEqual([16]);
  });

  it('takes off only the after callback an unsubscribe came from, however often it is called', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    t.add(busy());
    const seen: number[] = [];
    const render = (at: number) => seen.push(at);
    const off = t.after(render);
    t.after(render);
    off();
    off();
    for (const cb of queued.splice(0)) cb(16);
    expect(seen).toEqual([16]);
  });
});
