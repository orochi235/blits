import { afterEach, describe, expect, it, vi } from 'vitest';
import { ticker } from '../../../../src/engine/time/transport/ticker.js';
import type { Ticked } from '../../../../src/types.js';
import { messages, thrownLater } from '../../../later.js';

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

  it('keeps a mix added twice until both removes are called', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const a = busy();
    const one = t.add(a);
    const two = t.add(a);
    one();
    one();
    for (const cb of queued.splice(0)) cb(16);
    expect(a.synced).toEqual([16]);
    two();
    t.wake();
    for (const cb of queued.splice(0)) cb(32);
    expect(a.synced).toEqual([16]);
  });

  it('keeps a mix off where its onWake or its unsubscribe throws, and takes it again', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const run = (at: number) => {
      for (const cb of queued.splice(0)) cb(at);
    };
    const other = busy();
    t.add(other);
    let broken = true;
    const a = {
      ...busy(),
      onWake() {
        if (broken) throw new Error('no source');
        return () => {
          throw new Error('no cleanup');
        };
      },
    };
    expect(() => t.add(a)).toThrow('no source');
    run(0);
    broken = false;
    const off = t.add(a);
    run(16);
    expect(off).toThrow('no cleanup');
    run(32);
    expect(a.synced).toEqual([16]);
    expect(other.synced).toEqual([0, 16, 32]);
    other.inert = true;
    run(48);
    // Neither throw left it asking for frames.
    expect(queued).toHaveLength(0);
    t.add(a);
    run(64);
    expect(a.synced).toEqual([16, 64]);
  });

  it('closes once: no frame after, every wake let go, and nothing more taken', () => {
    const queued: ((t: number) => void)[] = [];
    const cancelled: number[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb), caf: (id) => cancelled.push(id) });
    let unwoken = 0;
    const a = { ...busy(), onWake: () => () => unwoken++ };
    const seen: number[] = [];
    t.add(a);
    t.after((at) => seen.push(at));
    const release = t.hold();
    t.close();
    t.close();
    expect(unwoken).toBe(1);
    expect(cancelled).toHaveLength(1);
    for (const cb of queued.splice(0)) cb(16);
    expect(a.synced).toEqual([]);
    expect(seen).toEqual([]);
    release();
    t.wake();
    t.stop();
    expect(queued).toHaveLength(0);
    expect(() => t.add(busy())).toThrow(/closed ticker/);
    expect(() => t.after(() => {})).toThrow(/closed ticker/);
    expect(() => t.hold()).toThrow(/closed ticker/);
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

  it('draws nothing for a hold taken before anything woke it, until a wake or an add', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    const step = (at: number) => {
      for (const cb of queued.splice(0)) cb(at);
    };
    const release = t.hold();
    for (const at of [0, 16, 33]) step(at);
    expect(drawn).toEqual([]);
    t.wake();
    for (const at of [50, 66]) step(at);
    expect(drawn).toEqual([50]);
    t.add({ ...busy(), inert: true });
    for (const at of [83, 100]) step(at);
    expect(drawn).toEqual([50, 83]);
    release();
    step(116);
    expect(queued).toHaveLength(0);
  });

  it('sleeps after a hold let go before its first frame', () => {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    t.hold()();
    for (const cb of queued.splice(0)) cb(0);
    expect(queued).toHaveLength(0);
    expect(drawn).toEqual([]);
  });

  it('is stopped and closed though its cancel throws', () => {
    const queued: ((t: number) => void)[] = [];
    const caf = () => {
      throw new Error('disposed');
    };
    const t = ticker({ raf: (cb) => queued.push(cb), caf });
    let unwoken = 0;
    const a = { ...busy(), onWake: () => () => unwoken++ };
    t.add(a);
    expect(() => t.stop()).toThrow('disposed');
    t.wake();
    expect(messages(thrownLater(() => t.close()))).toEqual(['disposed']);
    expect(unwoken).toBe(1);
    for (const cb of queued.splice(0)) cb(16);
    expect(a.synced).toEqual([]);
    expect(queued).toHaveLength(0);
  });
});

describe('a mix callback that calls the ticker back', () => {
  /** A ticker run by hand, what its `after` was told, and a mix that answers `next` from `due`. */
  function byHand() {
    const queued: ((t: number) => void)[] = [];
    const t = ticker({ raf: (cb) => queued.push(cb) });
    const drawn: number[] = [];
    t.after((at) => drawn.push(at));
    const run = (...at: number[]) => {
      for (const time of at) for (const cb of queued.splice(0)) cb(time);
    };
    const due = (next: (at: number) => number) => ({ ...busy(), next });
    return { t, queued, drawn, run, due };
  }

  it('has a wake made in a sync tell after on the frame it asked for', () => {
    const { t, drawn, run } = byHand();
    const a = busy();
    t.add({
      ...a,
      get inert() {
        return a.synced.length > 0;
      },
      sync(at: number) {
        a.sync(at);
        if (at === 0) t.wake();
      },
    });
    run(0, 16, 32);
    expect(a.synced).toEqual([0, 16]);
    expect(drawn).toEqual([0, 16]);
  });

  it('asks every other mix when one takes itself off in its next', () => {
    const { t, queued, run, due } = byHand();
    const off = t.add(
      due(() => {
        off();
        return Infinity;
      }),
    );
    const b = busy();
    t.add(b);
    run(0);
    expect(queued).toHaveLength(1);
    run(16);
    expect(b.synced).toEqual([0, 16]);
  });

  it('sleeps once the only mix that needed a frame is taken off in the next of another', () => {
    const { t, queued, run, due } = byHand();
    const off = t.add(busy());
    t.add(
      due(() => {
        off();
        return Infinity;
      }),
    );
    run(0);
    expect(queued).toHaveLength(0);
  });

  it('keeps going past a mix whose inert throws, and throws it later', () => {
    const { t, run } = byHand();
    let throws = true;
    t.add({
      ...busy(),
      get inert() {
        if (!throws) return true;
        throws = false;
        throw new Error('parameter');
      },
    });
    const b = busy();
    t.add(b);
    expect(messages(thrownLater(() => run(0)))).toEqual(['parameter']);
    run(16);
    expect(b.synced).toEqual([0, 16]);
  });

  it('lets go of a mix whose onWake closes it', () => {
    const { t, queued } = byHand();
    let unwoken = 0;
    const off = t.add({
      ...busy(),
      onWake: () => {
        t.close();
        return () => unwoken++;
      },
    });
    expect(unwoken).toBe(1);
    off();
    expect(unwoken).toBe(1);
    expect(queued).toHaveLength(0);
  });

  it('stays closed when closed in a next', () => {
    const { t, queued, run, due } = byHand();
    let asked = 0;
    t.add(
      due(() => {
        t.close();
        return 0;
      }),
    );
    t.add(due(() => ++asked));
    run(0);
    expect(asked).toBe(0);
    expect(queued).toHaveLength(0);
  });

  it.each(['between frames', 'in a sync', 'in after'])(
    'draws the last change of a mix whose busy neighbor is taken off %s',
    (when) => {
      const { t, drawn, run, due } = byHand();
      const a = { ...busy(), inert: true };
      const b = { ...due(() => 40), inert: true };
      const synced = a.sync;
      a.sync = (at) => {
        synced(at);
        if (when === 'in a sync' && at === 32) off();
      };
      const syncB = b.sync;
      b.sync = (at) => {
        syncB(at);
        if (at >= 40) b.inert = true;
      };
      const off = t.add(a);
      t.add(b);
      t.after((at) => {
        if (when === 'in after' && at === 32) off();
      });
      run(0);
      a.inert = false;
      b.inert = false;
      t.wake();
      run(16, 32);
      if (when === 'between frames') off();
      run(48);
      expect(drawn).toContain(48);
    },
  );

  it('does not draw an inert mix whose busy neighbor is taken off', () => {
    const { t, drawn, run } = byHand();
    const off = t.add(busy());
    t.add({ ...busy(), inert: true });
    run(0);
    off();
    run(16);
    expect(drawn).toEqual([0]);
  });
});

describe('ticker registrations and clocks', () => {
  function frames(fps?: number) {
    const queued: ((at: number) => void)[] = [];
    const loop = ticker({
      ...(fps === undefined ? {} : { fps }),
      raf(cb) {
        return queued.push(cb);
      },
    });
    return {
      loop,
      queued,
      step: (at: number) => queued.shift()?.(at),
    };
  }
  it('reads the injected clock even on a capped-out frame', () => {
    const { loop, step } = frames(30);
    const mix = busy();
    loop.add(mix);
    expect(loop.now()).toBeNaN();
    step(0);
    expect(loop.now()).toBe(0);
    step(10);
    expect(loop.now()).toBe(10);
    expect(mix.synced).toEqual([0]);
    expect(ticker({ grain: 'timer', raf: () => 0 }).now()).toBeGreaterThanOrEqual(0);
  });
  it('caps forward frames but restarts at a rollback within its grid cell', () => {
    const { loop, step } = frames(30);
    const mix = busy();
    loop.add(mix);
    for (const at of [0, 50, 45, 78, 78.2, 112]) step(at);
    expect(mix.synced).toEqual([0, 50, 45, 78, 112]);
  });
  it('requests a timer immediately when its clock goes behind the last sync', () => {
    vi.useFakeTimers();
    const readings = [0, 0, 50, 45, 45];
    const loop = ticker({ grain: 'timer', fps: 30, now: () => readings.shift() ?? 45 });
    const mix = busy();
    loop.add(mix);
    vi.advanceTimersByTime(33);
    expect(mix.synced).toEqual([0, 50]);
    vi.advanceTimersByTime(1);
    expect(mix.synced).toEqual([0, 50, 45]);
    loop.close();
  });

  it.each(['remove', 'close'])('stops polling when inert calls %s', (action) => {
    const { loop, step, queued } = frames();
    const next = vi.fn(() => 0);
    const off = loop.add({
      ...busy(),
      get inert() {
        if (action === 'close') loop.close();
        else off();
        return false;
      },
      next,
    });
    step(0);
    expect(next).not.toHaveBeenCalled();
    expect(queued).toHaveLength(0);
  });
  it('draws a final sync that removes its own mix', () => {
    const { loop, step } = frames();
    const after = vi.fn();
    loop.after(after);
    const off = loop.add({
      ...busy(),
      sync(at) {
        if (at === 16) off();
      },
    });
    step(0);
    step(16);
    expect(after.mock.calls).toEqual([[0], [16]]);
  });
  it('ignores a wake already dispatched when its mix was removed', () => {
    const { loop, step, queued } = frames();
    let wake = () => {};
    const off = loop.add({
      ...busy(),
      onWake(fn) {
        wake = fn;
        return () => {};
      },
    });
    step(0);
    off();
    loop.stop();
    queued.length = 0;
    wake();
    expect(queued).toHaveLength(0);
  });
  it('clears registrations before teardowns run on close', () => {
    const { loop } = frames();
    const first = vi.fn(() => {
      offFirst();
      offSecond();
    });
    const second = vi.fn();
    const offFirst = loop.add({ ...busy(), onWake: () => first });
    const offSecond = loop.add({ ...busy(), onWake: () => second });
    loop.close();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });
  it.each(['add', 'add again', 'hold'])(
    'rolls back a failed %s while preserving a sleeping mix',
    (action) => {
      vi.useFakeTimers();
      const { step, queued } = frames();
      // Use a clock read between frames so a grid boundary can own the wait.
      const sleeping = { ...busy(), next: () => 100 };
      const timed = ticker({
        now: () => clock,
        raf(cb) {
          if (broken) throw new Error('no frames');
          return queued.push(cb);
        },
      });
      let clock = 0;
      let broken = false;
      const unwake = vi.fn();
      const other = { ...busy(), inert: true, onWake: () => unwake };
      timed.add(sleeping);
      const off = action === 'add again' ? timed.add(other) : undefined;
      step(0);
      broken = true;
      const take = () => (action === 'hold' ? timed.hold() : timed.add(other));
      expect(take).toThrow('no frames');
      broken = false;
      clock = 80;
      vi.advanceTimersByTime(80);
      expect(queued).toHaveLength(1);
      clock = 100;
      step(100);
      expect(sleeping.synced).toEqual([0, 100]);
      off?.();
      expect(unwake).toHaveBeenCalledTimes(action === 'hold' ? 0 : 1);
      const release = take();
      release();
      timed.close();
    },
  );
  it('unsubscribes a removed mix when reading the sleeping clock fails', () => {
    let fail = false;
    const queued: ((at: number) => void)[] = [];
    const loop = ticker({
      now() {
        if (fail) throw new Error('no clock');
        return 0;
      },
      raf: (cb) => queued.push(cb),
    });
    const unwake = vi.fn();
    const off = loop.add({ ...busy(), next: () => 100, onWake: () => unwake });
    loop.add({ ...busy(), next: () => 200 });
    queued.shift()?.(0);
    fail = true;
    expect(off).toThrow('no clock');
    expect(unwake).toHaveBeenCalledTimes(1);
    loop.close();
  });
});
