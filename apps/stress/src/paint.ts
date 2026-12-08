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
