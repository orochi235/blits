import { describe, expect, it } from 'vitest';
import { kit } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { affine } from '../src/values/geometry/affine.js';
import { glide, spring } from '../src/values/motion/motion.js';
import { type Part, type Pose, runCoast as run } from './landing.js';

/** Where a coast released at `x0` moving at `v0` stands `t` s on, with friction's time constant `tau`. */
const coastAt = (x0: number[], v0: number[], tau: number, t: number) =>
  x0.map((x, i) => x + (v0[i] as number) * tau * (1 - Math.exp(-t / tau)));

describe("settleOn: 'speed'", () => {
  it('lands a coast the first frame its speed as one length is within settle, where the coast stood then', () => {
    const x0 = [3, -2];
    const v0 = [40, -30];
    const tau = 19.5;
    const settle = 0.5;
    const { frames, landedAt } = run(x0, v0, tau, settle, 'length', 16, 'spring');
    // Speed 50 falls to 0.5 at τ·ln(100).
    const stops = tau * Math.log(100);
    expect(landedAt).toBe(Math.ceil((stops * 1000) / 16) * 16);
    const stop = coastAt(x0, v0, tau, stops);
    for (const { t, read } of frames) {
      if (t < landedAt) {
        const want = coastAt(x0, v0, tau, t / 1000);
        for (let i = 0; i < 2; i++) expect(read.value[i]).toBeCloseTo(want[i] as number, 9);
        expect(Math.hypot(...read.velocity)).toBeGreaterThan(settle);
      } else {
        for (let i = 0; i < 2; i++) expect(read.value[i]).toBeCloseTo(stop[i] as number, 9);
        expect(read.velocity).toEqual([0, 0]);
      }
    }
  });

  it('stops each axis on its own under the default settleBy', () => {
    const { frames, landedAt } = run([0, 0], [10, 1], 2, 0.5, 'axis', 10, 'glide');
    // The slow axis stops at 2·ln(2), the fast one at 2·ln(20).
    const slowStops = 2 * Math.log(2);
    expect(landedAt).toBe(Math.ceil((2 * Math.log(20) * 1000) / 10) * 10);
    const mid = frames.find((f) => f.t >= 2000);
    expect(mid?.read.velocity[1]).toBe(0);
    expect(mid?.read.value[1]).toBeCloseTo(1 * 2 * (1 - 0.5 / 1), 9);
    expect(mid?.read.velocity[0]).toBeGreaterThan(0.5);
    expect(slowStops).toBeLessThan(2);
  });

  it('says so in its spec, and refuses what is no coast', () => {
    expect(
      spring<Part, Pose>('x', { to: 0, stiffness: 0, settleOn: 'speed' }).motion,
    ).toMatchObject({
      settleOn: 'speed',
    });
    expect(glide<Part, Pose>('x', { from: 0, settleOn: 'speed' }).motion).toMatchObject({
      kind: 'glide',
      settleOn: 'speed',
    });
    expect(glide<Part, Pose>('x', { from: 0 }).motion).not.toHaveProperty('settleOn');
    expect(
      spring<Part, Pose>('x', { to: 0, stiffness: 0, settleOn: 'reach' }).motion,
    ).not.toHaveProperty('settleOn');
    expect(() => spring<Part, Pose>('x', { to: 0, settleOn: 'speed' })).toThrow(RangeError);
    expect(() => glide<Part, Pose>('x', { from: 0, bounds: [-1, 1], settleOn: 'speed' })).toThrow(
      RangeError,
    );
    expect(() =>
      spring<Part, Pose>('x', { to: 0, stiffness: 0, settleOn: 'slow' as unknown as 'speed' }),
    ).toThrow(RangeError);
  });

  it('refuses a channel whose values lie in a space', () => {
    interface T {
      m: number[];
    }
    const m = mix<Part, T>(kit<T>({ m: affine() }));
    const id = [1, 0, 0, 1, 0, 0];
    expect(() => {
      m.cue({
        patch: glide<Part, T, number[]>('m', {
          from: id,
          velocity: [0, 0, 0, 0, 5, 5],
          settleOn: 'speed',
        }),
      });
      m.sync(0);
      m.probe({ id: 'a' });
    }).toThrow(/settleOn/);
  });
});

it('keeps an exact moving coast unlanded after rounded speed reaches zero', () => {
  const { frames, landedAt } = run([0, 0], [10, 2], 0.01, 0, 'axis', 8000, 'glide');
  expect(landedAt).toBeNaN();
  expect(frames[1]?.read.velocity).toEqual([0, 0]);
});

it('preserves finite motion when release speed times the time constant overflows', () => {
  const { frames, landedAt } = run([0, 0], [1e308, 0], 2, 9e307, 'axis', 50, 'glide');
  expect(landedAt).toBe(250);
  expect((frames[1]?.read.value[0] as number) / 1e307).toBeCloseTo(0.4938017594, 9);
  expect((frames.at(-1)?.read.value[0] as number) / 1e307).toBeCloseTo(2, 9);
});

it('settles by combined speed even when the initial length overflows', () => {
  const { frames, landedAt } = run([0, 0], [1.4e308, 1.4e308], 0.1, 1e308, 'length', 1, 'glide');
  expect(landedAt).toBe(69);
  expect((frames.at(-1)?.read.value[0] as number) / 1e307).toBeCloseTo(1.4 - Math.SQRT1_2, 12);
});
