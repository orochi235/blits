import { type Circle, type Easing, input, type Mix, type Signal } from '@msb235/blits';
import { freeOf, parseExpression } from './ast';
import type { Composition, Expr, StageSpec } from './composition';
import { type Around, bare } from './expr';
import type { Mixed } from './kit';
import { lettersIn, type Subject } from './stage';

/** A mix can use many fixed circles, but the set of retained circles and curves must stay bounded. */
const MAX_CIRCLES = 128;

type EaseKey = string | undefined;
const easeKey = (e: Exclude<Easing, (u: number) => number> | undefined): EaseKey => {
  if (typeof e !== 'object' || e === null) return e;
  // Only the curve fields matter, in a stable order independent of property order.
  if (e.bezier !== undefined) return JSON.stringify({ bezier: e.bezier });
  if (e.linear !== undefined) return JSON.stringify({ linear: e.linear });
  return JSON.stringify({ steps: e.steps, jump: e.jump });
};

/** Where the stage's pointer is, in dots: `x` by column, `y` by row. Every `around` circle follows it. */
export class Pointer {
  readonly circles: Circle[] = [];
  private readonly changes = input<Subject>(() => 0);

  constructor(
    public x: number,
    public y: number,
  ) {}

  static centerOf(stage: StageSpec): Pointer {
    return stage.kind === 'dots'
      ? new Pointer((stage.cols - 1) / 2, (stage.rows - 1) / 2)
      : new Pointer((lettersIn(stage.text).length - 1) / 2, 0);
  }

  move(x: number, y: number): void {
    if (x === this.x && y === this.y) return;
    this.x = x;
    this.y = y;
    for (const c of this.circles) {
      c.x = x;
      c.y = y;
    }
    this.changes.touch();
  }

  /**
   * The scope's `around` for mix `m`: its signal over a circle of `r` dots on the pointer. Signals
   * of the same radius share its circle. Function curves are cached weakly by identity.
   */
  aroundIn(m: Mix<Subject, Mixed>): Around {
    const made = new Map<
      number,
      {
        circle: Circle;
        values: Map<EaseKey, Signal<Subject>>;
        functions: WeakMap<(u: number) => number, Signal<Subject>>;
      }
    >();
    let retained = 0;
    const around: Around = (r, opts = {}) => {
      if (!(r > 0)) throw new RangeError(`around takes a radius above 0, not ${r}`);
      const entry = made.get(r);
      const ease = opts.ease;
      const key = typeof ease === 'function' ? undefined : easeKey(ease);
      const known =
        typeof ease === 'function' ? entry?.functions.get(ease) : entry?.values.get(key);
      if (known) return known;
      if (
        (typeof ease !== 'function' && retained >= MAX_CIRCLES) ||
        (entry === undefined && made.size >= MAX_CIRCLES)
      )
        throw new RangeError(
          'around uses too many pointer circles or curves; use a fixed radius and ease',
        );
      const circle = entry?.circle ?? { x: this.x, y: this.y, r };
      const signal = input(m.around(circle, ease === undefined ? {} : { ease }), [this.changes]);
      const cached = entry ?? { circle, values: new Map(), functions: new WeakMap() };
      if (entry === undefined) {
        this.circles.push(circle);
        made.set(r, cached);
      }
      if (typeof ease === 'function') cached.functions.set(ease, signal);
      else {
        bare.add(signal);
        cached.values.set(key, signal);
        retained++;
      }
      return signal;
    };
    around.watch = () => this.changes;
    return around;
  }
}

/**
 * Whether the composition's code names `around`, whose mixes need `plot`'s subject positions. A
 * name, not a call, so an alias of it counts; read from the strings themselves, not their JSON.
 */
export const usesAround = (c: Composition, ...extra: Expr[]): boolean =>
  namesAround(c) || extra.some((expr) => namesAround(expr.code));

function namesAround(x: unknown): boolean {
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
