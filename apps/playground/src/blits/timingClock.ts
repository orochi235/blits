import type { TimingEdge } from './timing';

export const itemOf = (node: string) =>
  node.startsWith('voice:') || node.startsWith('group:')
    ? node.slice(node.indexOf(':') + 1)
    : undefined;

/** A placement offset is measured on its asker's owner clock. */
export function hostOffset(by: number, clock: number): number | undefined {
  if (by === 0) return 0;
  if (clock === 0 || !Number.isFinite(clock)) return undefined;
  const offset = by / clock;
  return Number.isFinite(offset) ? offset : undefined;
}

export function hostLead(edges: readonly TimingEdge[], clock: (asker: string) => number): number {
  let lead = 0;
  for (const { asker, by } of edges)
    if (asker !== undefined && by !== undefined)
      lead = Math.max(lead, -(hostOffset(by, clock(asker)) ?? 0));
  return lead;
}
