import { track } from './fling/track.js';
import type { Moving, Value } from './values/motion/motion.js';

export { type Track, track } from './fling/track.js';

/** The part of a pointer event `fling` reads. */
export interface PointerLike {
  pointerId: number;
  clientX: number;
  clientY: number;
  timeStamp: number;
  button?: number;
  target?: object | null;
  currentTarget?: object | null;
}

/** Anything pointer events come from: an element, or a stand-in for one. */
export interface PointerTarget {
  addEventListener(type: string, fn: (e: PointerLike) => void): void;
  removeEventListener(type: string, fn: (e: PointerLike) => void): void;
  setPointerCapture?(pointerId: number): void;
  hasPointerCapture?(pointerId: number): boolean;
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
  to?(subject: I, target: V): void;
}

interface FlingOptions<V extends Value> {
  /** Which pointer axes it follows: `'xy'` moves a subject on two axes. Default `'y'`. */
  axis?: 'x' | 'y' | 'xy';
  /** Units per pixel of pointer travel; -1 scrolls content against the drag. Default 1. */
  scale?: number;
  /**
   * How far past an edge of the glide's bounds a drag can carry the subject, in its units; 0
   * holds it at the edge. Default 120.
   */
  give?: number;
  /** Where a spring heads after release. Defaults to the release position. */
  home?: V;
  ms?: number;
  stop?: number;
}

/**
 * Drags `subject` of a motion patch, usually a `glide`, by pointer on `target`, and flings it on
 * release at the pointer's velocity: a press stops it where it is, each move `set`s it under the
 * pointer, and letting go `push`es it. A spring targets the held position and takes `home` as its
 * target when supplied, however the drag ends. Past the edge of a glide's `bounds` it follows less and less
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
  opts?: FlingOptions<V> & { axis?: 'x' | 'y' },
): () => void;
export function fling<I, O, V extends readonly number[]>(
  target: PointerTarget,
  motion: FlingMotion<I, O, V>,
  subject: I,
  opts: FlingOptions<NoInfer<V>> & { axis: 'xy' } & (number extends V['length']
      ? unknown
      : [V['length']] extends [2]
        ? unknown
        : never),
): () => void;
export function fling<I, O, V extends Value>(
  target: PointerTarget,
  motion: FlingMotion<I, O, V>,
  subject: I,
  opts: FlingOptions<V> = {},
): () => void {
  const axis = opts.axis ?? 'y';
  const scale = opts.scale ?? 1;
  const give = opts.give ?? 120;
  if (!Number.isFinite(scale)) throw new RangeError('blits: a fling takes a finite scale');
  if (!(give >= 0 && give < Number.POSITIVE_INFINITY))
    throw new RangeError('blits: a fling takes a finite give of 0 or more');
  if (opts.home !== undefined && typeof motion.to !== 'function')
    throw new RangeError('blits: a fling with home needs a motion that takes a target');
  const width = axis === 'xy' ? 2 : 1;
  const path = track<number[]>({ ms: opts.ms, stop: opts.stop, axes: width });
  let drag: Drag | undefined;
  const at = (e: PointerLike): number[] =>
    axis === 'x' ? [e.clientX] : axis === 'y' ? [e.clientY] : [e.clientX, e.clientY];
  const value = (x: number[]): V => (axis === 'xy' ? x : x[0]) as V;
  const flat = (v: Value): number[] => (typeof v === 'number' ? [v] : [...v]);
  const zero = value(new Array<number>(width).fill(0));
  const bounds = () => {
    const edges = motion.bounds?.(subject);
    return edges === undefined ? undefined : ([flat(edges[0]), flat(edges[1])] as const);
  };
  // A call to the motion can wake a host that tears this down, so each checks the drag is still on.
  const hold = (x: number[], current: Drag) => {
    const target = value(x);
    if (drag === current) motion.set(subject, target);
    if (drag === current) motion.to?.(subject, target);
  };
  const release = (id: number) => {
    try {
      if (target.hasPointerCapture?.(id) !== false) target.releasePointerCapture?.(id);
    } catch {
      // A pointer already gone holds no capture to release.
    }
  };
  /** The one end of a drag, however it ends: does nothing for one already over. */
  const letGo = (ended: Drag, velocity: V) => {
    if (drag !== ended) return;
    drag = undefined;
    release(ended.id);
    // A write to a subject the motion let go of would make its state again.
    if (motion.read(subject) === undefined) return;
    if (opts.home !== undefined) motion.to?.(subject, opts.home);
    motion.push(subject, velocity);
  };
  const rest = () => {
    if (drag !== undefined) letGo(drag, zero);
  };
  const down = (e: PointerLike) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (drag !== undefined) {
      // A nested target may have lost pending capture before the browser could report it.
      if (
        target.setPointerCapture === undefined
          ? e.pointerId !== drag.id
          : target.hasPointerCapture?.(drag.id) !== false
      )
        return;
      rest();
    }
    const now = motion.read(subject);
    if (now === undefined) return;
    const here = flat(now.value);
    if (here.length !== width)
      throw new RangeError(
        `blits: a fling on axis ${axis} drags a subject ${width} wide, not ${here.length}`,
      );
    const edges = bounds();
    const far = here.map((x, k) => {
      if (edges === undefined || give === 0) return 0;
      const lo = edges[0][k] as number;
      const hi = edges[1][k] as number;
      return x < lo - give * REACH ? -1 : x > hi + give * REACH ? 1 : 0;
    });
    const from = here.map((x, k) => {
      if (edges === undefined || far[k] !== 0) return x;
      const lo = edges[0][k] as number;
      const hi = edges[1][k] as number;
      return x < lo ? lo - unresist(lo - x, give) : x > hi ? hi + unresist(x - hi, give) : x;
    });
    const p0 = at(e);
    path.clear();
    path.add(e.timeStamp, here);
    const current: Drag = { id: e.pointerId, from, far, p0, pointed: p0, held: here, edges };
    // Set before the calls below, so a teardown one of them sets off finds a drag to end.
    drag = current;
    try {
      target.setPointerCapture?.(e.pointerId);
      if (drag !== current) {
        release(e.pointerId);
        return;
      }
      motion.push(subject, zero);
      hold(here, current);
    } catch (error) {
      letGo(current, zero);
      throw error;
    }
  };
  /** Places the held subject and samples it where the followed axes moved. */
  const follow = (e: PointerLike, current: Drag) => {
    if (motion.read(subject) === undefined) return;
    const p = at(e);
    const edges = bounds();
    const moved = p.some((pk, k) => pk !== current.pointed[k]);
    const before = current.edges;
    current.edges = edges;
    if (before !== undefined && edges === undefined) {
      // Without the old edges, the inverse-resistance offset is no longer a drag origin.
      current.from = current.held;
      current.far.fill(0);
      current.p0 = p;
      current.pointed = p;
      if (moved) path.add(e.timeStamp, current.held);
      return;
    }
    const unchanged =
      before === undefined || edges === undefined
        ? before === edges
        : edges.every((edge, i) => edge.every((x, k) => x === before[i]?.[k]));
    if (!moved && unchanged) return;
    const x = current.from.map((from, k) => {
      const travel = ((p[k] as number) - (current.p0[k] as number)) * scale;
      const aim = from + travel;
      if (edges === undefined) return aim;
      const lo = edges[0][k] as number;
      const hi = edges[1][k] as number;
      if (current.far[k] === 1 && from > hi && aim > hi) return Math.min(from, aim);
      if (current.far[k] === -1 && from < lo && aim < lo) return Math.max(from, aim);
      current.far[k] = 0;
      return aim < lo ? lo - resist(lo - aim, give) : aim > hi ? hi + resist(aim - hi, give) : aim;
    });
    hold(x, current);
    if (drag !== current) return;
    current.held = x;
    if (moved) {
      path.add(e.timeStamp, x);
      current.pointed = p;
    }
  };
  const move = (e: PointerLike) => {
    if (e.pointerId === drag?.id) follow(e, drag);
  };
  const up = (e: PointerLike) => {
    if (e.pointerId !== drag?.id) return;
    const current = drag;
    let velocity = zero;
    try {
      // An unchanged pointer adds no sample, preserving the stillness measured by `stop`.
      follow(e, current);
      velocity = value(path.velocity(e.timeStamp));
    } finally {
      letGo(current, velocity);
    }
  };
  const cancel = (e: PointerLike) => {
    if (e.pointerId === drag?.id) rest();
  };
  const on: [string, (e: PointerLike) => void][] = [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerup', up],
    ['pointercancel', cancel],
    // Another element can take the capture with no cancel, and the release then lands elsewhere.
    [
      'lostpointercapture',
      (e) => {
        if (e.target === undefined || e.target === (e.currentTarget ?? target)) cancel(e);
      },
    ],
  ];
  for (const [type, fn] of on) target.addEventListener(type, fn);
  return () => {
    for (const [type, fn] of on) target.removeEventListener(type, fn);
    rest();
  };
}

interface Drag {
  id: number;
  from: number[];
  far: number[];
  p0: number[];
  pointed: number[];
  held: number[];
  edges: readonly [number[], number[]] | undefined;
}
