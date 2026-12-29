import { describe, expect, it } from 'vitest';
import type { Easing } from '../../../src/index.js';
import {
  curve,
  curveData,
  lastStepOf,
  slopeAt,
  startSlope,
  valueBelow,
} from '../../../src/values/motion/easing/easing.js';

describe('curveData', () => {
  it('packs a named bezier as its four numbers', () => {
    expect(curveData(curve('ease-out'))).toEqual([1, 0, 0, 0.58, 1]);
    expect(curveData(curve('ease'))).toEqual([1, 0.25, 0.1, 0.25, 1]);
  });
  it('packs a custom bezier', () => {
    expect(curveData(curve({ bezier: [0.1, 0.2, 0.3, 0.4] }))).toEqual([1, 0.1, 0.2, 0.3, 0.4]);
  });
  it('packs steps with count, the step taken at 0, and the jumps past the count', () => {
    expect(curveData(curve({ steps: 4, jump: 'start' }))).toEqual([2, 4, 1, 0, 0]);
    expect(curveData(curve({ steps: 3 }))).toEqual([2, 3, 0, 0, 0]);
    expect(curveData(curve({ steps: 3, jump: 'both' }))).toEqual([2, 3, 1, 1, 0]);
    expect(curveData(curve({ steps: 3, jump: 'none' }))).toEqual([2, 3, 0, -1, 0]);
  });
  it('packs linear as a head pointing just past itself, then its points', () => {
    expect(curveData(curve({ linear: [0, [0.25, 0.75], 1] }))).toEqual([
      3, 5, 3, 0, 0, 0, 0, 0.75, 0.25, 1, 1,
    ]);
  });
  it('packs none and linear as zeros', () => {
    expect(curveData(curve('linear'))).toEqual([0, 0, 0, 0, 0]);
    expect(curveData(undefined)).toEqual([0, 0, 0, 0, 0]);
  });
  it('has no data for a plain function', () => {
    expect(curveData((u) => u * u)).toBeUndefined();
  });
});

describe('steps', () => {
  const at = (e: Easing, us: number[]) => us.map(curve(e));
  it('jump-none takes no jump at either end', () => {
    expect(at({ steps: 2, jump: 'none' }, [0, 0.49, 0.5, 0.99, 1])).toEqual([0, 0, 1, 1, 1]);
  });
  it('jump-both jumps at both ends', () => {
    expect(at({ steps: 2, jump: 'both' }, [0, 0.49, 0.5, 1])).toEqual([1 / 3, 1 / 3, 2 / 3, 1]);
  });
  it('takes each step at its own edge, and not just before it', () => {
    const f64 = new Float64Array(1);
    const bits = new BigUint64Array(f64.buffer);
    for (let n = 1; n <= 200; n++) {
      const ease = curve({ steps: n });
      for (let k = 1; k <= n; k++) {
        f64[0] = k / n;
        bits[0] = (bits[0] as bigint) - 1n;
        const got = [ease(k / n), ease(f64[0] as number)];
        expect(got, `${k} of ${n}`).toEqual([k / n, (k - 1) / n]);
      }
    }
  });
  it('refuses jump-none with fewer than two steps', () => {
    expect(() => curve({ steps: 1, jump: 'none' })).toThrow(RangeError);
  });
});

describe('linear', () => {
  const at = (e: Easing, u: number) => curve(e)(u);
  it('spreads points with no input evenly', () => {
    expect(at({ linear: [0, 0.25, 1] }, 0.25)).toBeCloseTo(0.125);
    expect(at({ linear: [0, 0.25, 1] }, 0.75)).toBeCloseTo(0.625);
    const run = curve({ linear: [0, 0.1, 0.2, [0.3, 0.9], 1] });
    expect([0.3, 0.6, 0.9].map(run)).toEqual([0.1, 0.2, 0.3].map((y) => expect.closeTo(y)));
  });
  it('places a point at its input, and holds one over two', () => {
    expect(at({ linear: [0, [0.25, 0.75], 1] }, 0.5)).toBeCloseTo(0.25 * (0.5 / 0.75));
    expect(at({ linear: [0, [0.25, 0.25, 0.75], 1] }, 0.5)).toBe(0.25);
  });
  it('moves an input behind an earlier one up to it, and jumps there', () => {
    const c = curve({ linear: [0, [0.5, 0.6], [0.25, 0.4], 1] });
    expect(c(0.6)).toBe(0.25);
    expect(c(0.5)).toBeCloseTo(0.5 * (0.5 / 0.6));
    expect(c(0.8)).toBeCloseTo(0.625);
  });
  it('carries the first and last lines on past the ends', () => {
    expect(at({ linear: [0, 1] }, -0.5)).toBe(-0.5);
    expect(at({ linear: [0, 1] }, 1.5)).toBe(1.5);
    expect(
      at(
        {
          linear: [
            [0, 0.2],
            [1, 0.8],
          ],
        },
        0.1,
      ),
    ).toBeCloseTo(-1 / 6);
  });
  it('gives the same function for the same easing object', () => {
    const e: Easing = { linear: [0, 1] };
    expect(curve(e)).toBe(curve(e));
  });
});

describe('curve', () => {
  it('takes a bezier whose y runs outside 0..1', () => {
    expect(() => curve({ bezier: [0.3, -0.5, 0.7, 1.6] })).not.toThrow();
  });
});

it.each(['constructor', '__proto__', 'toString'])('refuses an inherited easing name %s', (name) => {
  expect(() => curve(name as Easing)).toThrow(`no easing named ${name}`);
});

it('uses an exact linear easing’s start jump or first segment slope for retargeting', () => {
  expect(startSlope(curve({ linear: [0.0005, 1] }))).toBe(Infinity);
  expect(startSlope(curve({ linear: [-0.0005, 1] }))).toBe(-Infinity);
  expect(startSlope(curve({ linear: [0, [0.5, 0.00025], 1] }))).toBe(2000);
});

it('tells a function’s steep start from a jump or a vertical one', () => {
  const steep = (u: number) => (u <= 0.00025 ? 2000 * u : 0.5 + (0.5 * (u - 0.00025)) / 0.99975);
  expect(startSlope(steep)).toBeCloseTo(startSlope(curve({ linear: [0, [0.5, 0.00025], 1] })), 6);
  expect(startSlope((u) => -5000 * u)).toBeCloseTo(-5000, 6);
  expect(startSlope((u) => 1 - (1 - u) ** 3)).toBeCloseTo(3, 6);
  expect(startSlope((u) => u * u)).toBeCloseTo(0, 6);
  // Rounds to a hair off 0 at 0.
  expect(startSlope((u) => 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2)).toBeCloseTo(
    4.70158,
    5,
  );
  expect(startSlope((u) => 1 - Math.cos((u * Math.PI) / 2))).toBeCloseTo(0, 6);
  expect(startSlope((u) => (u > 0 ? 0.0005 : 0))).toBe(Infinity);
  expect(startSlope((u) => (u > 0 ? -0.5 : 0))).toBe(-Infinity);
  expect(startSlope(Math.sqrt)).toBe(Infinity);
  expect(startSlope((u) => -Math.sqrt(u))).toBe(-Infinity);
  for (const k of [0.01, 1e-4, -0.01])
    expect(
      startSlope((u) => k * Math.sqrt(u) + (1 - k) * u),
      `${k}`,
    ).toBe(k * Infinity);
  for (const k of [0, 0.001, 1, 999, 1001, 50_000])
    expect(
      startSlope((u) => k * u),
      `${k}`,
    ).toBeCloseTo(k, 6);
  // Only rounding at 0.
  expect(startSlope((u) => u * u + 2e-16)).toBeCloseTo(0, 6);
});

it('leaves 0 at rest under a function that starts at no speed, however slowly it settles to it', () => {
  for (const k of [1, -1])
    for (const p of [1.01, 1.1, 1.2, 1.26, 1.3, 1.5, 1.8]) {
      const f = (u: number) => k * u ** p;
      expect(startSlope(f), `${k} ${p}`).toBeCloseTo(0, 12);
      // The same answer, but for the 0 only a flat curve gives.
      expect(slopeAt(f, 0) * k, `${k} ${p}`).toBeGreaterThan(0);
      expect(slopeAt(f, 0), `${k} ${p}`).toBeCloseTo(0, 12);
    }
  // Settling to a slope of 1, not to rest.
  expect(startSlope((u) => (u + u ** 1.1) / 2)).toBeCloseTo(1, 0);
  expect(slopeAt((u) => Math.max(0, 2 * u - 1), 0)).toBe(0);
});

it('solves a Bézier near its vertical endpoint rather than accepting small input error', () => {
  const u = 1e-8;
  const t = Math.cbrt(u);
  expect(curve({ bezier: [0, 1, 0, 1] })(u)).toBeCloseTo(1 - (1 - t) ** 3, 7);
});

it('keeps the first output until a doubled first stop jumps', () => {
  const ease = curve({ linear: [[0, 0.25], [0.5, 0.25], 1] });
  expect(ease(0.1)).toBe(0);
  expect(ease(0.25)).toBe(0.5);
  expect(ease(0.625)).toBe(0.75);
});

it('gives a curve’s slope on the side asked, at and beside a corner, a jump and either end', () => {
  const jump = curve({
    linear: [
      [0, 0, 0.5],
      [1, 0.5, 1],
    ],
  });
  for (const u of [0, 0.499999, 0.5, 0.500001, 1])
    for (const back of [false, true]) expect(slopeAt(jump, u, back), `${u} ${back}`).toBe(0);
  const corner = curve({ linear: [0, [0.25, 0.5], 1] });
  expect([0, 0.499999, 0.5, 1].map((u) => slopeAt(corner, u))).toEqual([0.5, 0.5, 1.5, 1.5]);
  expect([0, 0.5, 0.500001, 1].map((u) => slopeAt(corner, u, true))).toEqual([0.5, 0.5, 1.5, 1.5]);
  expect(slopeAt(curve({ steps: 3 }), 1 / 3)).toBe(0);
  expect(slopeAt(null, 0.5)).toBe(1);
  const ease = curve({ bezier: [0.5, 0.25, 0.5, 1] });
  expect(slopeAt(ease, 0)).toBe(startSlope(ease));
  expect(slopeAt(ease, 1)).toBe(0);
  expect(slopeAt((u) => u * u, 0.5)).toBeCloseTo(1, 9);
});

it('gives a Bézier’s slope on the side asked where it is vertical', () => {
  const cusp = curve({ bezier: [1, 1.5, 0, 0.5] });
  expect(slopeAt(cusp, 0.5)).toBeLessThan(-1);
  expect(slopeAt(cusp, 0.5, true)).toBeGreaterThan(1);
  expect(slopeAt(cusp, 0.6)).toBeCloseTo(slopeAt(cusp, 0.6, true), 9);
  const upright = curve({ bezier: [1, 0, 0, 1] });
  for (const back of [false, true]) {
    expect(slopeAt(upright, 0.5, back)).toBeGreaterThan(10);
    expect(slopeAt(upright, 0.5, back)).toBeLessThan(Infinity);
    expect(slopeAt(curve({ bezier: [0, 1, 0, 1] }), 0, back)).toBeGreaterThan(10);
    expect(slopeAt(curve({ bezier: [1, 0, 1, 0] }), 1, back)).toBeLessThan(Infinity);
  }
  for (const c of [curve('ease'), curve('ease-in-out'), curve({ bezier: [0.3, -0.6, 0.6, 1.6] })])
    for (const u of [0.01, 0.2, 0.5, 0.8, 0.99])
      expect(slopeAt(c, u), `${u}`).toBeCloseTo((c(u + 1e-5) - c(u - 1e-5)) / 2e-5, 2);
});

describe('a function easing’s slope', () => {
  const agree = (f: (u: number) => number, packed: Easing, at: number[]) => {
    const own = curve(packed);
    for (const u of at)
      for (const back of [false, true])
        expect(slopeAt(f, u, back), `${u} ${back}`).toBeCloseTo(slopeAt(own, u, back), 4);
  };
  const beside = [0, 0.3, 0.49995, 0.499999, 0.5, 0.500001, 0.50005, 0.7, 1];

  it('is the one on the side asked, beside a corner', () => {
    agree((u) => Math.max(0, 2 * u - 1), { linear: [0, [0, 0.5], 1] }, beside);
  });
  it('counts nothing for a jump', () => {
    agree((u) => (u === 1 ? 1 : u >= 0.5 ? 0.5 : 0), { steps: 2 }, beside);
    agree(
      (u) => (u < 0.5 ? 0.5 * u : 0.5 + u / 2),
      { linear: [0, [0.25, 0.5], [0.75, 0.5], 1] },
      beside,
    );
    agree((u) => (u > 0 ? 0.5 + u / 2 : 0), { linear: [[0, 0], [0.5, 0], 1] }, [0, 0.2]);
  });
  it('is that of a smooth curve anywhere, and 0 only where it is flat', () => {
    for (const u of [0, 0.2, 0.5, 0.999999, 1]) {
      expect(slopeAt((v) => v ** 3, u, false)).toBeCloseTo(3 * u * u, 5);
      expect(slopeAt((v) => v ** 3, u, true)).toBeCloseTo(3 * u * u, 5);
    }
    expect(slopeAt((v) => v * v, 0)).not.toBe(0);
  });
  it('is exactly 0 on a hold and never of a sign the curve does not have, however near the release', () => {
    for (const p of [1.1, 2, 3])
      for (const base of [0, 0.25]) {
        const f = (u: number) => base + 0.5 * Math.max(0, 2 * u - 1) ** p;
        const mirrored = (u: number) => 1 - f(1 - u);
        for (const d of [0.3, 9e-5, 7e-5, 5e-5, 3e-5, 1e-5, 1e-6]) {
          const name = `${p} ${base} ${d}`;
          expect(slopeAt(f, 0.5 - d), name).toBe(0);
          expect(slopeAt(f, 0.5 - d, true), name).toBe(0);
          if (d > 2e-6 || base === 0) {
            expect(slopeAt(f, 0.5 + d), name).toBeGreaterThan(0);
            expect(slopeAt(f, 0.5 + d, true), name).toBeGreaterThan(0);
          }
          expect(slopeAt(mirrored, 0.5 + d, true), name).toBe(0);
          // This near the release, a cube's change is lost beside the value.
          if (d > 2e-6) expect(slopeAt(mirrored, 0.5 - d), name).toBeGreaterThan(0);
        }
        // Resting at a point going on, and flat going back.
        if (p < 3 || base === 0) expect(slopeAt(f, 0.5), `${p} ${base}`).toBeGreaterThan(0);
        expect(slopeAt(f, 0.5), `${p} ${base}`).toBeLessThan(1e-3);
        expect(slopeAt(f, 0.5, true), `${p} ${base}`).toBe(0);
      }
    // At the top of a hump the curve goes down on both sides.
    const hump = (u: number) => Math.sin(u * Math.PI);
    expect(slopeAt(hump, 0.5)).toBeCloseTo(0, 3);
    expect(slopeAt(hump, 0.5 - 1e-5)).toBeCloseTo(Math.PI ** 2 * 1e-5, 6);
  });
});

it.each([
  [[0, [1, 0.5, 1.05], [0.8, 1.2]], 0.5],
  [[0, [1, 1.2], [1, 1.4]], 1],
  [[0, [0, 0.5], [1, 0.5], [1, 0.75]], 0.5],
  [[0, [1, 0.5]], 1],
  [[0, [1, 0.5], [1, 0.75], [0.8, 1]], 1],
  [[0, [1, 0.5], [1, 1], [0.8, 1]], 0.5],
] as const)('finds the terminal plateau of %j within one pass', (linear, first) => {
  expect(lastStepOf(curve({ linear }))).toBe(first);
});

it('takes the backward limit of a function jump but keeps the value on continuous curves', () => {
  const jump = (u: number) => (u < 0.5 ? u / 2 : (1 + u) / 2);
  expect(valueBelow(jump, 0.5)).toBeCloseTo(0.25, 14);
  expect(valueBelow((u) => (u < 1 ? u / 2 : 1), 1)).toBeCloseTo(0.5, 14);
  expect(valueBelow((u) => u ** 2, 0.5)).toBe(0.25);
});

it('distinguishes a rounded cosine release from holds near slow and fast corners', () => {
  expect(slopeAt((u) => 1 - Math.cos((u * Math.PI) / 2), 0)).toBeGreaterThan(0);
  expect(slopeAt((u) => Math.cos(((1 - u) * Math.PI) / 2), 1, true)).toBeGreaterThan(0);
  for (const speed of [0.02, 2]) {
    const release = (u: number) => speed * Math.max(0, u - 0.5);
    const reverse = (u: number) => -release(1 - u);
    for (const distance of [1e-5, 1e-7, 1e-8]) {
      expect(slopeAt(release, 0.5 - distance)).toBe(0);
      expect(slopeAt(reverse, 0.5 + distance, true)).toBe(0);
    }
    expect(slopeAt(release, 0)).toBe(0);
    expect(slopeAt(release, 0.5)).toBeCloseTo(speed);
  }
});

it('uses the departing source below a function remap jump', () => {
  const jump = (u: number) => (u < 0.5 ? u / 2 : (1 + u) / 2);
  const packed = curve({ linear: [0, [0.25, 0.5], [0.75, 0.5], 1] });
  expect(valueBelow(jump, 0.5)).toBeCloseTo(valueBelow(packed, 0.5), 12);
  expect(valueBelow((u) => (u < 1 ? u / 2 : 1), 1)).toBeCloseTo(0.5, 12);
  const continuous = (u: number) => u * u;
  expect(valueBelow(continuous, 0.7)).toBe(continuous(0.7));
});

it('distinguishes a rounded resting start from a nearby slow release', () => {
  const cosine = (u: number) => 1 - Math.cos((u * Math.PI) / 2);
  expect(slopeAt(cosine, 0)).toBeGreaterThan(0);
  expect(slopeAt((u) => 1 - cosine(1 - u), 1, true)).toBeGreaterThan(0);
  for (const speed of [0.02, 2]) {
    const hold = (u: number) => speed * Math.max(0, u - 0.5);
    const reverse = (u: number) => -hold(1 - u);
    expect(slopeAt(hold, 0)).toBe(0);
    for (const gap of [1e-5, 1e-6, 1e-8]) {
      expect(slopeAt(hold, 0.5 - gap)).toBe(0);
      expect(slopeAt(reverse, 0.5 + gap, true)).toBe(0);
    }
  }
});
