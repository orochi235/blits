import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../../src/engine/fold/channels.js';
import { closed, UNDER } from '../../../../src/values/motion/laws/closed.js';
import { stillLengthPhase } from '../../../../src/values/motion/laws/landing-bound.js';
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

describe('an undamped spring still at one phase alone', () => {
  const ends = (ms: number, opts: Parameters<typeof solveSpring>[0]) => {
    const run = solveSpring({ damping: 0, ...opts });
    const n = opts.to.length;
    const x = new Float64Array(n);
    const v = new Float64Array(n);
    expect(run.landsIn(0)).toBeCloseTo(ms, 6);
    expect(run.at(ms - 0.001, x, v)).toBe(false);
    expect(run.at(ms + 0.001, x, v)).toBe(true);
    expect([...x]).toEqual([...opts.to]);
  };

  it('lands there though its two limits round past each other', () => {
    ends(6283.185307179586, {
      from: [-8],
      to: [0],
      velocity: [-0.5],
      stiffness: 0.0625,
      settle: 2,
    });
    ends((Math.asin(0.8) / 3) * 1000, {
      from: [-1],
      to: [0],
      velocity: [-9],
      stiffness: 9,
      settle: 3,
      settleBy: 'length',
    });
  });

  it('finds the one phase of a length settle it is released at', () => {
    // Its distance and speed are both exactly the settle, which the scaled squares round apart.
    expect(stillLengthPhase(3, 15, 1, [-15], [-15])).toBeCloseTo(0, 12);
  });

  it('lands where the windows of several axes meet at one phase', () => {
    // Each is still at 45 degrees of its swing alone, whichever of its two windows that is.
    for (const at of [0.1, 0.7, 1.3, 2, 3]) {
      const from: number[] = [];
      const velocity: number[] = [];
      for (const k of [1, 3, 5, 7]) {
        const phase = at + (k * Math.PI) / 4;
        from.push(Math.SQRT2 * Math.cos(phase));
        velocity.push(Math.SQRT2 * Math.sin(phase));
      }
      const run = solveSpring({
        from,
        to: [0, 0, 0, 0],
        velocity,
        stiffness: 1,
        damping: 0,
        settle: 1,
      });
      expect(run.landsIn(0)).toBeCloseTo((at % (Math.PI / 2)) * 1000, 6);
    }
  });

  it('never lands where the limits miss by more than rounding', () => {
    const over = Math.SQRT2 * (1 + 1e-9);
    for (const settleBy of ['axis', 'length'] as const)
      for (const phase of [0, 0.3, 1, 2]) {
        const run = solveSpring({
          from: [over * Math.cos(phase)],
          to: [0],
          velocity: [over * Math.sin(phase)],
          stiffness: 1,
          damping: 0,
          settle: 1,
          settleBy,
        });
        expect(run.landsIn(0)).toBe(Infinity);
      }
  });
});

describe('the first still time of a damped spring', () => {
  it('lands in a settling window shorter than a ms', () => {
    const run = solveSpring({
      from: [0],
      to: [0],
      velocity: [70],
      stiffness: 4900,
      damping: 0.14,
      settle: 1,
    });
    expect(run.landsIn(0)).toBeGreaterThan(22);
    expect(run.landsIn(0)).toBeLessThan(22.45);
  });

  it('lands no later than the first moment a dense scan finds still', () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    let late = 0;
    let short = 0;
    for (let i = 0; i < 180; i++) {
      const n = 1 + (i % 3);
      const settleBy = i % 2 === 0 ? 'axis' : 'length';
      const settle = 0.2 + random();
      const w = [4, 20, 70][Math.floor(i / 6) % 3] as number;
      const zeta = [0.01, 0.03, 0.4, 1, 2.5][i % 5] as number;
      const from = Array.from({ length: n }, () => (random() - 0.5) * 3);
      const velocity = Array.from({ length: n }, () => (random() - 0.5) * 3 * w);
      const stiffness = w * w;
      const damping = 2 * zeta * w;
      const to = from.map(() => 0);
      const run = solveSpring({ from, to, velocity, stiffness, damping, settle, settleBy });
      // With no settle to land on, the same spring reads out its whole swing.
      const free = solveSpring({ from, to, velocity, stiffness, damping, settle: 0 });
      const x = new Float64Array(n);
      const v = new Float64Array(n);
      const size = (a: Float64Array) =>
        settleBy === 'length' ? Math.hypot(...a) : Math.max(...a.map(Math.abs));
      const lands = run.landsIn(0);
      const step = 0.1 / w;
      let scan = 0;
      for (; scan < 60_000; scan += step * 100) {
        free.at(scan, x, v);
        if (size(x) <= settle && size(v) <= settle) break;
      }
      if (scan < 60_000 && lands > scan + 1e-6) late++;
      if (scan - lands > step * 100) short++;
      free.at(lands, x, v);
      expect(size(x)).toBeLessThanOrEqual(settle * (1 + 1e-9));
      expect(size(v)).toBeLessThanOrEqual(settle * (1 + 1e-9));
      expect(run.at(lands, x, v)).toBe(true);
      if (lands > 0) expect(run.at(lands * (1 - 1e-6), x, v)).toBe(false);
    }
    expect(late).toBe(0);
    // Windows the scan stepped over and the search did not.
    expect(short).toBeGreaterThan(0);
  });
});

it.each(['axis', 'length'] as const)('lands coasts at their exact %s cutoff', (settleBy) => {
  for (const settleOn of ['speed', 'reach'] as const) {
    const speed = settleOn === 'speed';
    const initial = speed ? 1 : Math.E;
    const run = solveSpring({
      to: [0],
      velocity: [initial],
      stiffness: 0,
      damping: 1,
      settleBy,
      settleOn,
      settle: speed ? Math.exp(-1) : 1,
    });
    const x = new Float64Array(1);
    const v = new Float64Array(1);
    expect(run.at(1000, x, v), settleOn).toBe(true);
    expect(x[0]).toBe(speed ? 1 - Math.exp(-1) : initial);
    expect(v[0]).toBe(0);
    expect(run.landsIn(1000)).toBe(0);
  }
});

it('finds a settling window after many weakly damped swings', () => {
  const run = solveSpring({
    from: [1, 0],
    to: [0, 0],
    velocity: [0, 50],
    stiffness: 10000,
    damping: 0.000001,
    settle: 0.1,
    settleBy: 'length',
  });
  // At the first window the speed at its minimum is about 50 times the decay.
  const first = 2e9 * Math.log(500);
  expect(run.landsIn(0)).toBeGreaterThan(first - 100);
  expect(run.landsIn(0)).toBeLessThan(first + 100);
});

it('finds the first settling window when a turn rounds below its cycle boundary', () => {
  const run = solveSpring({
    from: [1],
    to: [0],
    stiffness: 1,
    damping: 0.001,
    settle: 0.49972,
  });
  expect(run.at(695077.57, new Float64Array(1), new Float64Array(1))).toBe(true);
  expect(run.landsIn(0)).toBeGreaterThan(695077);
});
