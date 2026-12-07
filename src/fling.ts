import { track } from './fling/track.js';
import type { Moving, Value } from './values/motion/motion.js';

export { type Track, track } from './fling/track.js';

/** The part of a pointer event `fling` reads. */
export interface PointerLike {
  pointerId: number;
  clientX: number;
  clientY: number;
  timeStamp: number;
}

/** Anything pointer events come from: an element, or a stand-in for one. */
export interface PointerTarget {
  addEventListener(type: string, fn: (e: PointerLike) => void): void;
  removeEventListener(type: string, fn: (e: PointerLike) => void): void;
  setPointerCapture?(pointerId: number): void;
  releasePointerCapture?(pointerId: number): void;
}

/** How much of a drag past an edge the subject follows, right at the edge. */
const PULL = 0.55;

/** How far a drag `d` past an edge carries the subject, never as far as `give`. */
const resist = (d: number, give: number): number =>
  give > 0 ? give * (1 - 1 / ((PULL * d) / give + 1)) : 0;

/** The share of `give` a drag can reach past an edge, short of `resist`'s limit. */
const REACH = 0.99;

/** The drag past an edge that carries the subject `r` past it, as `resist` maps it. */
const unresist = (r: number, give: number): number => {
  const held = Math.min(r, give * REACH);
  return give > 0 ? (give * held) / (PULL * (give - held)) : 0;
};

interface FlingMotion<I, O, V extends Value>
  extends Pick<Moving<I, O, V>, 'read' | 'set' | 'push'> {
  bounds?(subject: I): readonly [min: V, max: V] | undefined;
}

interface FlingOptions {
  /** Which pointer axes it follows: `'xy'` moves a subject on two axes. Default `'y'`. */
  axis?: 'x' | 'y' | 'xy';
  /** Units per pixel of pointer travel; -1 scrolls content against the drag. Default 1. */
  scale?: number;
  /**
   * How far past an edge of the glide's bounds a drag can carry the subject, in its units; 0
   * holds it at the edge. Default 120.
   */
  give?: number;
  ms?: number;
  stop?: number;
}

/**
 * Drags `subject` of a motion patch, usually a `glide`, by pointer on `target`, and flings it on
 * release at the pointer's velocity: a press stops it where it is, each move `set`s it under the
 * pointer, and letting go `push`es it. Past the edge of a glide's `bounds` it follows less and less
 * of the drag, never more than `give` past; one caught farther out stays put until the drag brings
 * it back in. One pointer at a time; a canceled one lets go at rest. `axis` says how wide the
 * subject is: `'xy'` for two axes, else one. Returns the function that removes its listeners and
 * lets go at rest of a pointer still down.
 *
 * @category fling
 */
export function fling<I, O, V extends number = number>(
  target: PointerTarget,
  motion: FlingMotion<I, O, V>,
  subject: I,
  opts?: FlingOptions & { axis?: 'x' | 'y' },
): () => void;
export function fling<I, O, V extends readonly number[]>(
  target: PointerTarget,
  motion: FlingMotion<I, O, V>,
  subject: I,
  opts: FlingOptions & { axis: 'xy' },
): () => void;
export function fling<I, O, V extends Value>(
  target: PointerTarget,
  motion: FlingMotion<I, O, V>,
  subject: I,
  opts: FlingOptions = {},
): () => void {
  const axis = opts.axis ?? 'y';
  const scale = opts.scale ?? 1;
  const give = opts.give ?? 120;
  if (!(give >= 0 && give < Number.POSITIVE_INFINITY))
    throw new RangeError('blits: a fling takes a finite give of 0 or more');
  const width = axis === 'xy' ? 2 : 1;
  let lo: number[] | undefined;
  let hi: number[] | undefined;
  /** Where the drag `x` puts the subject, past an edge carried by `resist`. */
  const held = (x: number[]): number[] =>
    lo === undefined || hi === undefined
      ? x
      : x.map((xi, k) => {
          const a = (lo as number[])[k] as number;
          const b = (hi as number[])[k] as number;
          return xi < a ? a - resist(a - xi, give) : xi > b ? b + resist(xi - b, give) : xi;
        });
  /** The drag that puts the subject at `x`, as `held` maps it. */
  const dragged = (x: number[]): number[] =>
    lo === undefined || hi === undefined
      ? x
      : x.map((xi, k) => {
          const a = (lo as number[])[k] as number;
          const b = (hi as number[])[k] as number;
          return xi < a ? a - unresist(a - xi, give) : xi > b ? b + unresist(xi - b, give) : xi;
        });
  /** Per axis, where the subject was caught when farther past an edge than a drag reaches. */
  const farOut = (x: number[]): (number | undefined)[] =>
    x.map((xi, k) =>
      lo !== undefined &&
      hi !== undefined &&
      (xi < (lo[k] as number) - give * REACH || xi > (hi[k] as number) + give * REACH)
        ? xi
        : undefined,
    );
  const path = track<number[]>(opts);
  let id: number | undefined;
  let from: number[] = [];
  let far: (number | undefined)[] = [];
  let p0: number[] = [];
  let pointed: number[] = [];
  const at = (e: PointerLike): number[] =>
    axis === 'x' ? [e.clientX] : axis === 'y' ? [e.clientY] : [e.clientX, e.clientY];
  const value = (x: number[]): V => (axis === 'xy' ? x : x[0]) as V;
  const flat = (v: V): number[] => (typeof v === 'number' ? [v] : [...(v as readonly number[])]);
  const zero = (): V => value(from.map(() => 0));
  const down = (e: PointerLike) => {
    if (id !== undefined) return;
    const now = motion.read(subject);
    if (now === undefined) return;
    const here = flat(now.value);
    if (here.length !== width)
      throw new RangeError(
        `blits: a fling on axis ${axis} drags a subject ${width} wide, not ${here.length}`,
      );
    target.setPointerCapture?.(e.pointerId);
    id = e.pointerId;
    const edges = motion.bounds?.(subject);
    lo = edges === undefined ? undefined : flat(edges[0]);
    hi = edges === undefined ? undefined : flat(edges[1]);
    from = dragged(here);
    far = farOut(here);
    p0 = at(e);
    pointed = p0;
    motion.push(subject, zero());
    // The push alone would spring a subject caught past an edge back; a set there holds it.
    motion.set(subject, value(here));
    path.clear();
    path.add(e.timeStamp, here);
  };
  const place = (p: number[]): number[] => {
    const x = held(p.map((pk, k) => (from[k] as number) + (pk - (p0[k] as number)) * scale)).map(
      (xk, k) => {
        const h = far[k];
        if (h === undefined) return xk;
        // Out of the drag's reach: it follows the pointer in from where it was until `held` takes over.
        const t = ((p[k] as number) - (p0[k] as number)) * scale;
        return h > ((hi as number[])[k] as number)
          ? Math.max(xk, Math.min(h, h + t))
          : Math.min(xk, Math.max(h, h + t));
      },
    );
    motion.set(subject, value(x));
    return x;
  };
  /** Places the subject under the pointer, and samples it where the followed axes moved. */
  const follow = (e: PointerLike): void => {
    const p = at(e);
    const x = place(p);
    if (p.some((pk, k) => pk !== pointed[k])) {
      path.add(e.timeStamp, x);
      pointed = p;
    }
  };
  const move = (e: PointerLike) => {
    if (e.pointerId === id) follow(e);
  };
  const up = (e: PointerLike) => {
    if (e.pointerId !== id) return;
    // A release where the pointer already sat adds no sample, which would hide the stillness from `stop`.
    follow(e);
    id = undefined;
    motion.push(subject, value(path.velocity(e.timeStamp)));
  };
  const cancel = (e: PointerLike) => {
    if (e.pointerId !== id) return;
    id = undefined;
    motion.push(subject, zero());
  };
  const on: [string, (e: PointerLike) => void][] = [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerup', up],
    ['pointercancel', cancel],
    // Another element can take the capture with no cancel, and the release then lands elsewhere.
    ['lostpointercapture', cancel],
  ];
  for (const [type, fn] of on) target.addEventListener(type, fn);
  return () => {
    for (const [type, fn] of on) target.removeEventListener(type, fn);
    if (id === undefined) return;
    const was = id;
    id = undefined;
    try {
      target.releasePointerCapture?.(was);
    } catch {
      // A pointer already gone holds no capture to release.
    }
    motion.push(subject, zero());
  };
}
