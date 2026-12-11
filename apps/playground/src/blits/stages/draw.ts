import { toHex } from '@msb235/blits';
import { BASE_COLOR, hexOf, packedColor } from '../color';
import type { StageSpec } from '../composition';
import type { Columns } from '../player';
import type { Subject } from '../stage';

/** Colors the stage takes from the theme; `base` stands in for an unwritten color (NaN). */
export interface Palette {
  base: string;
  pick: string;
}

export const DEFAULT_PALETTE: Palette = { base: BASE_COLOR, pick: '#ff6b8b' };

export const cssColor = (c: number, base = DEFAULT_PALETTE.base) =>
  Number.isFinite(c) ? hexOf(c) : base;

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

/**
 * Where dot `i` is drawn: its grid place, or where `places` (column then row, in dots, as
 * `Player.places` holds them) puts it.
 */
export function dotsLayout(
  stage: { cols: number; rows: number },
  w: number,
  h: number,
  i: number,
  places: Float64Array | null = null,
): Placed {
  const x = axis(w, stage.cols);
  const y = axis(h, stage.rows);
  const col = places ? (places[i * 2] as number) : i % stage.cols;
  const row = places ? (places[i * 2 + 1] as number) : Math.floor(i / stage.cols);
  return {
    x: x.pad + col * x.step,
    y: y.pad + row * y.step,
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

/** Where letter `i` of `n` is drawn: in its line, or where `places` puts it, as `dotsLayout`. */
export function lettersLayout(
  n: number,
  w: number,
  h: number,
  i: number,
  places: Float64Array | null = null,
): Placed {
  const step = Math.max(0, Math.min(96, (w - 60) / Math.max(1, n)));
  const col = places ? (places[i * 2] as number) : i;
  const row = places ? (places[i * 2 + 1] as number) : 0;
  return { x: w / 2 + (col - (n - 1) / 2) * step, y: h / 2 + row * step, size: step / 2 };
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
  places: Float64Array | null = null,
): void {
  ctx.clearRect(0, 0, w, h);
  const n = stage.cols * stage.rows;
  const base = packedColor(palette.base);
  for (let i = 0; i < n; i++) {
    const p = dotsLayout(stage, w, h, i, places);
    paint(ctx, p, cols, i, i === picked, palette, dot, axes, base);
  }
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
  places: Float64Array | null = null,
): void {
  ctx.clearRect(0, 0, w, h);
  const n = subjects.length;
  if (n === 0) return;
  // Set outside paint's save/restore, so an unscaled letter keeps it without reassigning.
  const base = lettersLayout(n, w, h, 0).size;
  const under = packedColor(palette.base);
  ctx.font = fontFor(base);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letter: Shape = (c, r, i) => {
    if (r !== base) c.font = fontFor(r);
    c.fillText(subjects[i]?.char ?? '', 0, 0);
  };
  for (let i = 0; i < n; i++) {
    const p = lettersLayout(n, w, h, i, places);
    paint(ctx, p, cols, i, i === picked, palette, letter, axes, under);
  }
}

/**
 * Picks by place before `offset`: the grid place, or where `places` puts a subject, so one an
 * offset has moved far is picked where it stands without it.
 */
export function pickAt(
  stage: StageSpec,
  subjects: readonly Subject[],
  x: number,
  y: number,
  w: number,
  h: number,
  places: Float64Array | null = null,
): number | null {
  let best: number | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  for (let i = 0; i < subjects.length; i++) {
    const p =
      stage.kind === 'dots'
        ? dotsLayout(stage, w, h, i, places)
        : lettersLayout(subjects.length, w, h, i, places);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD && d < p.size * 1.5) {
      bestD = d;
      best = i;
    }
  }
  return best;
}
