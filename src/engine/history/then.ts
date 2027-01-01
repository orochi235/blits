import type { Coverage } from '../../values/color/coverage.js';
import { chainThen, type Due, dueOrder, land } from '../../values/motion/laws/chain.js';
import type { Change, Run, Segment } from '../../values/motion/laws/stretch.js';
import type { Loan, Motions } from '../../values/motion/motions.js';
import { reading } from '../mix/signals/reading.js';
import { type Cut, within } from './seek/cut.js';

/** Whether `c` counted by frame `cut`, one made in a sleep from its wake; one made with no mix playing its patch did. */
export const madeBy = <I>(motions: Motions<I>, c: Change, cut: Cut): boolean =>
  // One made on another clock is placed by its voice time alone.
  motions.madeApart(c, cut.clock) ||
  (c.wokeSeq !== undefined
    ? within(cut, c.wokeSeq, true)
    : c.seq === undefined || Number.isNaN(c.seq) || within(cut, c.seq, c.early === true));

/**
 * Reads the run with only the changes made by `cut`. An unstamped change takes the read's time,
 * as it would on the subject's next live probe. Nothing is committed to the live run. With
 * `coverage`, what it reads is what the sample contributes; without it, where the motion is.
 */
export function sampleThen<I>(
  motions: Motions<I>,
  subject: I,
  t: number,
  cut: Cut,
  loan?: Loan<I>,
  coverage: Coverage | null = null,
): number {
  const prior = loan === undefined ? motions.runThen(subject, cut) : undefined;
  const run = prior ?? motions.freshRun(subject, false, loan);
  const seg = stretchThen(motions, subject, t, cut, run, prior !== undefined, false, loan);
  motions.contributeSegment(seg, t, motions.xs, motions.vs, coverage);
  return run.flags;
}

/** Chooses the stretch visible at a cut. Direct reads leave unstamped writes waiting. */
export function stretchThen<I>(
  motions: Motions<I>,
  subject: I,
  t: number,
  cut: Cut,
  run: Run,
  held: boolean,
  stampedOnly: boolean,
  loan?: Loan<I>,
): Segment {
  const by = (change: Change) => madeBy(motions, change, cut);
  const chain = chainThen(motions, subject, run.stretches, by);
  if (chain.length === 0)
    chain.push(motions.freshRun(subject, false, loan).stretches[0] as Segment);
  const due: Due[] = [];
  const changes = !held
    ? (reading.ahead?.get(motions)?.get(subject) as readonly Change[] | undefined)
    : run.pending;
  for (const change of changes ?? []) {
    if (stampedOnly && change.at === undefined) continue;
    const a = change.at ?? t;
    if (a <= t && change.dozing !== true && by(change)) due.push({ a, change });
  }
  return land(motions, subject, chain, due.sort(dueOrder), 0, t);
}

/** One revived motion life, private to the projection stages that can read it. */
export interface AheadRun {
  make(): Run;
  changes: readonly Change[];
}

export type AheadRuns = Map<object, Map<unknown, AheadRun>>;

export function sampleAheadRun<I>(
  motions: Motions<I>,
  subject: I,
  at: number,
  ahead: AheadRun,
  coverage: Coverage | null = null,
): number {
  const run = ahead.make();
  const seg = stretchAhead(motions, subject, at, run, ahead.changes);
  motions.contributeSegment(seg, at, motions.xs, motions.vs, coverage);
  return run.flags;
}

export function stretchAhead<I>(
  motions: Motions<I>,
  subject: I,
  at: number,
  run: Run,
  changes: readonly Change[],
): Segment {
  const due: Due[] = [];
  for (const change of changes) {
    const a = change.at as number;
    if (a > at) break;
    due.push({ a, change });
  }
  return land(motions, subject, [...run.stretches], due, 0, at);
}
