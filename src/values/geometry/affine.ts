import { doubles, foldsInto, keepsEnds, type Vec, vouch } from '../../engine/fold/channels.js';
import { release } from '../../shared.js';
import type { Channel, Resting } from '../../types.js';
import { movesIn, type Space } from '../motion/laws/spaces.js';
import {
  closedParts,
  compose,
  drawsNothing,
  formOfParts,
  parts,
  releaseParts,
  releaseRatesParts,
} from './parts.js';
import { shortWay } from './turns.js';

type M = Vec<6>;

/** A transform: a motion moves its parts, as `lerp` goes between two. */
const PARTS: Space = {
  key: `affine@${release}`,
  is: 'is a 2D transform',
  values: 'matrices, six numbers each',
  axes: 6,
  closed: closedParts,
  form: formOfParts,
  releaseRates: releaseRatesParts,
  releaseVelocity: releaseParts,
};

/** `a` then `b`, as the matrix product `a·b`, written into `out`, which may be either. */
function multiply(out: number[], a: ArrayLike<number>, b: ArrayLike<number>): number[] {
  const [a0, a1, a2, a3, a4, a5] = a as M;
  const [b0, b1, b2, b3, b4, b5] = b as M;
  out[0] = a0 * b0 + a2 * b1;
  out[1] = a1 * b0 + a3 * b1;
  out[2] = a0 * b2 + a2 * b3;
  out[3] = a1 * b2 + a3 * b3;
  out[4] = a0 * b4 + a2 * b5 + a4;
  out[5] = a1 * b4 + a3 * b5 + a5;
  return out;
}

const TURN = 2 * Math.PI;
const IDENTITY: M = [1, 0, 0, 1, 0, 0];
const pa = doubles(6, 0);
const pb = doubles(6, 0);
const step = doubles(6, 0);

/** `a` to `b` at `u` by their parts, the rotation the short way round, written into `out`. */
function between(out: number[], a: ArrayLike<number>, b: ArrayLike<number>, u: number): number[] {
  if (u === 0) return copy(out, a);
  if (u === 1) return copy(out, b);
  parts(pa, a);
  parts(pb, b);
  // A transform that draws nothing has no rotation, so the other end's is held.
  if (drawsNothing(pb)) pb[2] = pa[2] as number;
  else if (drawsNothing(pa)) pa[2] = pb[2] as number;
  for (let i = 0; i < 6; i++) {
    const from = pa[i] as number;
    const by = (pb[i] as number) - from;
    pa[i] = from + (i === 2 ? shortWay(by, TURN) : by) * u;
  }
  return compose(out, pa);
}

function copy(out: number[], v: ArrayLike<number>): number[] {
  for (let i = 0; i < 6; i++) out[i] = v[i] as number;
  return out;
}

/**
 * A 2D transform, as the six numbers `[a, b, c, d, e, f]` of CSS's `matrix()` and canvas's
 * `setTransform`, in that order; `matrix` builds one from a translation, rotation, shear and scale.
 *
 * Contributions compose in the order their voices were cued, the first outermost, as a CSS
 * transform list reads left to right: a voice that rotates, cued before one that moves, swings the
 * moved subject round the origin. A weight takes a contribution part of the way from no transform,
 * and `lerp` goes between two transforms by their parts, the rotation the short way round, as CSS
 * interpolates matrices but for the shear: it goes as an amount, where CSS goes by an angle, so
 * between transforms whose shear and y scale both change the frames between differ from CSS's,
 * and a transform flattened onto a line keeps its shape.
 *
 * A `spring`, `tween` or `glide` on it moves the parts too, so a tween follows `lerp` and a spring
 * turns the short way round to its target, and for a mirrored start it chooses the closer decomposition
 * by scale and shear. That can flip a scale through 0 in place of a half turn. Its velocity is the
 * rate of change of the six numbers.
 *
 * @category channel
 */
export function affine(): Resting<Vec<6>> {
  const rest = doubles(6, 0);
  rest[0] = 1;
  rest[3] = 1;
  const channel: Resting<M> = {
    kind: 'affine',
    rest: rest as M,
    merge: (a, b) => multiply(doubles(6, 0), a, b) as M,
    scale: (v, w) => between(doubles(6, 0), IDENTITY, v, w) as M,
    fold: (into, v, w) => multiply(into, into, between(step, IDENTITY, v, w)) as M,
    lerp: (a, b, u) => between(doubles(6, 0), a, b, u) as M,
  };
  vouch(channel as Channel<unknown>, { op: 'own', axes: 6 });
  movesIn(channel as Channel<unknown>, PARTS);
  keepsEnds(channel.lerp);
  foldsInto(channel as Channel<unknown>);
  return channel;
}

/**
 * The parts of a 2D transform, any left out changing nothing. Angles are in radians, where `angle`
 * defaults to degrees.
 *
 * @category channel
 */
export interface MatrixParts {
  x?: number;
  y?: number;
  rotate?: number;
  /** A shear along x, as CSS `skewX`: the angle the vertical axis leans by. */
  skew?: number;
  /** Both axes at once, multiplied by `scaleX` and `scaleY` where given. */
  scale?: number;
  scaleX?: number;
  scaleY?: number;
}

/**
 * A transform for an `affine` channel, as `[a, b, c, d, e, f]`: the subject scaled, then sheared,
 * then rotated, then moved by `x` and `y`. `matrix({ x: 40, rotate: Math.PI / 4 })` turns a
 * subject an eighth of a turn where it stands and moves it 40 along.
 *
 * @category channel
 */
export function matrix(p: MatrixParts): Vec<6> {
  const s = p.scale ?? 1;
  const sy = s * (p.scaleY ?? 1);
  const parts = [
    p.x ?? 0,
    p.y ?? 0,
    p.rotate ?? 0,
    Math.tan(p.skew ?? 0) * sy,
    s * (p.scaleX ?? 1),
    sy,
  ];
  return compose(doubles(6, 0), parts) as M;
}

/**
 * The parts of an `affine` transform, as `matrix` takes them: `matrix(partsOf(m))` gives `m` back,
 * within floating-point precision. When `scaleY` is zero or tiny compared with the shear, the skew
 * angle cannot preserve the shear on the round trip. A flip lands in `scaleY`, and a transform with
 * no extent along x takes its rotation from its y axis.
 *
 * @category channel
 */
export function partsOf(m: ArrayLike<number>): Required<Omit<MatrixParts, 'scale'>> {
  const [x, y, rotate, shear, scaleX, scaleY] = parts(doubles(6, 0), m) as M;
  const skew = scaleY === 0 ? (Math.sign(shear) * Math.PI) / 2 : Math.atan(shear / scaleY);
  return { x, y, rotate, skew, scaleX, scaleY };
}
