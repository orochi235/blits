import type { Size } from './Explainer';
import type { Ink } from './ink';

const LABEL = '500 13px Archivo, "Helvetica Neue", Arial, sans-serif';
const MONO = '12px "JetBrains Mono", ui-monospace, Menlo, monospace';

export interface Row {
  label: string;
  color: string;
  value: number | undefined;
  strong?: boolean;
}

/** Space a number line keeps above its rows, and below them for the axis labels. */
const LINE_TOP = 18;
const LINE_BOTTOM = 28;
/** The least height a row needs to hold its label, bar, and dot without touching the next. */
const ROW_MIN = 18;

/** The least height a number line of `rows` rows needs; any less and its rows overlap. */
export const numberLineHeight = (rows: number): number => LINE_TOP + LINE_BOTTOM + rows * ROW_MIN;

/** Room an axis label needs beside the next, in px. */
const TICK_GAP = 40;

/**
 * Where to tick a scale from `from` to `to`, at most `most` ticks: whole numbers 1, 2 or 5 times a
 * power of ten apart, one apart at the closest.
 */
export function ticksFor(from: number, to: number, most: number): number[] {
  const span = to - from;
  if (!(span >= 0) || !Number.isFinite(span) || most < 1) return [];
  const count = Math.floor(most);
  if (count === 1) {
    const first = Math.ceil(from);
    return first <= to ? [first] : [];
  }
  const minimum = Math.max(1, span / (count - 1));
  let base = 10 ** Math.floor(Math.log10(minimum));
  const multiples = [1, 2, 5, 10];
  let index = multiples.findIndex((m) => m * base >= minimum);
  if (index < 0) index = multiples.length - 1;
  let step = multiples[index] * base;
  let first = Math.ceil(from / step) * step;
  while (first > to && step > 1) {
    if (index === 0) {
      base /= 10;
      index = 3;
    }
    step = multiples[--index] * base;
    first = Math.ceil(from / step) * step;
  }
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const v = first + i * step;
    if (v > to) break;
    if (out[out.length - 1] !== v) out.push(v);
  }
  return out;
}

/** Rows of values on one shared scale, each drawn as a bar from rest to its value. */
export function numberLine(
  ctx: CanvasRenderingContext2D,
  size: Size,
  ink: Ink,
  opts: {
    from: number;
    to: number;
    rest?: number;
    rows: Row[];
    /** Where a value sits on the scale, for one that isn't linear; its result is clamped. */
    place?: (v: number) => number;
  },
): void {
  const left = Math.min(72, size.w * 0.36);
  const right = size.w - Math.min(64, size.w * 0.32);
  const top = LINE_TOP;
  const bottom = size.h - LINE_BOTTOM;
  const span = opts.to - opts.from;
  const x =
    span === 0
      ? () => (left + right) / 2
      : (v: number) => left + ((v - opts.from) / span) * (right - left);
  /** Where value `v` sits on the axis, through `place`, held within the scale. */
  const xOf = (v: number) => {
    const at = opts.place ? opts.place(v) : v;
    return x(Math.max(opts.from, Math.min(opts.to, at)));
  };
  const rowH = (bottom - top) / opts.rows.length;

  ctx.strokeStyle = ink.rule;
  ctx.fillStyle = ink.soft;
  ctx.font = MONO;
  ctx.textAlign = 'center';
  ctx.lineWidth = 1;
  const ticks = ticksFor(opts.from, opts.to, Math.max(2, Math.floor((right - left) / TICK_GAP)))
    .map((v) => ({ v, at: xOf(v) }))
    .sort((a, b) => a.at - b.at);
  let previous = -Infinity;
  for (const { v, at } of ticks) {
    if (at - previous < TICK_GAP) continue;
    previous = at;
    ctx.beginPath();
    ctx.moveTo(at + 0.5, top);
    ctx.lineTo(at + 0.5, bottom);
    ctx.stroke();
    ctx.fillText(String(v), at, size.h - 10);
  }
  if (opts.rest !== undefined) {
    const at = xOf(opts.rest);
    ctx.strokeStyle = ink.soft;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(at + 0.5, top - 6);
    ctx.lineTo(at + 0.5, bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillText('rest', at, top - 8);
  }

  const labelRight = left - Math.min(12, left / 2);
  opts.rows.forEach((row, i) => {
    const cy = top + rowH * (i + 0.5);
    ctx.font = LABEL;
    ctx.textAlign = 'right';
    ctx.fillStyle = row.strong ? ink.ink : ink.soft;
    ctx.fillText(row.label, labelRight, cy + 4, labelRight);
    if (row.value === undefined) {
      ctx.font = MONO;
      ctx.textAlign = 'left';
      ctx.fillText('no value', left + 4, cy + 4);
      return;
    }
    const from = xOf(opts.rest ?? opts.from);
    const to = xOf(row.value);
    const h = row.strong ? 12 : 8;
    ctx.fillStyle = row.color;
    ctx.globalAlpha = row.strong ? 1 : 0.85;
    ctx.fillRect(Math.min(from, to), cy - h / 2, Math.abs(to - from) || 1, h);
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(to, cy, row.strong ? 6 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = MONO;
    ctx.textAlign = 'left';
    ctx.fillStyle = row.strong ? ink.ink : ink.soft;
    ctx.fillText(row.value.toFixed(3), right + 10, cy + 4, size.w - right - 14);
  });
}

/** Subjects as a row of dots: each dot's lift, size and fill come from its pose. */
export function dots(
  ctx: CanvasRenderingContext2D,
  size: Size,
  ink: Ink,
  items: { lift: number; scale?: number; color?: string; alpha?: number }[],
  opts: { baseline?: number; range?: number } = {},
): void {
  const n = items.length;
  const gap = size.w / (n + 1);
  const base = size.h * (opts.baseline ?? 0.72);
  const range = size.h * (opts.range ?? 0.5);
  ctx.strokeStyle = ink.rule;
  ctx.beginPath();
  ctx.moveTo(gap / 2, base + 0.5);
  ctx.lineTo(size.w - gap / 2, base + 0.5);
  ctx.stroke();
  items.forEach((it, i) => {
    const cx = gap * (i + 1);
    const cy = base - it.lift * range;
    const r = Math.max(1, Math.min(gap * 0.35, 12) * (it.scale ?? 1));
    ctx.globalAlpha = it.alpha ?? 1;
    ctx.fillStyle = it.color ?? ink.ink;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

/** A time trace: each series drawn over the last `span` ms up to now, newest at the right. */
export function trace(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; w: number; h: number },
  ink: Ink,
  series: {
    color: string;
    /** NaN marks a sample with no value. */
    points: [number, number][];
    width?: number;
    dash?: number[];
    /** Draw each new value as a jump at the time it was sampled. */
    step?: boolean;
    /** Times nothing read the series, drawn dotted through the first sample back. */
    unread?: { from: number; to: number };
  }[],
  opts: { t: number; span: number; min?: number; max?: number; label?: string },
): void {
  const min = opts.min ?? 0;
  const max = opts.max ?? 1;
  const px = (t: number) => box.x + box.w - ((opts.t - t) / opts.span) * box.w;
  const py = (v: number) => box.y + box.h - ((v - min) / (max - min)) * box.h;
  ctx.strokeStyle = ink.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w, box.h);
  if (opts.label) {
    ctx.font = LABEL;
    ctx.fillStyle = ink.soft;
    ctx.textAlign = 'left';
    ctx.fillText(opts.label, box.x + 6, box.y + 16);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  const cap = ctx.lineCap;
  for (const s of series) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width ?? 2;
    // One path for each stretch read or not, so its dashes run on round every bend and up a jump.
    // Each stretch starts as far into its pattern as the line is long there, measured from the first
    // point given, so the dashes stay put as the window scrolls over a line that keeps its start.
    let path: Path2D | undefined;
    let dotted = false;
    let length = 0;
    const stroke = () => {
      if (path) ctx.stroke(path);
    };
    const segment = (x0: number, y0: number, x1: number, y1: number, unread: boolean) => {
      if (path === undefined || unread !== dotted) {
        stroke();
        dotted = unread;
        const dash = dotted ? [1.5, 3.5] : (s.dash ?? []);
        ctx.setLineDash(dash);
        ctx.lineDashOffset = length;
        ctx.lineCap = dash.length > 0 ? 'round' : cap;
        path = new Path2D();
        path.moveTo(x0, y0);
      }
      path.lineTo(x1, y1);
      length += Math.hypot(x1 - x0, y1 - y0);
    };
    s.points.forEach(([t, v], i) => {
      const prev = s.points[i - 1];
      if (prev === undefined || Number.isNaN(prev[1])) return;
      const window = s.unread;
      const gap = window && prev[0] < window.to && t > window.from ? window : undefined;
      const missing = Number.isNaN(v);
      if (missing && !gap) {
        stroke();
        path = undefined;
        return;
      }
      const [x0, y0, x1, y1] = [px(prev[0]), py(prev[1]), px(t), py(v)];
      if (s.step || gap) {
        const x = gap ? px(Math.max(prev[0], gap.from)) : x1;
        if (x > x0) segment(x0, y0, x, y0, false);
        if (gap && x1 > x) segment(x, y0, x1, y0, true);
        if (!missing && y0 !== y1) segment(x1, y0, x1, y1, !!gap && t < gap.to);
      } else {
        segment(x0, y0, x1, y1, false);
      }
      if (missing) {
        stroke();
        path = undefined;
      }
    });
    stroke();
    ctx.lineDashOffset = 0;
    ctx.lineCap = cap;
  }
  ctx.setLineDash([]);
  ctx.restore();
}

/** A stage label's width in the same font it is drawn in. */
export function labelWidth(ctx: CanvasRenderingContext2D, text: string, code = false): number {
  ctx.font = code ? MONO : LABEL;
  return ctx.measureText(text).width;
}

/** A text label on the stage. `code` sets it in the mono face, for an API name like `fade()`. */
export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'left',
  code = false,
): void {
  ctx.font = code ? MONO : LABEL;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

/**
 * A lamp lit to `level` (0 dark, 1 full, more glows past full), for a stage showing what a channel
 * drives: a dim rim always, so a dark lamp still reads as a lamp.
 */
export function lamp(
  ctx: CanvasRenderingContext2D,
  ink: Ink,
  x: number,
  y: number,
  r: number,
  level: number,
  color: string,
): void {
  const lit = Math.max(0, Math.min(1, level));
  const over = Math.max(0, Math.min(1, level - 1));
  ctx.globalAlpha = 0.12 + 0.88 * lit;
  ctx.fillStyle = color;
  // A shadow glows in the lamp's own color; a gradient to 'transparent' grays out on light paper.
  ctx.shadowColor = color;
  const { a, b } = ctx.getTransform();
  ctx.shadowBlur = lit > 0 ? r * (1.6 + over) * lit * Math.hypot(a, b) : 0;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ink.rule;
  ctx.lineWidth = 1;
  ctx.stroke();
}
