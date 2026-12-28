import type { LerpInto } from '../../engine/fold/channels.js';
import type { Lerp } from './key-bend.js';

/** Own a sample before the next callback can write through a borrowed result. */
export function lerpSample(
  by: Lerp | undefined,
  into: LerpInto | undefined,
  a: unknown,
  b: unknown,
  u: number,
  out?: unknown[],
): unknown {
  if (into !== undefined) return into(out, a, b, u);
  const value = (by as Lerp)(a as never, b as never, u);
  if (!Array.isArray(value)) return value;
  if (out === undefined) return value.slice();
  for (let i = 0; i < out.length; i++) out[i] = value[i];
  return out;
}
