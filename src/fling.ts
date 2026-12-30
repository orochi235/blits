import { track } from './fling/track.js';
import type { MotionInput } from './types/motion.js';
import type { Moving, Value, Widen } from './values/motion/motion.js';

export { type Track, track } from './fling/track.js';

/** The part of a pointer event `fling` reads. */
export interface PointerLike {
  pointerId: number;
  clientX: number;
  clientY: number;
  timeStamp: number;
  button?: number;
  /** The buttons held down. If the primary bit is clear, its press has ended. */
  buttons?: number;
  /** True for the first contact down of its pointer type: a second finger's is false. */
  isPrimary?: boolean;
  pointerType?: string;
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

/** How far a pressed pointer moves along the followed axes before the press is a drag, px. */
const SLOP = 4;

interface Claim {
  target: WeakRef<PointerTarget>;
  ended: boolean;
}

/** A drag owns a contact independently of browser capture. */
const claims = new Map<number, Claim>();

interface FlingMotion<I, O, V extends Value> extends Pick<Moving<I, O, V>, 'read'> {
  set: (subject: I, value: MotionInput<V>) => void;
  push: (subject: I, velocity: MotionInput<V>) => void;
  bounds?(subject: I): readonly [min: V, max: V] | undefined;
  to?: (subject: I, target: MotionInput<V>) => void;
}

/** A motion with a target to send home, as a spring has and a glide does not. */
interface TargetedMotion<I, O, V extends Value> extends FlingMotion<I, O, V> {
  to: (subject: I, target: MotionInput<V>) => void;
}

/** Refuses a tuple known to be of another width than two. */
type TwoWide<V extends readonly number[]> = number extends V['length']
  ? unknown
  : [V['length']] extends [2]
    ? unknown
    : never;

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
  /** Where a spring heads after the drag. Defaults to where it is let go; a glide takes none. */
  home?: V;
  ms?: number;
  stop?: number;
}

/**
 * Drags `subject` of a motion patch, usually a `glide`, by pointer on `target`, and flings it on
 * release at the pointer's velocity: a press stops it where it is, each move `set`s it under the
 * pointer, and letting go `push`es it. A press is a drag once the pointer has moved 4 px along `axis`
 * or left `target`, and only then is the pointer captured, so a link or button inside `target` is
 * still clicked; of nested flings, the first to start its drag keeps the pointer. A spring targets the held position and takes `home` as its
 * target when supplied, however the drag ends. Past the edge of a glide's `bounds` it follows less
 * and less of the drag, never more than `give` past; one caught past an edge follows the drag exactly
 * on the way in, and stays put on the way out. Bounds that change mid-drag leave it where it is, or bring it within `give` of
 * an edge that moved in past it. One pointer at a time; a canceled one lets go at rest, as does one
 * whose release a target without pointer capture missed, once it or a new primary pointer of the same type presses.
 * `axis` says how wide the subject is: `'xy'` for two axes, else one. Returns the function that
 * removes its listeners and lets go at rest of a pointer still down.
 *
 * @category fling
 */
export function fling<I, O, V extends number = number>(
  target: PointerTarget,
  motion: TargetedMotion<I, O, V>,
  subject: I,
  opts?: FlingOptions<V> & { axis?: 'x' | 'y' },
): () => void;
export function fling<I, O, V extends number = number>(
  target: PointerTarget,
  motion: FlingMotion<I, O, V>,
  subject: I,
  opts?: FlingOptions<V> & { axis?: 'x' | 'y'; home?: undefined },
): () => void;
export function fling<I, O, V extends readonly number[]>(
  target: PointerTarget,
  motion: TargetedMotion<I, O, V>,
  subject: I,
  opts: FlingOptions<NoInfer<V>> & { axis: 'xy' } & TwoWide<V>,
): () => void;
export function fling<I, O, V extends readonly number[]>(
  target: PointerTarget,
  motion: FlingMotion<I, O, V>,
  subject: I,
  opts: FlingOptions<NoInfer<V>> & { axis: 'xy'; home?: undefined } & TwoWide<V>,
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
  const most = give * REACH;
  const width = axis === 'xy' ? 2 : 1;
  const path = track<number[]>({ ms: opts.ms, stop: opts.stop, axes: width });
  let drag: Drag | undefined;
  let disposed = false;
  const at = (e: PointerLike): number[] =>
    axis === 'x' ? [e.clientX] : axis === 'y' ? [e.clientY] : [e.clientX, e.clientY];
  const value = (x: number[]) => (axis === 'xy' ? x : x[0]) as Widen<V>;
  const flat = (v: Value): number[] => (typeof v === 'number' ? [v] : [...v]);
  const zero = value(new Array<number>(width).fill(0));
  const bounds = (): Edges => {
    const edges = motion.bounds?.(subject);
    return edges === undefined ? undefined : [flat(edges[0]), flat(edges[1])];
  };
  // Each write can wake a host that drops the subject. A later write would bring it back.
  const write = (op: 'set' | 'to' | 'push', next: MotionInput<V>) => {
    if (motion.read(subject) !== undefined) motion[op]?.(subject, next);
  };
  // A write can also wake a host that tears down the fling.
  const hold = (x: number[], current: Drag) => {
    const target = value(x);
    if (drag === current) write('set', target);
    if (drag === current) write('to', target);
  };
  const release = (id: number) => {
    try {
      if (target.hasPointerCapture?.(id) !== false) target.releasePointerCapture?.(id);
    } catch {
      // A pointer already gone holds no capture to release.
    }
  };
  /** The one end of a drag, however it ends: does nothing for one already over. */
  const letGo = (ended: Drag, velocity: Widen<V>, up = false) => {
    if (drag !== ended) return;
    drag = undefined;
    const claim = claims.get(ended.id);
    if (claim?.target.deref() === target) {
      if (up) claim.ended = true;
      else claims.delete(ended.id);
    }
    if (ended.captured) release(ended.id);
    if (opts.home !== undefined) write('to', opts.home);
    write('push', velocity);
  };
  const rest = () => {
    if (drag !== undefined) letGo(drag, zero);
  };
  const least = (edges: Edges, k: number): number => edges?.[0][k] ?? Number.NEGATIVE_INFINITY;
  const greatest = (edges: Edges, k: number): number => edges?.[1][k] ?? Number.POSITIVE_INFINITY;
  /** Where on axis `k` a drag inside `edges` can hold a subject, nearest `x`. */
  const reachable = (edges: Edges, k: number, x: number): number =>
    Math.max(least(edges, k) - most, Math.min(greatest(edges, k) + most, x));
  /** Starts the drag of axis `k` over from where the subject is held and the pointer last was. */
  const grip = (current: Drag, k: number) => {
    const x = current.held[k] as number;
    const lo = least(current.edges, k);
    const hi = greatest(current.edges, k);
    current.p0[k] = current.pointed[k] as number;
    current.far[k] = x < lo ? -1 : x > hi ? 1 : 0;
    current.from[k] = x;
  };
  /** Where the drag puts the subject with the pointer at `p`. */
  const carry = (current: Drag, p: number[]): number[] =>
    current.from.map((from, k) => {
      const aim = from + ((p[k] as number) - (current.p0[k] as number)) * scale;
      const lo = least(current.edges, k);
      const hi = greatest(current.edges, k);
      const far = current.far[k];
      if ((far === 1 && from > hi && aim > hi) || (far === -1 && from < lo && aim < lo)) {
        if (far * (aim - from) >= 0) return from;
        current.from[k] = aim;
        current.p0[k] = p[k] as number;
        return aim;
      }
      current.far[k] = 0;
      return aim < lo ? lo - resist(lo - aim, give) : aim > hi ? hi + resist(aim - hi, give) : aim;
    });
  /**
   * Holds the subject against edges that changed under the drag. It stays where it is, unless an
   * edge moved in and left it out of reach, and that jump goes to `shift`, not to its velocity.
   */
  const resize = (current: Drag, edges: Edges) => {
    current.edges = edges;
    const put = carry(current, current.pointed);
    // The motion may keep the array it was last set to.
    const held = [...current.held];
    current.held = held;
    for (let k = 0; k < width; k++) {
      const x = held[k] as number;
      const kept = reachable(edges, k, x);
      const allowed = current.far[k] === 0 || current.caught[k] === true || kept === x;
      if (put[k] === x && allowed) continue;
      if (kept !== x) {
        current.shift ??= held.map(() => 0);
        current.shift[k] = (current.shift[k] as number) + kept - x;
        held[k] = kept;
      }
      current.caught[k] = false;
      grip(current, k);
    }
  };
  /** Lets only the first nested press to slip own the contact, through its release. */
  const claim = (current: Drag) => {
    for (const [id, record] of claims) {
      const owner = record.target.deref();
      if (
        owner === undefined ||
        (record.ended ? id !== current.id : owner.hasPointerCapture?.(id) === false)
      )
        claims.delete(id);
    }
    if (claims.has(current.id)) {
      rest();
      return false;
    }
    claims.set(current.id, { target: new WeakRef(target), ended: false });
    current.started = true;
    return true;
  };
  const start = (e: PointerLike, current: Drag) => {
    if (!claim(current)) return;
    if (target.setPointerCapture === undefined) return;
    try {
      target.setPointerCapture(e.pointerId);
      if (drag !== current) {
        release(e.pointerId);
        return;
      }
      current.captured = true;
    } catch (error) {
      letGo(current, zero);
      throw error;
    }
  };
  /** Whether the pointer has moved far enough from its press to drag the subject. */
  const slipped = (e: PointerLike, current: Drag): boolean =>
    Math.hypot(...at(e).map((x, k) => x - (current.pressed[k] as number))) >= SLOP;
  const down = (e: PointerLike) => {
    if (disposed || (e.button !== undefined && e.button !== 0)) return;
    if (drag !== undefined) {
      // A nested target may have lost pending capture before the browser could report it. Without
      // capture, a release can land elsewhere: the same pointer pressing again tells of one, and so
      // does a new primary contact of the same type. Stand-ins may omit the type.
      const sameType =
        drag.pointerType === undefined ||
        e.pointerType === undefined ||
        drag.pointerType === e.pointerType;
      if (
        drag.captured
          ? target.hasPointerCapture?.(drag.id) !== false
          : e.pointerId !== drag.id && !(sameType && e.isPrimary === true)
      )
        return;
      rest();
      if (disposed || drag !== undefined) return;
    }
    claims.delete(e.pointerId);
    const now = motion.read(subject);
    if (now === undefined) return;
    const here = flat(now.value);
    if (here.length !== width)
      throw new RangeError(
        `blits: a fling on axis ${axis} drags a subject ${width} wide, not ${here.length}`,
      );
    const edges = bounds();
    const p0 = at(e);
    const current: Drag = {
      id: e.pointerId,
      pointerType: e.pointerType,
      from: [...here],
      far: here.map(() => 0),
      caught: here.map((x, k) => reachable(edges, k, x) !== x),
      started: false,
      captured: false,
      pressed: p0,
      p0: [...p0],
      pointed: p0,
      held: here,
      edges,
      shift: undefined,
    };
    for (let k = 0; k < width; k++) grip(current, k);
    path.clear();
    path.add(e.timeStamp, here);
    // Set before the calls below, so a teardown one of them sets off finds a drag to end.
    drag = current;
    try {
      write('push', zero);
      hold(here, current);
    } catch (error) {
      letGo(current, zero);
      throw error;
    }
  };
  /** Places the held subject and samples it where the followed axes moved. */
  const follow = (e: PointerLike, current: Drag) => {
    if (motion.read(subject) === undefined) return;
    // Until the press is a drag, only edges that change move the subject.
    const p = current.started ? at(e) : current.pointed;
    const edges = bounds();
    const moved = p.some((pk, k) => pk !== current.pointed[k]);
    const resized = !same(current.edges, edges);
    if (resized) resize(current, edges);
    else if (!moved) return;
    const x = moved ? carry(current, p) : current.held;
    hold(x, current);
    if (drag !== current) return;
    current.held = x;
    if (moved) {
      const shift = current.shift;
      path.add(e.timeStamp, shift === undefined ? x : x.map((v, k) => v - (shift[k] as number)));
      current.pointed = p;
    }
  };
  const up = (e: PointerLike) => {
    if (e.pointerId !== drag?.id) return;
    const current = drag;
    let velocity = zero;
    // The pointer is up, so there is nothing left to capture.
    if (!current.started && slipped(e, current) && !claim(current)) return;
    try {
      // An unchanged pointer adds no sample, preserving the stillness measured by `stop`.
      follow(e, current);
      velocity = value(path.velocity(e.timeStamp));
    } finally {
      letGo(current, velocity, true);
    }
  };
  const buttonReleased = (e: PointerLike) => e.buttons !== undefined && (e.buttons & 1) === 0;
  const move = (e: PointerLike) => {
    const current = drag;
    if (current === undefined || e.pointerId !== current.id) return;
    if (buttonReleased(e)) {
      if (e.button === 0) up(e);
      else rest();
      return;
    }
    if (!current.started && slipped(e, current)) start(e, current);
    if (drag === current) follow(e, current);
  };
  /** A press at the target's rim can leave it before it has moved far enough to be a drag. */
  const leave = (e: PointerLike) => {
    const current = drag;
    if (current === undefined || e.pointerId !== current.id || current.started) return;
    if (buttonReleased(e)) rest();
    else start(e, current);
    if (drag === current) follow(e, current);
  };
  const cancel = (e: PointerLike) => {
    if (e.pointerId === drag?.id) rest();
  };
  const on: [string, (e: PointerLike) => void][] = [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerleave', leave],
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
    disposed = true;
    for (const [type, fn] of on) target.removeEventListener(type, fn);
    rest();
  };
}

type Edges = readonly [min: number[], max: number[]] | undefined;

const same = (a: Edges, b: Edges): boolean =>
  a === undefined || b === undefined
    ? a === b
    : a.every((edge, i) => edge.every((x, k) => x === b[i]?.[k]));

interface Drag {
  id: number;
  pointerType: string | undefined;
  /** Whether the press has become a drag, which moves the subject. */
  started: boolean;
  captured: boolean;
  /** Where the pointer went down. */
  pressed: number[];
  /** Where the drag aims with the pointer at `p0`, before an edge resists it. */
  from: number[];
  /** Which edge each axis is held past, 1 the greatest and -1 the least, else 0. */
  far: number[];
  /** Whether the press caught each axis out past reach, where it stays as the edges change. */
  caught: boolean[];
  p0: number[];
  /** Where the pointer last was. */
  pointed: number[];
  held: number[];
  edges: Edges;
  /** How far changes of the edges have moved the subject, which no pointer did. */
  shift: number[] | undefined;
}
