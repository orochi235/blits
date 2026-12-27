import { curveData, pointsOf, stepsOf } from '../../values/motion/easing/easing.js';
import { fadeOutMs, freezesAtExit, outrunsFade } from '../marks/marks.js';
import type { Mixer } from '../mix/mixer.js';
import { clampWeight, envelope, fadeMsFor, riseEnd } from '../time/clock.js';
import type { Voice } from '../voice/voice.js';
import { clampedAt, type Mover } from './trace-clamp.js';
import type { Bent, Ends } from './trace-fit.js';
import { timeRounding } from './trace-time.js';

/** A fade out as the mix's envelope reads it. */
interface Out {
  at: number;
  over: number;
  rest: boolean;
}

/** Where a voice's fade moves through the window, and its value. */
interface Moving {
  spans: (readonly [lo: number, hi: number])[];
  /** Where it is held to 0..1 partway, at a time that cannot be found. */
  unnamed: (readonly [lo: number, hi: number])[];
  f: (t: number) => number;
  ends: Ends;
  opaque: boolean;
}

/**
 * The voice's fades through the window: the times they bend or jump, and where they move, null
 * where they stand still through it; false where they cannot be known.
 */
export function envelopeOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  since: number,
  ends: number,
  from: number,
  to: number,
): { knots: number[]; moving: Moving | null } | false {
  const reduced = mix.reduced;
  const fadeIn = fadeMsFor(mix, voice.fade.in ?? 0);
  let out: Out | null = null;
  if (voice.state === 'fading') {
    const o = voice.out;
    if (o === null || o.rest || o.back === true || o.stays === true) return false;
    if (o.deadline !== undefined) return false;
    out = o;
  } else {
    // A fade set ahead begins then, unless the voice's own end comes first.
    const set = Number.isFinite(voice.outAt) && !outrunsFade(mix, voice);
    const at = set ? voice.outAt : freezesAtExit(voice) ? Number.POSITIVE_INFINITY : ends;
    // Ended before its start, as a seek past its end leaves it, it fades from its start.
    if (Number.isFinite(at))
      out = { at: Math.max(voice.start, at), over: fadeOutMs(mix, voice, set), rest: false };
  }

  const ease = voice.ease;
  const steps = ease === undefined ? undefined : stepsOf(ease);
  const points = ease === undefined ? undefined : pointsOf(ease);
  if ((steps ?? points?.length ?? 0) > 4096) return false;
  const cuts =
    steps === undefined
      ? (points ?? [])
      : Array.from({ length: steps - 1 }, (_, i) => (i + 1) / steps);
  const knots: number[] = [];
  const spans: (readonly [number, number])[] = [];
  const movers: Mover[] = [];
  const moves = (a: number, b: number): void => {
    if (!(b >= from && a <= to)) return;
    knots.push(a, b);
    if (b > a && b > from && a < to) spans.push([a, b]);
  };
  if (fadeIn > 0) {
    let stood = 0;
    const stalls = voice.stalls;
    if (stalls !== null)
      for (let i = 0; i < stalls.length; i += 2)
        stood += Math.max(0, (stalls[i + 1] as number) - Math.max(stalls[i] as number, since));
    const end = since + fadeIn + stood;
    moves(since, end);
    if (cuts.length > 0 && stood > 0) return false;
    // It stands from where a fade out begins.
    movers.push({
      lo: since,
      hi: Math.min(end, out?.at ?? end),
      at: (u) => since + u * fadeIn,
      plain: stood === 0,
    });
    for (const u of cuts) knots.push(since + u * fadeIn);
  }
  const back = voice.back;
  if (back !== null && !reduced) {
    const { from: low, at: start, over } = back;
    const at = (u: number): number => start + (u - low) * over;
    // It stands from where a fade out begins, as the fade in does.
    const end = Math.max(start, Math.min(riseEnd(back), out?.at ?? Number.POSITIVE_INFINITY));
    moves(start, end);
    movers.push({ lo: start, hi: end, at, plain: low === 1 || (back.gain ?? 1) === 1 });
    for (const u of cuts) if (u > low) knots.push(at(u));
  }
  if (out !== null) {
    const { at: start, over } = out;
    const at = (u: number): number => start + (1 - u) * over;
    moves(start, start + over);
    if (over > 0) movers.push({ lo: start, hi: start + over, at, plain: true });
    for (const u of cuts) knots.push(at(u));
  }
  if (spans.length === 0) return { knots, moving: null };
  // Weighed above 1, a fade would be held to 1 partway, at a time no voice names.
  if (!(voice.weight >= 0 && voice.weight <= 1)) return false;
  const stalls = voice.stalls;
  const gain = mix.gained;
  const near = timeRounding(from, to);
  // At an end, exactly 0 or 1: a steep easing moves far within the rounding of its time there.
  const close =
    near / Math.min(...[fadeIn, back?.over ?? 0, out?.over ?? 0].filter((ms) => ms > 0));
  const settled =
    ease === undefined || cuts.length > 0
      ? ease
      : (u: number): number => ease(u <= close ? 0 : u >= 1 - close ? 1 : u);
  const weight = (t: number, leaving = out !== null && t >= out.at): number =>
    voice.weight * envelope(fadeIn, leaving ? out : null, settled, reduced, t, since, back, stalls);
  // A `linear` or `steps` easing can jump at a point, so its limit there is carried on from inside,
  // where it is straight. Any other is read at the end itself, less a fade out that begins there.
  const limits: Ends = (t, side, into) => {
    if (cuts.length > 0) return 2 * weight(t + side * into) - weight(t + 2 * side * into);
    if (out !== null && Math.abs(t - out.at) <= near) return weight(out.at, side > 0);
    return weight(t);
  };
  const clamped = clampedAt(ease, movers, cuts, weight, limits, from, to);
  knots.push(...clamped.at);
  return {
    knots,
    moving: {
      spans,
      unnamed: clamped.unnamed,
      f: (t) => clampWeight(weight(t)) * gain,
      ends: (t, side, into) => clampWeight(limits(t, side, into)) * gain,
      opaque: curveData(ease) === undefined,
    },
  };
}

/**
 * A voice's bends once its fade multiplies its value: where the fade moves, the fade itself, it
 * times the time, and it times each of the voice's own bends, each of which the fit weighs.
 */
export function faded(own: Bent[], env: Moving | null): Bent[] {
  if (env === null) return own;
  const { f, ends } = env;
  const out: Bent[] = [...own, ...env.unnamed];
  for (const [lo, hi] of env.spans) {
    out.push(
      [lo, hi, f, env.opaque, ends],
      [
        lo,
        hi,
        (t) => (t - lo) * f(t),
        env.opaque,
        (t, side, into) => (t - lo) * ends(t, side, into),
      ],
    );
    for (const b of own) {
      const g = b[2];
      const a = Math.max(b[0], lo);
      const z = Math.min(b[1], hi);
      if (!(z > a)) continue;
      out.push(
        g === undefined
          ? [a, z]
          : [
              a,
              z,
              (t) => f(t) * g(t),
              b[3] || env.opaque,
              (t, side, into) => ends(t, side, into) * g(t),
            ],
      );
    }
  }
  return out;
}
