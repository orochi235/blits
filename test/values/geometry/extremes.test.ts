import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { affine, matrix } from '../../../src/values/geometry/affine.js';
import { Grid } from '../../../src/values/geometry/grid.js';
import { nearly } from '../../../src/values/geometry/nearly.js';
import { shortWay } from '../../../src/values/geometry/turns.js';
import { spring } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';

it('indexes an exact point in an overflowing span', () => {
  const g = new Grid();
  g.axes = 1;
  g.xy = new Float64Array([-1e308, 1e308]);
  g.n = 2;
  expect(g.query(-1e308, 0, 0, 0, 0)).toBe(1);
  expect(g.found[0]).toBe(0);
});

it('rejects nonfinite strays even within an unbounded ball', () => {
  const g = new Grid();
  g.axes = 3;
  g.xy = new Float64Array([0, 0, 0, 1, 0, 0]);
  g.n = 2;
  expect(g.query(0, 0, 0, Infinity, Infinity)).toBe(2);
  g.put(1, Infinity, 0, 0);
  expect(g.query(0, 0, 0, Infinity, Infinity)).toBe(1);
  g.put(1, 1, 0, Infinity);
  expect(g.query(0, 0, 0, Infinity, Infinity)).toBe(1);
});

it('uses the actual distance where a finite radius squared overflows', () => {
  const g = new Grid();
  g.axes = 1;
  g.xy = new Float64Array([1e170, 1e180]);
  g.n = 2;
  g.cell = 1e181;
  expect(g.query(0, 0, 0, 1e170, Infinity)).toBe(1);
  expect(g.found[0]).toBe(0);
  expect(g.ring(0, 0, 0, 1e170)).toBe(1);
  expect(g.found[0]).toBe(1);
});

it('keeps a finite remainder when the angle or ratio is large', () => {
  expect(shortWay(1e20, 360)).toBe(-80);
  const tiny = shortWay(1, 1e-310);
  expect(Number.isFinite(tiny)).toBe(true);
  expect(Math.abs(tiny)).toBeLessThanOrEqual(5e-311);
});

it('distinguishes a transition to infinity from consecutive identical infinities', () => {
  expect(nearly(1, Infinity, 1e-12)).toBe(false);
  expect(nearly(Infinity, Infinity, 1e-12)).toBe(true);
  expect(nearly(Infinity, -Infinity, 1e-12)).toBe(false);
});

it('keeps the angular rate of a small nonzero affine axis finite', () => {
  const subject = 'tiny';
  type Pose = { transform: number[] };
  const m = mix<string, Pose>(kit<Pose>({ transform: affine() }));
  const motion = spring<string, Pose>('transform', {
    from: matrix({ scaleX: 1e-170 }),
    to: matrix({}),
    velocity: [0, 1e-170, 0, 0, 0, 0],
    settle: 0,
  });
  m.cue({ patch: motion });
  m.sync(0);
  expect(m.probe(subject).transform.every(Number.isFinite)).toBe(true);
  expect((motion.read(subject)?.velocity as number[] | undefined)?.[1]).toBe(1e-170);
});

it.each([true, false])('checks large finite bounds and distance weights with lanes %s', (lanes) => {
  const m = mix<string, { bounded: number; near: number }>(kit({ bounded: sum(), near: sum() }), {
    lanes,
  });
  const ball = { x: 0, r: 1e170 };
  m.plot(['near', 'far'], Float64Array.of(5e169, 0, 1e180, 0), { cell: 1e181 });
  m.cue({
    patch: patch(0, () => ({ bounded: 1 }), { writes: ['bounded'] }),
    bound: ball,
  });
  m.cue({
    patch: patch(0, () => ({ near: 1 }), { writes: ['near'] }),
    weight: m.around(ball),
  });
  for (const t of [0, 16]) {
    m.sync(t);
    expect(m.probe('near')).toEqual({ bounded: 1, near: 0.5 });
    expect(m.probe('far')).toEqual({ bounded: 0, near: 0 });
  }
});
