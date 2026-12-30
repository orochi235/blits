/** A line or held level from a packed point list, clipped to the clock that reads it. */
export interface PointPiece {
  readonly i: number;
  readonly a: number;
  readonly ya: number;
  readonly b: number;
  readonly yb: number;
  readonly from: number;
  readonly to: number;
}

/** The pieces the point evaluator can return, including constant extrapolation beside a jump. */
export function* pointPieces(
  points: readonly number[],
  start: number,
  end: number,
): IterableIterator<PointPiece> {
  const last = points.length - 4;
  const low = Math.fround(start);
  const high = Math.fround(end);
  for (let i = 0; i <= last; i += 2) {
    const a = points[i] as number;
    const ya = points[i + 1] as number;
    const b = points[i + 2] as number;
    const yb = points[i + 3] as number;
    if (a === b) {
      if (i === 0 && start < a) yield { i, a, ya, b, yb: ya, from: start, to: Math.min(end, a) };
      if (i === last && Math.fround(b) <= high)
        yield { i, a, ya: yb, b, yb, from: Math.min(end, Math.max(start, b)), to: end };
      continue;
    }
    if ((i > 0 && Math.fround(a) > high) || (i < last && Math.fround(b) < low)) continue;
    const from = i === 0 ? start : Math.min(end, Math.max(start, a));
    const to = i === last ? end : Math.max(start, Math.min(end, b));
    yield { i, a, ya, b, yb, from, to };
  }
}
