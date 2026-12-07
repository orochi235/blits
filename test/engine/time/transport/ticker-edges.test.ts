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
});
