import { describe, expect, it } from 'vitest';
import { placeStops, type Ramp, type RampStop, sampler } from '../../src/index.js';

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const num = (stops: RampStop<number>[]) => sampler({ stops }, mix);
const places = (ats: (number | undefined)[]) =>
  placeStops(ats.map((at, value) => ({ at, value }))).map((s) => [s.at, s.value]);

describe('sampler', () => {
  it('blends between stops and holds past the ends', () => {
    const at = num([
      { at: 0, value: 10 },
      { at: 4, value: 30 },
    ]);
    expect([-1, 0, 1, 4, 9].map(at)).toEqual([10, 10, 15, 30, 30]);
  });

  it('takes the last of stops sharing a place', () => {
    const at = num([
      { at: 0, value: 0 },
      { at: 0.5, value: 1 },
      { at: 0.5, value: 9 },
      { at: 1, value: 9 },
    ]);
    expect(at(0.5)).toBe(9);
    expect(at(0.5 - 1e-9)).toBeCloseTo(1);
  });

  it('holds the first value below stops sharing the first place', () => {
    const at = num([
      { at: 0, value: 1 },
      { at: 0, value: 2 },
      { at: 1, value: 3 },
    ]);
    expect([-1, 0].map(at)).toEqual([1, 2]);
  });

  it('eases into a stop', () =>
    expect(
      num([
        { at: 0, value: 0 },
        { at: 1, value: 1, ease: { steps: 2 } },
      ])(0.75),
    ).toBe(0.5));

  it("reads a stop's own value at its place, whatever eases the way on", () => {
    const at = num([
      { at: 0, value: 0 },
      { at: 0.5, value: 1 },
      { at: 0.5, value: 9 },
      { at: 1, value: 20, ease: { steps: 1, jump: 'start' } },
    ]);
    expect([0.5, 0.5 + 1e-9].map(at)).toEqual([9, 20]);
    const raised = num([
      { at: 0, value: 10 },
      { at: 1, value: 20, ease: { linear: [0.5, 1] } },
    ]);
    expect(raised(0)).toBe(10);
  });

  it('hands the blend an overshooting easing as it is', () => {
    const over = num([
      { at: 0, value: 0 },
      { at: 1, value: 10, ease: { bezier: [0.3, 2, 0.7, 2] } },
    ]);
    expect(over(0.5)).toBeGreaterThan(10);
  });

  it('reads a lone stop everywhere', () => {
    const at = num([{ at: 2, value: 7 }]);
    expect([-Infinity, 0, 2, 3, Infinity, NaN].map(at)).toEqual([7, 7, 7, 7, 7, 7]);
  });

  it('reads stops all at one place as the first below it and the last from it', () => {
    const at = num([
      { at: 0.5, value: 1 },
      { at: 0.5, value: 2 },
      { at: 0.5, value: 3 },
    ]);
    expect([0, 0.5, 1].map(at)).toEqual([1, 3, 3]);
  });

  it('reads stops given out of order by place', () => {
    const at = num([
      { at: 4, value: 40 },
      { at: 0, value: 0 },
      { at: 2, value: 10 },
    ]);
    expect([1, 2, 3].map(at)).toEqual([5, 10, 25]);
  });

  it('blends between finite places farther apart than a number can hold', () => {
    const at = num([
      { at: -1e308, value: 0 },
      { at: 1e308, value: 10 },
    ]);
    expect([-1e308, -5e307, 0, 5e307, 1e308].map(at)).toEqual([0, 2.5, 5, 7.5, 10]);
  });

  it('takes any blend over any value', () => {
    const ramp: Ramp<string> = { stops: [{ value: 'a' }, { value: 'b' }] };
    expect(sampler(ramp, (a, b, u) => `${a}${b}${u}`)(0.25)).toBe('ab0.25');
  });

  it('holds the lower value across an unbounded span', () => {
    expect(
      num([
        { at: -Infinity, value: 1 },
        { at: 0, value: 2 },
      ])(-5),
    ).toBe(1);
    const up = num([
      { at: 0, value: 1 },
      { at: Infinity, value: 2 },
    ]);
    expect([5, Infinity].map(up)).toEqual([1, 2]);
    const both = num([
      { at: -Infinity, value: 1 },
      { at: Infinity, value: 2 },
    ]);
    expect([-Infinity, 0, Infinity].map(both)).toEqual([1, 1, 2]);
  });

  it('reads stops at one infinite place as any shared place', () => {
    const at = num([
      { at: -Infinity, value: 1 },
      { at: -Infinity, value: 2 },
      { at: Infinity, value: 3 },
      { at: Infinity, value: 4 },
    ]);
    expect([-Infinity, 0, Infinity].map(at)).toEqual([2, 2, 4]);
  });

  it('reads NaN as the first stop', () => expect(num([{ value: 3 }, { value: 4 }])(NaN)).toBe(3));

  it('refuses no stops and a NaN place', () => {
    expect(() => num([])).toThrow(/no stops/);
    expect(() => num([{ at: NaN, value: 1 }])).toThrow(/stops\[0\]/);
    // What JSON makes of an infinite place.
    expect(() => num([{ at: null as never, value: 1 }])).toThrow(/stops\[0\]/);
  });

  it('refuses an unknown easing before any read', () =>
    expect(() => num([{ value: 0 }, { value: 1, ease: 'bounce' as never }])).toThrow(/bounce/));
});

describe('placeStops', () => {
  it('spreads stops with no place', () =>
    expect(places([undefined, undefined, undefined])).toEqual([
      [0, 0],
      [0.5, 1],
      [1, 2],
    ]));

  it('places a lone unplaced stop at 0', () => expect(places([undefined])).toEqual([[0, 0]]));

  it('spreads a run evenly between its placed neighbors', () =>
    expect(places([2, undefined, undefined, undefined, 10]).map(([at]) => at)).toEqual([
      2, 4, 6, 8, 10,
    ]));

  it('puts a run exactly on the places a number holds, either way along', () => {
    const at = (...ats: (number | undefined)[]) => places(ats).map(([place]) => place);
    expect(at(1, undefined, undefined, 7)).toEqual([1, 3, 5, 7]);
    expect(at(7, undefined, undefined, 1)).toEqual([1, 3, 5, 7]);
    // So a read there is the stop's own value, whatever its way on does at once.
    const read = num([
      { at: 1, value: 0 },
      { value: 10 },
      { value: 20 },
      { at: 7, value: 30, ease: { steps: 1, jump: 'start' } },
    ]);
    expect(read(5)).toBe(20);
    // Places whose sum is past what a number holds.
    expect(at(1e308, undefined, 1.5e308)[1]).toBeCloseTo(1.25e308, -300);
  });

  it('keeps a run between two equal places exactly there', () =>
    expect(places([0.1, undefined, undefined, 0.1]).map(([at]) => at)).toEqual([
      0.1, 0.1, 0.1, 0.1,
    ]));

  it('sorts stably, by place', () =>
    expect(places([1, 0, 1, 0])).toEqual([
      [0, 1],
      [0, 3],
      [1, 0],
      [1, 2],
    ]));

  it('places an unplaced end at 0 or 1 even past its neighbor, then sorts', () => {
    expect(places([undefined, -5])).toEqual([
      [-5, 1],
      [0, 0],
    ]);
    expect(places([5, undefined])).toEqual([
      [1, 1],
      [5, 0],
    ]);
  });

  it('puts a run beside an infinite place at that place', () => {
    expect(places([-Infinity, undefined, 0]).map(([at]) => at)).toEqual([-Infinity, -Infinity, 0]);
    expect(places([0, undefined, Infinity]).map(([at]) => at)).toEqual([0, Infinity, Infinity]);
    expect(places([Infinity, undefined, Infinity]).map(([at]) => at)).toEqual([
      Infinity,
      Infinity,
      Infinity,
    ]);
  });

  it('spreads a run between places farther apart than a number can hold', () =>
    expect(places([-1e308, undefined, 1e308]).map(([at]) => at)).toEqual([-1e308, 0, 1e308]));

  it('refuses a run between -Infinity and Infinity, which has no even spread', () =>
    expect(() => places([-Infinity, undefined, Infinity])).toThrow(/stops\[1\]/));

  it('leaves the stops it was given alone', () => {
    const stops: RampStop<number>[] = [{ value: 1 }, { at: -1, value: 2, ease: 'ease' }];
    expect(placeStops(stops)[0]).toEqual({ at: -1, value: 2, ease: 'ease' });
    expect(stops).toEqual([{ value: 1 }, { at: -1, value: 2, ease: 'ease' }]);
  });
});

it('places decimal runs at the correctly rounded coordinates in either direction', () => {
  expect(places([0.1, undefined, undefined, 0.4])[1]).toEqual([0.2, 1]);
  expect(places([0.4, undefined, undefined, 0.1])[1]).toEqual([0.2, 2]);
  expect(
    num([
      { at: 0.1, value: 0 },
      { value: 10, ease: { steps: 1 } },
      { value: 20 },
      { at: 0.4, value: 30 },
    ])(0.2),
  ).toBe(10);
});

it('reads declared stop fields from prototype getters', () => {
  class Stop {
    get at() {
      return 1;
    }
    get value() {
      return 10;
    }
    get ease() {
      return { steps: 1 };
    }
  }
  const stops = [{ at: 0, value: 0 }, new Stop()];
  expect(placeStops(stops)[1]).toEqual({ at: 1, value: 10, ease: { steps: 1 } });
  expect([0.5, 1].map(num(stops))).toEqual([0, 10]);
});
