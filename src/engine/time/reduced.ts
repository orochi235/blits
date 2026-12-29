/** A timestamp, or an inclusive switch sampled by a frame at that same mix time. */
export type ReducedSwitch = number | { readonly at: number };

/** Reduced-motion switches in order. Logged controls share the list up to their own count. */
export interface ReducedSwitches {
  readonly list: ReducedSwitch[];
  readonly n: number;
}

/** Appends a switch, forking the list when a seek restored an earlier count. */
export function switchedAt(switches: ReducedSwitches | null, at: ReducedSwitch): ReducedSwitches {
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
    const change = list[mid] as ReducedSwitch;
    if (typeof change === 'number' ? change < at : change.at <= at) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The switch times as a store keeps them. */
export function packedSwitches(switches: ReducedSwitches | null): ReducedSwitch[] | null {
  return switches === null ? null : switches.list.slice(0, switches.n);
}

export function unpackedSwitches(
  list: readonly ReducedSwitch[] | null | undefined,
): ReducedSwitches | null {
  return list == null ? null : { list: [...list], n: list.length };
}
