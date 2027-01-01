import type { Ball, Easing, Signal } from '../../../types.js';
import { withinDistance } from '../../../values/geometry/grid.js';
import { curve } from '../../../values/motion/easing/easing.js';
import type { Lanes } from '../../lanes/lanes.js';
import type { InputEntry } from '../../subject/subject.js';
import { clampWeight } from '../../time/clock.js';
import type { Mixer } from '../mixer.js';
import { reading } from './reading.js';
import { easingParts, follows, inputRead, partsOf } from './signals.js';
import { alike, isTapped } from './taps.js';

/** Geometry treats signed zeros as one position and repeated NaNs as unchanged. */
const sameGeometry = (a: number, b: number): boolean =>
  a === b || (Number.isNaN(a) && Number.isNaN(b));

/** Each `around` signal's ball, which a voice it weighs is bounded to as if cued `within` it. */
export interface SpatialInput {
  ball: Ball;
  mix: { placeRevision: number; places: { axes: number } | null };
}

const balls = new WeakMap<object, SpatialInput>();

/** The ball carried by an `around` weight over this mix's positions. */
export const carried = (weight: unknown, mix: object): Ball | undefined => {
  const own = carriedInput(weight);
  return own?.mix === mix ? own.ball : undefined;
};

function carriedInput(weight: unknown, undeclared = false): SpatialInput | undefined {
  let read: object | undefined = typeof weight === 'function' ? weight : undefined;
  while (read !== undefined) {
    const own = balls.get(read);
    if (own !== undefined) return own;
    if (undeclared && partsOf(read) !== undefined) return undefined;
    read = inputRead(read);
  }
  return undefined;
}

/** Calls `fn` for the balls the weight or its dependencies read. */
export function eachBall(weight: unknown, fn: (ball: Ball, input: SpatialInput) => void): void {
  const pending = [weight];
  const seen = new Set<object>();
  while (pending.length > 0) {
    const signal = pending.pop();
    if (typeof signal !== 'function' || seen.has(signal)) continue;
    seen.add(signal);
    const read = inputRead(signal);
    if (read !== undefined && read !== signal) pending.push(read);
    const own = balls.get(signal);
    if (own !== undefined) fn(own.ball, own);
    const parts = partsOf(signal);
    if (parts !== undefined) for (const part of parts) pending.push(part);
  }
}

/** Coordinates beyond the source's plotted dimensions do not change its reads. */
function axis(input: SpatialInput, key: 'y' | 'z', dimension: number): number {
  return (input.mix.places?.axes ?? 0) >= dimension ? (input.ball[key] ?? 0) : 0;
}

function overBall(weight: unknown): boolean {
  let found = false;
  eachBall(weight, () => {
    found = true;
  });
  return found;
}

/** The inputs under one weight, recorded apart from it. */
export interface Split {
  readonly inputs: readonly object[];
  /** Whether each is a `level`, which reads alike for every subject. */
  readonly levels: boolean;
  /** What the levels read last, for every subject read before one reports a change, and `reading.inputs` then. */
  entry: InputEntry | undefined;
  heard: number;
}

const under = new WeakMap<object, Split | null>();

/**
 * The inputs under a weight that also reads an `around` ball, each the largest signal there with no
 * ball under it. History records these apart, so a read back asks them for what they read and the
 * ball for where it is now. Null where the weight is recorded whole: one with no ball or no input, one
 * with a follower over the ball, whose state came of where the ball was, or one with an input whose
 * reads blits cannot see, as one flagged by hand.
 */
export function inputsUnder(weight: unknown): Split | null {
  if (typeof weight !== 'function' || (weight as { input?: boolean }).input !== true) return null;
  let found = under.get(weight);
  if (found === undefined) {
    const inputs = overBall(weight) ? gather(weight) : null;
    found =
      inputs === null
        ? null
        : { inputs, levels: inputs.every((s) => alike.has(s)), entry: undefined, heard: 0 };
    under.set(weight, found);
  }
  return found;
}

function gather(weight: object): readonly object[] | null {
  const out: object[] = [];
  const pending = [weight];
  const seen = new Set<object>();
  while (pending.length > 0) {
    const signal = pending.pop() as object;
    if (seen.has(signal)) continue;
    seen.add(signal);
    if (overBall(signal)) {
      if (follows(signal)) return null;
      if (carriedInput(signal, true) !== undefined) continue;
      const parts = partsOf(signal);
      const read = inputRead(signal) as { input?: boolean } | undefined;
      if (parts !== undefined) pending.push(...parts);
      else if (read?.input === true) pending.push(read);
      else return null;
    } else if ((signal as { input?: boolean }).input === true) {
      const parts = easingParts(signal);
      if (parts !== undefined) pending.push(...parts);
      else if (isTapped(signal)) out.push(signal);
      else return null;
    }
  }
  return out;
}

/** Tracks the same geometry changes in a cached blend selector as a lane fill. */
export function watchBalls(weight: unknown): ((remember?: boolean) => boolean) | undefined {
  const seen: {
    input: SpatialInput;
    x: number;
    y: number;
    z: number;
    r: number;
    revision: number;
  }[] = [];
  eachBall(weight, (ball, input) => {
    const { mix } = input;
    seen.push({
      input,
      x: ball.x,
      y: axis(input, 'y', 2),
      z: axis(input, 'z', 3),
      r: ball.r,
      revision: mix.placeRevision,
    });
  });
  if (seen.length === 0) return undefined;
  return (remember = true) => {
    let moved = false;
    for (const before of seen) {
      const { ball, mix } = before.input;
      const { x, r } = ball;
      const y = axis(before.input, 'y', 2);
      const z = axis(before.input, 'z', 3);
      if (
        sameGeometry(before.x, x) &&
        sameGeometry(before.y, y) &&
        sameGeometry(before.z, z) &&
        sameGeometry(before.r, r) &&
        before.revision === mix.placeRevision
      )
        continue;
      if (!remember) return true;
      before.revision = mix.placeRevision;
      before.x = x;
      before.y = y;
      before.z = z;
      before.r = r;
      moved = true;
    }
    return moved;
  };
}

/** Keeps where each ball weighing a laned voice stands at a fill, for `ballsStand`. */
export function snapBalls<I, O>(lanes: Lanes<I, O>): void {
  const list = lanes.balls;
  if (lanes.ballsAt.length < 5 * list.length) lanes.ballsAt = new Float64Array(5 * list.length);
  const at = lanes.ballsAt;
  for (let i = 0; i < list.length; i++) {
    const input = list[i] as SpatialInput;
    const { ball: b, mix } = input;
    at[5 * i] = b.x;
    at[5 * i + 1] = axis(input, 'y', 2);
    at[5 * i + 2] = axis(input, 'z', 3);
    at[5 * i + 3] = b.r;
    at[5 * i + 4] = mix.placeRevision;
  }
}

/**
 * Whether every ball weighing a laned voice stands where the last fill found it: a probe on the
 * general path reads a moved one at once, so lanes fill again.
 */
export function ballsStand<I, O>(lanes: Lanes<I, O>): boolean {
  const list = lanes.balls;
  const at = lanes.ballsAt;
  for (let i = 0; i < list.length; i++) {
    const input = list[i] as SpatialInput;
    const { ball: b, mix } = input;
    if (
      !sameGeometry(at[5 * i] as number, b.x) ||
      !sameGeometry(at[5 * i + 1] as number, axis(input, 'y', 2)) ||
      !sameGeometry(at[5 * i + 2] as number, axis(input, 'z', 3)) ||
      !sameGeometry(at[5 * i + 3] as number, b.r) ||
      at[5 * i + 4] !== mix.placeRevision
    )
      return false;
  }
  return true;
}

/**
 * `Mix.around`: 1 at the ball's center, falling with distance over the positions `plot` gave to 0
 * beyond `r`. The inclusive edge takes `ease(0)`, with easing read from edge to center.
 */
export function around<I, O>(
  this: Mixer<I, O>,
  ball: Ball,
  opts: { ease?: Easing } = {},
): Signal<I> {
  if (typeof ball !== 'object' || ball === null)
    throw new TypeError('blits: around takes a ball, { x, y?, z?, r }');
  const ease = curve(opts.ease ?? 'linear');
  const shape = (at: number) => clampWeight(ease(at));
  const read = (subject: I): number => {
    const copy = reading.copies?.get(this);
    const places = copy === undefined ? this.places : copy.places;
    if (places === null) return 0;
    const i =
      places.cur >= 0 && subject === places.curSubject
        ? places.cur
        : (places.at.get(subject) ?? -1);
    if (i < 0 || !places.positioned(i)) return 0;
    const r = ball.r;
    const y = ball.y ?? 0;
    const z = ball.z ?? 0;
    if (r === Number.POSITIVE_INFINITY) return places.finite(i) ? shape(1) : 0;
    let d2: number;
    if (places.axes === 2) {
      const dx = (places.xy[2 * i] as number) - ball.x;
      const dy = (places.xy[2 * i + 1] as number) - y;
      d2 = dx * dx + dy * dy;
    } else d2 = places.d2(i, ball.x, y, z);
    const distance = places.radiusDistance(i, ball.x, y, z, d2, r * r);
    return withinDistance(distance, r) ? shape(r === 0 ? 1 : 1 - distance / r) : 0;
  };
  balls.set(read, { ball, mix: this });
  return read as Signal<I>;
}
