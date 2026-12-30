import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { numberLine, numberLineHeight, ticksFor, trace } from './draw';
import type { Ink } from './ink';

const ink: Ink = {
  paper: 'white',
  ink: 'black',
  soft: 'gray',
  rule: 'silver',
  light: 'yellow',
  voice: (c) => c,
};

type Call = { name: string; args: unknown[]; dash: number[]; offset: number };

/** A 2D context that keeps every call made on it, with the dash in force at the time. */
function recorder() {
  const calls: Call[] = [];
  let dash: number[] = [];
  const state: Record<string | symbol, unknown> = { lineDashOffset: 0 };
  const ctx = new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        if (key === 'setLineDash') dash = args[0] as number[];
        calls.push({ name: String(key), args, dash, offset: target.lineDashOffset as number });
      };
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

/** A path that keeps its points, for a test with no canvas. */
class Path {
  points: [number, number][] = [];
  moveTo(x: number, y: number) {
    this.points.push([x, y]);
  }
  lineTo(x: number, y: number) {
    this.points.push([x, y]);
  }
}

beforeEach(() => vi.stubGlobal('Path2D', Path));
afterEach(() => vi.unstubAllGlobals());

describe('a number line', () => {
  it('ticks a wide scale a few times, not once per unit', () => {
    expect(ticksFor(0, 1e9, 10).length).toBeLessThanOrEqual(10);
    expect(ticksFor(2 ** 53, 2 ** 53 + 1e6, 10).length).toBeLessThanOrEqual(10);
    expect(ticksFor(1, 9, 2)).toEqual([5]);
    expect(ticksFor(0, 6, 3)).toEqual([0, 5]);
    expect(ticksFor(-1, 3, 4).length).toBeLessThanOrEqual(4);
    expect(ticksFor(0, 6, 10)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('places rest where `place` puts it, so a row at rest has no bar', () => {
    const { ctx, calls } = recorder();
    numberLine(ctx, { w: 400, h: 120 }, ink, {
      from: 0,
      to: 10,
      rest: 2,
      place: (v) => v * 2,
      rows: [{ label: 'a', color: 'red', value: 2 }],
    });
    const bar = calls.find((c) => c.name === 'fillRect')?.args as number[];
    const dot = calls.find((c) => c.name === 'arc')?.args as number[];
    const rest = calls.find((c) => c.name === 'fillText' && c.args[0] === 'rest')?.args as number[];
    expect(bar[0]).toBeCloseTo(dot[0] as number);
    expect(bar[2]).toBe(1);
    expect(rest[1]).toBeCloseTo(dot[0] as number);
    const tick = calls.find((c) => c.name === 'fillText' && c.args[0] === '2');
    expect(tick?.args[1]).toBeCloseTo(dot[0] as number);
  });

  it('gives each row room for its label at the least height it asks for', () => {
    const { ctx, calls } = recorder();
    numberLine(ctx, { w: 320, h: numberLineHeight(2) }, ink, {
      from: 0,
      to: 1,
      rows: [
        { label: 'a', color: 'red', value: 0.5 },
        { label: 'b', color: 'blue', value: 0.5, strong: true },
      ],
    });
    const ys = calls
      .filter((c) => c.name === 'fillText' && (c.args[0] === 'a' || c.args[0] === 'b'))
      .map((c) => c.args[2] as number);
    expect((ys[1] as number) - (ys[0] as number)).toBeGreaterThanOrEqual(16);
  });
});

describe('a dashed trace', () => {
  const box = { x: 0, y: 0, w: 400, h: 200 };
  const traced = (
    points: [number, number][],
    t: number,
    more: { step?: boolean; unread?: { from: number; to: number } } = {},
    span = 400,
  ) => {
    const { ctx, calls } = recorder();
    trace(ctx, box, ink, [{ color: 'red', points, dash: [6, 3], ...more }], { t, span });
    return calls.filter(
      (c) => c.name === 'stroke' && c.args[0] instanceof Path && c.args[0].points.length > 0,
    );
  };

  it('keeps its dashes their own length up a jump, so none of it falls in one long gap', () => {
    const strokes = traced(
      [
        [0, 0],
        [100, 0],
        [101, 1],
        [200, 1],
      ],
      400,
    );
    expect(strokes).toHaveLength(1);
    expect(strokes[0]?.dash).toEqual([6, 3]);
    expect(((strokes[0] as Call).args[0] as Path).points).toEqual([
      [0, 200],
      [100, 200],
      [101, 0],
      [200, 0],
    ]);
  });

  it('holds its dashes still on the line as the window scrolls', () => {
    const points: [number, number][] = [
      [0, 0],
      [100, 1],
      [200, 0],
    ];
    const [a] = traced(points, 200);
    const [b] = traced(points, 237);
    expect(a?.offset).toBe(b?.offset);
  });

  it('holds through an unread window with no samples in it', () => {
    const strokes = traced(
      [
        [0, 0],
        [100, 1],
      ],
      400,
      { unread: { from: 30, to: 70 } },
    );
    expect(strokes.map((s) => [(s.args[0] as Path).points, s.dash, s.offset])).toEqual([
      [
        [
          [0, 200],
          [30, 200],
        ],
        [6, 3],
        0,
      ],
      [
        [
          [30, 200],
          [100, 200],
        ],
        [1.5, 3.5],
        30,
      ],
      [
        [
          [100, 200],
          [100, 0],
        ],
        [6, 3],
        100,
      ],
    ]);
  });

  it('holds a faded-out sweep until the first read after a hidden window', () => {
    const strokes = traced(
      [
        [0, 0.5],
        [2000, 0.5],
        [4000, 0.5],
        [4500, NaN],
        [4600, NaN],
      ],
      5000,
      { unread: { from: 2000, to: 4500 } },
      5000,
    );
    expect(strokes.map((s) => [(s.args[0] as Path).points.at(-1), s.dash])).toEqual([
      [
        [160, 100],
        [6, 3],
      ],
      [
        [360, 100],
        [1.5, 3.5],
      ],
    ]);
  });

  it('holds a step until the time it was sampled', () => {
    const strokes = traced(
      [
        [0, 0],
        [100, 1],
      ],
      400,
      { step: true },
    );
    expect((strokes[0]?.args[0] as Path | undefined)?.points).toEqual([
      [0, 200],
      [100, 200],
      [100, 0],
    ]);
  });

  it('dots an unread stretch and takes its own dashes up again after it', () => {
    const strokes = traced(
      [
        [0, 0],
        [100, 0],
        [200, 0],
        [300, 0],
      ],
      400,
      {
        unread: { from: 100, to: 200 },
      },
    );
    expect(strokes.map((s) => [s.dash, s.offset])).toEqual([
      [[6, 3], 0],
      [[1.5, 3.5], 100],
      [[6, 3], 200],
    ]);
  });
});

it('fits row names inside the axis gutter at narrow widths', () => {
  const { ctx, calls } = recorder();
  numberLine(ctx, { w: 170, h: 120 }, ink, {
    from: 0,
    to: 2,
    rows: [{ label: 'Unprobed', color: 'red', value: 1 }],
  });
  const label = calls.find((c) => c.name === 'fillText' && c.args[0] === 'Unprobed');
  expect(label?.args[3]).toBe(label?.args[1]);
  expect(label?.args[3]).toBeGreaterThan(0);
});
