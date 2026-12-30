import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { fling, type PointerLike, type PointerTarget, track } from '../src/fling.js';
import { glide, spring } from '../src/values/motion/motion.js';

describe('track', () => {
  it('reads a steady pointer at its speed, in units per second', () => {
    const t = track();
    for (let ms = 0; ms <= 80; ms += 16) t.add(ms, ms * 2);
    expect(t.velocity()).toBeCloseTo(2000, 9);
  });

  it('reads only the last ms of samples', () => {
    const t = track({ ms: 50 });
    for (let ms = 0; ms <= 200; ms += 10) t.add(ms, ms < 100 ? 0 : (ms - 100) * 3);
    expect(t.velocity()).toBeCloseTo(3000, 9);
  });

  it('reads zero once the pointer sat still longer than stop before letting go', () => {
    const t = track({ stop: 40 });
    t.add(0, 0);
    t.add(16, 10);
    expect(t.velocity(56)).toBeCloseTo(625, 9);
    expect(t.velocity(57)).toBe(0);
  });

  it('reads only the motion since a pause longer than stop', () => {
    const t = track({ stop: 40 });
    for (let ms = 30; ms <= 60; ms += 10) t.add(ms, ms * 2);
    t.add(130, 121);
    expect(t.velocity(130)).toBeCloseTo(1000 / 70, 9);
  });

  it('reads zero with fewer than two samples, and after clear', () => {
    const t = track();
    expect(t.velocity()).toBe(0);
    t.add(0, 5);
    expect(t.velocity()).toBe(0);
    t.add(10, 6);
    t.clear();
    expect(t.velocity()).toBe(0);
  });

  it('types a velocity as any number, whatever literals it samples', () => {
    const t = track<0 | 1>();
    t.add(0, 0);
    t.add(20, 1);
    // @ts-expect-error: a slope between two indices is no index.
    const index: 0 | 1 = t.velocity();
    expect(index).toBeCloseTo(50, 9);
  });

  it('reads each axis of an array on its own', () => {
    const t = track<number[]>({ axes: 2 });
    t.add(0, [0, 0]);
    t.add(10, [1, -2]);
    const [x, y] = t.velocity();
    expect(x).toBeCloseTo(100, 9);
    expect(y).toBeCloseTo(-200, 9);
  });

  it('reads a zero on every axis of an array before a sample and after clear', () => {
    const t = track<[number, number]>({ axes: 2 });
    const [vx, vy] = t.velocity();
    expect([vx, vy]).toEqual([0, 0]);
    t.add(0, [0, 0]);
    t.add(10, [1, 2]);
    t.clear();
    expect(t.velocity()).toEqual([0, 0]);
    // @ts-expect-error: a track of arrays says how many axes they have.
    track<[number, number]>();
    // @ts-expect-error: and as many as its tuple has.
    track<[number, number]>({ axes: 3 });
  });

  it('keeps the latest of samples at one time, so a burst within a tick stays one sample', () => {
    const t = track();
    t.add(0, 0);
    t.add(10, 5);
    t.add(10, 10);
    expect(t.velocity()).toBeCloseTo(1000, 9);
  });

  it('refuses a sample of another width than its axes', () => {
    const t = track<number[]>({ axes: 2 });
    expect(() => t.add(0, [0])).toThrow(RangeError);
    t.add(20, [1, 2]);
    t.add(30, [2, 4]);
    expect(t.velocity()).toEqual([100, 200]);
  });
});

/** A stand-in element: it records listeners and lets the test fire pointer events at them. */
function stage() {
  const fns = new Map<string, Set<(e: PointerLike) => void>>();
  const captured: number[] = [];
  const target: PointerTarget = {
    addEventListener(type, fn) {
      if (!fns.has(type)) fns.set(type, new Set());
      fns.get(type)?.add(fn);
    },
    removeEventListener(type, fn) {
      fns.get(type)?.delete(fn);
    },
    setPointerCapture(id) {
      captured.push(id);
    },
  };
  const fire = (
    type: string,
    timeStamp: number,
    clientY: number,
    clientX = 0,
    pointerId = 1,
    extra: Omit<Partial<PointerLike>, 'pointerId' | 'clientX' | 'clientY' | 'timeStamp'> = {},
  ) => {
    for (const fn of fns.get(type) ?? []) fn({ pointerId, clientX, clientY, timeStamp, ...extra });
  };
  return { target, fire, captured, fns };
}

interface Pose {
  y: number;
  p: number[];
}
const K = kit<Pose>({ y: sum(), p: vec(2, sum()) });
const page = { id: 'page' };

describe('fling', () => {
  it('drags a glide under the pointer, then coasts it on from the release velocity', () => {
    const g = glide<typeof page, Pose>('y', { from: 100, ms: 325, settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire, captured } = stage();
    fling(target, g, page, { scale: -1 });
    fire('pointerdown', 0, 500);
    for (let t = 16; t <= 64; t += 16) {
      m.sync(t);
      fire('pointermove', t, 500 - t);
      expect(m.probe(page).y).toBe(100 + t);
    }
    expect(captured).toEqual([1]);
    fire('pointerup', 64, 436);
    m.sync(10_000);
    expect(m.probe(page).y).toBeCloseTo(164 + 1000 * 0.325, 6);
  });

  it('catches a coasting glide where it is on a press', () => {
    const g = glide<typeof page, Pose>('y', { from: 0, velocity: 2000, ms: 325, settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    m.sync(100);
    const there = m.probe(page).y;
    const { target, fire } = stage();
    fling(target, g, page);
    fire('pointerdown', 100, 0);
    fire('pointerup', 300, 0);
    m.sync(10_000);
    expect(m.probe(page).y).toBeCloseTo(there, 6);
  });

  it('lets go at rest on a cancel, and ignores a second pointer', () => {
    const g = glide<typeof page, Pose>('y', { from: 0, settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire } = stage();
    fling(target, g, page);
    fire('pointerdown', 0, 0);
    fire('pointerdown', 5, 900, 0, 2);
    fire('pointermove', 10, 900, 0, 2);
    fire('pointermove', 16, 40);
    fire('pointercancel', 20, 40);
    m.sync(10_000);
    expect(m.probe(page).y).toBe(40);
  });

  it('places the subject at the release point and counts it in the velocity', () => {
    const g = glide<typeof page, Pose>('y', { from: 0, ms: 325, settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire } = stage();
    fling(target, g, page);
    fire('pointerdown', 0, 0);
    m.sync(10);
    fire('pointermove', 10, 10);
    m.sync(20);
    fire('pointerup', 20, 30);
    m.sync(20);
    expect(m.probe(page).y).toBe(30);
    m.sync(10_000);
    expect(m.probe(page).y).toBeCloseTo(30 + 1500 * 0.325, 6);
  });

  it('lets go at rest when the pointer sat still longer than stop before the release', () => {
    const g = glide<typeof page, Pose>('y', { from: 0, ms: 325, settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire } = stage();
    fling(target, g, page);
    fire('pointerdown', 0, 0);
    for (let t = 10; t <= 40; t += 10) fire('pointermove', t, t * 2);
    m.sync(100);
    fire('pointerup', 100, 80);
    m.sync(10_000);
    expect(m.probe(page).y).toBe(80);
  });

  it('lets go at rest when it loses the pointer capture, and takes the next press', () => {
    const g = glide<typeof page, Pose>('y', { from: 0, settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire, captured } = stage();
    fling(target, g, page);
    fire('pointerdown', 0, 0);
    fire('pointermove', 16, 40);
    fire('lostpointercapture', 20, 40);
    m.sync(10_000);
    expect(m.probe(page).y).toBe(40);
    fire('pointerdown', 10_000, 0, 0, 2);
    fire('pointermove', 10_010, 10, 0, 2);
    expect(captured).toEqual([1, 2]);
  });

  it('moves a subject on both axes with xy', () => {
    const g = glide<typeof page, Pose, number[]>('p', { from: [0, 0], ms: 200, settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire } = stage();
    fling(target, g, page, { axis: 'xy' });
    fire('pointerdown', 0, 0, 0);
    fire('pointermove', 10, -20, 10);
    fire('pointerup', 10, -20, 10);
    m.sync(10_000);
    const [x, y] = m.probe(page).p as number[];
    expect(x).toBeCloseTo(10 + 1000 * 0.2, 6);
    expect(y).toBeCloseTo(-20 - 2000 * 0.2, 6);
  });

  it('follows less of a drag past an edge, never more than give past, and springs back on release', () => {
    const g = glide<typeof page, Pose>('y', { from: 0, bounds: [0, 1000], settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire } = stage();
    fling(target, g, page, { give: 80 });
    fire('pointerdown', 0, 0);
    let last = 0;
    for (let t = 16; t <= 160; t += 16) {
      m.sync(t);
      fire('pointermove', t, -t * 4);
      const y = m.probe(page).y;
      expect(y).toBeLessThan(0);
      expect(y).toBeGreaterThan(-80);
      expect(y).toBeLessThan(last);
      expect(-y).toBeLessThan(t * 4 * 0.55 + 1e-9);
      last = y;
    }
    m.sync(1000);
    expect(m.probe(page).y).toBe(last);
    fire('pointerup', 1000, -640);
    m.sync(10_000);
    expect(m.probe(page).y).toBeCloseTo(0, 6);
  });

  it('holds the subject at the edge with a give of 0', () => {
    const g = glide<typeof page, Pose>('y', { from: 50, bounds: [0, 100], settle: 0 });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    const { target, fire } = stage();
    fling(target, g, page, { give: 0 });
    fire('pointerdown', 0, 0);
    m.sync(16);
    fire('pointermove', 16, 300);
    expect(m.probe(page).y).toBe(100);
  });

  it('holds a subject caught springing back past an edge where it is, and drags it in from there', () => {
    const g = glide<typeof page, Pose>('y', { from: 0, velocity: 3000, bounds: [0, 200] });
    const m = mix<typeof page, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(page);
    m.sync(400);
    const there = m.probe(page).y;
    expect(there).toBeGreaterThan(200);
    const { target, fire } = stage();
    fling(target, g, page);
    fire('pointerdown', 400, 0);
    m.sync(2000);
    expect(m.probe(page).y).toBeCloseTo(there, 9);
    m.sync(2010);
    fire('pointermove', 2010, 0);
    expect(m.probe(page).y).toBeCloseTo(there, 9);
    m.sync(2020);
    fire('pointermove', 2020, 5);
    expect(m.probe(page).y).toBeCloseTo(there, 9);
    m.sync(2030);
    fire('pointermove', 2030, -5);
    expect(m.probe(page).y).toBeCloseTo(there - 5, 9);
  });

  it('removes its listeners when told to', () => {
    const g = glide<typeof page, Pose>('y', { from: 0 });
    const { target, fns } = stage();
    const off = fling(target, g, page);
    off();
    for (const set of fns.values()) expect(set.size).toBe(0);
  });
});

/** A motion that records what fling tells it, held at `value` until `set` moves it. */
function stub<V extends number | number[]>(value: V, bounds?: readonly [V, V]) {
  const pushed: V[] = [];
  const motion = {
    value,
    read: () => ({ value: motion.value }) as never,
    set: (_s: unknown, v: V) => {
      motion.value = v;
    },
    push: (_s: unknown, v: V) => {
      pushed.push(v);
    },
    ...(bounds && { bounds: (): readonly [V, V] | undefined => bounds }),
  };
  return { motion, pushed };
}

describe('fling, pointer by pointer', () => {
  it('refuses a subject as wide as its axis is not, before it captures or moves anything', () => {
    const { motion, pushed } = stub([10, 20]);
    const { target, fire, captured } = stage();
    // @ts-expect-error: a two-axis subject takes axis 'xy'.
    fling(target, motion, page);
    expect(() => fire('pointerdown', 0, 0)).toThrow(RangeError);
    expect(captured).toEqual([]);
    expect(pushed).toEqual([]);
    // @ts-expect-error: and a one-axis subject never takes it.
    fling(stage().target, stub<number>(0).motion, page, { axis: 'xy' });
  });

  it('takes the next press after a capture that failed', () => {
    const { motion } = stub<number>(0);
    const { target, fire } = stage();
    let refuse = true;
    target.setPointerCapture = (id) => {
      if (refuse) throw new Error(`no pointer ${id}`);
    };
    fling(target, motion, page);
    fire('pointerdown', 0, 0, 0, 7);
    expect(() => fire('pointermove', 5, 30, 0, 7)).toThrow();
    refuse = false;
    fire('pointerdown', 10, 0, 0, 8);
    fire('pointermove', 20, 30, 0, 8);
    expect(motion.value).toBe(30);
  });

  it('samples only where the followed axis moved', () => {
    const { motion, pushed } = stub<number>(0);
    const { target, fire } = stage();
    fling(target, motion, page, { stop: 40 });
    fire('pointerdown', 0, 0);
    fire('pointermove', 20, 60);
    fire('pointermove', 80, 60, 50);
    fire('pointerup', 85, 60, 50);
    expect(pushed.at(-1)).toBe(0);
  });

  it('samples a release past a hard edge, where the pointer moved and the subject could not', () => {
    const { motion, pushed } = stub<number>(50, [0, 100]);
    const { target, fire } = stage();
    fling(target, motion, page, { give: 0 });
    fire('pointerdown', 0, 0);
    fire('pointermove', 20, 50);
    fire('pointerup', 30, 80);
    expect(motion.value).toBe(100);
    expect(pushed.at(-1)).toBeLessThan(2500);
  });

  it('holds a subject caught past its reach where it is, and follows the drag in from there', () => {
    const { motion } = stub<number>(1200, [0, 1000]);
    const { target, fire } = stage();
    fling(target, motion, page, { give: 120 });
    fire('pointerdown', 0, 0);
    fire('pointerup', 10, 0);
    expect(motion.value).toBe(1200);
    fire('pointerdown', 20, 0);
    fire('pointermove', 30, 40);
    expect(motion.value).toBe(1200);
    fire('pointermove', 40, -50);
    expect(motion.value).toBe(1150);
    fire('pointermove', 50, -400);
    expect(motion.value).toBeLessThan(1000 + 120);
  });

  it('lets go at rest and releases the capture when torn down mid-drag', () => {
    const { motion, pushed } = stub<number>(0, [0, 100]);
    const { target, fire } = stage();
    const released: number[] = [];
    target.releasePointerCapture = (id) => {
      released.push(id);
    };
    const off = fling(target, motion, page);
    fire('pointerdown', 0, 0, 0, 3);
    fire('pointermove', 10, -50, 0, 3);
    pushed.length = 0;
    off();
    expect(released).toEqual([3]);
    expect(pushed).toEqual([0]);
    off();
    expect(pushed).toEqual([0]);
  });
});

it('rejects a scale from an unmeasured element before attaching listeners', () => {
  const { target, fns } = stage();
  const { motion } = stub<number>(0);
  expect(() => fling(target, motion, page, { scale: 100 / 0 })).toThrow(/finite scale/);
  expect(fns.size).toBe(0);
});

it('takes a new press after pending capture was superseded by a nested target', () => {
  const child = stage();
  const parent = stage();
  const inner = stub<number>(0).motion;
  const outer = stub<number>(0).motion;
  let captor: PointerTarget | undefined;
  for (const { target } of [child, parent]) {
    target.setPointerCapture = () => {
      captor = target;
    };
    target.hasPointerCapture = () => captor === target;
    target.releasePointerCapture = () => {
      if (captor === target) captor = undefined;
    };
  }
  fling(child.target, inner, page);
  fling(parent.target, outer, page);
  child.fire('pointerdown', 0, 0);
  child.fire('pointermove', 5, 10);
  captor = parent.target;
  child.fire('pointerdown', 20, 0, 0, 2);
  child.fire('pointermove', 30, 15, 0, 2);
  expect(inner.value).toBe(25);
  child.fire('pointerup', 40, 15, 0, 2);
});

it('takes a new press after a target without capture missed the release', () => {
  const { motion, pushed } = stub<number>(0);
  const { target, fire } = stage();
  delete target.setPointerCapture;
  fling(target, motion, page);
  fire('pointerdown', 0, 0);
  fire('pointermove', 10, 10);
  fire('pointerdown', 20, 20);
  fire('pointermove', 30, 25);
  expect(motion.value).toBe(15);
  expect(pushed).toEqual([0, 0, 0]);
});

it('takes a new primary touch after a target without capture missed the last one lifting', () => {
  const { motion, pushed } = stub<number>(0);
  const { target, fire } = stage();
  delete target.setPointerCapture;
  fling(target, motion, page);
  fire('pointerdown', 0, 0, 0, 7, { isPrimary: true });
  fire('pointermove', 10, 10, 0, 7);
  fire('pointerdown', 20, 50, 0, 9, { isPrimary: false });
  fire('pointermove', 25, 90, 0, 9);
  expect(motion.value).toBe(10);
  fire('pointerdown', 30, 20, 0, 8, { isPrimary: true });
  fire('pointermove', 40, 25, 0, 8);
  expect(motion.value).toBe(15);
  expect(pushed).toEqual([0, 0, 0]);
});

it('leaves no pointer captured if reading the press bounds throws', () => {
  const { motion, pushed } = stub<number>(0, [0, 100]);
  const { target, fire, captured } = stage();
  let ready = false;
  motion.bounds = () => {
    if (!ready) throw new Error('layout unavailable');
    return [0, 100];
  };
  fling(target, motion, page);
  expect(() => fire('pointerdown', 0, 0)).toThrow('layout unavailable');
  expect(captured).toEqual([]);
  ready = true;
  fire('pointermove', 5, 15);
  expect(pushed).toEqual([]);
  expect(motion.value).toBe(0);
  fire('pointerdown', 10, 0, 0, 2);
  fire('pointermove', 20, 20, 0, 2);
  expect(motion.value).toBe(20);
});

it('reads resized bounds on both movement and release', () => {
  const { motion } = stub<number>(0, [0, 1000]);
  const { target, fire } = stage();
  let hi = 1000;
  motion.bounds = () => [0, hi];
  fling(target, motion, page, { give: 0 });
  fire('pointerdown', 0, 0);
  hi = 600;
  fire('pointermove', 10, 900);
  expect(motion.value).toBe(600);
  hi = 500;
  fire('pointerup', 20, 900);
  expect(motion.value).toBe(500);
});

it('holds a moving spring at the pointer and sends it home on release', () => {
  const g = spring<typeof page, Pose>('y', { from: 0, to: 100 });
  const m = mix<typeof page, Pose>(K);
  m.cue({ patch: g });
  m.sync(0);
  m.probe(page);
  m.sync(50);
  const caught = m.probe(page).y;
  const { target, fire } = stage();
  fling(target, g, page, { home: -20 });
  fire('pointerdown', 50, 0);
  m.sync(200);
  expect(m.probe(page).y).toBeCloseTo(caught);
  fire('pointermove', 200, 10);
  m.sync(400);
  expect(m.probe(page).y).toBeCloseTo(caught + 10);
  fire('pointerup', 400, 10);
  m.sync(10_000);
  expect(m.probe(page).y).toBeCloseTo(-20);
});

it('returns a subject caught past the drag range to the edge on the direct inward path', () => {
  const { motion } = stub<number>(1200, [0, 1000]);
  const { target, fire } = stage();
  fling(target, motion, page, { give: 120 });
  fire('pointerdown', 0, 0);
  fire('pointermove', 10, -200);
  expect(motion.value).toBe(1000);
  fire('pointermove', 20, -210);
  expect(motion.value).toBe(990);
});

it('holds a subject caught just past reach when the pointer moves outward', () => {
  const { motion } = stub<number>(1118.81, [0, 1000]);
  const { target, fire } = stage();
  fling(target, motion, page, { give: 120 });
  fire('pointerdown', 0, 0);
  fire('pointermove', 10, 200);
  expect(motion.value).toBe(1118.81);
});

it.each(['pointerup', 'pointercancel'])('explicitly releases stand-in capture on %s', (event) => {
  const { target, fire } = stage();
  const { motion } = stub<number>(0);
  const released: number[] = [];
  target.releasePointerCapture = (id) => released.push(id);
  const off = fling(target, motion, page);
  fire('pointerdown', 0, 0, 0, 7);
  fire('pointermove', 5, 5, 0, 7);
  fire(event, 10, 5, 0, 7);
  off();
  expect(released).toEqual([7]);
});

it('rejects a sample whose timestamp is invalid before the tracker clock initializes', () => {
  const t = track();
  expect(() => t.add(NaN, 0)).toThrow(/finite sample times/);
  t.add(0, 0);
  t.add(10, 10);
  expect(t.velocity()).toBe(1000);
});

it('preserves a sub-millisecond slope at epoch timestamps', () => {
  const t = track();
  const base = 1_700_000_000_000;
  t.add(base, 0);
  t.add(base + 0.000244140625, 1);
  expect(t.velocity()).toBe(4_096_000);
});

it('refuses axes xy for a known three-component motion', () => {
  const { target } = stage();
  const triple = glide<typeof page, Pose, [number, number, number]>('p', { from: [0, 0, 0] });
  // @ts-expect-error: axis xy takes a known width of two or a runtime-sized array.
  fling(target, triple, page, { axis: 'xy' });
  const pair = glide<typeof page, Pose, [number, number]>('p', { from: [0, 0] });
  fling(target, pair, page, { axis: 'xy' })();
});

it('leaves the motion alone on a secondary-button press', () => {
  const { motion, pushed } = stub<number>(20);
  const { target, fire, captured } = stage();
  fling(target, motion, page);
  fire('pointerdown', 0, 0, 0, 1, { button: 2 });
  fire('pointermove', 10, 10);
  expect(motion.value).toBe(20);
  expect(captured).toEqual([]);
  expect(pushed).toEqual([]);
});

it('keeps the active pointer on a target without capture when a second pointer presses', () => {
  const { motion } = stub<number>(0);
  const { target, fire } = stage();
  delete target.setPointerCapture;
  fling(target, motion, page);
  fire('pointerdown', 0, 0);
  fire('pointerdown', 10, 100, 0, 2);
  fire('pointermove', 20, 200, 0, 2);
  expect(motion.value).toBe(0);
  fire('pointermove', 30, 15);
  expect(motion.value).toBe(15);
});

it('keeps the held position when elastic bounds disappear without pointer travel', () => {
  const { motion } = stub<number>(1060);
  const { target, fire } = stage();
  let edges: readonly [number, number] | undefined = [0, 1000];
  motion.bounds = () => edges;
  fling(target, motion, page);
  fire('pointerdown', 0, 0);
  edges = undefined;
  fire('pointermove', 10, 0);
  expect(motion.value).toBe(1060);
  fire('pointerup', 20, 20);
  expect(motion.value).toBe(1080);
});

it('counts the travel of a release that finds the bounds gone', () => {
  const { motion, pushed } = stub<number>(1060);
  const { target, fire } = stage();
  let edges: readonly [number, number] | undefined = [0, 1000];
  motion.bounds = () => edges;
  fling(target, motion, page);
  fire('pointerdown', 0, 0);
  edges = undefined;
  fire('pointerup', 20, 20);
  expect(motion.value).toBe(1080);
  expect(pushed.at(-1)).toBeCloseTo(1000, 9);
});

it('resumes elastic limits after an outlying catch returns inside the bounds', () => {
  const { motion } = stub<number>(1200, [0, 1000]);
  const { target, fire } = stage();
  fling(target, motion, page);
  fire('pointerdown', 0, 0);
  fire('pointermove', 10, -210);
  expect(motion.value).toBe(990);
  fire('pointermove', 20, -20);
  expect(motion.value).toBeGreaterThan(1000);
  expect(motion.value).toBeLessThan(1120);
});

it('releases a stationary catch beyond a hard edge where it was held', () => {
  const { motion, pushed } = stub<number>(120, [0, 100]);
  const { target, fire } = stage();
  fling(target, motion, page, { give: 0 });
  fire('pointerdown', 0, 0);
  fire('pointerup', 20, 0);
  expect(motion.value).toBe(120);
  expect(pushed).toEqual([0, 0]);
});

it('keeps a subject caught beyond a hard edge there until the drag brings it back in', () => {
  const { motion } = stub<number>(120, [0, 100]);
  const { target, fire } = stage();
  fling(target, motion, page, { give: 0 });
  fire('pointerdown', 0, 0);
  fire('pointermove', 10, 1);
  expect(motion.value).toBe(120);
  fire('pointermove', 20, -5);
  expect(motion.value).toBe(115);
  fire('pointermove', 30, -30);
  expect(motion.value).toBe(90);
  fire('pointermove', 40, 0);
  expect(motion.value).toBe(100);
});

it('rejects a home target on a motion with no to method', () => {
  const { motion } = stub<number>(20);
  const { target, fns } = stage();
  // @ts-expect-error: only a motion with a target takes home.
  expect(() => fling(target, motion, page, { home: 0 })).toThrow(RangeError);
  const scroll = glide<typeof page, Pose>('y', { from: 0 });
  // @ts-expect-error: a glide has none.
  expect(() => fling(target, scroll, page, { scale: -1, home: 0 })).toThrow(RangeError);
  const pan = glide<typeof page, Pose, number[]>('p', { from: [0, 0] });
  // @ts-expect-error: nor on two axes.
  expect(() => fling(target, pan, page, { axis: 'xy', home: [0, 0] })).toThrow(RangeError);
  expect(fns.size).toBe(0);
});

it('types a motion as one that takes any value a drag gives', () => {
  const { target } = stage();
  const any = {
    read: (_: typeof page) => ({ value: 0, velocity: 0 }),
    set: (_: typeof page, _y: number) => {},
    push: (_: typeof page, _v: number) => {},
  };
  fling<typeof page, Pose, 0 | 1>(target, any, page)();
  const picker = { ...any, set: (_: typeof page, _i: 0 | 1) => {} };
  // @ts-expect-error: a drag sets positions between and past the two this motion takes.
  fling<typeof page, Pose, 0 | 1>(target, picker, page)();
  // @ts-expect-error: and so where its type is inferred.
  fling(target, picker, page)();
  const triple = spring<typeof page, Pose, [number, number, number]>('p', { to: [0, 0, 0] });
  // @ts-expect-error: axis xy still takes no motion of three.
  fling(target, triple, page, { axis: 'xy' })();
  const pair = spring<typeof page, Pose, [number, number]>('p', { to: [0, 0] });
  fling(target, pair, page, { axis: 'xy', home: [0, 0] })();
  const pairs = spring<typeof page, Pose, readonly number[]>('p', { to: [0, 0] });
  fling(target, pairs, page, { axis: 'xy', home: [0, 0] })();
});

it('ignores a descendant’s bubbling lost capture on a parent fling', () => {
  const { motion } = stub<number>(0);
  const { target, fire } = stage();
  fling(target, motion, page);
  fire('pointerdown', 0, 0);
  fire('lostpointercapture', 10, 0, 0, 1, { target: stage().target, currentTarget: target });
  fire('pointermove', 20, 20);
  expect(motion.value).toBe(20);
});

describe('fling, a press that is not a drag', () => {
  it('stops the subject on a press and captures the pointer only once it has moved 4 px', () => {
    const { motion, pushed } = stub<number>(50);
    const { target, fire, captured } = stage();
    fling(target, motion, page);
    fire('pointerdown', 0, 0, 0, 7);
    expect(pushed).toEqual([0]);
    fire('pointermove', 10, 3, 0, 7);
    expect(captured).toEqual([]);
    expect(motion.value).toBe(50);
    fire('pointermove', 20, 4, 0, 7);
    expect(captured).toEqual([7]);
    expect(motion.value).toBe(54);
    fire('pointermove', 30, 1, 0, 7);
    expect(motion.value).toBe(51);
    expect(captured).toEqual([7]);
  });

  it('lets a press that hardly moves go at rest, with no capture to take its click', () => {
    const { motion, pushed } = stub<number>(50);
    const { target, fire, captured } = stage();
    fling(target, motion, page);
    fire('pointerdown', 0, 0);
    fire('pointermove', 5, 2);
    fire('pointerup', 10, 3);
    expect(motion.value).toBe(50);
    expect(pushed).toEqual([0, 0]);
    expect(captured).toEqual([]);
  });

  it('counts only travel along the axis it follows', () => {
    const { motion } = stub<number>(0);
    const { target, fire, captured } = stage();
    fling(target, motion, page);
    fire('pointerdown', 0, 0);
    fire('pointermove', 10, 1, 60);
    expect(captured).toEqual([]);
    const both = stub([0, 0]);
    const other = stage();
    fling(other.target, both.motion, page, { axis: 'xy' });
    other.fire('pointerdown', 0, 0);
    other.fire('pointermove', 10, 3, 3);
    expect(both.motion.value).toEqual([3, 3]);
  });

  it('keeps a drag that leaves the target before it has moved 4 px', () => {
    const { motion } = stub<number>(0);
    const { target, fire, captured } = stage();
    fling(target, motion, page);
    fire('pointerdown', 0, 0);
    fire('pointerleave', 10, 2);
    expect(captured).toEqual([1]);
    fire('pointermove', 20, 30);
    expect(motion.value).toBe(30);
  });

  it('lets go of a press whose release it missed when the pointer comes back up', () => {
    const { motion, pushed } = stub<number>(0);
    const { target, fire, captured } = stage();
    fling(target, motion, page);
    fire('pointerdown', 0, 0, 0, 1, { buttons: 1 });
    fire('pointermove', 100, 50, 0, 1, { buttons: 0 });
    expect(motion.value).toBe(0);
    expect(captured).toEqual([]);
    expect(pushed).toEqual([0, 0]);
  });

  it('keeps the first finger when a second presses before it has moved', () => {
    const { motion } = stub<number>(0);
    const { target, fire } = stage();
    target.hasPointerCapture = () => false;
    fling(target, motion, page);
    fire('pointerdown', 0, 0, 0, 1, { isPrimary: true });
    fire('pointerdown', 5, 100, 0, 2, { isPrimary: false });
    fire('pointermove', 10, 20, 0, 1);
    expect(motion.value).toBe(20);
  });

  it('gives nested flings the pointer by which moves 4 px along its axis first', () => {
    const holders = new Map<number, PointerTarget>();
    const child = stage();
    const parent = stage();
    for (const { target } of [child, parent]) {
      target.setPointerCapture = (id) => {
        holders.set(id, target);
      };
      target.hasPointerCapture = (id) => holders.get(id) === target;
      target.releasePointerCapture = (id) => {
        holders.delete(id);
      };
    }
    const x = stub<number>(0);
    const y = stub<number>(0);
    fling(child.target, x.motion, page, { axis: 'x' });
    fling(parent.target, y.motion, page);
    const both = (type: string, t: number, cy: number, cx: number) => {
      child.fire(type, t, cy, cx);
      parent.fire(type, t, cy, cx);
    };
    both('pointerdown', 0, 0, 0);
    both('pointermove', 10, 10, 1);
    expect(holders.get(1)).toBe(parent.target);
    // The capture takes the pointer off the child, which hears it leave.
    child.fire('pointerleave', 20, 12, 2);
    parent.fire('pointermove', 20, 12, 2);
    parent.fire('pointermove', 30, 20, 30);
    expect(holders.get(1)).toBe(parent.target);
    expect([x.motion.value, y.motion.value]).toEqual([0, 20]);
    parent.fire('pointerup', 40, 20, 30);
    both('pointerdown', 50, 0, 0);
    both('pointermove', 60, 1, 10);
    both('pointermove', 70, 30, 12);
    expect(holders.get(1)).toBe(child.target);
    expect([x.motion.value, y.motion.value]).toEqual([12, 20]);
    child.fire('pointerup', 80, 30, 12);
  });
});

it.each([1001, 1060, 1118.8, 1118.81, 1200])(
  'follows an inward drag exactly from %d, past an edge at 1000, and stays put outward',
  (at) => {
    const { motion } = stub<number>(at, [0, 1000]);
    const { target, fire } = stage();
    fling(target, motion, page, { give: 120 });
    fire('pointerdown', 0, 0);
    fire('pointermove', 10, 50);
    expect(motion.value).toBe(at);
    fire('pointermove', 20, -(at - 1000) / 2);
    expect(motion.value).toBeCloseTo(at - (at - 1000) / 2, 9);
    fire('pointermove', 30, -(at - 1000) - 10);
    expect(motion.value).toBeCloseTo(990, 9);
  },
);

it('starts a drag of a pointer whose captor was taken off the page mid-drag', () => {
  const gone = stage();
  let there = true;
  gone.target.hasPointerCapture = () => there;
  fling(gone.target, stub<number>(0).motion, page);
  gone.fire('pointerdown', 0, 0);
  gone.fire('pointermove', 10, 10);
  // A removed element loses its capture, and the event for it goes to the document.
  there = false;
  const { motion } = stub<number>(0);
  const { target, fire } = stage();
  fling(target, motion, page);
  fire('pointerdown', 20, 0);
  fire('pointermove', 30, 10);
  expect(motion.value).toBe(10);
});

it.each([true, false])(
  'keeps the first nested drag through release with capture support %s',
  (capture) => {
    const child = stage();
    const parent = stage();
    if (!capture) delete child.target.setPointerCapture;
    const inner = stub<number>(0).motion;
    const outer = stub<number>(0).motion;
    fling(child.target, inner, page, { axis: 'x' });
    fling(parent.target, outer, page);
    child.fire('pointerdown', 0, 0);
    parent.fire('pointerdown', 0, 0);
    child.fire('pointermove', 10, 1, 12);
    parent.fire('pointermove', 10, 1, 12);
    child.fire('pointerup', 20, 6, 18);
    parent.fire('pointerup', 20, 6, 18);
    expect(inner.value).toBe(18);
    expect(outer.value).toBe(0);
    parent.fire('pointerdown', 30, 0);
    parent.fire('pointermove', 40, 10);
    expect(outer.value).toBe(10);
    parent.fire('pointerup', 50, 10);
  },
);

it('lets the first nested press to slip on release own the drag', () => {
  const child = stage();
  const parent = stage();
  const inner = stub<number>(0).motion;
  const outer = stub<number>(0).motion;
  fling(child.target, inner, page);
  fling(parent.target, outer, page);
  for (const target of [child, parent]) target.fire('pointerdown', 0, 0);
  for (const target of [child, parent]) target.fire('pointerup', 10, 10);
  expect(inner.value).toBe(10);
  expect(outer.value).toBe(0);
});

it.each([
  [120, 1, 0, -20, -10, -5, -12, 108],
  [-20, -1, 0, -20, -10, -5, -12, -8],
])(
  'holds a caught subject at %s when the pointer reverses',
  (from, scale, lo, inward, first, reverse, back, final) => {
    const { motion } = stub<number>(from, [lo, 100]);
    const { target, fire } = stage();
    fling(target, motion, page, { give: 0, scale });
    fire('pointerdown', 0, inward);
    fire('pointermove', 10, inward + first);
    expect(motion.value).toBe(from + first * scale);
    fire('pointermove', 20, inward + reverse);
    expect(motion.value).toBe(from + first * scale);
    fire('pointermove', 30, inward + back);
    expect(motion.value).toBe(final);
    fire('pointerup', 30, inward + back);
  },
);

it('holds only the caught axis on reversal after an edge moves', () => {
  const { motion } = stub<number[]>([1060, 100]);
  let upper = 1000;
  motion.bounds = () => [
    [0, 0],
    [upper, 1000],
  ];
  const { target, fire } = stage();
  fling(target, motion, page, { axis: 'xy' });
  fire('pointerdown', 0, 0, 0);
  fire('pointermove', 10, 10, -20);
  expect(motion.value).toEqual([1040, 110]);
  upper = 1010;
  fire('pointermove', 20, 10, -20);
  fire('pointermove', 30, 20, -10);
  expect(motion.value).toEqual([1040, 120]);
  fire('pointerup', 30, 20, -10);
});

it('keeps a pending mouse press when a primary touch lands', () => {
  const { motion } = stub<number>(0);
  const { target, fire } = stage();
  fling(target, motion, page);
  fire('pointerdown', 0, 0, 0, 1, { isPrimary: true, pointerType: 'mouse' });
  fire('pointerdown', 10, 40, 0, 2, { isPrimary: true, pointerType: 'touch' });
  fire('pointermove', 20, 60, 0, 2);
  expect(motion.value).toBe(0);
  fire('pointermove', 30, 10);
  expect(motion.value).toBe(10);
  fire('pointerup', 40, 10);
});

it('ends a missed release on hover after capture was lost while detached', () => {
  const { motion, pushed } = stub<number>(0);
  const { target, fire } = stage();
  let attached = true;
  target.hasPointerCapture = () => attached;
  fling(target, motion, page);
  fire('pointerdown', 0, 0);
  fire('pointermove', 10, 10, 0, 1, { buttons: 1 });
  attached = false;
  fire('pointermove', 20, 30, 0, 1, { buttons: 0, button: -1 });
  expect(motion.value).toBe(10);
  expect(pushed).toEqual([0, 0]);
});

it('flings once when the primary button is released before the secondary button', () => {
  const { motion, pushed } = stub<number>(0);
  const { target, fire } = stage();
  fling(target, motion, page);
  fire('pointerdown', 0, 0, 0, 1, { buttons: 1 });
  fire('pointermove', 10, 10, 0, 1, { buttons: 1 });
  fire('pointermove', 20, 20, 0, 1, { buttons: 3, button: 2 });
  fire('pointermove', 30, 30, 0, 1, { buttons: 2, button: 0 });
  fire('pointermove', 40, 40, 0, 1, { buttons: 2, button: -1 });
  fire('pointerup', 50, 50, 0, 1, { buttons: 0, button: 2 });
  expect(motion.value).toBe(30);
  expect(pushed).toEqual([0, 1000]);
});

it.each([true, false])('keeps a nested drag on moves with capture support %s', (capture) => {
  const child = stage();
  const parent = stage();
  if (!capture) delete child.target.setPointerCapture;
  const inner = stub<number>(0).motion;
  const outer = stub<number>(0).motion;
  fling(child.target, inner, page);
  fling(parent.target, outer, page);
  for (const s of [child, parent]) s.fire('pointerdown', 0, 0);
  for (const s of [child, parent]) s.fire('pointermove', 10, 10);
  expect(inner.value).toBe(10);
  expect(outer.value).toBe(0);
  for (const s of [child, parent]) s.fire('pointerup', 20, 15);
});
