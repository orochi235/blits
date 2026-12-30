import type { Circle, Easing, Mix, Signal } from '@msb235/blits';
import { freeOf, parseExpression } from './ast';
import type { Composition, Expr, StageSpec } from './composition';
import { type Around, bare, type Faults, message, synchronous } from './expr';
import type { Mixed } from './kit';
import { drawnLetterCount, type Subject } from './stage';

/** Curves one mix keeps ready to read again; past it, the one read longest ago makes room. */
const MAX_CURVES = 128;

/** Where a circle keeps its function curves, which are held weakly, among its named and written ones. */
const FUNCTIONS = Symbol('functions');
type CurveKey = string | undefined | typeof FUNCTIONS;

/** Read each shape once for both the cache key and the engine's curve builder. Keep all supplied
 * forms so the engine still refuses a combination of forms. */
const shapeOf = (ease: Easing | undefined): Easing | undefined =>
  typeof ease !== 'object' || ease === null
    ? ease
    : ({ bezier: ease.bezier, linear: ease.linear, steps: ease.steps, jump: ease.jump } as Easing);

type Curve = (u: number) => number;

function curveValue(ease: Curve, u: number): number {
  const reason = 'around ease must answer with a finite number';
  const value = synchronous(ease(u), reason);
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  throw new Error(reason);
}

interface Kept {
  /** When it was last read, by the cache's own count. */
  used: number;
  signal?: Signal<Subject>;
  functions?: WeakMap<Curve, Signal<Subject>>;
}

interface Ring {
  circle: Circle;
  curves: Map<CurveKey, Kept>;
}

/** Where the stage's pointer is, in dots: `x` by column, `y` by row. Every `around` circle follows it. */
export class Pointer {
  /** The circles whose signals a mix keeps ready; one let go of still follows the pointer. */
  readonly circles = new Set<Circle>();
  /** Whether anything has asked for a circle, which a move then has to be read again for. */
  followed = false;

  constructor(
    public x: number,
    public y: number,
  ) {}

  static centerOf(stage: StageSpec): Pointer {
    return stage.kind === 'dots'
      ? new Pointer((stage.cols - 1) / 2, (stage.rows - 1) / 2)
      : new Pointer((Math.max(1, drawnLetterCount(stage.text)) - 1) / 2, 0);
  }

  move(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  /** A circle that reads the pointer itself, so it follows for as long as anything holds it. */
  private circle(r: number): Circle {
    const at = this;
    this.followed = true;
    return {
      get x() {
        return at.x;
      },
      get y() {
        return at.y;
      },
      r,
    };
  }

  /**
   * The scope's `around` for mix `m`: its signal over a circle of `r` dots on the pointer. Signals
   * of the same radius share its circle. Function curves are cached weakly by identity.
   */
  aroundIn(m: Mix<Subject, Mixed>): Around {
    const rings = new Map<number, Ring>();
    let captured: Map<object, { circle: Circle; ease: Curve }> | undefined;
    let kept = 0;
    let reads = 0;
    const dropOldest = () => {
      let from: Ring | undefined;
      let key: CurveKey;
      let oldest = Number.POSITIVE_INFINITY;
      for (const ring of rings.values())
        for (const [k, { used }] of ring.curves)
          if (used < oldest) {
            oldest = used;
            from = ring;
            key = k;
          }
      if (from === undefined) return;
      from.curves.delete(key);
      kept--;
      if (from.curves.size > 0) return;
      rings.delete(from.circle.r);
      this.circles.delete(from.circle);
    };
    const around: Around = (r, opts = {}) => {
      if (!(r > 0)) throw new RangeError(`around takes a radius above 0, not ${r}`);
      const ease = shapeOf(opts.ease);
      const custom = typeof ease === 'function';
      const key = custom ? FUNCTIONS : typeof ease === 'object' ? JSON.stringify(ease) : ease;
      const ring = rings.get(r);
      const known = ring?.curves.get(key);
      if (ring && known !== undefined) {
        known.used = ++reads;
        const signal = custom ? known.functions?.get(ease) : known.signal;
        if (signal !== undefined) {
          if (custom) captured?.set(signal, { circle: ring.circle, ease });
          return signal;
        }
      }
      const circle = ring?.circle ?? this.circle(r);
      // The engine's own signal, unwrapped: it carries the circle that bounds a voice it weighs.
      const signal = m.around(
        circle,
        custom ? { ease: (u) => curveValue(ease, u) } : ease === undefined ? {} : { ease },
      );
      if (custom) captured?.set(signal, { circle, ease });
      else bare.add(signal);
      if (custom && known?.functions !== undefined) {
        known.functions.set(ease, signal);
        return signal;
      }
      if (kept >= MAX_CURVES) dropOldest();
      // Dropping the oldest can have let go of this very circle's ring.
      const into = rings.get(r) ?? { circle, curves: new Map<CurveKey, Kept>() };
      into.curves.set(key, {
        used: ++reads,
        ...(custom ? { functions: new WeakMap([[ease, signal]]) } : { signal }),
      });
      kept++;
      rings.set(r, into);
      this.circles.add(circle);
      return signal;
    };
    around.capture = (make) => {
      const previous = captured;
      const curves = new Map<object, { circle: Circle; ease: Curve }>();
      captured = curves;
      try {
        return { result: make(), guarded };
      } finally {
        captured = previous;
      }

      function guarded(signal: object, faults: Faults) {
        const curve = curves.get(signal);
        if (!curve) return undefined;
        const guarded = m.around(curve.circle, {
          ease: (u) => {
            try {
              return curveValue(curve.ease, u);
            } catch (err) {
              faults.count++;
              faults.first ??= message(err);
              return 0;
            }
          },
        });
        bare.add(guarded);
        return guarded;
      }
    };
    let watched: Signal<Subject> | undefined;
    around.watch = () => {
      watched ??= m.around(this.circle(1));
      return watched;
    };
    return around;
  }
}

/**
 * Whether the composition's code names `around`, whose mixes need `plot`'s subject positions. A
 * name, not a call, so an alias of it counts; read from the strings themselves, not their JSON.
 */
export const usesAround = (c: Composition, ...extra: Expr[]): boolean =>
  namesAround(c) || extra.some((expr) => namesAround(expr.code));

export function namesAround(x: unknown): boolean {
  if (typeof x === 'string') {
    if (/\baround\b/.test(x)) return true;
    if (!x.includes('\\u')) return false;
    const parsed = parseExpression(x);
    try {
      return parsed !== null && freeOf(parsed.root).has('around');
    } catch {
      // A deeply nested expression can still name the pointer; provide its positions to compile.
      return true;
    }
  }
  if (typeof x !== 'object' || x === null) return false;
  return Object.values(x).some(namesAround);
}

/** Each subject's position for `plot`, in dots: column, then row. */
export const xyOf = (subjects: readonly Subject[]): Float64Array =>
  new Float64Array(subjects.flatMap((s) => [s.col, s.row]));
