import { toHex } from '@msb235/blits';
import { fillTiles } from '@stress/paint';

/** Cells as a grid, each colored by its heat; `heat` is `HEAT` numbers per cell. */
export function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  heat: Float64Array,
  per: number,
): void {
  fillTiles(ctx, n, w, h, (i) => toHex(heat.subarray(i * per, (i + 1) * per), 0x14161a));
}
