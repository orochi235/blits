/** Reduced-motion switches in order. Logged controls share the list up to their own count. */
export interface ReducedSwitches {
  readonly list: number[];
  readonly n: number;
}

/** Appends a switch, forking the list when a seek restored an earlier count. */
export function switchedAt(switches: ReducedSwitches | null, at: number): ReducedSwitches {
  const n = switches?.n ?? 0;
  const list = switches === null ? [] : switches.list;
  const own = n === list.length ? list : list.slice(0, n);
  own.push(at);
  return { list: own, n: n + 1 };
}

/** How many switches applied at this reading, excluding a switch just after it. */
export function switchesBefore({ list, n }: ReducedSwitches, at: number): number {
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((list[mid] as number) < at) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The switch times as a store keeps them. */
export function packedSwitches(switches: ReducedSwitches | null): number[] | null {
  return switches === null ? null : switches.list.slice(0, switches.n);
}

export function unpackedSwitches(
  list: readonly number[] | null | undefined,
): ReducedSwitches | null {
  return list == null ? null : { list: [...list], n: list.length };
}
