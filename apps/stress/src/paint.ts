import { toHex } from '@msb235/blits';

/** An ink pose as `#rrggbb`, laid over `under`. */
export function hex(pose: ArrayLike<number>, under = 0x14161a): string {
  return `#${toHex(pose, under).toString(16).padStart(6, '0')}`;
}

/** Cells per row and column so `n` equal cells fill `w` by `h` as squarely as they can. */
export function tiling(n: number, w: number, h: number): { cols: number; rows: number } {
  if (n <= 0) return { cols: 1, rows: 0 };
  const aspect = w > 0 && h > 0 ? w / h : 1;
  const rowsFor = (cols: number) => Math.ceil(n / cols);
  // The grid gets wider monotonically as columns increase, so only the two grids
  // straddling the canvas aspect ratio can have the squarest cells.
  let lo = 1;
  let hi = n;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (mid / rowsFor(mid) < aspect) lo = mid + 1;
    else hi = mid;
  }
  const distortion = (cols: number) => {
    const cell = (aspect * rowsFor(cols)) / cols;
    return Math.max(cell, 1 / cell);
  };
  const cols = lo > 1 && distortion(lo - 1) <= distortion(lo) ? lo - 1 : lo;
  return { cols, rows: rowsFor(cols) };
}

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

/**
 * Fills `w` by `h` with `n` tiles laid out by `tiling`, each in its `color` and meeting its
 * neighbors at one shared edge.
 */
export function fillTiles(
  ctx: Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect' | 'getTransform'>,
  n: number,
  w: number,
  h: number,
  color: (i: number) => string,
): void {
  const { cols, rows } = tiling(n, w, h);
  const { a, d } = ctx.getTransform();
  const xs = edges(cols, w, a);
  const ys = edges(rows, h, d);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = color(i);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = xs[col] as number;
    const top = ys[row] as number;
    ctx.fillRect(left, top, (xs[col + 1] as number) - left, (ys[row + 1] as number) - top);
  }
}
