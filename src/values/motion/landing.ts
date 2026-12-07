import { absent } from '../../engine/subject/numbers.js';
import { EASED, landsAfter } from './laws/closed.js';
import { RunFlag } from './laws/stretch.js';
import { type Motions, RunField } from './motions.js';

/** Whether the motion's reached subjects are still at their current voice times. */
export function motionLanded<I>(motion: Motions<I>, reaches: (subject: I) => boolean): boolean {
  const { numbers, runs, xs, vs } = motion;
  for (let s = 0; s < numbers.size; s++) {
    const subject = numbers.subject(s);
    if (subject === absent) continue;
    const t = motion.frame(subject);
    if (Number.isNaN(t)) {
      if (!reaches(subject)) continue;
      return false;
    }
    const b = motion.base(s);
    const flags = runs[b + RunField.FLAGS] as number;
    if (flags & RunFlag.PENDING) return false;
    const at = runs[b + RunField.AT] as number;
    if (t < at && (flags & RunFlag.OLDER)) {
      const earlier = motion.playing(s, t);
      if (t < earlier.at || !motion.evaluateSegment(earlier, t, xs, vs)) return false;
    } else if (t < at || !motion.evaluateLatest(s, t, xs, vs)) return false;
  }
  return true;
}

/** The most any reached subject may still need before landing, or 0 if a change may land first. */
export function motionLandsIn<I>(motion: Motions<I>, reaches: (subject: I) => boolean): number {
  const { numbers, runs, lawBuf: law, space, xs, vs, n } = motion;
  let most = 0;
  for (let s = 0; s < numbers.size; s++) {
    const subject = numbers.subject(s);
    if (subject === absent) continue;
    const t = motion.frame(subject);
    if (Number.isNaN(t)) {
      if (!reaches(subject)) continue;
      return 0;
    }
    const flags = runs[motion.base(s) + RunField.FLAGS] as number;
    if (flags & RunFlag.PENDING) return 0;
    const seg = motion.playing(s, t);
    if (t < seg.at) return 0;
    if (law[0] === EASED) {
      most = Math.max(most, seg.at + seg.ms - t);
      continue;
    }
    if (space !== null && space.landsAfter === undefined) return 0;
    if (motion.evaluateSegment(seg, t, xs, vs)) continue;
    if (space?.landsAfter !== undefined) {
      most = Math.max(most, space.landsAfter(law, xs, 0, vs, 0, seg.to, 0));
    } else {
      for (let i = 0; i < n; i++) xs[i] = (xs[i] as number) - (seg.to[i] as number);
      most = Math.max(most, landsAfter(law, n, xs, vs));
    }
    if (most === Number.POSITIVE_INFINITY) return most;
  }
  return most;
}
