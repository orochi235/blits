import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../../src/engine/fold/channels.js';
import { closed, UNDER } from '../../../../src/values/motion/laws/closed.js';
import { solveSpring } from '../../../../src/values/motion/laws/solve.js';

interface Pose {
  p: number[];
}
const _K = kit<Pose>({ p: vec(2, sum()) });
const _a = { id: 'a' };

describe('solveSpring', () => {
  it('answers Infinity for a drift that never lands, and 0 once landed', () => {
    const drift = solveSpring({ from: [0], to: [0], velocity: [10], stiffness: 0, damping: 0 });
    expect(drift.landsIn(0)).toBe(Number.POSITIVE_INFINITY);
    const still = solveSpring({ to: [3] });
    expect(still.landsIn(0)).toBe(0);
    const x = new Float64Array(1);
    expect(still.at(0, x, new Float64Array(1))).toBe(true);
    expect(x[0]).toBe(3);
  });

  it('stays landed once landed, even where its settle test would read it moving again', () => {
    const run = solveSpring({ from: [0.00009], to: [0] });
    const x = new Float64Array(1);
    const v = new Float64Array(1);
    expect(run.at(0, x, v)).toBe(true);
    expect(run.at(50, x, v)).toBe(true);
    expect([x[0], v[0]]).toEqual([0, 0]);
    expect(run.landsIn(50)).toBe(0);
  });

  it('stops a drift axis within settle at release, as a cued drift does', () => {
    const drift = solveSpring({
      from: [0, 0],
      to: [0, 0],
      velocity: [0.05, 1],
      stiffness: 0,
      damping: 0,
      settle: 0.1,
    });
    const x = new Float64Array(2);
    const v = new Float64Array(2);
    drift.at(1000, x, v);
    expect([...x]).toEqual([0, 1]);
    expect([...v]).toEqual([0, 1]);
  });

  it('answers Infinity for an undamped orbit that never comes within settle', () => {
    const orbit = solveSpring({
      from: [2, 0],
      to: [0, 0],
      velocity: [0, 0.2],
      stiffness: 0.01,
      damping: 0,
      settle: 1,
      settleBy: 'length',
    });
    expect(orbit.landsIn(0)).toBe(Number.POSITIVE_INFINITY);
    const swing = solveSpring({ from: [1.2], to: [0], stiffness: 0.25, damping: 0, settle: 1 });
    expect(swing.landsIn(0)).toBeLessThan(Number.POSITIVE_INFINITY);
  });

  it('throws on axes that disagree and on a spring blits refuses', () => {
    expect(() => solveSpring({ from: [0, 0], to: [1] })).toThrow(RangeError);
    expect(() => solveSpring({ to: [1], mass: 0 })).toThrow(RangeError);
    expect(() => solveSpring({ to: [1], stiffness: 10, settleOn: 'speed' })).toThrow(RangeError);
  });
});

it('has a finite landing for a slow overdamped spring', () => {
  const run = solveSpring({ from: [2], to: [0], stiffness: 1, damping: 1000, settle: 1 });
  expect(run.landsIn(0) / 1000).toBeCloseTo(693.147, 2);
});

it('keeps the displacement and velocity of a strongly overdamped release', () => {
  const run = solveSpring({ from: [1], to: [0], velocity: [1], stiffness: 1, damping: 1e16 });
  const x = new Float64Array(1);
  const v = new Float64Array(1);
  expect(run.at(0, x, v)).toBe(false);
  expect([x[0], v[0]]).toEqual([1, 1]);
  run.at(1e-13, x, v);
  expect(v[0]).toBeCloseTo(Math.exp(-1), 12);
});

it('settles finite large springs and coasts with tiny positive thresholds', () => {
  const coast = solveSpring({
    from: [0],
    to: [0],
    velocity: [1],
    stiffness: 0,
    damping: 1,
    settle: 1e-310,
  });
  const critical = solveSpring({ from: [1e155], to: [0], stiffness: 1, damping: 2, settle: 1 });
  const fine = solveSpring({ from: [1], to: [0], stiffness: 1, damping: 2, settle: 1e-310 });
  const x = new Float64Array(1);
  const v = new Float64Array(1);
  expect(coast.at(720_000, x, v)).toBe(true);
  expect(critical.at(400_000, x, v)).toBe(true);
  expect(fine.at(740_000, x, v)).toBe(true);
});

it('keeps the exact release position of a coast with a distant rest point', () => {
  const run = solveSpring({ from: [1], to: [1], velocity: [1e16], stiffness: 0, damping: 1 });
  const x = new Float64Array(1);
  const v = new Float64Array(1);
  expect(run.at(0, x, v)).toBe(false);
  expect([x[0], v[0]]).toEqual([1, 1e16]);
});

it('keeps a never-landed drift moving when read at Infinity', () => {
  const run = solveSpring({
    from: [1, 2],
    to: [1, 2],
    velocity: [10, 0],
    stiffness: 0,
    damping: 0,
  });
  const x = new Float64Array(2);
  const v = new Float64Array(2);
  expect(run.landsIn(Infinity)).toBe(Infinity);
  expect(run.at(Infinity, x, v)).toBe(false);
  expect([...x]).toEqual([Infinity, 2]);
  expect([...v]).toEqual([10, 0]);
});

it.each([4, 20, 32])(
  'reads the limit of an exact damped spring at Infinity (damping %s)',
  (damping) => {
    const run = solveSpring({ from: [1], to: [0], stiffness: 100, damping, settle: 0 });
    const value = Float64Array.of(9);
    const velocity = Float64Array.of(9);
    expect(run.landsIn(0)).toBe(Infinity);
    expect(run.at(Infinity, value, velocity)).toBe(false);
    expect([...value, ...velocity]).toEqual([0, 0]);
  },
);

it('holds an undamped spring released at its goal there at Infinity', () => {
  const run = solveSpring({ to: [3], damping: 0, settle: 0 });
  const value = Float64Array.of(9);
  const velocity = Float64Array.of(9);
  expect(run.at(Infinity, value, velocity)).toBe(false);
  expect([...value, ...velocity]).toEqual([3, 0]);
});

it.each([0, 0.1])(
  'lands no swinging axis at Infinity, and holds a resting one beside it (settle %s)',
  (settle) => {
    const law = Float64Array.of(UNDER, settle, 0, 1, 1);
    const x = new Float64Array(2);
    const v = new Float64Array(2);
    const zero = [0, 0];
    expect(closed(law, undefined, 2, 0, 0, [3, 1], 0, zero, 0, [3, 0], 0, Infinity, x, v)).toBe(
      false,
    );
    expect([...x]).toEqual([3, Number.NaN]);
    expect([...v]).toEqual([0, Number.NaN]);
    expect(closed(law, undefined, 1, 0, 0, [3], 0, zero, 0, [3], 0, Infinity, x, v)).toBe(
      settle > 0,
    );
  },
);

it('finds the first landing of many undamped axes swinging alike', () => {
  const axes = 32;
  const run = solveSpring({
    from: new Array(axes).fill(1),
    to: new Array(axes).fill(0),
    stiffness: 0.25,
    damping: 0,
    settle: 0.5,
  });
  expect(run.landsIn(0)).toBeCloseTo((Math.PI / 3 / 0.5) * 1000, 3);
});

it('finds no landing when undamped axes have no simultaneous settling window', () => {
  const x = 1.2 / Math.sqrt(2);
  const run = solveSpring({
    from: [1.2, x],
    to: [0, 0],
    velocity: [0, -x],
    stiffness: 1,
    damping: 0,
    settle: 1,
  });
  expect(run.landsIn(0)).toBe(Infinity);
  const value = new Float64Array(2);
  const velocity = new Float64Array(2);
  expect(run.at(0, value, velocity)).toBe(false);
  expect([...value]).toEqual([1.2, x]);
});

it('lands in the first narrow length-settle window of an undamped spring', () => {
  const run = solveSpring({
    from: [0],
    to: [0],
    velocity: [Math.SQRT2 - 6e-8],
    stiffness: 1,
    damping: 0,
    settle: 1,
    settleBy: 'length',
  });
  const x = new Float64Array(1);
  const v = new Float64Array(1);
  expect(run.at(785, x, v)).toBe(false);
  expect(run.at(250 * Math.PI, x, v)).toBe(true);
  expect([x[0], v[0]]).toEqual([0, 0]);
});
