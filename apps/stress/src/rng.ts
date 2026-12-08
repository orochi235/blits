export interface Rng {
  /** [0, 1) */
  next(): number;
  /** Integer in [0, n) */
  int(n: number): number;
  /** Draws an item, throwing if the array is empty. */
  pick<T>(xs: readonly T[]): T;
}

export function rng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    pick: (xs) => {
      if (xs.length === 0) throw new RangeError('cannot pick from an empty array');
      return xs[Math.floor(next() * xs.length)] as (typeof xs)[number];
    },
  };
}
