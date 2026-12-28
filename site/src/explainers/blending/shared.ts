import { label, labelWidth, trace } from '../kit/draw';
import type { Ink } from '../kit/ink';

export interface Dot {
  i: number;
}

export const row = (n: number): Dot[] => Array.from({ length: n }, (_, i) => ({ i }));

/**
 * A trace on a fixed time axis, 0 to `duration` left to right, with a cursor at `t` and a dashed
 * line at each mark.
 */
export function timeline(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; w: number; h: number },
  ink: Ink,
  series: Parameters<typeof trace>[3],
  opts: {
    t: number;
    duration: number;
    min?: number;
    max?: number;
    label: string;
    marks?: { at: number; text: string }[];
  },
): void {
  trace(ctx, box, ink, series, {
    t: opts.duration,
    span: opts.duration,
    min: opts.min,
    max: opts.max,
    label: opts.label,
  });
  const px = (t: number) => Math.round(box.x + (t / opts.duration) * box.w) + 0.5;
  ctx.lineWidth = 1;
  const bottom = box.y + box.h;
  const firstBaseline = bottom - 8;
  const rows: { left: number; right: number }[][] = [];
  const captions: { text: string; left: number; y: number; code: boolean }[] = [];
  for (const m of opts.marks ?? []) {
    ctx.strokeStyle = ink.soft;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(px(m.at), box.y);
    ctx.lineTo(px(m.at), box.y + box.h);
    ctx.stroke();
    ctx.setLineDash([]);
    const code = /\(|^deadline$/.test(m.text);
    const width = labelWidth(ctx, m.text, code);
    const at = px(m.at);
    const edge = box.x + box.w;
    const side = at + 5 + width <= edge ? at + 5 : at - 5 - width;
    const left = Math.max(box.x, Math.min(side, edge - width));
    const right = left + width;
    let row = rows.find((used) =>
      used.every((other) => other.right + 4 <= left || right + 4 <= other.left),
    );
    if (!row) {
      row = [];
      rows.push(row);
    }
    row.push({ left, right });
    captions.push({ text: m.text, left, y: firstBaseline - rows.indexOf(row) * 16, code });
  }
  ctx.strokeStyle = ink.ink;
  ctx.beginPath();
  const cursor = px(opts.t);
  let from = box.y;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    if (row === undefined) continue;
    for (const { left, right } of row) {
      if (cursor < left - 2 || cursor > right + 2) continue;
      const baseline = firstBaseline - i * 16;
      const top = baseline - 14;
      if (top > from) {
        ctx.moveTo(cursor, from);
        ctx.lineTo(cursor, top);
      }
      from = Math.max(from, baseline + 2);
      break;
    }
  }
  if (bottom > from) {
    ctx.moveTo(cursor, from);
    ctx.lineTo(cursor, bottom);
  }
  ctx.stroke();
  for (const { text, left, y, code } of captions) {
    label(ctx, text, left, y, ink.soft, 'left', code);
  }
}

export const points = (history: { t: number; values: number[] }[], i: number): [number, number][] =>
  history.map((h) => [h.t, h.values[i] ?? 0]);

export const EASES = ['linear', 'ease-in', 'ease-out', 'ease-in-out'] as const;
