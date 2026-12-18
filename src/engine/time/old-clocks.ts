import type { Clock } from './clock.js';
import type { Stint } from './stints.js';

/**
 * A clock an owned voice ran on before or would take again, as a store written by 2.0.0 or before
 * kept it, with the one before it.
 */
export interface Earlier extends Clock {
  /** Absent from a store written before it was kept, as the rest marked so are. */
  readonly rebuilds?: number;
  readonly rateWritten?: boolean;
  readonly skipped: boolean;
  readonly pendingSeek?: boolean;
  readonly pendingKeep?: boolean;
  readonly prev: Earlier | null;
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
}

/**
 * The stints old controls stand for, and which of them the voice ran on; null where they hold one
 * clock. No mix time was kept, so their order alone says which is in force.
 */
export function stintsFrom(c: OldControls): { stints: Stint[]; stint: number } | null {
  const before: Earlier[] = [];
  for (let e = c.earlier ?? null; e !== null; e = e.prev) before.unshift(e);
  const after: Earlier[] = [];
  for (let e = c.later ?? null; e !== null; e = e.prev) after.push(e);
  if (before.length + after.length === 0) return null;
  const all = [...before, { ...c, rebuilds: c.clockRebuilds ?? c.rebuilds }, ...after];
  const stints = all.map(
    (e, n): Stint => ({
      anchorNow: e.anchorNow,
      ...(e.clockSince !== undefined && { clockSince: e.clockSince }),
      ...(e.lastWay !== undefined && { lastWay: e.lastWay }),
      anchorElapsed: e.anchorElapsed,
      rate: e.rate,
      ramp: e.ramp,
      rebuilds: e.rebuilds ?? c.rebuilds,
      skipped: e.skipped ?? false,
      rateWritten: e.rateWritten ?? false,
      pendingSeek: e.pendingSeek ?? false,
      pendingKeep: e.pendingKeep ?? false,
      from: n === 0 ? Number.NEGATIVE_INFINITY : (e.clockSince ?? e.anchorNow),
      since: Number.NEGATIVE_INFINITY,
      n,
      sought: false,
    }),
  );
  return { stints, stint: before.length };
}
