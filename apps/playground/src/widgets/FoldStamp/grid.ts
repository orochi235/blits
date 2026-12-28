import { rampOf, STAMP_BG } from './stamp';

export interface GridStampOptions {
  cols: number;
  rows: number;
  /** One per cell, row by row; NaN draws an empty ring. */
  values: readonly number[];
  /** Width, in px. Default 128. */
  size?: number;
}

const PAD = 6 / 128;
/** The flattest a grid stamp gets, height over width, so a one-row stage still reads as a strip. */
const FLATTEST = 0.3;

/** A grid stamp's height for `size` wide: the stage's own proportions, no flatter than a strip, which
 *  a stage with no columns is. */
export const gridHeight = (cols: number, rows: number, size: number) =>
  Math.round(size * Math.max(FLATTEST, cols > 0 ? rows / cols : 0));

/** A stage as a standalone SVG document: a dot per subject in its place, shaded by its value from
 *  the lowest to the highest in the stamps' ramp, glowing as the fold stamps do. */
export function gridSvg({ cols, rows, values, size = 128 }: GridStampOptions): string {
  const w = size;
  const h = gridHeight(cols, rows, size);
  let lo = Infinity;
  let hi = -Infinity;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    lo = Math.min(lo, value);
    hi = Math.max(hi, value);
  }
  // Halve the operands only when their difference cannot fit in a finite number.
  const scale = hi > lo && !Number.isFinite(hi - lo) ? 0.5 : 1;
  lo *= scale;
  hi *= scale;
  const pad = PAD * size;
  const pitch = Math.min((w - 2 * pad) / cols, (h - 2 * pad) / rows);
  const r = pitch * 0.38;
  const ring = (r * 0.8).toFixed(3);
  const stroke = Math.min(1, r * 0.4).toFixed(3);
  const x0 = (w - pitch * cols) / 2 + pitch / 2;
  const y0 = (h - pitch * rows) / 2 + pitch / 2;
  const ramp = rampOf('cool');
  const dots = values
    .map((v, i) => {
      const cx = (x0 + (i % cols) * pitch).toFixed(1);
      const cy = (y0 + Math.floor(i / cols) * pitch).toFixed(1);
      if (!Number.isFinite(v))
        return `<circle cx="${cx}" cy="${cy}" r="${ring}" fill="none" stroke="#45596a" stroke-width="${stroke}"/>`;
      const t = hi > lo ? (v * scale - lo) / (hi - lo) : 0;
      return `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(3)}" fill="${ramp(t)}"/>`;
    })
    .join('');
  const radius = (8 / 128) * size;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
    `<filter id="g" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${(1.2 * size) / 128}"/></filter>` +
    `<rect width="${w}" height="${h}" rx="${radius}" fill="${STAMP_BG}"/>` +
    `<g filter="url(#g)">${dots}</g>${dots}</svg>`
  );
}

export const gridUrl = (options: GridStampOptions) =>
  `data:image/svg+xml,${encodeURIComponent(gridSvg(options))}`;
