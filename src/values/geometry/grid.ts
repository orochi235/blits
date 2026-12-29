import { cellOf, edgeOf, units } from './grid-geometry.js';

/** A rounded distance on its inclusive boundary is within the ball. */
export const withinDistance = (distance: number, r: number): boolean => distance <= r;

const radiusBits = new DataView(new ArrayBuffer(8));

/** Steps to the neighboring nonnegative double in the requested direction. */
function adjacentSquared(step: -1 | 1): number {
  const low = radiusBits.getUint32(4) + step;
  radiusBits.setUint32(4, low);
  if (low < 0 || low > 0xffffffff) radiusBits.setUint32(0, radiusBits.getUint32(0) + step);
  return radiusBits.getFloat64(0);
}

/** The largest squared distance whose rounded square root is within the radius. */
export function squaredRadius(r: number): number {
  const squared = r >= 0 ? r * r : Number.NaN;
  if (!(squared > 0 && squared < Infinity)) return squared;
  radiusBits.setFloat64(0, squared);
  if (!withinDistance(Math.sqrt(squared), r)) {
    let limit = adjacentSquared(-1);
    while (!withinDistance(Math.sqrt(limit), r)) limit = adjacentSquared(-1);
    return limit;
  }
  while (withinDistance(Math.sqrt(adjacentSquared(1)), r)) {
    // The nearest squared radius can sit just below the last accepted double.
  }
  return adjacentSquared(-1);
}

/**
 * Positions side by side, `axes` numbers a place, `x`, then `y` and `z` where there are, and a
 * uniform grid over `x` and `y` built again at the first query after they move, so a ball finds the
 * places within it without visiting the rest. On 3 axes a cell holds every `z`, which the distance
 * test reads.
 */
export class Grid {
  xy: Float64Array = new Float64Array(0);
  /** Numbers a place: 1, 2 or 3. */
  axes = 2;
  /** How many places the list had. */
  n = 0;
  /** The cell size asked for, NaN for one from the spread; the grid widens it where the positions are spread too thin. */
  cell = Number.NaN;
  dirty = true;
  /** The grid as last built: its origin, cell size and shape. */
  x0 = 0;
  y0 = 0;
  size = 1;
  cols = 0;
  rows = 0;
  /** By cell, where its entries start in `order`, one past the last cell included. */
  starts = new Int32Array(1);
  order = new Int32Array(0);
  /** By place, the cell the last build put it in, -1 for none. */
  home = new Int32Array(0);
  /**
   * Places `put` moved out of their cell since the last build, which every query tests on their own
   * and skips in the cells, and by place whether it is one. Past a sixteenth of the places, the grid
   * is built again.
   */
  strays: number[] = [];
  stray = new Uint8Array(0);
  /** What the last `query` or `ring` found, the first `count` of it. */
  found = new Int32Array(64);
  count = 0;

  /**
   * Moves place `i` to (`x`, `y`, `z`) in `xy`, as many of them as there are axes, leaving the grid as
   * it is where the place keeps its cell.
   */
  put(i: number, x: number, y: number, z: number): void {
    const a = this.axes;
    this.xy[a * i] = x;
    if (a > 1) this.xy[a * i + 1] = y;
    if (a > 2) this.xy[a * i + 2] = z;
    if (this.dirty) return;
    if (this.cols === 0 || i >= this.home.length) {
      this.dirty = true;
      return;
    }
    const col = Math.floor(units(x, this.x0, this.size));
    const row = a === 1 ? 0 : Math.floor(units(y, this.y0, this.size));
    const c =
      col >= 0 && col < this.cols && row >= 0 && row < this.rows && (a < 3 || Number.isFinite(z))
        ? row * this.cols + col
        : -2;
    if (c === this.home[i] || this.stray[i] === 1) return;
    this.stray[i] = 1;
    this.strays.push(i);
    if (this.strays.length > Math.max(32, this.n >> 4)) this.dirty = true;
  }

  protected positioned(_i: number): boolean {
    return true;
  }

  private build(): void {
    this.dirty = false;
    for (const i of this.strays) this.stray[i] = 0;
    this.strays.length = 0;
    const xy = this.xy;
    const a = this.axes;
    const n = Math.min(this.n, Math.floor(xy.length / a));
    let x0 = Number.POSITIVE_INFINITY;
    let y0 = Number.POSITIVE_INFINITY;
    let x1 = Number.NEGATIVE_INFINITY;
    let y1 = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < n; i++) {
      if (!this.positioned(i)) continue;
      const x = xy[a * i] as number;
      const y = a > 1 ? (xy[a * i + 1] as number) : 0;
      if (!this.finite(i)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (!(x1 >= x0) || !(y1 >= y0)) {
      this.cols = 0;
      this.rows = 0;
      return;
    }
    const w = x1 - x0;
    const h = y1 - y0;
    const spread = (2 * Math.max(w, 1e-9) * Math.max(h, 1e-9)) / n;
    // Unasked, about two subjects a cell where they are spread evenly.
    let size = Number.isNaN(this.cell)
      ? a === 1
        ? 2 * (Math.max(w, 1e-9) / n)
        : Number.isFinite(spread)
          ? Math.sqrt(spread)
          : Math.sqrt(Math.max(w, 1e-9)) * Math.sqrt(Math.max(h, 1e-9)) * Math.sqrt(2 / n)
      : this.cell;
    size = Math.min(size, Number.MAX_VALUE);
    // At most about four cells a subject: a few far-flung positions would otherwise ask for millions.
    const most = 4 * n + 64;
    const across = () => Math.floor(units(x1, x0, size)) + 1;
    const down = () => Math.floor(units(y1, y0, size)) + 1;
    if (across() * down() > most) {
      const area = (w * h) / n;
      const wide = Number.isFinite(area) ? Math.sqrt(area) : Math.sqrt(w) * Math.sqrt(h / n);
      size = Math.min(Math.max(size, wide || 0, w / most + h / most), Number.MAX_VALUE);
    }
    const cols = across();
    const rows = down();
    this.x0 = x0;
    this.y0 = y0;
    this.size = size;
    this.cols = cols;
    this.rows = rows;
    const cells = cols * rows;
    if (this.starts.length < cells + 1) this.starts = new Int32Array(cells + 1);
    else this.starts.fill(0, 0, cells + 1);
    if (this.order.length < n) this.order = new Int32Array(n);
    if (this.home.length < n) {
      this.home = new Int32Array(n);
      this.stray = new Uint8Array(n);
    }
    this.home.fill(-1, n);
    const starts = this.starts;
    const order = this.order;
    // A position that is not a finite number is in no cell, and no ball finds it.
    for (let i = 0; i < n; i++) {
      const c = this.positioned(i) && this.finite(i) ? cellOf(xy, a, i, x0, y0, size, cols) : -1;
      this.home[i] = c;
      if (c >= 0) starts[c + 1] = (starts[c + 1] as number) + 1;
    }
    for (let c = 0; c < cells; c++)
      starts[c + 1] = (starts[c + 1] as number) + (starts[c] as number);
    const placed = starts[cells] as number;
    // Filled from each cell's end back to its start: `starts[c + 1]`, the end of cell c, ends at its start.
    for (let i = n - 1; i >= 0; i--) {
      const c = this.home[i] as number;
      if (c < 0) continue;
      const k = (starts[c + 1] as number) - 1;
      starts[c + 1] = k;
      order[k] = i;
    }
    for (let c = 0; c < cells; c++) starts[c] = starts[c + 1] as number;
    starts[cells] = placed;
  }

  /** Whether the registered coordinates are all finite. */
  finite(i: number): boolean {
    const { axes, xy } = this;
    const k = i * axes;
    return (
      Number.isFinite(xy[k]) &&
      (axes === 1 || Number.isFinite(xy[k + 1])) &&
      (axes < 3 || Number.isFinite(xy[k + 2]))
    );
  }

  private push(i: number, count: number): number {
    if (count === this.found.length) {
      const grown = new Int32Array(this.found.length * 2);
      grown.set(this.found);
      this.found = grown;
    }
    this.found[count] = i;
    return count + 1;
  }

  /** The squared distance from place `i` to (`cx`, `cy`, `cz`), over the axes there are. */
  d2(i: number, cx: number, cy: number, cz: number): number {
    const a = this.axes;
    const xy = this.xy;
    if (a === 2) {
      const dx = (xy[2 * i] as number) - cx;
      const dy = (xy[2 * i + 1] as number) - cy;
      return dx * dx + dy * dy;
    }
    const dx = (xy[a * i] as number) - cx;
    if (a === 1) return dx * dx;
    const dy = (xy[a * i + 1] as number) - cy;
    const dz = (xy[a * i + 2] as number) - cz;
    return dx * dx + dy * dy + dz * dz;
  }

  /** Distance from place `i` scaled before squaring, for radii whose squares overflow. */
  distance(i: number, x: number, y: number, z: number): number {
    const { axes, xy } = this;
    const k = axes * i;
    const dx = (xy[k] as number) - x;
    if (axes === 1) return Math.abs(dx);
    const dy = (xy[k + 1] as number) - y;
    return axes === 2 ? Math.hypot(dx, dy) : Math.hypot(dx, dy, (xy[k + 2] as number) - z);
  }

  /** Distance for a radius test, with an overflow-safe fallback for large coordinates. */
  radiusDistance(i: number, x: number, y: number, z: number, d2: number, r2: number): number {
    return d2 === r2 && (d2 === Infinity || d2 === 0) ? this.distance(i, x, y, z) : Math.sqrt(d2);
  }

  protected withinRadius(
    i: number,
    x: number,
    y: number,
    z: number,
    r: number,
    r2: number,
  ): boolean {
    if (!(r >= 0)) return false;
    const d2 = this.d2(i, x, y, z);
    if (r2 > 0 && r2 < Infinity) return d2 <= r2;
    if (r === Infinity) return this.finite(i);
    return withinDistance(this.radiusDistance(i, x, y, z, d2, r2), r);
  }

  /**
   * Leaves in `found` the places within `r` of (`x`, `y`, `z`), by the test `inside` makes, `r2`
   * being the inclusive squared cutoff: the cells the ball touches, and one more where an edge falls a hair from one. An
   * axis past those there are is not read.
   */
  query(x: number, y: number, z: number, r: number, r2 = squaredRadius(r)): number {
    if (this.dirty) this.build();
    this.count = 0;
    if (this.cols === 0 || !(r >= 0)) return 0;
    const cy = this.axes === 1 ? 0 : y;
    const size = this.size;
    const c0 = Math.max(0, edgeOf(x, r, this.x0, size, -1));
    const c1 = Math.min(this.cols - 1, edgeOf(x, r, this.x0, size, 1));
    const r0 = Math.max(0, edgeOf(cy, r, this.y0, size, -1));
    const r1 = Math.min(this.rows - 1, edgeOf(cy, r, this.y0, size, 1));
    const order = this.order;
    const starts = this.starts;
    const any = this.strays.length > 0;
    const flat = this.axes === 2 && r2 > 0 && r2 < Number.POSITIVE_INFINITY;
    const xy = this.xy;
    let count = 0;
    for (let row = r0; row <= r1 && c0 <= c1; row++) {
      const from = starts[row * this.cols + c0] as number;
      const to = starts[row * this.cols + c1 + 1] as number;
      for (let k = from; k < to; k++) {
        const i = order[k] as number;
        if (any && this.stray[i] === 1) continue;
        if (flat) {
          const dx = (xy[2 * i] as number) - x;
          const dy = (xy[2 * i + 1] as number) - cy;
          if (dx * dx + dy * dy <= r2) count = this.push(i, count);
        } else if (this.withinRadius(i, x, cy, z, r, r2)) count = this.push(i, count);
      }
    }
    for (const i of this.strays)
      if (this.withinRadius(i, x, cy, z, r, r2)) count = this.push(i, count);
    this.count = count;
    return count;
  }

  /**
   * Leaves in `found` the places beyond `r` of (`x`, `y`, `z`) and within a cell's width more, from
   * the cells that ring touches.
   */
  ring(x: number, y: number, z: number, r: number): number {
    if (this.dirty) this.build();
    this.count = 0;
    if (this.cols === 0 || !(r >= 0)) return 0;
    const a = this.axes;
    const cy = a === 1 ? 0 : y;
    const size = this.size;
    const out = r + size;
    const r2 = squaredRadius(r);
    const out2 = squaredRadius(out);
    const c0 = Math.max(0, edgeOf(x, out, this.x0, size, -1));
    const c1 = Math.min(this.cols - 1, edgeOf(x, out, this.x0, size, 1));
    const r0 = Math.max(0, edgeOf(cy, out, this.y0, size, -1));
    const r1 = Math.min(this.rows - 1, edgeOf(cy, out, this.y0, size, 1));
    const inRing = (i: number): boolean => {
      const d2 = this.d2(i, x, cy, z);
      if (r2 > 0 && out2 < Infinity) return d2 > r2 && d2 <= out2;
      if (r === Infinity || (out === Infinity && !this.finite(i))) return false;
      const d = this.radiusDistance(i, x, cy, z, d2, d2 === 0 ? r2 : out2);
      return d > r && withinDistance(d, out);
    };
    let count = 0;
    for (let row = r0; row <= r1; row++)
      for (let col = c0; col <= c1; col++) {
        // A cell wholly inside the ball holds nothing beyond it; on 3 axes a cell holds every z.
        if (a < 3 && r2 > 0 && r2 < Infinity) {
          const ax = this.x0 + col * size - x;
          const ay = this.y0 + row * size - cy;
          const farY = a === 1 ? 0 : Math.max(ay * ay, (ay + size) ** 2);
          if (Math.max(ax * ax, (ax + size) ** 2) + farY <= r2) continue;
        }
        const c = row * this.cols + col;
        for (let k = this.starts[c] as number; k < (this.starts[c + 1] as number); k++) {
          const i = this.order[k] as number;
          if (this.stray[i] === 1) continue;
          if (inRing(i)) count = this.push(i, count);
        }
      }
    for (const i of this.strays) if (inRing(i)) count = this.push(i, count);
    this.count = count;
    return count;
  }
}
