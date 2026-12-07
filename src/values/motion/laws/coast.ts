/** The largest magnitude on the axes starting at `at`. */
export function peakOf(a: ArrayLike<number>, at: number, n: number): number {
  let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(a[at + i] as number));
  return top;
}

/** The length after scaling by its largest magnitude, without restoring that magnitude. */
export function scaledLength(a: ArrayLike<number>, at: number, n: number, peak: number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += ((a[at + i] as number) / peak) ** 2;
  return Math.sqrt(sum);
}

/** A coast's distance after losing `fraction` of its release speed. */
export function coastDistance(tau: number, speed: number, fraction: number): number {
  const whole = speed * tau;
  return Number.isFinite(whole) ? whole * fraction : speed * fraction * tau;
}

/** The fraction of release speed left when the axes land together. */
export function coastCutoff(
  settle: number,
  speed: ArrayLike<number>,
  at: number,
  n: number,
): number {
  const peak = peakOf(speed, at, n);
  if (peak === 0) return 1;
  const scaled = scaledLength(speed, at, n, peak);
  const norm = peak * scaled;
  return Number.isFinite(norm) ? settle / norm : settle / peak / scaled;
}

/** The fraction of release speed lost when the individual axis lands. */
export function coastShare(speed: number, settle: number): number {
  return speed <= settle ? 0 : (speed - settle) / speed;
}
