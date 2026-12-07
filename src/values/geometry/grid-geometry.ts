export function cellOf(
  xy: Float64Array,
  a: number,
  i: number,
  x0: number,
  y0: number,
  size: number,
  cols: number,
): number {
  const x = xy[a * i] as number;
  const y = a > 1 ? (xy[a * i + 1] as number) : 0;
  return Math.floor(units(x, x0, size)) + Math.floor(units(y, y0, size)) * cols;
}

/** Distance from the grid origin in cells, without overflowing the span first. */
export function units(x: number, origin: number, size: number): number {
  const delta = x - origin;
  return Number.isFinite(delta) ? delta / size : x / size - origin / size;
}

/** A conservative cell bound for the rounded distance test at a ball's edge. */
export function edgeOf(
  center: number,
  radius: number,
  origin: number,
  size: number,
  side: number,
): number {
  const pad = 4 * Number.EPSILON * Math.max(Math.abs(center), radius) + Math.sqrt(Number.MIN_VALUE);
  const u = units(center + side * (radius + pad), origin, size);
  const c = Math.floor(u);
  if (side < 0) return u - c < 1e-6 ? c - 1 : c;
  return c + 1 - u < 1e-6 ? c + 1 : c;
}
