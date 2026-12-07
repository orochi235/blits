import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Handle } from '../../../../src/types.js';
import { solveSpring } from '../../../../src/values/motion/laws/solve.js';
import { spring } from '../../../../src/values/motion/motion.js';
import { rng } from '../../../fuzz/rng.js';

interface Pose {
  p: number[];
}
const K = kit<Pose>({ p: vec(2, sum()) });
const a = { id: 'a' };

describe('solveSpring', () => {
  it('moves as a spring cued with the same options does, frame by frame, and lands with it', () => {
    const r = rng(0x5017e);
    for (let n = 0; n < 120; n++) {
      const kind = r.pick(['spring', 'critical', 'coast', 'slow', 'drift'] as const);
      const stiffness =
        kind === 'coast' || kind === 'slow' || kind === 'drift' ? 0 : 20 + r.f() * 400;
      const mass = 0.2 + r.f() * 3;
      const damping =
        kind === 'drift'
          ? 0
          : kind === 'critical'
            ? 2 * Math.sqrt(stiffness * mass)
            : 2 + r.f() * 60;
      const from = [(r.f() - 0.5) * 400, (r.f() - 0.5) * 400];
      const opts = {
        from,
        to: kind === 'spring' || kind === 'critical' ? [r.f() * 50, -r.f() * 50] : from,
        velocity: [(r.f() - 0.5) * 3000, (r.f() - 0.5) * 3000],
        stiffness,
        damping,
        mass,
        settle: 10 ** (-4 + r.f() * 3),
        settleBy: r.pick(['axis', 'length'] as const),
        ...(kind === 'slow' && { settleOn: 'speed' as const }),
      };
      const patch = spring<typeof a, Pose, number[]>('p', opts);
      const m = mix<typeof a, Pose>(K);
      const h: Handle<typeof a> = m.cue({ patch });
      const run = solveSpring(opts);
      const x = new Float64Array(2);
      const v = new Float64Array(2);
      // The mix lands at the first frame it finds still; the run at the first time it is still.
      let landed = false;
      for (let t = 0; t <= 20_000; t += 16) {
        m.sync(t);
        m.probe(a);
        const still = run.at(t, x, v);
        if (landed) expect(still).toBe(true);
        landed = still;
        if (!still && !h.landed) {
          const read = patch.read(a, t) as { value: number[]; velocity: number[] };
          for (let i = 0; i < 2; i++) {
            expect(x[i]).toBeCloseTo(read.value[i] as number, 9);
            expect(v[i]).toBeCloseTo(read.velocity[i] as number, 9);
          }
          expect(run.landsIn(t)).toBeGreaterThanOrEqual(h.landsIn * (1 - 1e-9) - 1e-6);
        }
        if (still && h.landed) break;
      }
      const lands = run.landsIn(0);
      if (lands === Number.POSITIVE_INFINITY) continue;
      expect(run.at(lands, x, v)).toBe(true);
      if (lands > 0) expect(run.at(lands * (1 - 1e-6), x, v)).toBe(false);
    }
  });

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
