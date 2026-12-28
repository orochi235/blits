import { absent } from '../../engine/subject/numbers.js';
import { lastStepOf } from './easing/easing.js';
import { EASED, landsAfter } from './laws/closed.js';
import { RunFlag, type Segment } from './laws/stretch.js';
import { type Motions, RunField } from './motions.js';

/**
 * Whether the subjects a voice reaches are still, each at its voice time `at` gives: NaN for one the
 * voice has not met.
 */
export function motionLanded<I>(
  motion: Motions<I>,
  at: (subject: I) => number,
  reaches: (subject: I) => boolean,
): boolean {
  const { numbers, runs, lawBuf, xs, vs } = motion;
  const steppedEnd = lawBuf[0] === EASED ? lastStepOf(motion.ease) : 1;
  for (let s = 0; s < numbers.size; s++) {
    const subject = numbers.subject(s);
    if (subject === absent) continue;
    const t = at(subject);
    if (Number.isNaN(t)) {
      if (!reaches(subject)) continue;
      return false;
    }
    const b = motion.base(s);
    const flags = runs[b + RunField.FLAGS] as number;
    if (flags & RunFlag.PENDING) return false;
    const since = runs[b + RunField.AT] as number;
    if (t < since && flags & RunFlag.OLDER) {
      const earlier = motion.playing(s, t);
      if (
        t < earlier.at ||
        (steppedEnd < 1
          ? t < earlier.at + earlier.ms * steppedEnd
          : !motion.evaluateSegment(earlier, t, xs, vs))
      )
        return false;
    } else if (steppedEnd < 1) {
      if (t < since + (runs[b + RunField.MS] as number) * steppedEnd) return false;
    } else if (t < since || !motion.evaluateLatest(s, t, xs, vs)) return false;
  }
  return true;
}

/**
 * Whether a subject the motion has not numbered would sit where it heads at voice time `t`, played
 * from the stretch its first read starts: worked out without numbering it or keeping the stretch.
 */
export function freshLanded<I>(motion: Motions<I>, subject: I, t: number): boolean {
  const seg = motion.ahead(subject, t);
  if (seg === undefined || t < seg.at) return false;
  const steppedEnd = motion.lawBuf[0] === EASED ? lastStepOf(motion.ease) : 1;
  if (steppedEnd < 1) return t >= seg.at + seg.ms * steppedEnd;
  return motion.evaluateSegment(seg, t, motion.xs, motion.vs);
}

/** The most any reached subject may still need before landing, or 0 if a change may land first. */
export function motionLandsIn<I>(
  motion: Motions<I>,
  at: (subject: I) => number,
  reaches: (subject: I) => boolean,
): number {
  const { numbers, runs } = motion;
  let most = 0;
  for (let s = 0; s < numbers.size; s++) {
    const subject = numbers.subject(s);
    if (subject === absent) continue;
    const t = at(subject);
    if (Number.isNaN(t)) {
      if (!reaches(subject)) continue;
      return 0;
    }
    const flags = runs[motion.base(s) + RunField.FLAGS] as number;
    if (flags & RunFlag.PENDING) return 0;
    const left = segmentLandsIn(motion, motion.playing(s, t), t);
    if (Number.isNaN(left)) return 0;
    most = Math.max(most, left);
  }
  return most;
}

/**
 * `motionLandsIn` for a subject the motion has not numbered, played from the stretch its first read
 * starts, kept nowhere: 0 where it cannot be told.
 */
export function freshLandsIn<I>(motion: Motions<I>, subject: I, t: number): number {
  const seg = motion.ahead(subject, t);
  if (seg === undefined || Number.isNaN(t)) return 0;
  const left = segmentLandsIn(motion, seg, t);
  return Number.isNaN(left) ? 0 : left;
}

/** The ms a stretch needs from `t` to land: 0 once it has, NaN where it cannot be told. */
function segmentLandsIn<I>(motion: Motions<I>, seg: Segment, t: number): number {
  const { lawBuf: law, space, xs, vs, n } = motion;
  if (t < seg.at) return Number.NaN;
  if (law[0] === EASED) return Math.max(0, seg.at + seg.ms * lastStepOf(motion.ease) - t);
  if (space !== null && space.landsAfter === undefined) return Number.NaN;
  if (motion.evaluateSegment(seg, t, xs, vs)) return 0;
  if (space?.landsAfter !== undefined) return space.landsAfter(law, xs, 0, vs, 0, seg.to, 0);
  for (let i = 0; i < n; i++) xs[i] = (xs[i] as number) - (seg.to[i] as number);
  return landsAfter(law, n, xs, vs);
}
