import { curveData, pointsOf, stepsOf } from '../../values/motion/easing/easing.js';
import type { Mixer } from '../mix/mixer.js';
import { clampWeight, envelope, fadeMsFor, riseEnd } from '../time/clock.js';
import type { Voice } from '../voice/voice.js';
import type { Bent } from './trace-fit.js';

/** A fade out as the mix's envelope reads it. */
interface Out {
  at: number;
  over: number;
  rest: boolean;
}

/** Where a voice's fade moves through the window, and its value. */
interface Moving {
  spans: (readonly [lo: number, hi: number])[];
  f: (t: number) => number;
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
    const plain = !voice.freezesAfter && !voice.freezesBefore;
    const fadeOut = (at: number, set: number): Out => ({
      at,
      over: fadeMsFor(mix, Number.isNaN(set) ? (voice.fade.out ?? 0) : set),
      rest: false,
    });
    // A fade set ahead begins then, unless the voice's own end comes first.
    if (Number.isFinite(voice.outAt) && !(plain && ends < voice.outAt))
      out = fadeOut(Math.max(voice.start, voice.outAt), voice.outOver);
    // Ended before its start, as a seek past its end leaves it, it fades from its start.
    else if (!voice.freezesAfter && Number.isFinite(ends))
      out = fadeOut(Math.max(voice.start, ends), voice.outOver);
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
    moves(since, since + fadeIn + stood);
    if (cuts.length > 0 && stood > 0) return false;
    for (const u of cuts) knots.push(since + u * fadeIn);
  }
  const back = voice.back;
  if (back !== null && !reduced) {
    moves(back.at, riseEnd(back));
    for (const u of cuts) if (u > back.from) knots.push(back.at + (u - back.from) * back.over);
  }
  if (out !== null) {
    moves(out.at, out.at + out.over);
    for (const u of cuts) knots.push(out.at + (1 - u) * out.over);
  }
  if (spans.length === 0) return { knots, moving: null };
  // Weighed above 1, a fade would be held to 1 partway, at a time no voice names.
  if (!(voice.weight >= 0 && voice.weight <= 1)) return false;
  const stalls = voice.stalls;
  const gain = mix.gained;
  const f = (t: number): number =>
    clampWeight(
      voice.weight *
        gain *
        envelope(
          fadeIn,
          out !== null && t >= out.at ? out : null,
          ease,
          reduced,
          t,
          since,
          back,
          stalls,
        ),
    );
  return { knots, moving: { spans, f, opaque: curveData(ease) === undefined } };
}

/**
 * A voice's bends once its fade multiplies its value: where the fade moves, the fade itself, it
 * times the time, and it times each of the voice's own bends, each of which the fit weighs.
 */
export function faded(own: Bent[], env: Moving | null): Bent[] {
  if (env === null) return own;
  const f = env.f;
  const out: Bent[] = [...own];
  for (const [lo, hi] of env.spans) {
    out.push([lo, hi, f, env.opaque], [lo, hi, (t) => (t - lo) * f(t), env.opaque]);
    for (const b of own) {
      const g = b[2];
      const a = Math.max(b[0], lo);
      const z = Math.min(b[1], hi);
      if (!(z > a)) continue;
      out.push(g === undefined ? [a, z] : [a, z, (t) => f(t) * g(t), b[3] || env.opaque]);
    }
  }
  return out;
}
