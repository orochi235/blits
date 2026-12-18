import { type Clock, clockBoundary, elapsedWith } from './clock.js';
import { type Stint, standingOf, stintCount, stintsAt } from './stints.js';

/** What stores written by 2.0.0 or before kept of a voice's clocks, read as stints. */

/** A clock an owned voice ran on before or would take again, with the one before it. */
export interface Earlier extends Clock {
  /** Absent from a store written before it was kept, as the rest marked so are. */
  readonly rebuilds?: number;
  readonly rateWritten?: boolean;
  readonly skipped: boolean;
  readonly pendingSeek?: boolean;
  readonly pendingKeep?: boolean;
  readonly prev: Earlier | null;
}

/** A clock a voice with no owner ran on before its current one, until mix time `until`. */
export interface Past extends Clock {
  readonly until: number;
  readonly rebuilds: number;
  /** Whether the voice left it by a seek. */
  readonly sought: boolean;
  /** How many it had left before it, those let go included. */
  readonly n?: number;
  /** For one kept of those let go: a later seek that kept state went back to here. */
  readonly cut?: number;
}

/** A voice's controls as those stores kept them. */
interface OldControls extends Clock {
  clockRebuilds?: number;
  rebuilds: number;
  skipped?: boolean;
  rateWritten?: boolean;
  pendingSeek?: boolean;
  pendingKeep?: boolean;
  earlier?: Earlier | null;
  later?: Earlier | null;
  past?: number;
}

/** A voice's stints by old controls, which of them it ran on, and when a seek last rebuilt its records. */
interface Given {
  stints: Stint[];
  stint: number;
  rebuiltAt: number;
}

/**
 * The stints old controls stand for: of `left`, what `stintsLeft` made of the clocks kept beside them,
 * or else those they list themselves. Null where they hold one clock.
 */
export function stintsGiven(c: OldControls, left: Stint[] | null): Given | null {
  const past = c.past ?? 0;
  if (left !== null && past > 0) {
    const stints = stintsAt(left, past + 1) ?? [];
    if (stintCount(stints) <= past) {
      const from = clockBoundary(c);
      stints.push({ ...standingOf(c), from, since: from, n: past, sought: false, soughtBy: from });
    }
    const rebuilt = c.rebuilds > 0 ? stints.find(({ rebuilds }) => rebuilds === c.rebuilds) : null;
    return { stints, stint: past, rebuiltAt: rebuilt?.since ?? Number.NEGATIVE_INFINITY };
  }
  const before: Earlier[] = [];
  for (let e = c.earlier ?? null; e !== null; e = e.prev) before.unshift(e);
  const after: Earlier[] = [];
  for (let e = c.later ?? null; e !== null; e = e.prev) after.push(e);
  if (before.length + after.length === 0) return null;
  const stints = [...before, c, ...after].map(
    (e, n): Stint => ({
      ...standingOf({ ...e, rebuilds: e.rebuilds ?? c.rebuilds }),
      from: n === 0 ? Number.NEGATIVE_INFINITY : clockBoundary(e),
      // No mix time was kept, so their order alone says which is in force.
      since: Number.NEGATIVE_INFINITY,
      n,
      sought: false,
      soughtBy: Number.NEGATIVE_INFINITY,
    }),
  );
  return { stints, stint: before.length, rebuiltAt: Number.NEGATIVE_INFINITY };
}

/** The stints of a voice with no owner that an old store paged out whole: its past clocks, then its last. */
export function stintsLeft(
  d: OldControls & { clocks?: Past[] | null; originPrefix?: Past[] | null },
): Stint[] | null {
  const all = [...(d.originPrefix ?? []), ...(d.clocks ?? [])];
  if (all.length === 0) return null;
  const stints: Stint[] = [];
  let prior: Past | undefined;
  all.forEach((p, i) => {
    const n = p.n ?? i;
    let from = prior?.until ?? Number.NEGATIVE_INFINITY;
    let sought = prior?.sought ?? false;
    if (prior !== undefined && p.anchorNow > from && n > stintCount(stints)) {
      // Those between were let go of, as none read further than the ones kept since a rebuild. One
      // among them took the clock where the next begins, so until then it is held.
      const first = elapsedWith(prior, from);
      const rebuilt = p.rebuilds !== prior.rebuilds;
      stints.push({
        ...standingOf(rebuilt ? prior : p),
        anchorNow: from,
        anchorElapsed: first,
        rate: rebuilt ? 0 : (p.anchorElapsed - first) / (p.anchorNow - from),
        ramp: null,
        from,
        since: from,
        n: stintCount(stints),
        sought: false,
        soughtBy: from,
      });
      from = p.anchorNow;
      sought = rebuilt;
    }
    if (prior?.cut !== undefined) sought = true;
    stints.push({ ...standingOf(p), from, since: from, n, sought, soughtBy: from });
    prior = p;
  });
  const { until, sought } = prior as unknown as Past;
  const n = stintCount(stints);
  stints.push({ ...standingOf(d), from: until, since: until, n, sought, soughtBy: until });
  return stints;
}
