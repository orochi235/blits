import { type Clock, clockBoundary, elapsedWith } from './clock.js';
import { type Standing, type Stint, standingOf, stintCount, stintsAt } from './stints.js';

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

/** Those a voice logged, with the mix time they were made. */
type Logged = OldControls & { readonly at: number };

/** A voice's stints by old controls, which of them it ran on, and when a seek last rebuilt its records. */
interface Given {
  stints: Stint[];
  stint: number;
  rebuiltAt: number;
}

/**
 * The stints old controls stand for: of `left`, what `stintsLeft` made of the clocks kept beside them,
 * or else those they list themselves, dated by `log`, the controls kept beside them. Null where they
 * hold one clock.
 */
export function stintsGiven(
  c: OldControls,
  left: Stint[] | null,
  log: readonly Logged[] | null = null,
): Given | null {
  const past = c.past ?? 0;
  if (left !== null && past > 0) {
    const stints = stintsAt(left, past + 1);
    let kept = stints ?? [];
    if (stintCount(stints) <= past) {
      kept = kept.slice();
      // Behind the first clock kept, it stands for all before it, as the first of any list does.
      const last = kept[kept.length - 1];
      const from = last === undefined ? Number.NEGATIVE_INFINITY : clockBoundary(c);
      const soughtBy = last?.soughtBy ?? Number.NEGATIVE_INFINITY;
      kept.push({ ...standingOf(c), from, since: from, n: past, sought: false, soughtBy });
    }
    const rebuilt = c.rebuilds > 0 ? kept.find(({ rebuilds }) => rebuilds === c.rebuilds) : null;
    return { stints: kept, stint: past, rebuiltAt: rebuilt?.since ?? Number.NEGATIVE_INFINITY };
  }
  const before: Earlier[] = [];
  for (let e = c.earlier ?? null; e !== null; e = e.prev) before.unshift(e);
  const after: Earlier[] = [];
  for (let e = c.later ?? null; e !== null; e = e.prev) after.push(e);
  if (before.length + after.length === 0) return null;
  const written = log === null ? NONE : datesOf(log);
  let since = Number.NEGATIVE_INFINITY;
  const stints = [...before, c, ...after].map((e, n): Stint => {
    // One no controls date goes by the order alone, with the one before it.
    since = Math.max(since, written.get(keyOf(e)) ?? Number.NEGATIVE_INFINITY);
    return {
      ...standingOf({ ...e, rebuilds: e.rebuilds ?? c.rebuilds }),
      from: n === 0 ? Number.NEGATIVE_INFINITY : clockBoundary(e),
      since,
      n,
      sought: false,
      soughtBy: Number.NEGATIVE_INFINITY,
    };
  });
  return { stints, stint: before.length, rebuiltAt: Number.NEGATIVE_INFINITY };
}

/** A clock by what it reads, as a store does not keep which two were one. */
function keyOf({ anchorNow, clockSince, anchorElapsed, rate, ramp }: Clock): string {
  return [anchorNow, clockSince, anchorElapsed, rate, ramp?.from, ramp?.to, ramp?.over].join();
}

const NONE: ReadonlyMap<string, number> = new Map();

/**
 * Kept for each log, as every read back takes controls from one. An old store's all come first in it,
 * so what a voice logs after them dates none of theirs.
 */
const dated = new WeakMap<readonly Logged[], Map<string, number>>();

/**
 * When each clock of an owned voice was written: at the first controls that hold it, as the voice's own
 * or among those they list. One the oldest controls hold was written by then, at no time they say.
 */
function datesOf(log: readonly Logged[]): Map<string, number> {
  const known = dated.get(log);
  if (known !== undefined) return known;
  const dates = new Map<string, number>();
  dated.set(log, dates);
  const date = (clock: Clock, at: number) => {
    const key = keyOf(clock);
    if (!dates.has(key)) dates.set(key, at);
  };
  log.forEach((c, i) => {
    const at = i === 0 ? Number.NEGATIVE_INFINITY : c.at;
    date(c, at);
    for (let e = c.earlier ?? null; e !== null; e = e.prev) date(e, at);
    for (let e = c.later ?? null; e !== null; e = e.prev) date(e, at);
  });
  return dates;
}

/** The stints of a voice with no owner that an old store paged out whole: its past clocks, then its last. */
export function stintsLeft(
  d: OldControls & { clocks?: Past[] | null; originPrefix?: Past[] | null },
): Stint[] | null {
  const all = [...(d.originPrefix ?? []), ...(d.clocks ?? [])];
  if (all.length === 0) return null;
  const stints: Stint[] = [];
  let soughtBy = Number.NEGATIVE_INFINITY;
  const add = (standing: Standing, from: number, n: number, sought: boolean): void => {
    if (sought) soughtBy = from;
    stints.push({ ...standing, from, since: from, n, sought, soughtBy });
  };
  let prior: Past | undefined;
  const enter = (p: OldControls & { cut?: number }, n: number): void => {
    if (prior === undefined) {
      add(standingOf(p), Number.NEGATIVE_INFINITY, n, false);
      return;
    }
    const from = prior.until;
    const rebuilt = (p.clockRebuilds ?? p.rebuilds) !== prior.rebuilds;
    // One seek that kept state cut every clock that had read past where it landed, so it was made
    // after the last of them.
    const landed = prior.cut === p.cut ? undefined : prior.cut;
    const runs = p.anchorNow > from;
    if (n <= stintCount(stints) || !(runs || landed !== undefined)) {
      add(standingOf(p), from, n, prior.sought || rebuilt || landed !== undefined);
      return;
    }
    // Those between were let go of, as none read further than the ones kept since a rebuild. One
    // among them took the clock where the next begins, so until then it is held. Where the seek
    // landed is kept, and not when: at the latest as the clock before it was left, so it stands there.
    const first = landed ?? elapsedWith(prior, from);
    if (prior.sought) soughtBy = from;
    add(
      {
        ...standingOf(rebuilt ? prior : p),
        anchorNow: from,
        clockSince: undefined,
        anchorElapsed: first,
        rate: rebuilt || !runs ? 0 : (p.anchorElapsed - first) / (p.anchorNow - from),
        ramp: null,
      },
      from,
      stintCount(stints),
      landed !== undefined,
    );
    add(standingOf(p), runs ? p.anchorNow : from, n, rebuilt);
  };
  all.forEach((p, i) => {
    enter(p, p.n ?? i);
    prior = p;
  });
  enter({ ...d, cut: undefined }, Math.max(d.past ?? 0, stintCount(stints)));
  return stints;
}
