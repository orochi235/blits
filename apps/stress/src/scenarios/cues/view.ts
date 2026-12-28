import { GROUPS, groupOf } from './script';

const GAP = 4;
/** Space above the bars, and below them, where the strip of fader groups runs. */
const TOP = 8;
const FOOT = 22;
const STRIP = 6;

/** A strip of fixtures: height by level, lit in the cue's hue; the fader group each belongs to runs beneath. */
export function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  level: Float64Array,
  hue: Float64Array,
): void {
  const n = level.length;
  if (n === 0 || w <= 0 || h <= 0) return;
  const gap = Math.min(GAP, w / (2 * (n + 1)));
  const cw = (w - gap * (n + 1)) / n;
  // On a short canvas the insets shrink with it, so the bars always keep half the height.
  const scale = Math.min(1, h / (2 * (TOP + FOOT)));
  const top = TOP * scale;
  const bottom = h - FOOT * scale;
  const strip = STRIP * scale;
  for (let i = 0; i < n; i++) {
    const l = Math.max(0, Math.min(1, level[i] as number));
    const x = gap + i * (cw + gap);
    ctx.fillStyle = '#1b1e25';
    ctx.fillRect(x, top, cw, bottom - top);
    ctx.fillStyle = `hsl(${hue[i] as number} 85% ${20 + 45 * l}%)`;
    const bar = (bottom - top) * l;
    ctx.fillRect(x, bottom - bar, cw, bar);
    ctx.fillStyle = `hsl(${(groupOf(i) * 360) / GROUPS} 40% 50%)`;
    ctx.fillRect(x, bottom + strip, cw, strip);
  }
}
