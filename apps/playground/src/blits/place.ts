import type { Expr } from './composition';
import { compileExpr, type Faults, type Scope } from './expr';
import { messageOf } from './spec';
import type { Subject } from './stage';

/** Where a subject stands at score ms `t`, in dots: `[column, row]`. */
export type PlaceFn = (s: Subject, t: number) => unknown;

export interface Placing {
  fn: PlaceFn;
  faults: Faults;
}

/** The composition's `place` compiled, or its error. */
export const compilePlace = (expr: Expr, scope: Scope) =>
  compileExpr<PlaceFn>(expr, scope, undefined);

/**
 * Writes where each subject stands at `t` into `xy`, column then row; a subject `fn` answers
 * anything but two finite numbers for keeps its grid place.
 */
export function writePlaces(
  { fn, faults }: Placing,
  subjects: readonly Subject[],
  t: number,
  xy: Float64Array,
): void {
  for (const s of subjects) {
    let col = s.col;
    let row = s.row;
    try {
      const at = fn(s, t);
      if (Array.isArray(at) && at.length === 2) {
        const x = at[0] as number;
        const y = at[1] as number;
        if (Number.isFinite(x) && Number.isFinite(y)) {
          col = x;
          row = y;
        }
      }
    } catch (err) {
      faults.count++;
      faults.first ??= messageOf(err);
    }
    xy[s.index * 2] = col;
    xy[s.index * 2 + 1] = row;
  }
}
