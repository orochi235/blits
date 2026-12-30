/**
 * The stretches of mix time a voice's fade in stood still through, a fade out having held it, in
 * order and apart. All are kept for the voice's life: a fade out can be backdated to any of them.
 */
export interface Stalls {
  /**
   * Three numbers a stretch: where it began, where it ended, and how long all of them to there
   * stood. Only added to, so the controls a voice logged read the same list, each to its own `n`.
   */
  readonly list: number[];
  /** How many of the list's numbers these are. */
  readonly n: number;
}

/** `stalls` and the stretch from `a` to `b`, which stands once where they meet. */
export function stalled(stalls: Stalls | null, a: number, b: number): Stalls | null {
  if (!(b > a)) return stalls;
  const list = stalls === null ? [] : stalls.list;
  const n = stalls === null ? 0 : stalls.n;
  let keep = n;
  while (keep > 0 && a <= (list[keep - 3] as number)) {
    b = Math.max(b, list[keep - 2] as number);
    keep -= 3;
  }
  if (keep > 0) a = Math.max(a, list[keep - 2] as number);
  if (!(b > a)) return stalls;
  if (keep > 0 && a === list[keep - 2]) {
    a = list[keep - 3] as number;
    keep -= 3;
  }
  const stood = keep === 0 ? 0 : (list[keep - 1] as number);
  const own = keep === list.length ? list : list.slice(0, keep);
  own.push(a, b, stood + (b - a));
  return { list: own, n: own.length };
}

/** Where in the list the first stretch that ends after mix time `t` is; `n` for none. */
function after({ list, n }: Stalls, t: number): number {
  // Most ask about now, past them all, or about a start, before them all.
  if (n === 0 || !((list[n - 2] as number) > t)) return n;
  if ((list[1] as number) > t) return 0;
  let lo = 1;
  let hi = n / 3 - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((list[mid * 3 + 1] as number) > t) hi = mid;
    else lo = mid + 1;
  }
  return lo * 3;
}

/** How long a fade in had stood still by mix time `t`. */
function stoodBy(stalls: Stalls, t: number): number {
  const i = after(stalls, t);
  const whole = i === 0 ? 0 : (stalls.list[i - 1] as number);
  return i === stalls.n ? whole : whole + Math.max(0, t - (stalls.list[i] as number));
}

/** How long a fade in stood still from mix time `from` to `to`. */
export function stoodIn(stalls: Stalls, from: number, to: number): number {
  return to > from ? stoodBy(stalls, to) - stoodBy(stalls, from) : 0;
}

/** When `climb` ms of a fade in from mix time `since` are done, less the time it stands still. */
export function climbedBy(stalls: Stalls | null, since: number, climb: number): number {
  let t = since + climb;
  if (stalls === null || !(climb > 0)) return t;
  const { list, n } = stalls;
  for (let i = after(stalls, since); i < n; i += 3) {
    const a = Math.max(since, list[i] as number);
    if (a >= t) break;
    t += (list[i + 1] as number) - a;
  }
  return t;
}

/** The stretches as a store keeps them, where each begins and ends. */
export function pairsOf(stalls: Stalls | null): number[] | null {
  return stalls === null ? null : stalls.list.slice(0, stalls.n).filter((_, i) => i % 3 !== 2);
}

/** The stretches a store kept as `pairsOf` gives them. */
export function stallsOf(pairs: readonly number[] | null | undefined): Stalls | null {
  let stalls: Stalls | null = null;
  for (let i = 0; i < (pairs?.length ?? 0); i += 2)
    stalls = stalled(stalls, pairs?.[i] as number, pairs?.[i + 1] as number);
  return stalls;
}
