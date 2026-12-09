import { type Due, land, playingIn, stretchThen } from '../../values/motion/laws/chain.js';
import type { Change, Run, Segment } from '../../values/motion/laws/stretch.js';
import type { Loan, Motions } from '../../values/motion/motions.js';
import { reading } from '../mix/signals/reading.js';
import { type Cut, within } from './seek/cut.js';

/** Whether `c` was made by frame `cut`; one made with no mix playing its patch was. */
const madeBy = (c: Change, cut: Cut): boolean =>
  c.wokeSeq !== undefined
    ? within(cut, c.wokeSeq, true)
    : c.seq === undefined || Number.isNaN(c.seq) || within(cut, c.seq, c.early === true);

/**
 * Reads the run with only the changes made by `cut`. An unstamped change takes the read's time,
 * as it would on the subject's next live probe. Nothing is committed to the live run.
 */
export function sampleThen<I>(
  motions: Motions<I>,
  subject: I,
  t: number,
  cut: Cut,
  loan?: Loan<I>,
): number {
  const run =
    loan === undefined
      ? (motions.runThen(subject, cut) ?? motions.freshRun(subject, false))
      : motions.freshRun(subject, false, loan);
  const by = (change: Change) => madeBy(change, cut);
  const kept = run.stretches
    .map((seg) => stretchThen(seg, by))
    .filter((seg) => seg.change === undefined || by(seg.change));
  const due: Due[] = [];
  let chain = kept;
  if (kept.length !== run.stretches.length) {
    const base = kept[0] ?? motions.freshRun(subject, false).stretches[0];
    chain = [base as Segment];
    for (const seg of kept.slice(1))
      if (seg.change !== undefined && seg.at <= t) due.push({ a: seg.at, change: seg.change });
  }
  const changes =
    loan === undefined
      ? run.pending
      : (reading.ahead?.get(motions)?.get(subject) as readonly Change[] | undefined);
  for (const change of changes ?? []) {
    const a = change.at ?? t;
    if (a <= t && change.dozing !== true && madeBy(change, cut)) due.push({ a, change });
  }
  const seg =
    due.length === 0
      ? playingIn(chain, t)
      : land(
          motions,
          subject,
          [...chain],
          due.sort((a, b) => a.a - b.a),
          0,
          t,
        );
  motions.evaluateSegment(seg, t, motions.xs, motions.vs);
  return run.flags;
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
): number {
  const run = ahead.make();
  const due: Due[] = [];
  for (const change of ahead.changes) {
    const a = change.at as number;
    if (a > at) break;
    due.push({ a, change });
  }
  const chain = [...run.stretches];
  const seg = due.length === 0 ? playingIn(chain, at) : land(motions, subject, chain, due, 0, at);
  motions.evaluateSegment(seg, at, motions.xs, motions.vs);
  return run.flags;
}
