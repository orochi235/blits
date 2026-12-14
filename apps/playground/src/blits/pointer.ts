import { type Circle, type Easing, input, type Mix, type Signal } from '@msb235/blits';
import { freeOf, parseExpression } from './ast';
import type { Composition, Expr, StageSpec } from './composition';
import { type Around, bare } from './expr';
import type { Mixed } from './kit';
import { lettersIn, type Subject } from './stage';

/** A mix can use many fixed circles, but the set of live circles must stay bounded. */
const MAX_CIRCLES = 128;

type EaseKey = string | ((u: number) => number) | undefined;
const easeKey = (e: Easing | undefined): EaseKey => {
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
   * The scope's `around` for mix `m`: its signal over a circle of `r` dots on the pointer. One
   * radius and ease give the one signal however often code asks, so a weight calling it on every
   * read adds no circle.
   */
  aroundIn(m: Mix<Subject, Mixed>): Around {
    const made = new Map<number, Map<EaseKey, Signal<Subject>>>();
    let count = 0;
    const around: Around = (r, opts = {}) => {
      if (!(r > 0)) throw new RangeError(`around takes a radius above 0, not ${r}`);
      const byEase = made.get(r) ?? new Map<EaseKey, Signal<Subject>>();
      const ease = opts.ease;
      const key = easeKey(ease);
      const known = byEase.get(key);
      if (known) return known;
      if (count >= MAX_CIRCLES)
        throw new RangeError('around uses too many pointer circles; use a fixed radius and ease');
      const circle = { x: this.x, y: this.y, r };
      const signal = input(m.around(circle, ease === undefined ? {} : { ease }), [this.changes]);
      if (typeof ease !== 'function') bare.add(signal);
      this.circles.push(circle);
      byEase.set(key, signal);
      count++;
      made.set(r, byEase);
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
