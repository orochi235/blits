import type { Run } from '../../types.js';

/**
 * A run over a gridded mix, which holds each value from one boundary to the next: the value at
 * `from`, then at each boundary where it changes, and at `to` where that is one, the left limit and
 * the value there. Exact, as the mix holds every value it shows between its boundaries.
 */
export function stepRun(
  from: number,
  to: number,
  boundaries: readonly number[],
  value: (t: number) => number,
): Run {
  const at = [from];
  const values = [value(from)];
  let held = values[0] as number;
  for (const b of boundaries) {
    const v = value(b);
    if (Object.is(v, held)) continue;
    at.push(b, b);
    values.push(held, v);
    held = v;
  }
  const end = value(to);
  at.push(to);
  values.push(held);
  if (!Object.is(end, held)) {
    at.push(to);
    values.push(end);
  }
  return { at, value: values, exact: true };
}
