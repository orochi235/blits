import { toHex } from '@msb235/blits';
import { hexOf } from '../color';
import type { StageSpec } from '../composition';
import type { Columns } from '../player';
import type { Subject } from '../stage';

/** Colors the stage takes from the theme; `base` stands in for an unwritten color (NaN). */
export interface Palette {
  base: string;
  pick: string;
}

export const DEFAULT_PALETTE: Palette = { base: '#7aa2ff', pick: '#ff6b8b' };

export const cssColor = (c: number, base = DEFAULT_PALETTE.base) =>
  Number.isFinite(c) ? hexOf(c) : base;

/** Normalizes the canvas palette to the packed sRGB value the engine blends over. */
const bases = new WeakMap<Palette, number>();

function packedBase(palette: Palette): number {
  const css = palette.base;
  if (/^#[\da-f]{6}$/i.test(css)) return Number.parseInt(css.slice(1), 16);
  const saved = bases.get(palette);
  if (saved !== undefined) return saved;
  const one = document.createElement('canvas');
  one.width = one.height = 1;
  const ctx = one.getContext('2d', { willReadFrequently: true });
  if (ctx === null) return 0;
  ctx.fillStyle = DEFAULT_PALETTE.base;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  const packed = (r << 16) | (g << 8) | b;
  bases.set(palette, packed);
  return packed;
}

/**
 * Subject `i`'s color in a `pull` column of `axes` numbers each, laid over `under`, as 0xrrggbb;
 * NaN where unwritten.
 */
export const hexAt = (col: Float64Array, i: number, axes = 4, under = 0) =>
  Number.isNaN(col[i * axes] as number)
    ? Number.NaN
    : toHex(col.subarray(i * axes, i * axes + axes), under);

type Shape = (ctx: CanvasRenderingContext2D, r: number, i: number) => void;

export interface Placed {
  x: number;
  y: number;
  size: number;
}

function axis(size: number, count: number): { pad: number; step: number } {
  const pad = count > 1 ? Math.min(40, Math.max(0, size / 4)) : size / 2;
  return { pad, step: count > 1 ? (size - 2 * pad) / (count - 1) : 0 };
}

export function dotsLayout(
  stage: { cols: number; rows: number },
  w: number,
  h: number,
  i: number,
): Placed {
  const x = axis(w, stage.cols);
  const y = axis(h, stage.rows);
  return {
    x: x.pad + (i % stage.cols) * x.step,
    y: y.pad + Math.floor(i / stage.cols) * y.step,
    size: Math.min(x.pad, y.pad, Math.max(3, Math.min(x.step || 40, y.step || 40) * 0.28)),
  };
}

/** The point at (`px`, `py`) on the stage in dots, the units `around` reads: column, then row. */
export function dotsAt(
  stage: StageSpec,
  n: number,
  w: number,
  h: number,
  px: number,
  py: number,
): { x: number; y: number } {
  if (stage.kind === 'letters') {
    const step = Math.max(0, Math.min(96, (w - 60) / Math.max(1, n)));
    return { x: step > 0 ? (px - w / 2) / step + (n - 1) / 2 : 0, y: 0 };
  }
  const x = axis(w, stage.cols);
  const y = axis(h, stage.rows);
  return { x: x.step > 0 ? (px - x.pad) / x.step : 0, y: y.step > 0 ? (py - y.pad) / y.step : 0 };
}

export function lettersLayout(n: number, w: number, h: number, i: number): Placed {
  const step = Math.max(0, Math.min(96, (w - 60) / Math.max(1, n)));
  return { x: w / 2 + (i - (n - 1) / 2) * step, y: h / 2, size: step / 2 };
}

function paint(
  ctx: CanvasRenderingContext2D,
  p: Placed,
  cols: Columns,
  i: number,
  picked: boolean,
  palette: Palette,
  shape: Shape,
  axes: number,
  base: number,
) {
  const x = p.x + (cols.offset[i * 2] ?? 0);
  const y = p.y + (cols.offset[i * 2 + 1] ?? 0);
  const r = Math.max(0, p.size * (cols.scale[i] ?? 1));
  const glow = cols.glow[i] ?? 0;
  const color = cssColor(hexAt(cols.color, i, axes, base), palette.base);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(((cols.turn[i] ?? 0) * Math.PI) / 180);
  ctx.globalAlpha = Math.max(0, Math.min(1, cols.opacity[i] ?? 1));
  ctx.fillStyle = color;
  if (glow > 0) {
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * Math.min(1, 0.25 * glow);
    ctx.beginPath();
    ctx.arc(0, 0, r * (1 + glow), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
  }
  shape(ctx, r, i);
  if (picked) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = palette.pick;
    ctx.lineWidth = 2;
    ctx.strokeRect(-r - 4, -r - 4, r * 2 + 8, r * 2 + 8);
  }
  ctx.restore();
}

const dot: Shape = (ctx, r) => {
  if (!(r > 0)) return;
  const tick = Math.min(1, r);
  const edge = Math.asin(tick / r);
  // The notch is part of the dot's outline, so filling it leaves earlier marks intact.
  ctx.beginPath();
  ctx.arc(0, 0, r, edge, 2 * Math.PI - edge);
  ctx.lineTo(0, -tick);
  ctx.lineTo(0, tick);
  ctx.closePath();
  ctx.fill();
};

export function drawDots(
  ctx: CanvasRenderingContext2D,
  stage: { cols: number; rows: number },
  cols: Columns,
  w: number,
  h: number,
  picked: number | null,
  palette: Palette = DEFAULT_PALETTE,
  axes = 4,
): void {
  ctx.clearRect(0, 0, w, h);
  const n = stage.cols * stage.rows;
  const base = packedBase(palette);
  for (let i = 0; i < n; i++)
    paint(ctx, dotsLayout(stage, w, h, i), cols, i, i === picked, palette, dot, axes, base);
}

const fontFor = (r: number) => `700 ${r * 1.8}px Georgia, serif`;

export function drawLetters(
  ctx: CanvasRenderingContext2D,
  subjects: readonly Subject[],
  cols: Columns,
  w: number,
  h: number,
  picked: number | null,
  palette: Palette = DEFAULT_PALETTE,
  axes = 4,
): void {
  ctx.clearRect(0, 0, w, h);
  const n = subjects.length;
  if (n === 0) return;
  // Set outside paint's save/restore, so an unscaled letter keeps it without reassigning.
  const base = lettersLayout(n, w, h, 0).size;
  const under = packedBase(palette);
  ctx.font = fontFor(base);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letter: Shape = (c, r, i) => {
    if (r !== base) c.font = fontFor(r);
    c.fillText(subjects[i]?.char ?? '', 0, 0);
  };
  for (let i = 0; i < n; i++)
    paint(ctx, lettersLayout(n, w, h, i), cols, i, i === picked, palette, letter, axes, under);
}

/** Picks by base position, so a subject that has moved far is picked where it started. */
export function pickAt(
  stage: StageSpec,
  subjects: readonly Subject[],
  x: number,
  y: number,
  w: number,
  h: number,
): number | null {
  let best: number | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  for (let i = 0; i < subjects.length; i++) {
    const p =
      stage.kind === 'dots' ? dotsLayout(stage, w, h, i) : lettersLayout(subjects.length, w, h, i);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD && d < p.size * 1.5) {
      bestD = d;
      best = i;
    }
  }
  return best;
}
