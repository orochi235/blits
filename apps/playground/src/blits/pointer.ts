import type { Circle, Easing, Mix, Signal } from '@msb235/blits';
import type { Composition, StageSpec } from './composition';
import { bare } from './expr';
import type { Mixed } from './kit';
import { lettersIn, type Subject } from './stage';

/** Where the stage's pointer is, in dots: `x` by column, `y` by row. Every `around` circle follows it. */
export class Pointer {
  readonly circles: Circle[] = [];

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
    this.x = x;
    this.y = y;
    for (const c of this.circles) {
      c.x = x;
      c.y = y;
    }
  }

  /**
   * The scope's `around` for mix `m`: its signal over a circle of `r` dots on the pointer. One
   * radius and ease give the one signal however often code asks, so a weight calling it on every
   * read adds no circle.
   */
  aroundIn(m: Mix<Subject, Mixed>): (r: number, opts?: { ease?: Easing }) => Signal<Subject> {
    const made = new Map<number, Map<Easing | undefined, Signal<Subject>>>();
    return (r, opts = {}) => {
      if (!(r > 0)) throw new RangeError(`around takes a radius above 0, not ${r}`);
      const byEase = made.get(r) ?? new Map<Easing | undefined, Signal<Subject>>();
      const known = byEase.get(opts.ease);
      if (known) return known;
      const circle = { x: this.x, y: this.y, r };
      const signal = m.around(circle, opts);
      if (typeof opts.ease !== 'function') bare.add(signal);
      this.circles.push(circle);
      byEase.set(opts.ease, signal);
      made.set(r, byEase);
      return signal;
    };
  }
}

/**
 * Whether the composition's code names `around`, whose mixes need `plot`'s subject positions. A
 * name, not a call, so an alias of it counts; read from the strings themselves, not their JSON.
 */
export const usesAround = (c: Composition): boolean => namesAround(c);

function namesAround(x: unknown): boolean {
  if (typeof x === 'string') return /\baround\b/.test(x);
  if (typeof x !== 'object' || x === null) return false;
  return Object.values(x).some(namesAround);
}

/** Each subject's position for `plot`, in dots: column, then row. */
export const xyOf = (subjects: readonly Subject[]): Float64Array =>
  new Float64Array(subjects.flatMap((s) => [s.col, s.row]));
