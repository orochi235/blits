import { kit, sum, vec } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import type { Handle, Patch } from '../src/types.js';
import { glide, spring } from '../src/values/motion/motion.js';

// What the landing tests and their randomized sweeps in test/hardening share.

export interface Pose {
  x: number;
  p: number[];
}
export const K = kit<Pose>({ x: sum(), p: vec(2, sum()) });
export interface Part {
  id: string;
}
export const a = { id: 'a' };
export type Read = { value: number[]; velocity: number[] };

/** Cues `patch`, steps it `step` ms a frame, and answers each frame's `landsIn` and the frame it landed. */
export function runLanding<S>(patch: Patch<Part, Pose, S>, step: number, limit = 120_000) {
  const m = mix<Part, Pose>(K);
  const h: Handle<Part> = m.cue({ patch });
  const asked: { t: number; landsIn: number }[] = [];
  for (let t = 0; t < limit; t += step) {
    m.sync(t);
    m.probe(a);
    if (h.landed) return { asked, landedAt: t, h };
    asked.push({ t, landsIn: h.landsIn });
  }
  return { asked, landedAt: Number.NaN, h };
}

/**
 * A coast of `tau` s cued on two axes from `x0` at `v0` with `settleOn: 'speed'`, read every
 * `step` ms until its handle reads landed: each frame's value and velocity, and the frame it landed.
 */
export function runCoast(
  x0: number[],
  v0: number[],
  tau: number,
  settle: number,
  settleBy: 'axis' | 'length',
  step: number,
  as: 'spring' | 'glide',
) {
  const m = mix<Part, Pose>(K);
  const s =
    as === 'spring'
      ? spring<Part, Pose, number[]>('p', {
          from: x0,
          to: x0,
          velocity: v0,
          stiffness: 0,
          damping: 1 / tau,
          settle,
          settleBy,
          settleOn: 'speed',
        })
      : glide<Part, Pose, number[]>('p', {
          from: x0,
          velocity: v0,
          ms: tau * 1000,
          settle,
          settleBy,
          settleOn: 'speed',
        });
  const h = m.cue({ patch: s });
  const frames: { t: number; read: Read }[] = [];
  let landedAt = Number.NaN;
  for (let t = 0; t < 600_000 && Number.isNaN(landedAt); t += step) {
    m.sync(t);
    m.probe(a);
    frames.push({ t, read: s.read(a) as Read });
    if (h.landed) landedAt = t;
  }
  return { frames, landedAt };
}
