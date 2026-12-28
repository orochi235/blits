import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { penner as reference } from '../../../../scripts/penner/reference.mjs';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { curve, curveData, startSlope } from '../../../../src/values/motion/easing/easing.js';
import { type PennerName, penner } from '../../../../src/values/motion/easing/penner.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

it('preserves each intermediate contact of the Penner bounce curves', () => {
  for (const [name, contacts, y] of [
    ['easeOutBounce', [4 / 11, 8 / 11, 10 / 11], 1],
    ['easeInBounce', [1 / 11, 3 / 11, 7 / 11], 0],
    ['easeInOutBounce', [1 / 22, 3 / 22, 7 / 22], 0],
    ['easeInOutBounce', [15 / 22, 19 / 22, 21 / 22], 1],
  ] as const) {
    const read = curve(name);
    for (const u of contacts) expect(read(u)).toBe(y);
    for (let i = 0; i <= 2000; i++) {
      const sample = read(i / 2000);
      expect(sample).toBeGreaterThanOrEqual(0);
      expect(sample).toBeLessThanOrEqual(1);
    }
  }
});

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

it('uses the fitted slope at zero for each Penner name', () => {
  for (const [name, ease] of Object.entries(penner)) {
    const slope = startSlope(curve(ease));
    expect(startSlope(curve(name as PennerName))).toBe(slope);
    expect(startSlope(curve(ease))).toBe(slope);
  }
});

it('gives named CSS curves the same analytical starting slope as their cubic Bézier', () => {
  expect(startSlope(curve('ease-in'))).toBe(0);
  expect(startSlope(curve('ease-out'))).toBe(1 / 0.58);
  expect(startSlope(curve('ease'))).toBe(0.4);
});

it('starts easeInExpo slowly and easeOutCirc vertically, as their functions do', () => {
  expect(startSlope(curve('easeInExpo'))).toBeGreaterThan(0);
  expect(startSlope(curve('easeInExpo'))).toBeLessThan(0.05);
  expect(startSlope(curve('easeOutCirc'))).toBe(Number.POSITIVE_INFINITY);
});

it.each(names)('%s retargets a number without throwing it back from its target', (name) => {
  const s = {};
  type P = { x: number };
  for (const speed of [0, 0.01]) {
    const m = mix<object, P>(kit<P>({ x: sum() }), { history: { ms: 5000, tape } });
    const mover = m.cue({
      patch: patch<object, P>(1e6, (u) => ({ x: (u * 1e6 - 100) * speed }), { writes: ['x'] }),
      start: 0,
    });
    for (const t of [84, 100]) {
      m.sync(t);
      m.probe(s);
    }
    mover.fade({ over: 0 });
    const stops = [{ at: 1, delta: { x: 100 }, ease: name }];
    m.cue({ patch: keys<object, P>(1000, stops), from: 'current', loop: false, freeze: 'after' });
    const c = curve(name);
    const read: number[] = [];
    for (let i = 0; i <= 50; i++) {
      m.sync(100 + i * 20);
      read.push(m.probe(s).x);
      // Matching a slow start takes some back from a curve that leaves fast: about 15 of the 100 for easeOutExpo.
      expect(read[i]).toBeGreaterThan(Math.min(0, 100 * c(i / 50)) - 25);
    }
    expect(read[50]).toBeCloseTo(100, 6);
    m.seek(100 + 17 * 20);
    expect(m.probe(s).x).toBe(read[17]);
  }
});
