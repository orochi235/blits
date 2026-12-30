/**
 * Moves one character's gait weights, `count` of them from `from`, a tick toward gait `to`. Its
 * weight climbs by `rise`; the gaits it leaves share the rest in the proportions they had, so a fade
 * takes as long however many are leaving. The weights sum to 1 before and after.
 */
export function crossfade(
  weights: Float64Array,
  from: number,
  count: number,
  to: number,
  rise: number,
): void {
  const into = from + to;
  const next = (weights[into] as number) + rise;
  // Round off the accumulated error at the endpoint without skipping a fade tick.
  const w = next >= 1 - 1e-12 ? 1 : next;
  let leaving = 0;
  for (let j = from; j < from + count; j++) if (j !== into) leaving += weights[j] as number;
  const scale = leaving > 0 ? (1 - w) / leaving : 0;
  for (let j = from; j < from + count; j++)
    weights[j] = j === into ? w : (weights[j] as number) * scale;
}
