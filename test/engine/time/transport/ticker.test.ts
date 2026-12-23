import { afterEach, describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { ticker } from '../../../../src/engine/time/transport/ticker.js';
import type { Ticked } from '../../../../src/types.js';
import { keys } from '../../../../src/values/motion/patch.js';
import { messages, thrownLater } from '../../../later.js';

interface Pose {
  crawl: number;
}
const PART = kit<Pose>({ crawl: sum() });
const part = { id: 'a' };
const ramp = () =>
  keys<typeof part, Pose>(100, [
    { at: 0, delta: { crawl: 0 } },
    { at: 1, delta: { crawl: 10 } },
  ]);

/** A ticker on a fake animation frame: `step(t)` runs every frame waiting, at `t`. */
function harness(fps?: number) {
  const frames = new Map<number, (t: number) => void>();
  let id = 0;
  const t = ticker({
    fps,
    raf: (cb) => {
      frames.set(++id, cb);
      return id;
    },
    caf: (i) => frames.delete(i),
  });
  const step = (at: number) => {
    const due = [...frames.values()];
    frames.clear();
    for (const cb of due) cb(at);
  };
  return { t, step, waiting: () => frames.size };
}

/** A stand-in mix whose `inert` the test sets, and which counts syncs. */
function fake(inert = true) {
  let stir: (() => void) | undefined;
  const m = {
    inert,
    synced: [] as number[],
    sync(at: number) {
      m.synced.push(at);
    },
    onWake(fn: () => void) {
      stir = fn;
      return () => {
        stir = undefined;
      };
    },
    stir: () => stir?.(),
  };
  return m satisfies Ticked;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('onWake', () => {
  it('fires once for many cues, again after a sync, and never during one', () => {
    const m = mix<typeof part, Pose>(PART);
    let calls = 0;
    m.onWake(() => calls++);
    m.cue({ patch: ramp() });
    m.cue({ patch: ramp() });
    expect(calls).toBe(1);
    m.sync(0);
    m.cue({ patch: ramp() });
    expect(calls).toBe(2);
  });

  it('does not fire for a stir inside sync, which leaves the mix not inert', () => {
    const m = mix<typeof part, Pose>(PART);
    m.cue({ patch: ramp(), hits: [{ at: 50, event: 'hit' }] });
    let took = 0;
    m.book({
      clock: () => 0,
      ahead: 1000,
      late: 1000,
      take: () => {
        took++;
        m.cue({ patch: ramp() });
        return undefined;
      },
    });
    m.sync(0);
    let calls = 0;
    m.onWake(() => calls++);
    m.sync(10);
    expect(took).toBeGreaterThan(0);
    expect(calls).toBe(0);
    expect(m.inert).toBe(false);
  });

  it('unsubscribes', () => {
    const m = mix<typeof part, Pose>(PART);
    let calls = 0;
    const off = m.onWake(() => calls++);
    off();
    m.cue({ patch: ramp() });
    expect(calls).toBe(0);
  });
});

describe('ticker', () => {
  it('syncs every mix, then each callback, with the frame timestamp', () => {
    const { t, step } = harness();
    const a = fake();
    const order: string[] = [];
    a.sync = (at) => {
      order.push(`sync ${at}`);
    };
    t.add(a);
    t.after((at) => order.push(`after ${at}`));
    step(16);
    expect(order).toEqual(['sync 16', 'after 16']);
  });

  it('sleeps once every mix is inert, and wakes when one stirs', () => {
    const { t, step, waiting } = harness();
    const a = fake(false);
    t.add(a);
    step(16);
    expect(waiting()).toBe(1);
    a.inert = true;
    step(32);
    expect(waiting()).toBe(0);
    a.stir();
    expect(waiting()).toBe(1);
    step(48);
    expect(a.synced).toEqual([16, 32, 48]);
  });

  it('wakes for a cue on a real mix and sleeps once it has played out', () => {
    const { t, step, waiting } = harness();
    const m = mix<typeof part, Pose>(PART);
    t.add(m);
    step(0);
    expect(waiting()).toBe(0);
    m.cue({ patch: ramp(), loop: 1 });
    expect(waiting()).toBe(1);
    for (let at = 16; waiting() > 0 && at < 1000; at += 16) step(at);
    expect(m.live).toBe(false);
    expect(waiting()).toBe(0);
  });

  it('plays a cue made after a long sleep from its first frame', () => {
    const { t, step, waiting } = harness();
    const m = mix<typeof part, Pose>(PART);
    t.add(m);
    step(0);
    expect(waiting()).toBe(0);
    m.cue({ patch: ramp() });
    step(5000);
    expect(m.probe(part).crawl).toBe(0);
    step(5050);
    expect(m.probe(part).crawl).toBeCloseTo(5, 9);
  });

  it('holds the loop awake while held', () => {
    const { t, step, waiting } = harness();
    t.add(fake());
    const release = t.hold();
    step(16);
    step(32);
    expect(waiting()).toBe(1);
    release();
    release();
    step(48);
    expect(waiting()).toBe(0);
  });

  it('stops syncing a removed mix', () => {
    const { t, step } = harness();
    const a = fake(false);
    const remove = t.add(a);
    step(16);
    remove();
    a.stir();
    step(32);
    expect(a.synced).toEqual([16]);
  });

  it('keeps going past a mix or callback that throws, and throws it later', async () => {
    const { t, step } = harness();
    const a = fake(false);
    const b = fake(false);
    a.sync = () => {
      throw new Error('a');
    };
    const errors: unknown[] = [];
    const g = globalThis as unknown as { queueMicrotask: (fn: () => void) => void };
    const real = g.queueMicrotask;
    g.queueMicrotask = (fn) =>
      real(() => {
        try {
          fn();
        } catch (err) {
          errors.push(err);
        }
      });
    try {
      t.add(a);
      t.add(b);
      t.after(() => {
        throw new Error('after');
      });
      step(16);
      step(32);
      await Promise.resolve();
    } finally {
      g.queueMicrotask = real;
    }
    expect(b.synced).toEqual([16, 32]);
    expect(errors.map((e) => (e as Error).message)).toEqual(['a', 'after', 'a', 'after']);
  });

  it('wakes on a mix whose onWake listener before its own throws', () => {
    const { t, step, waiting } = harness();
    const m = mix<typeof part, Pose>(PART);
    m.onWake(() => {
      throw new Error('host');
    });
    t.add(m);
    step(16);
    expect(waiting()).toBe(0);
    const errors = thrownLater(() => m.cue({ patch: ramp(), subjects: [part] }));
    expect(messages(errors)).toEqual(['host']);
    expect(m.voices().length).toBe(1);
    expect(waiting()).toBe(1);
  });

  it('stop cancels the waiting frame until something wakes it', () => {
    const { t, step, waiting } = harness();
    const a = fake(false);
    t.add(a);
    t.stop();
    expect(waiting()).toBe(0);
    a.stir();
    step(16);
    expect(a.synced).toEqual([16]);
  });

  it('stops from inside a frame, from a mix or an after callback, until something wakes it', () => {
    for (const from of ['mix', 'after'] as const) {
      const { t, step, waiting } = harness();
      const a = fake(false);
      let frames = 0;
      if (from === 'mix') {
        a.sync = (at) => {
          a.synced.push(at);
          t.stop();
        };
        t.after(() => frames++);
      } else
        t.after(() => {
          frames++;
          t.stop();
        });
      t.add(a);
      step(16);
      expect(waiting()).toBe(0);
      step(32);
      expect(frames).toBe(1);
      a.stir();
      expect(waiting()).toBe(1);
      step(48);
      expect(a.synced).toEqual([16, 48]);
    }
  });

  it('wake starts a stopped loop over a mix changed before the stop', () => {
    const { t, step, waiting } = harness();
    const m = mix<typeof part, Pose>(PART);
    t.add(m);
    m.cue({ patch: ramp(), subjects: [part] });
    t.stop();
    m.cue({ patch: ramp(), subjects: [part] });
    expect(waiting()).toBe(0);
    t.wake();
    expect(waiting()).toBe(1);
    step(16);
    expect(m.probe(part).crawl).toBeCloseTo(3.2);
    expect(waiting()).toBe(1);
  });

  it('wake gives one frame and sleeps again when nothing needs it', () => {
    const { t, step, waiting } = harness();
    const a = fake();
    t.add(a);
    step(16);
    t.wake();
    t.wake();
    expect(waiting()).toBe(1);
    step(32);
    expect(a.synced).toEqual([16, 32]);
    expect(waiting()).toBe(0);
  });

  it('caps the rate on a grid', () => {
    const { t, step } = harness(30);
    const a = fake(false);
    t.add(a);
    for (let i = 0; i <= 12; i++) step(i * (1000 / 60));
    expect(a.synced.length).toBe(7);
    expect(a.synced.map((at) => Math.round(at))).toEqual([0, 33, 67, 100, 133, 167, 200]);
  });

  it('runs on a timer at 60 by default where there are no animation frames', () => {
    vi.useFakeTimers();
    const t = ticker({ grain: 'timer' });
    const a = fake(false);
    t.add(a);
    vi.advanceTimersByTime(1000);
    expect(a.synced.length).toBe(61);
    a.inert = true;
    vi.advanceTimersByTime(100);
    const n = a.synced.length;
    vi.advanceTimersByTime(1000);
    expect(a.synced.length).toBe(n);
  });

  it('runs on a timer at the fps given', () => {
    vi.useFakeTimers();
    const t = ticker({ grain: 'timer', fps: 10 });
    const a = fake(false);
    t.add(a);
    vi.advanceTimersByTime(1000);
    expect(a.synced.length).toBe(11);
  });
});

it('does not pass custom RAF IDs to the native cancellation function', () => {
  const nativeCancel = vi.fn();
  vi.stubGlobal('cancelAnimationFrame', nativeCancel);
  try {
    let frame: ((t: number) => void) | undefined;
    const t = ticker({
      raf(cb) {
        frame = cb;
        return 7;
      },
    });
    const a = fake();
    t.add(a);
    t.stop();
    frame?.(16);
    expect(a.synced).toEqual([]);
    expect(nativeCancel).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('waits until the next frame for a mix removed and re-added during a sync', () => {
  const { t, step } = harness();
  const a = fake();
  const b = fake();
  t.add(a);
  const remove = t.add(b);
  a.sync = () => {
    remove();
    t.add(b);
  };
  step(16);
  expect(b.synced).toEqual([]);
  step(32);
  expect(b.synced).toEqual([32]);
});

it('skips an after callback another one unsubscribed during the same frame', () => {
  const { t, step } = harness();
  t.add(fake(false));
  const ran: string[] = [];
  let offRender = () => {};
  t.after(() => {
    ran.push('teardown');
    offRender();
  });
  offRender = t.after(() => ran.push('render'));
  t.after(() => ran.push('last'));
  step(16);
  expect(ran).toEqual(['teardown', 'last']);
});
