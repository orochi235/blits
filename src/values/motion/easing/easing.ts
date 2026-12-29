import { clampWeight } from '../../../engine/time/clock.js';
import { refuse } from '../../../refuse.js';
import { shared } from '../../../shared.js';
import type { Easing, LinearPoint } from '../../../types.js';
import { type PennerName, penner } from './penner.js';

/**
 * The function an easing stands for, a curve on 0..1.
 *
 * @category patch
 */
export type Curve = (u: number) => number;

const linear: Curve = (u) => u;

/** The kinds of curve that pack as numbers, each the first number of its pack. */
export const CURVES = { straight: 0, bezier: 1, steps: 2, points: 3 } as const;

/** Width of a curve's numbers: a kind, then what the kind needs, padded with 0. */
export const CURVE_WIDTH = 5;

const starts = shared<Curve, number>('curve-start@1');
starts.set(linear, 1);

const packed = shared<Curve, number[]>('curve-pack@1');

function pack(c: Curve, ...nums: number[]): Curve {
  packed.set(c, [...nums, 0, 0, 0, 0, 0].slice(0, CURVE_WIDTH));
  return c;
}

/**
 * A curve as numbers for the GPU: `[0]` for none or linear, `[1, x1, y1, x2, y2]` for a bezier,
 * `[2, n, add, more]` for steps (`add` 1 where the first step is taken at 0, and `n + more` the
 * jumps it makes), each padded to `CURVE_WIDTH`. A `linear` easing is `[3, from, count]` padded so,
 * then its `count` points as input, output pairs, `from` numbers after the 3. Moving the points
 * can use the next slot for the high 16 bits of the offset. Undefined for a plain function.
 */
export function curveData(c: Curve | undefined): readonly number[] | undefined {
  return c === undefined ? packed.get(linear) : packed.get(c);
}

/** Whether a segment eased by `c` runs in a straight line: no easing, or `linear`. */
export function straight(c: Curve | undefined): boolean {
  return c === undefined || curveData(c)?.[0] === CURVES.straight;
}

/** One coordinate of a bezier from 0 to 1 past `p1` and `p2`, as its cubic's three factors. */
function cubic(p1: number, p2: number): readonly [a: number, b: number, c: number] {
  const c = 3 * p1;
  const b = 3 * (p2 - p1) - c;
  return [1 - c - b, b, c];
}

/** Where along a bezier, `t` of 0..1, its x is at `u` between 0 and 1, by x's three factors. */
function bezierAt(ax: number, bx: number, cx: number, u: number): number {
  let lo = 0;
  let hi = 1;
  let t = u;
  for (let i = 0; i < 8; i++) {
    const err = ((ax * t + bx) * t + cx) * t - u;
    if (err === 0) return t;
    if (err < 0) lo = t;
    else hi = t;
    const next = t - err / ((3 * ax * t + 2 * bx) * t + cx);
    if (!(next > lo && next < hi)) break;
    // The parameter error controls y, even where x has almost no slope.
    if (Math.abs(next - t) <= 1e-8) return next;
    t = next;
  }
  while (hi - lo > 1e-8) {
    const mid = (lo + hi) / 2;
    if (((ax * mid + bx) * mid + cx) * mid < u) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** A CSS `cubic-bezier`: solves x(t) = u for t, then reads y(t). */
function bezier(x1: number, y1: number, x2: number, y2: number): Curve {
  const [ax, bx, cx] = cubic(x1, x2);
  const [ay, by, cy] = cubic(y1, y2);
  const made = pack(
    (u) => {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      const t = bezierAt(ax, bx, cx, u);
      return ((ay * t + by) * t + cy) * t;
    },
    CURVES.bezier,
    x1,
    y1,
    x2,
    y2,
  );
  starts.set(made, bezierStart(x1, y1, x2, y2));
  return made;
}

pack(linear, CURVES.straight);

/** The easings CSS names. */
export const named: Record<
  Exclude<Easing, object | PennerName | ((u: number) => number)>,
  Curve
> = {
  linear,
  ease: bezier(0.25, 0.1, 0.25, 1),
  'ease-in': bezier(0.42, 0, 1, 1),
  'ease-out': bezier(0, 0, 0.58, 1),
  'ease-in-out': bezier(0.42, 0, 0.58, 1),
};

const built = new WeakMap<object, Curve>();

/** Each `steps` curve's count of steps. */
const stepped = shared<Curve, number>('curve-steps@1');

/** How many steps a curve takes, for one built from `steps`; undefined for any other. */
export function stepsOf(c: Curve): number | undefined {
  return stepped.get(c);
}

const piecewise = shared<Curve, readonly number[]>('curve-points@1');

/** Input breakpoints of a CSS linear easing. */
export function pointsOf(c: Curve): readonly number[] | undefined {
  return piecewise.get(c);
}

const plateaus = shared<Curve, number>('curve-plateau@1');

/** The first progress at which an easing stays at 1 through the end of a tween. */
export function lastStepOf(c: Curve | undefined): number {
  const data = c === undefined ? undefined : packed.get(c);
  if (data?.[0] !== CURVES.steps) return c === undefined ? 1 : (plateaus.get(c) ?? 1);
  const n = data[1] as number;
  return (n + (data[3] as number) - (data[2] as number)) / n;
}

/** A bezier's slope at u = 0: dy/dx as t leaves 0, by the first control point that moves x. */
function bezierStart(x1: number, y1: number, x2: number, y2: number): number {
  if (x1 > 0) return y1 / x1;
  if (y1 !== 0) return y1 > 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (x2 > 0) return y2 / x2;
  if (y2 !== 0) return y2 > 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  return 1;
}

/** What an easing's own arithmetic may leave where it means 0. */
const NOISE = 8 * Number.EPSILON;

/**
 * How fast a curve leaves 0, for bending a retarget to the speed the subject had: an infinity, of
 * the jump's sign, where the curve jumps or leaves vertically, so no finite bend can match it, and 0
 * where it leaves at rest. A plain function's is worked out once, since a retarget asks every frame.
 */
export function startSlope(c: Curve): number {
  const known = starts.get(c);
  if (known !== undefined) return known;
  const v = c(1e-9);
  // One reading cannot tell a steep start from a jump, so a second is taken nearer 0. A slope's
  // shrinks with the distance; a jump's stays put, and a vertical start's shrinks more slowly.
  const size = Math.abs(v);
  const near = c(1e-12) * Math.sign(v);
  let slope = v / 1e-9;
  if (near > 1.2e-3 * size + NOISE) slope = Math.sign(v) * Number.POSITIVE_INFINITY;
  else {
    // A start at rest shrinks faster than the distance, and as fast again further out, where one
    // settling to a slope shrinks more slowly the nearer it is. Too small to tell near 0, it is told
    // from further out alone.
    const outside = c(1e-6);
    const far = outside * Math.sign(v || outside);
    const rests =
      1e-3 * size > 2 * NOISE
        ? near < 0.99e-3 * size - NOISE && near * far <= 1.01 * size * size
        : size < 0.8e-3 * far - NOISE;
    if (rests) slope = 0;
  }
  starts.set(c, slope);
  return slope;
}

/** How far from a point a curve known only as a function, or a vertical bezier, is read for its slope there. */
const SPAN = 1e-4;

/** The nearest a curve known only as a function is read, looking for a corner or a jump. */
const NEAREST = 1e-10;

/** A curve's value on the side below `u`, at a jump, or its ordinary value elsewhere. */
export function valueBelow(c: Curve, u: number): number {
  const data = packed.get(c);
  if (data?.[0] === CURVES.points) {
    const from = data[1] as number;
    const end = from + 2 * (data[2] as number);
    for (let i = from; i < end; i += 2) {
      const at = data[i] as number;
      if (at === u) return data[i + 1] as number;
      if (at > u) break;
    }
  } else if (data?.[0] === CURVES.steps && u > 0) {
    const n = data[1] as number;
    const k = Math.round(u * n);
    if (k / n === u) return (k - 1 + (data[2] as number)) / (n + (data[3] as number));
  }
  const value = c(u);
  if (data === undefined && u > 0) return functionSideValue(c, u, -1, value);
  return value;
}

/** Estimate a one-sided limit only when displacement persists as the probe approaches the edge. */
function functionSideValue(c: Curve, u: number, way: number, value: number): number {
  const span = Math.min(NEAREST, (way < 0 ? u : 1 - u) / 4);
  const near = c(u + way * span);
  const change = near - value;
  if (Math.abs(change) <= NOISE * Math.max(1, Math.abs(value))) return value;
  const far = c(u + way * 4 * span);
  return Math.abs(near - far) <= 0.25 * Math.abs(change) ? near + (near - far) / 3 : value;
}

/**
 * A curve's slope at `u` of 0..1, on the side it runs on to: above `u`, or below with `back`, and at
 * either end the side inside. A jump adds nothing. A `steps` or `linear` easing gives its own slope,
 * so a corner or a jump nearby does not show, and a bezier its own but where it is vertical; any other
 * curve is differenced. `null` is a straight one.
 * Exactly 0 only along a flat stretch, for a plain function, not where it comes to rest at a point.
 */
export function slopeAt(c: Curve | null, u: number, back = false): number {
  const data = c === null ? undefined : packed.get(c);
  if (c === null || data?.[0] === CURVES.straight) return 1;
  if (data?.[0] === CURVES.steps) return 0;
  if (data?.[0] === CURVES.points) return pointsSlope(data, u, u >= 1 || (back && u > 0));
  if (data === undefined) {
    if (u <= 0 && c(0) === 0) {
      const start = startSlope(c);
      if (start !== 0 && Number.isFinite(start)) return start;
      if (start === 0) return flatSlope(c, 0, 1, 1, 0) ?? resting(c(NEAREST));
    }
    return sideSlope(c, u, back);
  }
  return bezierSlope(c, data, u, back);
}

/**
 * A bezier's slope at `u`, from its control points. Where it is vertical, or so near it that the solved
 * place on the curve is too rough to divide by, a finite one: over a short span on the side asked.
 */
function bezierSlope(c: Curve, data: readonly number[], u: number, back: boolean): number {
  const [, x1, y1, x2, y2] = data as [number, number, number, number, number];
  if (u <= 0 || u >= 1) {
    const end = u <= 0 ? bezierStart(x1, y1, x2, y2) : bezierStart(1 - x2, 1 - y2, 1 - x1, 1 - y1);
    if (Number.isFinite(end)) return end;
  } else {
    const [ax, bx, cx] = cubic(x1, x2);
    const t = bezierAt(ax, bx, cx, u);
    const dx = (3 * ax * t + 2 * bx) * t + cx;
    if (dx > 1e-5) {
      const [ay, by, cy] = cubic(y1, y2);
      return ((3 * ay * t + 2 * by) * t + cy) / dx;
    }
  }
  const far = u >= 1 || (back && u > 0) ? Math.max(0, u - SPAN) : Math.min(1, u + SPAN);
  return (c(far) - c(u)) / (far - u);
}

/** The slope where a curve that then goes on by `change` rests at a point: next to 0, as only a flat one's is 0. */
const resting = (change: number): number => Math.sign(change) * Number.EPSILON;

/**
 * A hold has equal readings immediately beside the point. A smooth release can also round there,
 * but its displacement shrinks toward the point across successive wider probes.
 */
function flatSlope(
  c: Curve,
  u: number,
  way: number,
  room: number,
  start: number,
): number | undefined {
  if (c(u + way * Math.min(NEAREST, room)) !== start) return undefined;
  let span = Math.min(SPAN, room);
  let outside = c(u + way * span) - start;
  const noise = NOISE * Math.max(1, Math.abs(start));
  for (let i = 0; i < 3 && outside !== 0; i++, span /= 10) {
    const middle = c(u + way * (span / 10)) - start;
    const inside = c(u + way * (span / 100)) - start;
    const ratio = middle / outside;
    const expected = middle * ratio;
    if (
      ratio > 0 &&
      ratio < 0.12 &&
      (inside !== 0 || ratio >= 0.06) &&
      Math.abs(inside - expected) <= 0.5 * Math.abs(expected) + noise &&
      Math.abs(expected) * ((10 * NEAREST) / span) <= noise
    )
      return resting(outside * way);
    outside = middle;
  }
  return 0;
}

/**
 * A plain function's slope at `u`, read on the side it runs on to alone. Two readings a span apart
 * agree where the curve is smooth between; where they don't, or would give a sign neither has, a corner
 * or a jump is there, and nearer ones miss it. One still there at the nearest is a jump at `u`, left
 * out for the slope past it.
 */
function sideSlope(c: Curve, u: number, back: boolean): number {
  let way = u >= 1 || (back && u > 0) ? -1 : 1;
  if ((way > 0 ? 1 - u : u) < NEAREST) way = -way;
  const room = way > 0 ? 1 - u : u;
  const start = c(u);
  const flat = flatSlope(c, u, way, room, start);
  if (flat !== undefined) return flat;
  let whole = Number.NaN;
  let last = Number.NaN;
  let change = 0;
  // Whether every span so far was slower than the one outside it, by no less than the first was.
  let shrinks = true;
  let ratio = 0;
  for (let span = SPAN; ; span /= 100) {
    const far = u + way * Math.min(span, room);
    const mid = u + (far - u) / 2;
    const half = c(mid);
    const end = c(far);
    const first = (half - start) / (mid - u);
    const second = (end - half) / (far - mid);
    if (first === 0 && second === 0) {
      // Too near to read a curve resting here at a value its change is lost beside, though it shows
      // further out.
      const lost = span <= 1.5e-8 && Math.abs(change) * 1e-4 < Number.EPSILON * Math.abs(start);
      return lost ? resting(change * way) + 0 : 0;
    }
    const slope = (3 * first - second) / 2;
    if (
      first !== 0 &&
      second !== 0 &&
      (slope * first > 0 || slope * second > 0) &&
      Math.abs(first - second) <=
        0.01 * Math.abs(first) + (NOISE * Math.max(1, Math.abs(start))) / Math.abs(mid - u)
    )
      return slope;
    const over = (end - start) / (far - u);
    if (Number.isNaN(whole)) whole = over;
    else {
      const now = over / last;
      shrinks &&= now > 0 && now < 0.99 && (ratio === 0 || now <= 1.01 * ratio);
      if (ratio === 0) ratio = now;
    }
    last = over;
    change = end - start;
    if (span > NEAREST * 1.5) continue;
    if (first === 0 && !(shrinks && start !== 0)) return 0;
    // A vertical curve never agrees either, but goes on rising past the first reading.
    if (Math.abs(second) <= 0.01 * Math.abs(first)) return second + 0;
    return shrinks ? resting(whole) : whole;
  }
}

/** The slope of a packed `linear` easing's line above `u`, or below it, carried on past its ends. */
function pointsSlope(data: readonly number[], u: number, below: boolean): number {
  const from = data[1] as number;
  const last = (data[2] as number) - 2;
  let a = 0;
  while (a < last) {
    const next = data[from + 2 * (a + 1)] as number;
    if (below ? next >= u : next > u) break;
    a++;
  }
  const i = from + 2 * a;
  const dx = (data[i + 2] as number) - (data[i] as number);
  return dx === 0 ? 0 : ((data[i + 3] as number) - (data[i + 1] as number)) / dx;
}

/** CSS `steps()`: the step `u` is on, counting the one `jump-start` and `jump-both` take at 0, of
 *  the jumps the form makes. */
function stepsCurve(n: number, jump: 'start' | 'end' | 'none' | 'both'): Curve {
  const least = jump === 'none' ? 2 : 1;
  if (!(Number.isInteger(n) && n >= least))
    refuse('curve', 'steps', `a whole number of ${least} or more with jump ${jump}`, n);
  const add = jump === 'start' || jump === 'both' ? 1 : 0;
  const more = jump === 'both' ? 1 : jump === 'none' ? -1 : 0;
  const jumps = n + more;
  const made = pack(
    (u) => {
      const at = clampWeight(u);
      // The product can round to either side of a whole step, so the step's own edge decides.
      let k = Math.floor(at * n);
      if ((k + 1) / n <= at) k++;
      else if (k / n > at) k--;
      return Math.min(jumps, k + add) / jumps;
    },
    CURVES.steps,
    n,
    add,
    more,
  );
  starts.set(made, add ? Number.POSITIVE_INFINITY : 0);
  stepped.set(made, n);
  return made;
}

/**
 * CSS's `linear()` points as inputs and outputs: a point held over two inputs is two points, the
 * first and last take 0 and 1 where they have no input, an input behind one before it moves up to
 * it, and a run with none is spread evenly between the inputs either side.
 */
function linearPoints(list: readonly LinearPoint[]): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of list) {
    const [y, ...at] = typeof p === 'number' ? [p] : p;
    if (at.length > 2 || ![y, ...at].every(Number.isFinite))
      refuse(
        'curve',
        'linear point',
        'an output and up to two inputs, all finite',
        JSON.stringify(p),
      );
    for (const x of at.length ? at : [Number.NaN]) {
      xs.push(x);
      ys.push(y as number);
    }
  }
  if (xs.length < 2) refuse('curve', 'linear', 'two points or more', JSON.stringify(list));
  if (Number.isNaN(xs[0])) xs[0] = 0;
  if (Number.isNaN(xs[xs.length - 1])) xs[xs.length - 1] = 1;
  let most = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] as number;
    if (Number.isNaN(x)) continue;
    most = Math.max(most, x);
    xs[i] = most;
  }
  fillRuns(xs, (a, b, k, of) => a + ((b - a) / of) * k);
  return { xs, ys };
}

/**
 * Fills each run of `NaN` in `xs` from the numbers either side of it, which the first and last must
 * be: `between` gives the `k`th of the `of` equal steps from `a` to `b`, for the run at `from`.
 */
export function fillRuns(
  xs: number[],
  between: (a: number, b: number, k: number, of: number, from: number) => number,
): void {
  for (let i = 1; i < xs.length; i++) {
    if (!Number.isNaN(xs[i])) continue;
    let j = i;
    while (Number.isNaN(xs[j])) j++;
    const a = xs[i - 1] as number;
    const b = xs[j] as number;
    for (let k = i; k < j; k++) xs[k] = between(a, b, k - i + 1, j - i + 1, i);
    i = j;
  }
}

/** CSS `linear()`: straight lines between the points, carried on past the first and last two. */
function linearCurve(list: readonly LinearPoint[]): Curve {
  const { xs, ys } = linearPoints(list);
  const n = xs.length;
  const made: Curve = (u) => {
    let hit = -1;
    let below = -1;
    for (let i = 0; i < n; i++) {
      const x = xs[i] as number;
      if (x === u) hit = i;
      if (x < u) below = i;
    }
    if (hit >= 0) return ys[hit] as number;
    const a = Math.min(Math.max(below, 0), n - 2);
    const ax = xs[a] as number;
    const bx = xs[a + 1] as number;
    const ay = ys[a] as number;
    if (ax === bx) return u < ax ? ay : (ys[a + 1] as number);
    return ay + ((ys[a + 1] as number) - ay) * ((u - ax) / (bx - ax));
  };
  const points: number[] = [];
  for (let i = 0; i < n; i++) points.push(xs[i] as number, ys[i] as number);
  packed.set(made, [CURVES.points, CURVE_WIDTH, n, 0, 0, ...points]);
  piecewise.set(made, xs);
  const plateau = endPlateau(xs, ys);
  if (plateau < 1) plateaus.set(made, plateau);
  const initial = made(0);
  starts.set(
    made,
    initial === 0 ? slopeAt(made, 0) : Math.sign(initial) * Number.POSITIVE_INFINITY,
  );
  return made;
}

/** The trailing run of 1 inside the tween's sampled interval, excluding its forced end. */
function endPlateau(xs: readonly number[], ys: readonly number[]): number {
  const last = xs.length - 1;
  const end = xs[last] as number;
  if (end < 1 && (ys[last] !== 1 || (end !== xs[last - 1] && ys[last - 1] !== 1))) return 1;
  let first = Math.max(0, Math.min(1, end));
  for (let i = last; i > 0; i--) {
    const a = Math.max(0, xs[i - 1] as number);
    const b = Math.min(1, xs[i] as number);
    if (a >= b) continue;
    if (ys[i - 1] !== 1 || ys[i] !== 1) return first;
    first = a;
  }
  if (
    (first === xs[0] || (xs[0] as number) >= 1) &&
    ys[0] === 1 &&
    (xs[0] === xs[1] || ys[1] === 1)
  )
    return 0;
  return first;
}

type Shape = Exclude<Easing, string | Curve>;

/** An object easing, its form told. */
export type EasingForm =
  | { readonly form: 'bezier'; readonly bezier: NonNullable<Shape['bezier']> }
  | { readonly form: 'linear'; readonly linear: NonNullable<Shape['linear']> }
  | { readonly form: 'steps'; readonly steps: number; readonly jump: Shape['jump'] };

/**
 * Reads which form an object easing is, and refuses one that has none, or fields of two. A field
 * left undefined is one left out. The only place an easing's fields are told apart.
 */
export function readEasing({ bezier, steps, jump, linear }: Shape): EasingForm {
  const forms = { bezier, steps, linear };
  const given = Object.entries(forms).filter(([, value]) => value !== undefined);
  if (given.length > 1)
    throw new Error(`blits: an easing is one form, not both ${given[0]?.[0]} and ${given[1]?.[0]}`);
  if (given.length === 0)
    throw new TypeError('blits: an easing object takes one of bezier, steps and linear');
  if (steps !== undefined) return { form: 'steps', steps, jump };
  if (jump !== undefined) throw new Error('blits: an easing takes a jump only with steps');
  if (bezier !== undefined) return { form: 'bezier', bezier };
  return { form: 'linear', linear: linear as NonNullable<Shape['linear']> };
}

/**
 * The function an easing names. The easing is a CSS name, a `bezier`, `steps` or `linear`, or a function,
 * which comes back as it is. Call it once where a curve is built, not per frame; the same name or
 * easing object gives the same function each time.
 *
 * @category patch
 */
export function curve(easing: Easing): Curve {
  if (typeof easing === 'function') return easing;
  if (typeof easing === 'string') {
    if (Object.hasOwn(named, easing)) return named[easing as keyof typeof named];
    if (Object.hasOwn(penner, easing)) return curve(penner[easing as PennerName]);
    throw new Error(`blits: no easing named ${easing}`);
  }
  const held = built.get(easing);
  if (held) return held;
  const read = readEasing(easing);
  let made: Curve;
  if (read.form === 'bezier') {
    const [x1, y1, x2, y2] = read.bezier;
    // CSS refuses an x outside 0..1, where x(t) turns back and u has more than one t.
    if (!(x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1 && Number.isFinite(y1) && Number.isFinite(y2)))
      refuse('curve', 'bezier', 'x1 and x2 from 0 to 1 and finite y1 and y2', read.bezier);
    made = bezier(x1, y1, x2, y2);
  } else if (read.form === 'linear') made = linearCurve(read.linear);
  else made = stepsCurve(read.steps, read.jump ?? 'end');
  built.set(easing, made);
  return made;
}

/** Whether a curve calls host code, whose result can vary between reads. */
export function isHostCurve(ease: Curve | undefined): boolean {
  return ease !== undefined && curveData(ease) === undefined;
}
