import { hex, tiling } from '@stress/paint';

/**
 * Where the tiles along one axis meet, in canvas units: on whole device pixels, so no seam shows. An
 * axis with more tiles than device pixels keeps its exact edges, since snapping would leave some
 * tiles no size at all.
 */
function edges(count: number, length: number, scale: number): Float64Array {
  const pitch = length / count;
  const snap = pitch * scale >= 1;
  return Float64Array.from({ length: count + 1 }, (_, k) =>
    snap ? Math.round(k * pitch * scale) / scale : k * pitch,
  );
}

/** Cells as a grid, each colored by its heat; `heat` is `HEAT` numbers per cell. */
export function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  heat: Float64Array,
  per: number,
): void {
  const { cols, rows } = tiling(n, w, h);
  const { a, d } = ctx.getTransform();
  const xs = edges(cols, w, a);
  const ys = edges(rows, h, d);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = hex(heat.subarray(i * per, (i + 1) * per));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = xs[col] as number;
    const top = ys[row] as number;
    ctx.fillRect(left, top, (xs[col + 1] as number) - left, (ys[row + 1] as number) - top);
  }
}
