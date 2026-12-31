import {
  type Curve,
  curveData,
  pointsOf,
  stepsOf,
  straight,
} from '../../values/motion/easing/easing.js';
import { cycleAt, waveAt, wavePlanOf } from '../../values/motion/easing/wave.js';
import { UNDER } from '../../values/motion/laws/closed.js';
import { landing } from '../../values/motion/laws/solve.js';
import type { Mixer } from '../mix/mixer.js';
import { askIn, type Reader } from '../mix/refuse.js';
import { clampWeight, elapsedWith } from '../time/clock.js';
import { delayAhead } from '../voice/stagger/delay.js';
import type { Voice } from '../voice/voice.js';
import { envelopeOf, faded } from './trace-envelope.js';
import type { Bent } from './trace-fit.js';
import { timeRounding } from './trace-time.js';

/**
 * What a trace knows of one subject's voices over its window, by slot: the times their shapes bend
 * or jump, the stretches they bend in, the slots a voice of unknown shape writes, and how many
 * voices of known shape write each slot.
 */
export interface Plan {
  knots: Map<number, number[]>;
  endKnots: Set<number>;
  bent: Map<number, Bent[]>;
  unknown: Set<number>;
  writers: Map<number, number>;
}

/** A bend whose function, and so a host's easing in it, runs as a read of `mix`, whoever calls it. */
function asRead(mix: Reader, bent: Bent): Bent {
  const [lo, hi, g, opaque, ends] = bent;
  if (g === undefined) return bent;
  const read = (t: number): number => askIn(mix, g, t);
  if (ends === undefined) return [lo, hi, read, opaque];
  return [lo, hi, read, opaque, (t, side, into) => askIn(mix, (at) => ends(at, side, into), t)];
}

export function planOf<I, O>(mix: Mixer<I, O>, subject: I, from: number, to: number): Plan {
  const plan: Plan = {
    knots: new Map(),
    endKnots: new Set(),
    bent: new Map(),
    unknown: new Set(),
    writers: new Map(),
  };
  for (const voice of mix.cued) {
    if (voice.state === 'done' || voice.muted) continue;
    const reaches = voice.subjects.get(subject)?.reaches ?? mix.aims(voice, subject);
    if (!reaches) continue;
    if (shapeOf(mix, voice, subject, from, to, plan)) continue;
    for (const slot of voice.slots) plan.unknown.add(slot);
  }
  for (const [slot, knots] of plan.knots)
    plan.knots.set(
      slot,
      knots.sort((a, b) => a - b).filter((t, i, all) => i === 0 || t !== all[i - 1]),
    );
  return plan;
}

/** The most breakpoints one voice may add to a window before it is read on the grid instead. */
const MOST = 4096;

/**
 * Adds a voice's breakpoints for one subject to `plan`, and returns true, where its shape is known
 * through the window: a `keys` voice, a `wave`, or a tween, spring, glide, or fling with no change
 * to come, on its own clock and a number weight. Returns false, adding nothing, for any other. A
 * `keys` channel whose stops are not all numbers is unknown on its own, and the rest are named.
 */
function shapeOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  from: number,
  to: number,
  plan: Plan,
): boolean {
  const spec = voice.spec;
  const built = voice.built;
  const patch = voice.patch;
  const motion = voice.motion;
  const tweened = motion !== undefined && motion.ease !== undefined && motion.space === null;
  // A spring, glide, or fling: a law's closed form, settling at the time its stretch names. A
  // bounded glide turns at its edges, where no one bend fits, so it is read on the grid.
  const lawed =
    motion !== undefined && motion.ease === undefined && motion.space === null && !motion.hasEdges;
  const waved = wavePlanOf(patch);
  if (!tweened && !lawed && waved === undefined && (patch.form !== 'keys' || built === null))
    return false;
  if (patch.step !== undefined) return false;
  if (typeof spec.weight === 'function' || voice.owner !== null || voice.holding !== null)
    return false;
  if (voice.fitting !== null || voice.arc !== null || voice.blend !== null || voice.remap !== null)
    return false;
  if (spec.anchor !== undefined || spec.role !== undefined || spec.within !== undefined)
    return false;
  if (spec.stepMs !== undefined || spec.from !== undefined) return false;
  const ramp = voice.ramp;
  // A ramp between two rates going forward keeps its clock running forward, bent while it lasts.
  if (ramp !== null && !(ramp.from >= 0 && voice.state !== 'pending')) return false;
  if (!((ramp === null ? voice.rate : ramp.to) > 0)) return false;
  if (voice.parts !== null || voice.parted !== null || voice.left !== null) return false;
  // Under a mix rate, a waiting voice's start is pinned to the host's clock, where a ramp moves it.
  if (voice.state === 'pending' && mix.clock.pace !== null) return false;

  const knots: number[] = [];
  const bent: Bent[] = [];
  const bentBy = new Map<number, Bent[]>();
  // One within rounding of an end is that end, as a clock rebased or sought lands a hair off it.
  const slack = timeRounding(from, to);
  let endKnot = false;
  const at = (t: number): void => {
    if (t > from + slack && t < to - slack) knots.push(t);
    else if (Math.abs(t - to) <= slack) endKnot = true;
  };
  const held = voice.sharing ? undefined : voice.subjects.get(subject);
  const delay = held?.delay ?? delayAhead(mix, voice, subject, 'trace');
  const reached = voice.elapsedAt(from);
  // A ramp's clock inverts within rounding; a jump is read on its own side only at or after it.
  const time = (raw: number): number => {
    let t = voice.timeAt(raw + delay);
    // One a clock ramping up from rest has passed is behind the window, not never.
    if (t === Number.POSITIVE_INFINITY && raw + delay <= reached) return Number.NEGATIVE_INFINITY;
    let step = Math.abs(t) * Number.EPSILON || Number.MIN_VALUE;
    for (let i = 0; i < 64 && voice.elapsedAt(t) < raw + delay; i++, step *= 2) t += step;
    return t;
  };
  /** The subject's own time on the voice's clock at mix time `t`. */
  const clock = {
    anchorNow: voice.anchorNow,
    anchorElapsed: voice.anchorElapsed,
    rate: voice.rate,
    ramp,
  };
  const own = (t: number): number => elapsedWith(clock, t) - delay;
  const e0 = own(from);
  /** An easing run from 0 at the subject's own time `r0` to 1 at `r1`. */
  const easeOver = (r0: number, r1: number, ease: Curve): Bent => {
    const lo = time(r0);
    const hi = time(r1);
    // At an end, exactly 0 or 1: a steep easing moves far within the rounding of its time there.
    const u = (t: number): number =>
      t <= lo + slack ? 0 : t >= hi - slack ? 1 : clampWeight((own(t) - r0) / (r1 - r0));
    return [lo, hi, (t) => ease(u(t)), curveData(ease) === undefined];
  };

  if (ramp !== null) {
    const done = voice.anchorNow + ramp.over;
    at(done);
    if (done > from) bent.push([voice.anchorNow, done, own]);
  }

  const duration = voice.duration;
  const span = voice.span;
  at(voice.start);
  at(time(0));
  if (Number.isFinite(span)) at(time(span));
  const ends = voice.endsAt(mix.sampled);
  at(ends);

  // A voice sharing one record shows every subject from its time; one not met yet, from when it
  // will be met, as its record will be made.
  const shown =
    (voice.sharing ? voice.everyone?.shown : held?.shown) ??
    mix.shownOf(voice, mix.sinceOf(voice, delay));
  const env = envelopeOf(mix, voice, shown, ends, from, to);
  if (env === false) return false;
  for (const t of env.knots) at(t);
  // It leaves when its latest subject ends, which a subject first met later can move.
  if (!voice.freezesAfter && Number.isFinite(ends) && spec.stagger !== undefined)
    bent.push([time(span), Number.POSITIVE_INFINITY]);

  const easeKnots = (before: number, raw: number, ease: Curve): boolean => {
    const count = stepsOf(ease);
    if (count !== undefined) {
      for (let j = 1; j < count; j++) at(time(before + ((raw - before) * j) / count));
      return true;
    }
    const points = pointsOf(ease);
    if (points === undefined) return false;
    for (const u of points) if (u > 0 && u < 1) at(time(before + (raw - before) * u));
    return true;
  };

  if (tweened) {
    // A tween eases from where its stretch was released to its goal, and holds there.
    const seg = motion.ahead(subject, e0);
    if (seg === undefined || seg.x0.length !== 1) return false;
    const ease = motion.ease as Curve;
    if ((stepsOf(ease) ?? pointsOf(ease)?.length ?? 0) > MOST) return false;
    const stretch = easeOver(seg.at, seg.at + seg.ms, ease);
    at(stretch[0]);
    at(stretch[1]);
    if (stretch[1] > from && !easeKnots(seg.at, seg.at + seg.ms, ease)) bent.push(stretch);
  }

  if (lawed) {
    // Released from `x0`, it moves by the law until it is first found still, then holds at `to`.
    const seg = motion.ahead(subject, e0);
    if (seg === undefined || seg.x0.length !== 1 || seg.edges !== undefined) return false;
    const law = motion.law();
    // An undamped spring is still only at moments of its swing, which no one stretch can hold.
    if (law[0] === UNDER && law[2] === 0) return false;
    const goal = seg.to[0] as number;
    const x = new Float64Array(1);
    const v = new Float64Array(1);
    const y = new Float64Array(1);
    const still = (ms: number): boolean => {
      const landed = motion.evaluateSegment(seg, seg.at + ms, x, v);
      y[0] = (x[0] as number) - goal;
      return landed;
    };
    const settles = seg.at + landing(still, 1, y, v, law);
    const lo = time(seg.at);
    const hi = Number.isFinite(settles) ? time(settles) : Number.POSITIVE_INFINITY;
    at(lo);
    at(hi);
    if (hi > from)
      bent.push([
        lo,
        hi,
        (t) => {
          motion.evaluateSegment(seg, Math.min(own(t), settles), x, v);
          return x[0] as number;
        },
      ]);
  }

  if (duration > 0 && built !== null) {
    const first = Math.max(voice.beginless ? -Infinity : 0, Math.floor(e0 / duration));
    const last = Math.min(Math.ceil(voice.passes) - 1, Math.floor(own(to) / duration));
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return false;
    let stops = 0;
    const tracks = built.tracks.filter((track) => track.numbers !== null);
    for (const track of tracks) {
      stops += track.all.length + 1;
      for (const point of track.all)
        if (point.ease !== undefined)
          stops += pointsOf(point.ease)?.length ?? (stepsOf(point.ease) ?? 1) - 1;
    }
    if ((last - first + 1) * stops > MOST) return false;
    for (const track of built.tracks)
      if (track.numbers === null) plan.unknown.add(mix.slotOf.get(track.channel) as number);
    for (let pass = first; pass <= last; pass++) {
      const base = pass * duration;
      at(time(base));
      at(time(base + duration));
      for (const track of tracks) {
        const slot = mix.slotOf.get(track.channel) as number;
        const wait = track.delay;
        if (wait >= duration) continue;
        if (wait > 0) at(time(base + wait));
        let before = Number.NaN;
        for (const pt of track.all) {
          const raw = base + wait + clampWeight(pt.at) * (duration - wait);
          at(time(raw));
          const ease = pt.ease;
          if (
            ease !== undefined &&
            raw > before &&
            !easeKnots(before, raw, ease) &&
            !straight(ease)
          ) {
            const list = bentBy.get(slot);
            const span = easeOver(before, raw, ease as Curve);
            if (list === undefined) bentBy.set(slot, [span]);
            else list.push(span);
          }
          before = raw;
        }
      }
    }
  }

  if (duration > 0 && waved !== undefined) {
    const { shape, cycles, start } = waved;
    const first = Math.max(voice.beginless ? -Infinity : 0, Math.floor(e0 / duration));
    const last = Math.min(Math.ceil(voice.passes) - 1, Math.floor(own(to) / duration));
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return false;
    if ((last - first + 1) * (4 * Math.abs(cycles) + 3) > MOST) return false;
    const lo = Math.min(start, start + cycles);
    const hi = Math.max(start, start + cycles);
    const quarter = Math.ceil(4 * lo);
    if (!Number.isSafeInteger(quarter) || !Number.isSafeInteger(Math.floor(4 * hi))) return false;
    for (let pass = first; pass <= last; pass++) {
      const base = pass * duration;
      at(time(base));
      at(time(base + duration));
      if (shape === 'sine') {
        const x = (t: number) => cycleAt(waved, clampWeight((own(t) - base) / duration));
        bent.push([time(base), time(base + duration), (t) => waveAt('sine', x(t))]);
        continue;
      }
      // The other shapes run straight between quarters of a cycle, turning or jumping at them.
      if (cycles === 0) continue;
      for (let k = quarter; k <= 4 * hi; k++)
        at(time(base + (duration * (k / 4 - start)) / cycles));
    }
  }

  for (const slot of voice.slots) {
    const times = plan.knots.get(slot);
    if (times === undefined) plan.knots.set(slot, [...knots]);
    else times.push(...knots);
    if (endKnot) plan.endKnots.add(slot);
    plan.writers.set(slot, (plan.writers.get(slot) ?? 0) + 1);
    const mine = faded([...bent, ...(bentBy.get(slot) ?? [])], env.moving).map((b) =>
      asRead(mix, b),
    );
    if (mine.length === 0) continue;
    const list = plan.bent.get(slot);
    if (list === undefined) plan.bent.set(slot, mine);
    else list.push(...mine);
  }
  return true;
}
