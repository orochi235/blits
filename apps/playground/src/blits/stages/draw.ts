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

function frameOf(grid: { cols: number; rows: number } | null, n: number, w: number, h: number) {
  if (grid === null) {
    const step = Math.max(0, Math.min(96, (w - 60) / Math.max(1, n)));
    return { x: w / 2 - ((n - 1) / 2) * step, y: h / 2, dx: step, dy: step, size: step / 2 };
  }
  const x = axis(w, grid.cols);
  const y = axis(h, grid.rows);
  const single = grid.cols === 1 && grid.rows === 1;
  const pitch = Math.min(grid.cols > 1 ? x.step : Infinity, grid.rows > 1 ? y.step : Infinity);
  return {
    x: x.pad,
    y: y.pad,
    dx: single ? 40 : grid.cols === 1 ? y.step : x.step,
    dy: single ? 40 : grid.rows === 1 ? x.step : y.step,
    size: Math.min(
      x.pad,
      y.pad,
      pitch / 2,
      Math.max(3, Math.min(x.step || 40, y.step || 40) * 0.28),
    ),
  };
}

function placed(
  frame: ReturnType<typeof frameOf>,
  own: { col: number; row: number },
  i: number,
  places: Float64Array | null,
): Placed {
  const col = places ? (places[i * 2] as number) : own.col;
  const row = places ? (places[i * 2 + 1] as number) : own.row;
  return { x: frame.x + col * frame.dx, y: frame.y + row * frame.dy, size: frame.size };
}

const cellOf = (i: number, cols: number) => ({ col: i % cols, row: Math.floor(i / cols) });

/** Where dot `i` is drawn, using its authored place when supplied. */
export function dotsLayout(
  stage: { cols: number; rows: number },
  w: number,
  h: number,
  i: number,
  places: Float64Array | null = null,
): Placed {
  return placed(frameOf(stage, 0, w, h), cellOf(i, stage.cols), i, places);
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
  const { x, y, dx, dy } = frameOf(stage.kind === 'dots' ? stage : null, n, w, h);
  return { x: dx > 0 ? (px - x) / dx : 0, y: dy > 0 ? (py - y) / dy : 0 };
}

/** Where the letter in column `i` of `n` is drawn, or where `places` puts letter `i`. */
export function lettersLayout(
  n: number,
  w: number,
  h: number,
  i: number,
  places: Float64Array | null = null,
): Placed {
  return placed(frameOf(null, n, w, h), { col: i, row: 0 }, i, places);
}

const radiusOf = (size: number, scale: number | undefined) => Math.max(0, size * (scale ?? 1));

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
  const r = radiusOf(p.size, cols.scale[i]);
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

const notchDepth = (r: number) => Math.min(1, r);

const dot: Shape = (ctx, r) => {
  if (!(r > 0)) return;
  const tick = notchDepth(r);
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
  const frame = frameOf(stage, 0, w, h);
  for (let i = 0; i < n; i++) {
    const p = placed(frame, cellOf(i, stage.cols), i, places);
    paint(ctx, p, cols, i, i === picked, palette, dot, axes, base);
  }
}

const fontFor = (r: number) => `700 ${r * 1.8}px Georgia, serif`;

function letter(ctx: CanvasRenderingContext2D, subject: Subject) {
  ctx.direction = subject.rtl ? 'rtl' : 'ltr';
  ctx.fillText(subject.char ?? '', 0, 0);
}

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
  const frame = frameOf(null, n, w, h);
  const base = frame.size;
  const under = packedColor(palette.base);
  ctx.font = fontFor(base);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const shape: Shape = (c, r, i) => {
    if (!(r > 0)) return;
    if (r !== base) c.font = fontFor(r);
    letter(c, subjects[i] as Subject);
  };
  for (let i = 0; i < n; i++) {
    const p = placed(frame, subjects[i] as Subject, i, places);
    paint(ctx, p, cols, i, i === picked, palette, shape, axes, under);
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
  columns?: Columns,
  ink?: CanvasRenderingContext2D | null,
): number | null {
  const grid = stage.kind === 'dots' ? stage : null;
  const frame = frameOf(grid, subjects.length, w, h);
  let best: number | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  let bestPaints = false;
  for (let i = subjects.length - 1; i >= 0; i--) {
    const subject = subjects[i] as Subject;
    const p = placed(frame, subject, i, places);
    const dx = x - p.x;
    const dy = y - p.y;
    const d = Math.hypot(dx, dy);
    const radius = radiusOf(p.size, columns?.scale[i]);
    const paints =
      radius > 0 &&
      (columns?.opacity[i] ?? 1) > 0 &&
      (grid !== null || Boolean(subject.char?.trim()));
    if (paints) {
      const turn = ((columns?.turn[i] ?? 0) * Math.PI) / 180;
      if (grid) {
        const localX = dx * Math.cos(turn) + dy * Math.sin(turn);
        const localY = dy * Math.cos(turn) - dx * Math.sin(turn);
        if (d <= radius && (localX <= 0 || Math.abs(localY) >= notchDepth(radius))) return i;
      } else if (ink) {
        ink.setTransform(1, 0, 0, 1, 0, 0);
        ink.clearRect(0, 0, 1, 1);
        ink.translate(0.5 - dx, 0.5 - dy);
        ink.rotate(turn);
        ink.font = fontFor(radius);
        ink.textAlign = 'center';
        ink.textBaseline = 'middle';
        letter(ink, subject);
        if (ink.getImageData(0, 0, 1, 1).data[3]) return i;
      }
    }
    if ((d < bestD || (d === bestD && paints && !bestPaints)) && d < p.size * 1.5) {
      bestD = d;
      best = i;
      bestPaints = paints;
    }
  }
  return best;
}
