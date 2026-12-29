import type { Run } from '../../../values/motion/laws/stretch.js';
import type { Cut } from '../../history/seek/cut.js';
import type { Store } from '../../history/seek/store.js';
import type { AheadRuns } from '../../history/then.js';
import type { Voice } from '../../voice/voice.js';
import type { Mixer } from '../mixer.js';

/**
 * Internal: what kind of read the mix is making right now, for patches that keep state of their own
 * outside the mix. Not exported from the package.
 */
export const reading = {
  /** False while a projection reads: a patch must not commit anything then. */
  live: true,
  /** Each live mix's stand-in while a projection reads its own spatial inputs. */
  roleCopies: null as ReadonlyMap<object, Mixer<unknown, unknown>> | null,
  copies: null as ReadonlyMap<object, Mixer<unknown, unknown>> | null,
  /** The mix whose probe or pull is reading, whose notes a follower keeps; null outside one. */
  mix: null as { frame: number; readDepth: number } | null,
  /** The read depth of an isolated weight sample, which leaves no follower notes. */
  quietMix: null as object | null,
  quietDepth: 0,
  /**
   * The earliest voice time a read may still ask for; a patch keeping a history may drop what is
   * older. Infinity where the mix keeps none, so only what plays now is kept. It belongs to the read
   * that set it: a motion voice's own, or a lane fill or pull as a whole, which puts back what it found, so
   * a callback that reads another mix or voice leaves its caller's as it was.
   */
  horizon: Number.POSITIVE_INFINITY,
  /**
   * How many entries `setting.keep` has made in any mix, so a patch call that made one shows
   * without looking into the record it was made on.
   */
  kept: 0,
  /** The voice whose weight is being evaluated, for live follower marks. */
  weight: null as Voice<unknown, unknown> | null,
  /**
   * How many retargets and pushes any motion patch has taken, so a mix can tell one came mid-frame.
   * One count for every mix: a change to a spring in one mix refills the lanes of all of them.
   */
  moved: 0,
  /**
   * How many changes an `input` signal has reported, in any mix, so a fill can tell an input moved
   * since it read it. One count for every mix, as `moved` is.
   */
  inputs: 0,
  /**
   * While a read ahead that played its tape's calls reads: the retargets and pushes those calls
   * made, by motion patch and then subject, in time order. A patch applies them with its own and
   * commits none. Null for every other read.
   */
  ahead: null as Map<object, Map<unknown, unknown[]>> | null,
  aheadRuns: null as AheadRuns | null,
  /** First runs shared by the planner and samples of one trace. */
  traceRuns: null as Map<object, Store<unknown, Run>> | null,
  /**
   * While a read back under history reads: the frame it reads, so a motion patch reads the run a
   * subject had then and only the changes made by then. Null for every other read.
   */
  back: null as Cut | null,
  /**
   * While a read ahead reads past a sleep: the voice ms each motion change made in the sleep counts
   * from, as the next sync would retime it, by change. Null for every other read.
   */
  retimed: null as Map<object, number> | null,
};

/**
 * Takes what a projection's read has set off `reading`, for a live mix one of its callbacks reads:
 * left on, that read would answer for the projection's time and keep the answer as its own. Answers
 * how to put it back.
 */
export function readLive(): () => void {
  const { live, copies, roleCopies, ahead, aheadRuns, traceRuns, back, retimed } = reading;
  reading.live = true;
  reading.copies = null;
  reading.roleCopies = null;
  reading.ahead = null;
  reading.aheadRuns = null;
  reading.traceRuns = null;
  reading.back = null;
  reading.retimed = null;
  return () => {
    Object.assign(reading, {
      live,
      copies,
      roleCopies,
      ahead,
      aheadRuns,
      traceRuns,
      back,
      retimed,
    });
  };
}

/** A callback in a live role read sees the isolated mix at the same time. */
export function roleCopy<I, O>(mix: Mixer<I, O>): Mixer<I, O> | undefined {
  return reading.roleCopies?.get(mix) as Mixer<I, O> | undefined;
}
