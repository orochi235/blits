import { lastIndex } from '../../engine/history/sorted.js';
import { absent } from '../../engine/subject/numbers.js';
import { lastStepOf } from './easing/easing.js';
import { arrived, progress } from './easing/tweened.js';
import { canSpringBack, EASED, landsAfter } from './laws/closed.js';
import type { SettleMeasure } from './laws/spaces.js';
import { RunFlag, type Segment } from './laws/stretch.js';
import { type Motions, RunField } from './motions.js';

// These solves run no user callbacks. Start each subject with an empty residual.
const energy: SettleMeasure = { distance: 0, speed: 0, permanent: true };

function landingMeasure(form: number | undefined, permanent: boolean): SettleMeasure | undefined {
  if (!permanent || !canSpringBack(form)) return undefined;
  energy.distance = 0;
  energy.speed = 0;
  energy.dot = 0;
  return energy;
}

/**
 * Whether the subjects a voice reaches are still, each at its voice time `at` gives: NaN for one the
 * voice has not met.
 */
export function motionLanded<I>(
  motion: Motions<I>,
  at: (subject: I) => number,
  reaches: (subject: I) => boolean,
  permanent = false,
): boolean {
  const { numbers, runs, lawBuf, xs, vs } = motion;
  const tween = lawBuf[0] === EASED;
  const end = tween ? lastStepOf(motion.ease) : 1;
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
      if (permanent) return false;
      const earlier = motion.playing(s, t);
      if (
        t < earlier.at ||
        !(tween
          ? tweenArrived(motion, earlier, t, end)
          : motion.evaluateSegment(earlier, t, xs, vs, landingMeasure(lawBuf[0], permanent)))
      )
        return false;
    } else if (tween) {
      const x = b + RunField.X0;
      const u = progress(t, since, runs[b + RunField.MS] as number);
      if (!arrived(u, end, motion.n, runs, x, runs, x + 2 * motion.n)) return false;
    } else if (
      t < since ||
      !motion.evaluateLatest(s, t, xs, vs, landingMeasure(lawBuf[0], permanent))
    )
      return false;
  }
  return true;
}

/**
 * Whether a subject the motion has not numbered would sit where it heads at voice time `t`, played
 * from the stretch its first read starts: worked out without numbering it or keeping the stretch.
 */
export function freshLanded<I>(
  motion: Motions<I>,
  subject: I,
  t: number,
  permanent = false,
): boolean {
  if (Number.isNaN(t)) return false;
  const seg = motion.ahead(subject, t);
  if (seg === undefined || t < seg.at) return false;
  if (motion.lawBuf[0] === EASED) return tweenArrived(motion, seg, t, lastStepOf(motion.ease));
  return motion.evaluateSegment(
    seg,
    t,
    motion.xs,
    motion.vs,
    landingMeasure(motion.lawBuf[0], permanent),
  );
}

/** The most any reached subject may still need before landing, or NaN if a change may land first. */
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
      return Number.NaN;
    }
    const flags = runs[motion.base(s) + RunField.FLAGS] as number;
    if (flags & RunFlag.PENDING) return Number.NaN;
    const latest = runs[motion.base(s) + RunField.AT] as number;
    const older = t < latest ? motion.older?.[s] : undefined;
    let segment: Segment;
    let untilChange = Number.POSITIVE_INFINITY;
    if (older === undefined) segment = motion.latest(s);
    else {
      const from = older[0]?.change === undefined ? 1 : 0;
      const i = lastIndex(older, t, true, from);
      segment = (older[i] ?? older[0]) as Segment;
      const next = older[Math.max(from, i + 1)];
      untilChange = (next?.at ?? latest) - t;
    }
    const left = segmentLandsIn(motion, segment, t);
    if (Number.isNaN(left)) return Number.NaN;
    most = Math.max(most, Math.min(left, untilChange));
  }
  return most;
}

/**
 * `motionLandsIn` for a subject the motion has not numbered, played from the stretch its first read
 * starts, kept nowhere: NaN where it cannot be told.
 */
export function freshLandsIn<I>(motion: Motions<I>, subject: I, t: number): number {
  if (Number.isNaN(t)) return Number.NaN;
  const seg = motion.ahead(subject, t);
  if (seg === undefined) return Number.NaN;
  return segmentLandsIn(motion, seg, t);
}

function tweenArrived<I>(motion: Motions<I>, seg: Segment, t: number, end: number): boolean {
  return arrived(progress(t, seg.at, seg.ms), end, motion.n, seg.x0, 0, seg.to, 0);
}

/** The ms a stretch needs from `t` to land: 0 once it has, NaN where it cannot be told. */
function segmentLandsIn<I>(motion: Motions<I>, seg: Segment, t: number): number {
  const { lawBuf: law, space, xs, vs, n } = motion;
  if (t < seg.at) return Number.NaN;
  if (law[0] === EASED) {
    const end = lastStepOf(motion.ease);
    const u = progress(t, seg.at, seg.ms);
    if (arrived(u, end, n, seg.x0, 0, seg.to, 0)) return 0;
    const left = seg.at + seg.ms * end - t;
    return left > 0 ? left : (end - u) * seg.ms;
  }
  if (motion.evaluateSegment(seg, t, xs, vs)) return 0;
  if (space !== null && space.landsAfter === undefined) return Number.NaN;
  if (space?.landsAfter !== undefined) return space.landsAfter(law, xs, 0, vs, 0, seg.to, 0);
  for (let i = 0; i < n; i++) xs[i] = (xs[i] as number) - (seg.to[i] as number);
  return landsAfter(law, n, xs, vs);
}
