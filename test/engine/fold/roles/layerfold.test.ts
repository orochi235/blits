import { describe, expect, it } from 'vitest';
import { sum, vec } from '../../../../src/engine/fold/channels.js';
import { LAYER, layered } from '../../../../src/engine/fold/roles/layerfold.js';
import { role } from '../../../../src/engine/fold/roles/rolefold.js';
import type { Channel } from '../../../../src/types.js';
import { angle } from '../../../../src/values/geometry/rotation.js';

/** One axis's members, bottom first, folded by `layered(sum())`. */
function one(members: [value: number, weight: number, mode: number][]): {
  out: number;
  taken: number;
} {
  const f = layered(sum());
  const out = new Float64Array(1);
  const taken = new Float64Array(1);
  f(
    members.map((m) => m[0]),
    members.map((m) => m[1]),
    members.map((m) => m[2]),
    members.length,
    out,
    0,
    taken,
  );
  return { out: out[0] as number, taken: taken[0] as number };
}

describe('layered', () => {
  it('folds mixing members as a role does where none composites', () => {
    const r = new Float64Array(1);
    role(sum())([10, 30], [0.75, 0.75], 2, r, 0);
    expect(
      one([
        [10, 0.75, LAYER.mix],
        [30, 0.75, LAYER.mix],
      ]).out,
    ).toBeCloseTo(r[0] as number, 12);
  });

  it('lays a replacing member over all that is under it, by its weight', () => {
    expect(
      one([
        [10, 1, LAYER.mix],
        [30, 1, LAYER.replace],
      ]).out,
    ).toBeCloseTo(30, 12);
    expect(
      one([
        [10, 1, LAYER.mix],
        [30, 0.25, LAYER.replace],
      ]),
    ).toEqual({ out: 15, taken: 1 });
    expect(
      one([
        [10, 0.5, LAYER.replace],
        [30, 0.5, LAYER.replace],
      ]),
    ).toEqual({ out: 17.5, taken: 0.75 });
  });

  it('adds an adding member onto what is under it, covering nothing', () => {
    expect(one([[3, 0.5, LAYER.add]])).toEqual({ out: 1.5, taken: 0 });
    expect(
      one([
        [20, 1, LAYER.mix],
        [3, 1, LAYER.add],
      ]).out,
    ).toBeCloseTo(23, 12);
    expect(
      one([
        [10, 1, LAYER.mix],
        [30, 1, LAYER.mix],
        [1, 1, LAYER.add],
      ]).out,
    ).toBeCloseTo(21, 12);
  });

  it('hides an adding member under a replacing one above it', () => {
    expect(
      one([
        [10, 1, LAYER.mix],
        [3, 1, LAYER.add],
        [7, 1, LAYER.replace],
      ]).out,
    ).toBeCloseTo(7, 12);
  });

  it('meets what is under it the short way round on an angle axis', () => {
    const f = layered(vec([sum(), angle({ turn: 2 * Math.PI })]) as unknown as Channel<number[]>);
    const out = new Float64Array(2);
    // Axis by axis: [x of each member, then the angle of each].
    f([0, 5, 0.1, 2 * Math.PI - 0.1], [1, 1, 1, 1], [LAYER.mix, LAYER.replace], 2, out, 0);
    expect(out[0]).toBeCloseTo(5, 12);
    expect(out[1]).toBeCloseTo(-0.1, 12);
  });

  it('keeps the role mean for opposing headings over a rotated layer', () => {
    const channel = angle({ turn: 360 });
    const expected = new Float64Array(1);
    const out = new Float64Array(1);
    role(channel)([0, 180], [0.5, 0.5], 2, expected, 0);
    layered(channel)([90, 0, 180], [1, 0.5, 0.5], [LAYER.replace, LAYER.mix, LAYER.mix], 3, out, 0);
    expect(((out[0] as number) - (expected[0] as number)) % 360 || 0).toBe(0);
  });

  it('refuses a channel that does not sum', () => {
    expect(() =>
      layered({ kind: 'x', rest: 0, lerp: (a: number) => a, merge: (a: number) => a } as never),
    ).toThrow(/layered takes/);
  });
});
