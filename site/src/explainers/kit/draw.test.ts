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
  it('carries its dash pattern on unbroken across each join of a sloped series', () => {
    const { ctx, calls } = recorder();
    const points: [number, number][] = [0, 100, 200, 300, 400].map((t, i) => [t, i % 2]);
    trace(ctx, { x: 0, y: 0, w: 400, h: 200 }, ink, [{ color: 'red', points, dash: [4, 4] }], {
      t: 400,
      span: 400,
    });
    const pieces = calls.filter(
      (c) => c.name === 'stroke' && c.args[0] instanceof Path && c.args[0].points.length > 0,
    );
    expect(pieces).toHaveLength(4);
    // How far into its pattern, as a fraction of one repeat, a piece starts and ends.
    const phase = (c: Call, end: boolean) => {
      const [[x0, y0], [x1, y1]] = (c.args[0] as Path).points as [
        [number, number],
        [number, number],
      ];
      const period = c.dash.reduce((a, b) => a + b, 0);
      return (c.offset + (end ? Math.hypot(x1 - x0, y1 - y0) : 0)) / period;
    };
    for (let i = 1; i < pieces.length; i++) {
      const gap = phase(pieces[i - 1] as Call, true) - phase(pieces[i] as Call, false);
      expect(gap - Math.round(gap)).toBeCloseTo(0);
    }
  });
});
