import type { Pass } from '@msb235/blinken';
import { CYCLE, LEAVE, SHADE } from '../explainers/hues';

/**
 * How long the logo will draw the same frame from now, ms: while its pass stands in the program's
 * first scene, the standing one, until that scene's standing stretch ends or the next hue sets out
 * across the sign, whichever comes first; 0 anywhere else. `hue` is how far into its pass of hues
 * the sign is, or null while the hue voice is still.
 */
export function stillFor(pass: Pass | null, hue: number | null): number {
  const scene = pass?.scenes.find((s) => pass.at >= s.start && pass.at < s.start + s.ms);
  if (pass === null || scene?.scene !== 0) return 0;
  const active = scene.parts.active;
  if (pass.at < active.start) return 0;
  const standing = active.start + active.ms - pass.at;
  if (hue === null) return Math.max(0, standing);
  const into = ((hue % SHADE) + SHADE) % SHADE;
  return Math.max(0, Math.min(standing, LEAVE - into));
}

/**
 * Which still picture the logo draws now: which hue of the pass stands across the sign, -1 for none
 * while the hue voice is still, or null while anything moves. Two frames of one still picture are the same,
 * however far apart, so a clock that runs over a whole sweep between them is still told apart.
 */
export function stillAs(pass: Pass | null, hue: number | null): number | null {
  if (!(stillFor(pass, hue) > 0)) return null;
  return hue === null ? -1 : Math.floor((((hue % CYCLE) + CYCLE) % CYCLE) / SHADE);
}
