import type { Voice } from './composition';
import { compileExpr, type Scope } from './expr';
import type { Subject } from './stage';

/**
 * What voice `v`'s `stagger` gives each of `subjects`, ms, as the mix asks it: only a subject its
 * `target` takes is asked, so one it leaves out reads NaN; a throw or a result that is not a finite
 * number reads 0, as the mix's fallback does. Without a stagger, null leaves a reachable voice
 * at its authored timing and an empty list says its target took nobody.
 * Null also leaves the timing alone when either expression does not compile.
 */
export function compileDelays(
  v: Pick<Voice, 'stagger' | 'target'>,
  scope: Scope,
): (subjects: readonly Subject[]) => number[] | null {
  const target = v.target && compileExpr<(s: Subject) => unknown>(v.target, scope, false);
  if (target && 'error' in target) return () => null;
  if (!v.stagger) {
    return (subjects) => (target && !subjects.some((s) => target.fn(s) === true) ? [] : null);
  }
  const stagger = compileExpr<(s: Subject) => unknown>(v.stagger, scope, 0);
  if ('error' in stagger) return () => null;
  return (subjects) =>
    subjects.map((s) => {
      if (target && target.fn(s) !== true) return Number.NaN;
      const d = stagger.fn(s);
      return typeof d === 'number' && Number.isFinite(d) ? d : 0;
    });
}
