import { fillTiles } from '@stress/paint';

/** The lowest and highest reading the fallback view has seen. */
export interface Range {
  lo: number;
  hi: number;
}

/** A range that has seen nothing yet, for the start of a run. */
export const createRange = (): Range => ({
  lo: Number.POSITIVE_INFINITY,
  hi: Number.NEGATIVE_INFINITY,
});

/** Draws a reading that isn't a number, which no gray can stand for. */
const INVALID = '#c33';

/**
 * Fallback view: draws every number `read` wrote as a gray square, scaled to the range seen so
 * far. Widens `range` to take in `values`.
 */
export function drawGrid(
  ctx: Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect' | 'getTransform'>,
  values: Float64Array,
  w: number,
  h: number,
  range: Range,
): void {
  const n = values.length;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < range.lo) range.lo = v;
    if (v > range.hi) range.hi = v;
  }
  const { lo, hi } = range;
  const scale = Number.isFinite(hi - lo) ? 1 : 0.5;
  const low = lo * scale;
  const span = hi > lo ? hi * scale - low : 1;
  fillTiles(ctx, n, w, h, (i) => {
    const v = values[i] as number;
    if (!Number.isFinite(v)) return INVALID;
    const g = Math.round(255 * ((v * scale - low) / span));
    return `rgb(${g} ${g} ${g})`;
  });
}
