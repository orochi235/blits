import type { Pass } from '@msb235/blinken';
import { LEAVE, SHADE } from '../explainers/hues';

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
