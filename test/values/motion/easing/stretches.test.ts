import { describe, expect, it } from 'vitest';
import type { Easing } from '../../../../src/types.js';
import { sourceAt } from '../../../../src/values/motion/easing/remap.js';
import { remapStretches } from '../../../../src/values/motion/easing/stretches.js';

const over = (curve: Easing | undefined, window: [number, number] = [0, 1000], length = 100) =>
  remapStretches({ window, length, ...(curve === undefined ? {} : { curve }) }, 1000);
const plain = (curve: Easing | undefined, window?: [number, number]) =>
  over(curve, window).map(({ at, source }) => [...at, ...source]);

describe('remapStretches', () => {
  it.each([
    ['none', undefined],
    ['ease', 'ease'],
    ['steps', { steps: 4, jump: 'end' }],
    ['a hold', { linear: [0, [0.5, 0.2, 0.8], 1] }],
    ['a jump on', { linear: [0, [0.3, 0.5], [0.7, 0.5], 1] }],
    ['a rising function', (u: number) => u * u],
  ] as [string, Easing | undefined][])('gives one stretch for %s', (_, curve) => {
    expect(plain(curve)).toEqual([[0, 100, 0, 1000]]);
  });

  it('splits a linear easing where it turns, a hold going with the stretch before it', () => {
    expect(plain({ linear: [0, 1, 0] })).toEqual([
      [0, 50, 0, 1000],
      [50, 100, 1000, 0],
    ]);
    expect(plain({ linear: [0, [1, 0.25, 0.5], [0, 1]] })).toEqual([
      [0, 50, 0, 1000],
      [50, 100, 1000, 0],
    ]);
  });

  it('gives a jump back a stretch of no length', () => {
    expect(plain({ linear: [0, [1, 0.5], [0, 0.5], 1] })).toEqual([
      [0, 50, 0, 1000],
      [50, 50, 1000, 0],
      [50, 100, 0, 1000],
    ]);
  });

  it('keeps a jump back at no length when the curve goes on its way or holds after it', () => {
    expect(plain({ linear: [0, [1, 0.5], [0.6, 0.5], 0] })).toEqual([
      [0, 50, 0, 1000],
      [50, 50, 1000, 600],
      [50, 100, 600, 0],
    ]);
    expect(plain({ linear: [0, [1, 0.25, 0.5], [0, 0.5, 0.75], 1] })).toEqual([
      [0, 50, 0, 1000],
      [50, 50, 1000, 0],
      [50, 100, 0, 1000],
    ]);
    expect(plain({ linear: [0, [1, 0.5], [0.8, 0.5], [0.6, 0.5], 0.6] })).toEqual([
      [0, 50, 0, 1000],
      [50, 50, 1000, 600],
      [50, 100, 600, 600],
    ]);
  });

  it('runs a window that plays backward the other way', () => {
    expect(plain({ linear: [0, 1, 0] }, [800, 200])).toEqual([
      [0, 50, 800, 200],
      [50, 100, 200, 800],
    ]);
  });

  it('holds a window of one time in one stretch', () => {
    expect(remapStretches({ window: [60, 60] }, 100)).toEqual([{ at: [0, 0], source: [60, 60] }]);
  });

  it.each([
    ['undershoots', [0.36, -0.6, 0.64, 1], 2],
    ['overshoots', [0.34, 0, 0.64, 1.6], 2],
    ['does both', [0.68, -0.6, 0.32, 1.6], 3],
    ['turns under a straight cubic', [0.2, 2, 0.4, 7 / 3], 2],
  ] as [string, [number, number, number, number], number][])(
    'splits a bezier that %s at its extrema',
    (_, bezier, count) => {
      const list = over({ bezier });
      expect(list).toHaveLength(count);
      check({ bezier }, list);
    },
  );

  it.each([
    ['a sine', (u: number) => Math.sin(u * 9)],
    ['a bounce', (u: number) => Math.abs(Math.cos(u * 7))],
    ['back', 'easeInOutBack'],
    ['elastic', 'easeOutElastic'],
  ] as [string, Easing][])('splits %s where it turns', (_, curve) => {
    check(curve, over(curve));
  });

  /** The stretches of a function, against those of the `linear` easing it draws. */
  it.each([
    [
      'a peak narrower than two readings, on one',
      (u) => Math.max(0, 1 - 8192 * Math.abs(u - 0.5)),
      { linear: [0, [0, 0.5 - 1 / 8192], [1, 0.5], [0, 0.5 + 1 / 8192], 0] },
    ],
    [
      'a hold ending on a reading',
      (u) => Math.min(1, 4 * u, 4 * (1 - u)),
      { linear: [0, [1, 0.25, 0.75], 0] },
    ],
    [
      'a hold ending off one',
      (u) => Math.min(1, 4 * u, (1 - u) / 0.3),
      { linear: [0, [1, 0.25, 0.7], 0] },
    ],
    [
      'a jump back on a reading, between two holds',
      (u) => (u < 0.5 ? Math.min(1, 4 * u) : Math.max(0, 4 * u - 3)),
      { linear: [0, [1, 0.25, 0.5], [0, 0.5, 0.75], 1] },
    ],
    [
      'a jump back off one, going on down',
      (u) => (u < 0.3 ? u / 0.3 : (0.6 * (1 - u)) / 0.7),
      { linear: [0, [1, 0.3], [0.6, 0.3], 0] },
    ],
    [
      'a jump back off one, climbing again at once',
      (u) => (u < 0.3 ? u / 0.3 : (u - 0.3) / 0.7),
      { linear: [0, [1, 0.3], [0, 0.3], 1] },
    ],
    [
      'a jump up while falling, taken just past a reading',
      (u) => (u <= 0.5 ? 1 - u : 1.5 - u),
      { linear: [1, [0.5, 0.5], [1, 0.5], 0.5] },
    ],
    [
      'a jump up on its way',
      (u) => (u < 0.3 ? u : (0.8 * (1 - u)) / 0.7),
      { linear: [0, [0.3, 0.3], [0.8, 0.3], 0] },
    ],
  ] as [string, (u: number) => number, Easing][])('finds %s in a function', (_, f, packed) => {
    for (const window of [undefined, [800, 200]] as ([number, number] | undefined)[]) {
      const found = plain(f, window);
      const want = plain(packed, window);
      expect(found).toHaveLength(want.length);
      for (const [i, row] of want.entries())
        for (const [j, v] of row.entries()) expect(found[i]?.[j], `${i} ${j}`).toBeCloseTo(v, 6);
      for (const [i, [from, to]] of want.entries())
        if (from === to) expect(found[i]?.[0]).toBe(found[i]?.[1]);
    }
  });

  it('does not take a steep turn for a jump', () => {
    const cusp = (u: number) => 1 - Math.cbrt(Math.abs(u - 0.3));
    expect(over(cusp)).toHaveLength(2);
    expect(over((u) => 1 - Math.sqrt(Math.abs(u - 0.5)))).toHaveLength(2);
  });

  /** Each stretch joins the next, runs one way, and reads what `sourceAt` does at its ends. */
  function check(curve: Easing, list: ReturnType<typeof over>): void {
    const read = (at: number) => sourceAt({ window: [0, 1000], length: 100, curve }, at, 1000);
    expect(list[0]?.at[0]).toBe(0);
    expect(list.at(-1)?.at[1]).toBe(100);
    let way = 0;
    for (const [i, { at, source }] of list.entries()) {
      const next = list[i + 1];
      if (next !== undefined) {
        expect(next.at[0]).toBe(at[1]);
        expect(next.source[0]).toBe(source[1]);
      }
      const now = Math.sign(source[1] - source[0]);
      expect(now).not.toBe(way);
      way = now;
      let last = read(at[0]);
      expect(last).toBeCloseTo(source[0], 4);
      for (let k = 1; k < 200; k++) {
        const y = read(at[0] + ((at[1] - at[0]) * k) / 200);
        expect((y - last) * way).toBeGreaterThan(-1e-4);
        last = y;
      }
    }
  }
});

it('reports a reversal at a time that has reached its jump', () => {
  for (const length of [0.01, 17, 96, 999, 86_400_000]) {
    for (const u of [0.31, 0.5, 0.7, 0.91]) {
      const curves: Easing[] = [
        { linear: [0, [1, u], [0, u], 1] },
        (v) => (v < u ? v / u : (v - u) / (1 - u)),
      ];
      for (const curve of curves) {
        const remap = { window: [0, 1000] as const, length, curve };
        const jump = remapStretches(remap, 1000).find(
          ({ at, source }) => at[0] === at[1] && source[0] > source[1],
        );
        if (jump === undefined) throw new Error(`missing jump for phase ${u} and length ${length}`);
        expect(sourceAt(remap, jump.at[0], 1000)).toBeCloseTo(jump.source[1], 8);
      }
    }
  }
});

it('dates a reversal on the far side when its phase rounds down in clock time', () => {
  for (const length of [7, 96, 137, 1000]) {
    for (const phase of [0.17, 0.53, 0.7, 0.89]) {
      const packed: Easing = { linear: [0, [1, phase], [0, phase], 1] };
      const fn: Easing = (u) => (u < phase ? u / phase : (u - phase) / (1 - phase));
      for (const curve of [packed, fn]) {
        const remap = { length, curve };
        const [before, jump, after] = remapStretches(remap, 1000);
        const at = jump?.at[0] as number;
        expect(jump?.at).toEqual([at, at]);
        expect(before?.at[1]).toBe(at);
        expect(after?.at[0]).toBe(at);
        expect(sourceAt(remap, at, 1000)).toBeCloseTo(0);
        expect(sourceAt(remap, at, 1000)).toBeCloseTo(jump?.source[1] as number);
      }
    }
  }
});
