import type { Expr } from './composition';
import { compileExpr, type Faults, type Scope } from './expr';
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
  { fn }: Placing,
  subjects: readonly Subject[],
  t: number,
  xy: Float64Array,
): void {
  for (const s of subjects) {
    const at = fn(s, t);
    const ok =
      Array.isArray(at) && at.length === 2 && Number.isFinite(at[0]) && Number.isFinite(at[1]);
    xy[s.index * 2] = ok ? (at[0] as number) : s.col;
    xy[s.index * 2 + 1] = ok ? (at[1] as number) : s.row;
  }
}
