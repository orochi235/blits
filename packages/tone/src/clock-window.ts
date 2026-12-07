/** The end of the clock's forward run, which can turn back before the lookahead ends. */
export function forwardEnd(time: (audio: number) => number, from: number, to: number): number {
  const edge = Math.min(0.01, (to - from) / 1024);
  if (!(edge > 0)) return to;
  const end = time(to);
  if (end >= time(from + edge) && end >= time(to - edge)) return to;
  let lo = from;
  let hi = to;
  for (let i = 0; i < 36; i++) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (time(a) < time(b)) lo = a;
    else hi = b;
  }
  const turn = lo + (hi - lo) / 2;
  return time(turn) > end ? turn : to;
}

/** The mix-time spacing that an audio grid step covers at the slower edge of the window. */
export function mixGrid(
  time: (audio: number) => number,
  from: number,
  to: number,
  length: number,
  grid: number,
  steady: boolean,
): number {
  if (steady) return (length * grid) / (to - from);
  const step = Math.min(grid, to - from);
  const first = time(from + step) - time(from);
  const last = time(to) - time(to - step);
  // A window can end at rate zero. Keep that case bounded without losing the slow-end samples.
  return Math.max(grid / 128, length / 999_998, Math.min(first, last));
}
