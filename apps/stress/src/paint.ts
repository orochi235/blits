import { toHex } from '@msb235/blits';

/** An ink pose as `#rrggbb`, laid over `under`. */
export function hex(pose: ArrayLike<number>, under = 0x14161a): string {
  return css(toHex(pose, under));
}

const css = (rgb: number) => `#${rgb.toString(16).padStart(6, '0')}`;

type TileCanvas = Pick<
  CanvasRenderingContext2D,
  'fillStyle' | 'fillRect' | 'getTransform' | 'putImageData'
> & {
  createImageData(width: number, height: number): ImageData;
};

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
 * Where the tiles along one axis meet, in device pixels: on whole device pixels, so no seam shows. An
 * axis with more tiles than device pixels keeps its exact edges, since snapping would leave some
 * tiles no size at all.
 */
function edges(count: number, length: number): Float64Array {
  const pitch = length / count;
  return Float64Array.from({ length: count + 1 }, (_, k) =>
    pitch >= 1 ? Math.round(k * pitch) : k * pitch,
  );
}

/**
 * Fills `w` by `h` with `n` tiles laid out by `tiling`, each in its `color` and meeting its
 * neighbors at one shared edge.
 */
export function fillTiles(
  ctx: TileCanvas,
  n: number,
  w: number,
  h: number,
  color: (i: number) => number,
): void {
  const { cols, rows } = tiling(n, w, h);
  const { a, d } = ctx.getTransform();
  const width = w * a;
  const height = h * d;
  if (!n || width <= 0 || height <= 0) return;
  const xs = edges(cols, width);
  const ys = edges(rows, height);
  if (cols > width || rows > height) {
    const pw = Math.round(width);
    const ph = Math.round(height);
    if (pw && ph) blendTiles(ctx, n, cols, pw, ph, xs, ys, color);
    return;
  }
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = css(color(i));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = xs[col] as number;
    const top = ys[row] as number;
    ctx.fillRect(
      left / a,
      top / d,
      ((xs[col + 1] as number) - left) / a,
      ((ys[row + 1] as number) - top) / d,
    );
  }
}

/** Rasterizes a partition on the cleared canvas, rounding once after summing coverage. */
function blendTiles(
  ctx: TileCanvas,
  n: number,
  cols: number,
  width: number,
  height: number,
  xs: Float64Array,
  ys: Float64Array,
  color: (i: number) => number,
): void {
  const sums = new Float64Array(width * height * 4);
  for (let i = 0; i < n; i++) {
    const rgb = color(i);
    const r = rgb >> 16;
    const g = (rgb >> 8) & 255;
    const b = rgb & 255;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = xs[col] as number;
    const right = xs[col + 1] as number;
    const top = ys[row] as number;
    const bottom = ys[row + 1] as number;
    const xEnd = Math.min(width, Math.ceil(right));
    const yEnd = Math.min(height, Math.ceil(bottom));
    for (let y = Math.floor(top); y < yEnd; y++) {
      const dy = Math.min(y + 1, bottom) - Math.max(y, top);
      for (let x = Math.floor(left); x < xEnd; x++) {
        const area = dy * (Math.min(x + 1, right) - Math.max(x, left));
        const p = (y * width + x) * 4;
        sums[p] = (sums[p] as number) + r * area;
        sums[p + 1] = (sums[p + 1] as number) + g * area;
        sums[p + 2] = (sums[p + 2] as number) + b * area;
        sums[p + 3] = (sums[p + 3] as number) + area;
      }
    }
  }
  const image = ctx.createImageData(width, height);
  for (let p = 0; p < sums.length; p += 4) {
    const area = sums[p + 3] as number;
    if (area === 0) continue;
    image.data[p] = (sums[p] as number) / area;
    image.data[p + 1] = (sums[p + 1] as number) / area;
    image.data[p + 2] = (sums[p + 2] as number) / area;
    image.data[p + 3] = area * 255;
  }
  ctx.putImageData(image, 0, 0);
}
