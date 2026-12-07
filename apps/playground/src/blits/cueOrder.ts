import { type Blend, blendOf } from './blend';
import type { Composition, Group, Voice } from './composition';
import { rowsOf, treeFault } from './groups';

type Item = Group | Voice;

/** A group comes before its children, and a blend's members cue together at its first row. */
export function cueOrder(c: Composition): (Item | Blend)[] {
  const items: Item[] = [...c.voices, ...(c.groups ?? [])];
  const byId = new Map(items.map((item) => [item.id, item]));
  const rows = treeFault(c) === null ? rowsOf(c).flatMap(({ id }) => byId.get(id) ?? []) : items;
  const blended = new Set<string>();
  const ordered: (Item | Blend)[] = [];
  for (const item of rows) {
    const blend = 'patch' in item ? blendOf(c, item) : undefined;
    if (blend === undefined) ordered.push(item);
    else if (!blended.has(blend.role)) {
      ordered.push(blend);
      blended.add(blend.role);
    }
  }
  return ordered;
}

export const orderedItems = (c: Composition): Item[] =>
  cueOrder(c).flatMap((entry) => ('members' in entry ? entry.members : [entry]));
