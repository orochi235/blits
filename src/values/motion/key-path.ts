import type { Curve } from './easing/easing.js';

/**
 * A stop's handles on one vector channel: where the curve leaves it toward the next stop (`out`)
 * and arrives at it from the one before (`in`), each an offset from the stop's own value, as a
 * path's control points are. A side left out is the stop itself, so a segment with neither
 * handle runs straight.
 *
 * @category patch
 */
export interface KeyHandles {
  readonly in?: readonly number[];
  readonly out?: readonly number[];
}

/**
 * How a vector track's speed is set along its stops: `'stop'` covers the same distance in each
 * equal share of a segment's time, so its easing alone shapes the speed; `'path'` also ignores the
 * phases of the stops between the first and last, and travels the whole path at one speed under
 * the track's easing, as SMIL's `calcMode="paced"` does. Unset, a curved segment moves along its
 * curve's own parameter, which speeds up where the handles are far apart.
 *
 * @category patch
 */
export type KeyPace = 'stop' | 'path';

/** Uniform subdivisions of a paced curve, split further at possible cusps. */
export const SAMPLES = 64;

/** One segment of a path track, into the stop at its index: its two control points where it bends. */
interface Span {
  /** The control points, absolute, or null where the segment runs straight. */
  c1: Float64Array | null;
  c2: Float64Array | null;
  /** Arc-length approximation for each parameter interval of a curve. */
  arc: Arc | null;
  len: number;
  start?: Float64Array;
  end?: Float64Array;
}

interface Arc {
  ts: number[];
  lengths: Float64Array;
  /** Endpoint speeds, in units of each interval’s length per unit of its local parameter. */
  left: Float64Array;
  right: Float64Array;
}

/** A vector track's stops as a path, built once at `keys()`. */
export interface KeyPath {
  axes: number;
  /** Per stop of the track, the segment into it; index 0 has none. */
  spans: (Span | null)[];
  /** The path's length to each stop. */
  to: Float64Array;
  /** The first and last spans whose length advances the cumulative path length. */
  firstMoving: number;
  lastMoving: number;
  pace: KeyPace | undefined;
  /** The track's own easing, which a `'path'` pace travels by. */
  ease: Curve | undefined;
  /** The handles its stops were given, for `pathFrom`. */
  handles: readonly (KeyHandles | undefined)[];
}

const numbers = (v: unknown, axes: number): v is readonly number[] =>
  Array.isArray(v) && v.length === axes && v.every((x) => typeof x === 'number');

/**
 * The path a track's stops make, or null where they are not one: stops of one length of numbers,
 * with a handle on at least one or a pace given, or with `always` whatever their handles and pace.
 */
export function pathOf(
  values: readonly unknown[],
  handles: readonly (KeyHandles | undefined)[],
  pace: KeyPace | undefined,
  ease: Curve | undefined,
  always = false,
): KeyPath | null {
  if (!always && pace === undefined && handles.every((h) => h === undefined)) return null;
  const first = values[0];
  if (!Array.isArray(first)) return null;
  const axes = first.length;
  if (!values.every((v) => numbers(v, axes))) return null;
  const spans: (Span | null)[] = [null];
  for (let k = 1; k < values.length; k++)
    spans.push(
      spanOf(
        values[k - 1] as readonly number[],
        values[k] as readonly number[],
        handles[k - 1]?.out,
        handles[k]?.in,
      ),
    );
  return { axes, spans, ...lengthsTo(spans), pace, ease, handles };
}

/**
 * `path` as a subject leaving `base` travels it: from there into the stop at index `next`, by that
 * stop's own `in` handle, then on as before. Null where `base` is no array of as many numbers.
 */
export function pathFrom(
  path: KeyPath,
  base: unknown,
  values: readonly unknown[],
  next: number,
): KeyPath | null {
  if (!numbers(base, path.axes)) return null;
  const spans: (Span | null)[] = [null];
  if (next < values.length) {
    spans.push(spanOf(base, values[next] as readonly number[], undefined, path.handles[next]?.in));
    for (let k = next + 1; k < path.spans.length; k++) spans.push(path.spans[k] as Span);
  }
  return { ...path, spans, ...lengthsTo(spans) };
}

function spanOf(
  a: readonly number[],
  b: readonly number[],
  out: readonly number[] | undefined,
  inn: readonly number[] | undefined,
): Span {
  return out === undefined && inn === undefined
    ? straight(a, b)
    : curved(a, b, offset(a, out, a.length), offset(b, inn, a.length));
}

/** The length of a path up to each of its stops. */
function lengthsTo(
  spans: readonly (Span | null)[],
): Pick<KeyPath, 'to' | 'firstMoving' | 'lastMoving'> {
  const to = new Float64Array(spans.length);
  let firstMoving = 0;
  let lastMoving = 0;
  for (let k = 1; k < spans.length; k++) {
    const from = to[k - 1] as number;
    to[k] = from + (spans[k] as Span).len;
    if ((to[k] as number) > from) {
      firstMoving ||= k;
      lastMoving = k;
    }
  }
  return { to, firstMoving, lastMoving };
}

function offset(
  p: readonly number[],
  h: readonly number[] | undefined,
  axes: number,
): Float64Array {
  const c = Float64Array.from(p);
  if (h !== undefined) for (let a = 0; a < axes; a++) c[a] = (c[a] as number) + (h[a] ?? 0);
  return c;
}

function straight(a: readonly number[], b: readonly number[]): Span {
  return { c1: null, c2: null, arc: null, len: distance(a, b) };
}

function distance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = (b[i] as number) - (a[i] as number);
    s += d * d;
  }
  return Math.sqrt(s);
}

function curved(
  a: readonly number[],
  b: readonly number[],
  c1: Float64Array,
  c2: Float64Array,
): Span {
  const arc = arcOf(a, c1, c2, b);
  return {
    c1,
    c2,
    arc,
    len: arc.lengths[arc.ts.length - 1] as number,
    start: unitToward(a, c1, c2, b),
    end: unitToward(b, c2, c1, a, -1),
  };
}

/**
 * Integrate speed once per interval, then approximate the distance within it by a monotone
 * cubic with the actual endpoint speeds. Splitting at a zero of any nonconstant derivative
 * component that can contain a cusp keeps the speed smooth on either side of the cusp.
 */
function arcOf(
  a: readonly number[],
  c1: Float64Array,
  c2: Float64Array,
  b: readonly number[],
): Arc {
  const coeffs = a.map((x, i) => {
    const d0 = 3 * ((c1[i] as number) - x);
    const d1 = 3 * ((c2[i] as number) - (c1[i] as number));
    const d2 = 3 * ((b[i] as number) - (c2[i] as number));
    return [d2 - 2 * d1 + d0, 2 * (d1 - d0), d0] as const;
  });
  const speed = (t: number) => {
    let squares = 0;
    for (const [q, l, c] of coeffs) {
      const v = (q * t + l) * t + c;
      squares += v * v;
    }
    return Math.sqrt(squares);
  };
  const ts = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  // Every cusp is a root on any axis with a nonzero derivative polynomial.
  const axis = coeffs.find(([q, l, c]) => q !== 0 || l !== 0 || c !== 0);
  if (axis !== undefined) {
    for (const t of roots(...axis)) if (t > 0 && t < 1 && !ts.includes(t)) ts.push(t);
    ts.sort((x, y) => x - y);
  }
  const lengths = new Float64Array(ts.length);
  const left = new Float64Array(ts.length);
  const right = new Float64Array(ts.length);
  let v0 = speed(0);
  for (let i = 1; i < ts.length; i++) {
    const t0 = ts[i - 1] as number;
    const t1 = ts[i] as number;
    const half = (t1 - t0) / 2;
    const mid = (t0 + t1) / 2;
    // Three-point Gauss–Legendre quadrature on this interval.
    const offset = half * Math.sqrt(3 / 5);
    const mean = (5 * (speed(mid - offset) + speed(mid + offset)) + 8 * speed(mid)) / 18;
    lengths[i] = (lengths[i - 1] as number) + 2 * half * mean;
    const v1 = speed(t1);
    const scale = Math.max(mean, (v0 + v1) / 3);
    if (scale > 0) {
      left[i] = v0 / scale;
      right[i] = v1 / scale;
    }
    v0 = v1;
  }
  return { ts, lengths, left, right };
}

function roots(q: number, l: number, c: number): number[] {
  if (q === 0) return l === 0 ? [] : [-c / l];
  const discriminant = l * l - 4 * q * c;
  if (discriminant < 0) return [];
  const turn = -(l + (l < 0 ? -1 : 1) * Math.sqrt(discriminant)) / 2;
  return turn === 0 ? [0] : [turn / q, c / turn];
}

/** The normalized direction of the first noncoincident control point. */
function unitToward(
  at: ArrayLike<number>,
  first: ArrayLike<number>,
  second: ArrayLike<number>,
  last: ArrayLike<number>,
  sign = 1,
): Float64Array {
  for (const point of [first, second, last]) {
    const length = distance(at, point);
    if (length > 0)
      return Float64Array.from(at, (x, i) => (sign * ((point[i] as number) - x)) / length);
  }
  return new Float64Array(at.length);
}

/** The cubic Bézier from `a` through `c1`, `c2` to `b` at parameter `t`, into `out`. */
function cubic(
  a: ArrayLike<number>,
  c1: ArrayLike<number>,
  c2: ArrayLike<number>,
  b: ArrayLike<number>,
  t: number,
  out: { [i: number]: number; length: number },
): void {
  const s = 1 - t;
  const w0 = s * s * s;
  const w1 = 3 * s * s * t;
  const w2 = 3 * s * t * t;
  const w3 = t * t * t;
  for (let i = 0; i < out.length; i++)
    out[i] =
      w0 * (a[i] as number) +
      w1 * (c1[i] as number) +
      w2 * (c2[i] as number) +
      w3 * (b[i] as number);
}

/** The parameter at which a curved span has covered `s` of its length. */
function paramAt({ ts, lengths, left, right }: Arc, s: number): number {
  if (s <= 0) return 0;
  let lo = 0;
  let hi = ts.length - 1;
  if (s >= (lengths[hi] as number)) return 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((lengths[mid] as number) <= s) lo = mid;
    else hi = mid;
  }
  const l0 = lengths[lo] as number;
  const l1 = lengths[hi] as number;
  const t0 = ts[lo] as number;
  const t1 = ts[hi] as number;
  if (s === l0) return t0;
  const share = (s - l0) / (l1 - l0);
  const a = left[hi] as number;
  const b = right[hi] as number;
  const q = 3 - 2 * a - b;
  const c = a + b - 2;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 32; i++) {
    const u = (low + high) / 2;
    const distance = ((c * u + q) * u + a) * u;
    if (distance < share) low = u;
    else high = u;
  }
  return t0 + (t1 - t0) * ((low + high) / 2);
}

/**
 * Where segment `k` of `path`, from `a` to `b`, is `eased` of the way along: by its curve's
 * parameter, or by its length under a pace.
 */
export function alongSpan(
  path: KeyPath,
  k: number,
  a: readonly number[],
  b: readonly number[],
  eased: number,
): number[] {
  const span = path.spans[k] as Span;
  const out = new Array<number>(path.axes);
  if (span.c1 === null || span.c2 === null || span.arc === null) {
    for (let i = 0; i < path.axes; i++)
      out[i] = (a[i] as number) + ((b[i] as number) - (a[i] as number)) * eased;
    return out;
  }
  if (path.pace !== undefined && (eased < 0 || eased > 1)) {
    const start = eased < 0;
    const edge = start ? a : b;
    const direction = (start ? span.start : span.end) as Float64Array;
    const extra = (start ? eased : eased - 1) * span.len;
    for (let i = 0; i < out.length; i++)
      out[i] = (edge[i] as number) + (direction[i] as number) * extra;
  } else {
    const t = path.pace === undefined ? eased : paramAt(span.arc, eased * span.len);
    cubic(a, span.c1, span.c2, b, t, out);
  }
  return out;
}

/**
 * Which way segment `k` of `path`, from `a` to `b`, heads `eased` of the way along, as `alongSpan`
 * places it, into `out`: all zero where the whole of it stands still. Where only its curve stops for
 * a moment, the way it was heading just before, with `back` and past its start, else just after.
 */
export function tangentAt(
  path: KeyPath,
  k: number,
  a: readonly number[],
  b: readonly number[],
  eased: number,
  back: boolean,
  out: number[],
): number[] {
  const span = path.spans[k] as Span;
  const n = path.axes;
  if (span.c1 === null || span.c2 === null || span.arc === null) {
    for (let i = 0; i < n; i++) out[i] = (b[i] as number) - (a[i] as number);
    return out;
  }
  const t = path.pace === undefined ? eased : paramAt(span.arc, eased * span.len);
  const c1 = span.c1;
  const c2 = span.c2;
  // Its derivatives in turn, less a factor each, until one is not zero.
  for (let order = 1; order <= 3; order++) {
    for (let i = 0; i < n; i++) {
      const d0 = (c1[i] as number) - (a[i] as number);
      const d1 = (c2[i] as number) - (c1[i] as number);
      const d2 = (b[i] as number) - (c2[i] as number);
      const s = 1 - t;
      out[i] =
        order === 1
          ? s * s * d0 + 2 * s * t * d1 + t * t * d2
          : order === 2
            ? s * (d1 - d0) + t * (d2 - d1)
            : d2 - 2 * d1 + d0;
    }
    if (still(out)) continue;
    // Just before a stop the first derivative points against the second.
    if (order === 2 && (back ? t > 0 : t >= 1))
      for (let i = 0; i < n; i++) out[i] = -(out[i] as number);
    return out;
  }
  return out;
}

/** Whether a direction is all zero. */
export function still(v: ArrayLike<number>): boolean {
  for (let i = 0; i < v.length; i++) if (v[i] !== 0) return false;
  return true;
}

/** Where `spotAt` leaves its answer: a segment, and how far along it by length. */
export const spot = { k: 0, f: 0 };

/** Finds `eased` of the way along the whole of `path` by length, into `spot`. */
export function spotAt(path: KeyPath, eased: number): void {
  const { to } = path;
  const n = to.length;
  const s = eased * (to[n - 1] as number);
  let k = path.firstMoving || 1;
  const last = path.lastMoving || 1;
  while (k < last && (to[k] as number) < s) k++;
  const from = to[k - 1] as number;
  const len = (to[k] as number) - from;
  spot.k = k;
  spot.f = len > 0 ? (s - from) / len : 0;
}

/**
 * How far a path moves on each axis per unit of the easing it runs under as it leaves its first
 * stop, `value` giving each stop's: its whole length under a `'path'` pace, its first segment's
 * under `'stop'`, and the curve's own start with no pace.
 */
export function pathStart(path: KeyPath, value: (k: number) => readonly number[]): number[] {
  const { pace, spans, to, axes } = path;
  const out = new Array<number>(axes).fill(0);
  let k = 1;
  if (pace === 'path') k = path.firstMoving || 1;
  const len = pace === 'path' ? (to[to.length - 1] as number) : (to[k] as number);
  if (len === 0) return out;
  const a = value(k - 1);
  const b = value(k);
  const { c1 } = spans[k] as Span;
  if (pace === undefined) {
    for (let i = 0; i < axes; i++)
      out[i] =
        c1 === null
          ? (b[i] as number) - (a[i] as number)
          : 3 * ((c1[i] as number) - (a[i] as number));
    return out;
  }
  tangentAt(path, k, a, b, 0, false, out);
  const norm = distance(out, new Float64Array(axes));
  for (let i = 0; i < axes; i++) out[i] = norm === 0 ? 0 : ((out[i] as number) * len) / norm;
  return out;
}
