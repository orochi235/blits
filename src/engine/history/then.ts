import { type Due, land, playingIn } from '../../values/motion/laws/chain.js';
import type { Change } from '../../values/motion/laws/stretch.js';
import type { Motions } from '../../values/motion/motions.js';
import { type Cut, within } from './seek/cut.js';

/** Whether `c` was made by frame `cut`; one made with no mix playing its patch was. */
const madeBy = (c: Change, cut: Cut): boolean =>
  c.seq === undefined || Number.isNaN(c.seq) || within(cut, c.seq, c.early === true);

/**
 * Reads the run with only the changes made by `cut`. An unstamped change takes the read's time,
 * as it would on the subject's next live probe. Nothing is committed to the live run.
 */
export function sampleThen<I>(motions: Motions<I>, subject: I, t: number, cut: Cut): number {
  const run = motions.runThen(subject, cut) ?? motions.freshRun(subject, false);
  const kept = run.stretches.filter((seg) => seg.change === undefined || madeBy(seg.change, cut));
  const pending = (run.pending ?? []).filter((c) => madeBy(c, cut));
  let chain = kept;
  if (kept.length !== run.stretches.length) {
    const base = kept[0] ?? motions.freshRun(subject, false).stretches[0];
    chain = [base as (typeof kept)[number]];
    for (const seg of kept.slice(1)) if (seg.change !== undefined) pending.push(seg.change);
  }
  const due: Due[] = [];
  for (const change of pending) {
    const a = change.at ?? t;
    if (a <= t && change.dozing !== true) due.push({ a, change });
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
