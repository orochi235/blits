import { Player } from '@pg/blits/player';
import { subjectsOf } from '@pg/blits/stage';
import {
  cssColor,
  dotsAt,
  dotsLayout,
  drawDots,
  drawLetters,
  lettersLayout,
  pickAt,
} from '@pg/blits/stages/draw';
import { describe, expect, it } from 'vitest';

describe('stage draw math', () => {
  it('draws opaque black and uses the palette only for an unwritten color', () => {
    expect(cssColor(0)).toBe('#000000');
    expect(cssColor(Number.NaN)).toBe('#7aa2ff');
    expect(cssColor(0x00ff08)).toBe('#00ff08');
    expect(cssColor(0, 'rgb(1, 2, 3)')).toBe('#000000');
    expect(cssColor(Number.NaN, 'rgb(1, 2, 3)')).toBe('rgb(1, 2, 3)');
  });
  it('spreads dots corner to corner inside a 40px pad', () => {
    const stage = { cols: 3, rows: 2 };
    expect(dotsLayout(stage, 480, 280, 0)).toMatchObject({ x: 40, y: 40 });
    expect(dotsLayout(stage, 480, 280, 5)).toMatchObject({ x: 440, y: 240 });
  });
  it('fits and picks each resting dot when the canvas is too small for a 40px pad', () => {
    const stage = { kind: 'dots', cols: 3, rows: 2 } as const;
    const subjects = subjectsOf(stage);
    const w = 48;
    const h = 25;
    for (let i = 0; i < subjects.length; i++) {
      const { x, y, size } = dotsLayout(stage, w, h, i);
      expect(size).toBeLessThanOrEqual(Math.min(x, y, w - x, h - y));
      expect(pickAt(stage, subjects, x, y, w, h)).toBe(i);
    }
    expect(dotsLayout(stage, w, h, 2).x).toBeGreaterThan(dotsLayout(stage, w, h, 1).x);
    expect(dotsLayout(stage, w, h, 3).y).toBeGreaterThan(dotsLayout(stage, w, h, 0).y);
  });
  it('inverts fractional and off-stage places on singleton axes', () => {
    const places = Float64Array.of(-0.5, 2.25);
    for (const [cols, rows] of [
      [4, 1],
      [1, 4],
      [1, 1],
    ] as const) {
      const stage = { kind: 'dots', cols, rows } as const;
      const p = dotsLayout(stage, 200, 200, 0, places);
      expect(p.size).toBeCloseTo(11.2);
      expect(dotsAt(stage, cols * rows, 200, 200, p.x, p.y)).toEqual({ x: -0.5, y: 2.25 });
    }
    const p = lettersLayout(3, 300, 200, 0, places);
    expect(dotsAt({ kind: 'letters', text: 'abc' }, 3, 300, 200, p.x, p.y)).toEqual({
      x: -0.5,
      y: 2.25,
    });
  });

  it('centers a lone dot and a lone letter', () => {
    expect(dotsLayout({ cols: 1, rows: 1 }, 200, 100, 0)).toMatchObject({ x: 100, y: 50 });
    expect(lettersLayout(1, 200, 100, 0)).toMatchObject({ x: 100, y: 50 });
  });
  it('picks the nearest subject by base position, and nothing in the gaps', () => {
    const stage = { kind: 'dots', cols: 3, rows: 2 } as const;
    const subjects = subjectsOf(stage);
    expect(pickAt(stage, subjects, 442, 238, 480, 280)).toBe(5);
    expect(pickAt(stage, subjects, 140, 140, 480, 280)).toBeNull();
    const letters = { kind: 'letters', text: 'abc' } as const;
    const ls = subjectsOf(letters);
    const b = lettersLayout(3, 480, 200, 1);
    expect(pickAt(letters, ls, b.x + 3, b.y, 480, 200)).toBe(1);
  });

  it('draws and picks right-to-left letters at their columns', () => {
    const drawn: [string, number, string][] = [];
    let x = 0;
    const own: Record<string | symbol, unknown> = {};
    const ctx = new Proxy(own, {
      get: (o, key) =>
        key === 'translate'
          ? (tx: number) => {
              x = tx;
            }
          : key === 'fillText'
            ? (c: string) => drawn.push([c, x, o.direction as string])
            : (o[key] ?? (() => {})),
      set: (o, key, v) => {
        o[key] = v;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    const stage = { kind: 'letters', text: 'של' } as const;
    const ls = subjectsOf(stage);
    const columns = Player.columnsFor(2);
    columns.scale.fill(1);
    drawLetters(ctx, ls, columns, 480, 200, null);
    const [first, second] = drawn;
    expect(first?.[0]).toBe('ש');
    expect(first?.[1]).toBeGreaterThan(second?.[1] ?? Infinity);
    expect(first?.[2]).toBe('rtl');
    expect(pickAt(stage, ls, first?.[1] ?? 0, 100, 480, 200)).toBe(0);
  });

  it('picks the topmost scaled footprint before using the center fallback', () => {
    const stage = { kind: 'dots', cols: 2, rows: 1 } as const;
    const subjects = subjectsOf(stage);
    const columns = Player.columnsFor(2);
    columns.opacity.fill(1);
    columns.scale.fill(1);
    const places = Float64Array.of(0, 0, 0, 0);
    const { x, y, size } = dotsLayout(stage, 200, 100, 0);
    const pick = (px: number) => pickAt(stage, subjects, px, y, 200, 100, places, columns);
    expect(pick(x)).toBe(1);
    columns.scale[1] = 1.6;
    expect(pick(x - size * 1.55)).toBe(1);
    places[2] = size / (2 * 120);
    expect(pick(x)).toBe(1);
    columns.opacity[1] = 0;
    expect(pick(x)).toBe(0);
    columns.scale.fill(-1);
    expect(pick(x)).toBe(0);
    expect(pick(x - size * 1.55)).toBeNull();
  });

  it('draws a negative scale as nothing instead of throwing', () => {
    // Stands in for a canvas: arc throws on a negative radius as the real one does.
    const radii: number[] = [];
    const ctx = new Proxy({} as Record<string | symbol, unknown>, {
      get: (_, key) =>
        key === 'arc'
          ? (_x: number, _y: number, r: number) => {
              if (r < 0) throw new RangeError('IndexSizeError');
              radii.push(r);
            }
          : () => {},
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    const cols = Player.columnsFor(2);
    cols.scale.fill(-1);
    cols.glow.fill(1);
    expect(() => drawDots(ctx, { cols: 2, rows: 1 }, cols, 200, 100, 0)).not.toThrow();
    expect(radii.every((r) => r === 0)).toBe(true);
    const letters = subjectsOf({ kind: 'letters', text: 'ab' });
    expect(() => drawLetters(ctx, letters, cols, 40, 100, 1)).not.toThrow();
  });
});

it('keeps each center pickable on a dense dot grid', () => {
  const stage = { kind: 'dots', cols: 64, rows: 1 } as const;
  const subjects = subjectsOf(stage);
  const columns = Player.columnsFor(subjects.length);
  columns.scale.fill(1);
  columns.opacity.fill(1);
  const first = dotsLayout(stage, 240, 100, 0);
  const second = dotsLayout(stage, 240, 100, 1);
  expect(first.size).toBeLessThanOrEqual((second.x - first.x) / 2 + 1e-10);
  for (const subject of subjects) {
    const { x, y } = dotsLayout(stage, 240, 100, subject.index);
    expect(pickAt(stage, subjects, x, y, 240, 100, null, columns)).toBe(subject.index);
  }
});

it('picks the lower rotated dot where a notch shows it', () => {
  const stage = { kind: 'dots', cols: 2, rows: 1 } as const;
  const subjects = subjectsOf(stage);
  const columns = Player.columnsFor(2);
  columns.scale.fill(1);
  columns.opacity.fill(1);
  columns.turn[0] = 180;
  const { x, y } = dotsLayout(stage, 240, 100, 0);
  expect(pickAt(stage, subjects, x + 4, y, 240, 100, Float64Array.of(0, 0, 0, 0), columns)).toBe(0);
});

it('prefers a visible glyph to a space at the same place', () => {
  const stage = { kind: 'letters', text: 'A B' } as const;
  const subjects = subjectsOf(stage);
  const { x, y } = lettersLayout(subjects.length, 300, 100, 0);
  const stacked = Float64Array.of(0, 0, 0, 0, 2, 0);
  expect(pickAt(stage, subjects, x, y, 300, 100, stacked)).toBe(0);
});

it('samples a scaled glyph beyond its resting fallback', () => {
  const stage = { kind: 'letters', text: '漢' } as const;
  const subjects = subjectsOf(stage);
  const columns = Player.columnsFor(1);
  columns.scale[0] = 2;
  columns.opacity[0] = 1;
  let sampled = '';
  const canvas = {
    setTransform() {},
    clearRect() {},
    translate() {},
    rotate() {},
    fillText(char: string) {
      sampled = char;
    },
    getImageData() {
      return { data: [0, 0, 0, sampled === '漢' ? 255 : 0] };
    },
  } as unknown as CanvasRenderingContext2D;
  const { x, y, size } = lettersLayout(1, 140, 200, 0);
  expect(
    pickAt(stage, subjects, x + size * 1.5, y + size * 1.5, 140, 200, null, columns, canvas),
  ).toBe(0);
  expect(canvas.font).toBe('700 144px Georgia, serif');
});
