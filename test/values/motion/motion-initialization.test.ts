import { expect, it } from 'vitest';
import { angle, glide, kit, mix, spring, sum, tween } from '../../../src/index.js';
import { motionOf } from '../../../src/values/motion/motion.js';

type Pose = { x: number };
type Part = { id: string };
const a = { id: 'a' };
const b = { id: 'b' };
const K = kit<Pose>({ x: sum() });
const angles = kit<Pose>({ x: angle({ turn: 360 }) });

it('aims a prepared stretch for the angle channel it is cued on', () => {
  const p = tween<Part, Pose>('x', { from: 350, to: 10, ms: 100, ease: 'linear' });
  p.to(a, 20, 200);
  expect(p.read(a, 50)?.value).toBe(180);
  const m = mix<Part, Pose>(angles);
  m.sync(0);
  m.cue({ patch: p });
  m.sync(50);
  expect(m.probe(a).x).toBeCloseTo(0);
});

it('keeps angle aiming after another mix rejects a cue', () => {
  const p = tween<Part, Pose>('x', { from: 350, to: 350, ms: 100, ease: 'linear' });
  const m = mix<Part, Pose>(angles);
  m.sync(0);
  m.cue({ patch: p });
  m.probe(a);
  const other = mix<Part, Pose>(K);
  expect(() => other.cue({ patch: p, subjects: [a], target: () => true })).toThrow();
  p.to(a, 10, 100);
  m.sync(150);
  expect(m.probe(a).x).toBeCloseTo(0);
});

it('keeps the scalar value kind across a nested duration callback', () => {
  const p = tween<Part, Pose, number | number[]>('x', {
    ease: 'linear',
    from: (s) => (s === a ? 0 : [0]),
    to: (s) => (s === a ? 10 : [10]),
    ms: (s) => {
      if (s === a) p.to(b, [20], 200);
      return 100;
    },
  });
  p.to(a, 20, 200);
  expect(p.read(a, 50)?.value).toBe(5);
  expect(p.read(b, 50)?.value).toEqual([5]);
});

it('does not fix axes when first initialization fails', () => {
  let ready = false;
  const p = tween<Part, Pose, number[]>('x', {
    from: () => (ready ? [0, 0, 0] : [0, 0]),
    to: () => (ready ? [1, 2, 3] : [1, 2]),
    ms: () => (ready ? 100 : 0),
  });
  expect(() => p.to(a, [1, 2], 200)).toThrow();
  ready = true;
  p.to(a, [1, 2, 3], 200);
  expect(p.read(a, 100)?.value).toEqual([1, 2, 3]);
});

it('uses one initial duration for a trace and its projections', () => {
  let asks = 0;
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ms: () => (++asks === 1 ? 100 : 250),
    ease: 'linear',
  });
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({ patch: p });
  const run = m.trace(0, 300).of(a, 'x');
  expect(run.exact).toBe(true);
  expect(run.at).toEqual([0, 100, 300]);
  expect(run.value[0]).toBeCloseTo(0);
  expect(run.value[1]).toBeCloseTo(100);
  expect(run.value[2]).toBeCloseTo(100);
  expect(asks).toBe(1);
});

it('forgets a replacement’s velocity when the subject is released', () => {
  const p = glide<Part, Pose>('x', { from: 0, velocity: 0 });
  const motion = motionOf(p);
  motion?.lend(new Map([[a, [100]]]));
  p.set(a, 0, 200);
  expect(p.read(a, 0)?.velocity).toBe(100);
  motion?.release(a);
  p.set(a, 0, 200);
  expect(p.read(a, 0)?.velocity).toBe(0);
});

it('preserves a scalar tween’s value and slope when its easing reads a wider motion', () => {
  const wide = spring<Part, Pose, number[]>('x', {
    from: [31, 32, 33, 34, 35],
    to: [41, 42, 43, 44, 45],
  });
  wide.set(b, [0, 0, 0, 0, 0], 200);
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 10,
    ms: 100,
    ease: (u) => {
      wide.read(b, 50);
      return u;
    },
  });
  p.to(a, 20, 200);
  const read = p.read(a, 50);
  expect(read?.value).toBeCloseTo(5);
  expect(read?.velocity).toBeCloseTo(100);
});

it('uses a single sampled default spring target for its position, value kind and rest', () => {
  let calls = 0;
  const p = spring<Part, Pose, number | number[]>('x', {
    to: () => (++calls === 1 ? 12 : [25]),
  });
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({ patch: p });
  expect(m.probe(a).x).toBe(12);
  m.sync(100);
  expect(m.probe(a).x).toBe(12);
  expect(p.read(a, 100)).toEqual({ value: 12, velocity: 0 });
  expect(calls).toBe(1);
});

it('takes the glide’s value kind from the start it sampled', () => {
  let calls = 0;
  const p = glide<Part, Pose, number | number[]>('x', {
    from: () => (++calls === 1 ? 7 : [11]),
  });
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({ patch: p });
  expect(m.probe(a).x).toBe(7);
  expect(p.read(a, 50)).toEqual({ value: 7, velocity: 0 });
  expect(calls).toBe(1);
});

it('takes a separately configured tween target and its shape from the same sample', () => {
  let calls = 0;
  const p = tween<Part, Pose, number | number[]>('x', {
    from: 0,
    to: () => (++calls === 1 ? 10 : [20]),
    ms: 100,
    ease: 'linear',
  });
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({ patch: p });
  m.sync(50);
  expect(m.probe(a).x).toBeCloseTo(5);
  expect(calls).toBe(1);
});

it('rejects a nonfinite tween duration at creation or subject initialization', () => {
  expect(() => tween<Part, Pose>('x', { from: 0, to: 10, ms: Infinity })).toThrow(
    /finite positive ms/,
  );
  const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: () => Infinity });
  expect(() => p.to(a, 20, 200)).toThrow(/finite positive ms/);
});

it('rejects a per-subject glide with reversed edges on any axis', () => {
  const scalar = glide<Part, Pose>('x', { from: 0, bounds: () => [0, -20] });
  expect(() => scalar.push(a, 0, 10)).toThrow(/minimum bound/);
  const vector = glide<Part, Pose, number[]>('x', {
    from: [0, 0],
    bounds: () => [
      [0, 0],
      [20, -20],
    ],
  });
  expect(() => vector.push(a, [0, 0], 10)).toThrow(/minimum bound/);
});

it('keeps each tween’s copied easing metadata consistent with its sampled curve', () => {
  const ease = { steps: 2 };
  const first = tween<Part, Pose>('x', { from: 0, to: 100, ms: 100, ease });
  ease.steps = 4;
  const second = tween<Part, Pose>('x', { from: 0, to: 100, ms: 100, ease });
  first.to(a, 200, 200);
  second.to(a, 200, 200);
  expect(first.motion).toMatchObject({ ease: { steps: 2 } });
  expect(second.motion).toMatchObject({ ease: { steps: 4 } });
  expect(first.read(a, 25)?.value).toBe(0);
  expect(second.read(a, 25)?.value).toBe(25);

  const point: [number, number] = [0.25, 0.5];
  const nonlinear = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ms: 100,
    ease: { linear: [0, point, 1] },
  });
  point[0] = 0.75;
  nonlinear.to(a, 200, 200);
  expect(nonlinear.motion).toMatchObject({ ease: { linear: [0, [0.25, 0.5], 1] } });
  expect(nonlinear.read(a, 50)?.value).toBe(25);
});

it('bounds interning while sharing common channel declarations', () => {
  const on = (key: string) => tween<Part, Record<string, number>>(key, { from: 0, to: 1, ms: 100 });
  const before = on('cache fixture');
  expect(on('cache fixture').writes).toBe(before.writes);
  for (let i = 0; i < 1024; i++) on(`generated fixture channel ${i}`);
  expect(on('cache fixture').writes).not.toBe(before.writes);
  expect(before.writes).toEqual(['cache fixture']);
  expect(Object.isFrozen(before.writes)).toBe(true);
});
