import { describe, expect, it } from 'vitest';
import { penner as reference } from '../../../../scripts/penner/reference.mjs';
import { curve, curveData, startSlope } from '../../../../src/values/motion/easing/easing.js';
import { type PennerName, penner } from '../../../../src/values/motion/easing/penner.js';

const names = Object.keys(reference) as PennerName[];

describe("Penner's curves by name", () => {
  it('names every curve the reference has, and nothing else', () => {
    expect(Object.keys(penner).sort()).toEqual([...names].sort());
  });

  it.each(names)(
    '%s stays within its tolerance of the function, ends on 0 and 1, and packs for the GPU',
    (name) => {
      const c = curve(name);
      const f = reference[name] as (t: number) => number;
      const tol = 'bezier' in penner[name] ? 0.003 : 0.001;
      let worst = 0;
      for (let i = 0; i <= 2000; i++) {
        const u = i / 2000;
        worst = Math.max(worst, Math.abs(c(u) - f(u)));
      }
      expect(worst).toBeLessThanOrEqual(tol);
      expect(c(0)).toBeCloseTo(0, 6);
      expect(c(1)).toBeCloseTo(1, 6);
      expect(curve(name)).toBe(c);
      expect(curveData(c)).toBeDefined();
    },
  );

  it('hands its data to hosts from the package root', async () => {
    const root = await import('../../../../src/index.js');
    expect(root.penner).toBe(penner);
    expect(root.penner.easeOutBack).toEqual(penner.easeOutBack);
  });

  it('refuses a name that is not one', () => {
    expect(() => curve('easeInNothing' as PennerName)).toThrow(/no easing named/);
  });
});

it('keeps monotone curves inside their endpoints without reversals', () => {
  for (const name of names) {
    if (/Back|Bounce|Elastic/.test(name)) continue;
    const read = curve(name);
    let previous = 0;
    for (let i = 1; i <= 2000; i++) {
      const value = read(i / 2000);
      if (value < previous - 1e-12 || value > 1 + 1e-12) {
        throw new Error(`${name} reverses or overshoots at ${i / 2000}: ${value}`);
      }
      previous = value;
    }
  }
});

it('freezes the table, records, Bézier controls and linear points', () => {
  expect(Object.isFrozen(penner)).toBe(true);
  for (const ease of Object.values(penner)) {
    expect(Object.isFrozen(ease)).toBe(true);
    if ('bezier' in ease) {
      expect(Reflect.set(ease.bezier, '0', 2)).toBe(false);
    } else {
      expect(Object.isFrozen(ease.linear)).toBe(true);
      expect(Reflect.set(ease.linear[0] as readonly [number, number], '0', 2)).toBe(false);
    }
  }
});

it('uses the reference slopes instead of the fit at zero', () => {
  expect(startSlope(curve('easeInExpo'))).toBe(Infinity);
  expect(startSlope(curve('easeOutCirc'))).toBe(Infinity);
  expect(startSlope(curve('easeInElastic'))).toBe(-Infinity);
  expect(startSlope(curve('easeOutQuad'))).toBe(2);
});

it('gives named CSS curves the same analytical starting slope as their cubic Bézier', () => {
  expect(startSlope(curve('ease-in'))).toBe(0);
  expect(startSlope(curve('ease-out'))).toBe(1 / 0.58);
  expect(startSlope(curve('ease'))).toBe(0.4);
});
