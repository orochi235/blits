import type { Composition, Group } from './composition';

export interface Row {
  kind: 'voice' | 'group';
  id: string;
  depth: number;
  /** The first row drawn for a component that has no root. */
  cycle?: true;
}

const groupsOf = (c: Composition) => new Map((c.groups ?? []).map((g) => [g.id, g]));

const ownerOf = (c: Composition, id: string): string | undefined =>
  (c.voices.find((v) => v.id === id) ?? c.groups?.find((g) => g.id === id))?.owner;

/** The group a voice or group id sits directly under, or undefined at the top. */
export function parentOf(c: Composition, id: string): Group | undefined {
  const owner = ownerOf(c, id);
  return owner === undefined ? undefined : groupsOf(c).get(owner);
}

/** True when `id` (voice or group) sits directly under a span. */
export const underSpan = (c: Composition, id: string): boolean => parentOf(c, id)?.kind === 'span';

/** Every group from the top down to the one holding `id`, outermost first. */
export function ancestorsOf(c: Composition, id: string): Group[] {
  const groups = groupsOf(c);
  const out: Group[] = [];
  let g = parentOf(c, id);
  while (g && !out.includes(g)) {
    out.unshift(g);
    g = g.owner !== undefined ? groups.get(g.owner) : undefined;
  }
  return out;
}

/** A cycle in `owner` links, or an unknown `owner` id, as a message; null when the tree is sound. */
export function treeFault(c: Composition): string | null {
  const groups = groupsOf(c);
  for (const x of [...c.voices, ...(c.groups ?? [])])
    if (x.owner !== undefined && !groups.has(x.owner))
      return `"${x.name}" names an unknown group "${x.owner}"`;
  for (const g of groups.values()) {
    const seen = new Set<string>();
    for (
      let at: Group | undefined = g;
      at;
      at = at.owner !== undefined ? groups.get(at.owner) : undefined
    ) {
      if (seen.has(at.id)) return `group "${g.name}" is in a cycle`;
      seen.add(at.id);
    }
  }
  return null;
}

/**
 * The score's and the cue's order: depth-first, a group just before its first member, groups with
 * no members at the end. Sibling blend members occupy consecutive slots at the first member.
 */
export function rowsOf(c: Composition): Row[] {
  const groups = groupsOf(c);
  const kids = new Map<string | undefined, Omit<Row, 'depth'>[]>();
  const placed = new Set<string>();
  const place = (kind: Row['kind'], id: string, owner: string | undefined) => {
    if (placed.has(id)) return;
    placed.add(id);
    const parent = owner !== undefined && groups.has(owner) ? owner : undefined;
    const list = kids.get(parent) ?? [];
    kids.set(parent, list);
    list.push({ kind, id });
    if (parent !== undefined) place('group', parent, groups.get(parent)?.owner);
  };
  for (const v of c.voices) place('voice', v.id, v.owner);
  for (const g of groups.values()) place('group', g.id, g.owner);

  const roles = new Map(c.voices.map((v) => [v.id, v.role]));
  const roleOf = (row: Omit<Row, 'depth'>) => {
    const role = row.kind === 'voice' ? roles.get(row.id) : undefined;
    return role !== undefined && c.blends !== undefined && Object.hasOwn(c.blends, role)
      ? role
      : undefined;
  };
  const rows: Row[] = [];
  const emitted = new Set<string>();
  const show = (row: Omit<Row, 'depth'>, depth: number) => {
    if (emitted.has(row.id)) return;
    emitted.add(row.id);
    rows.push({ ...row, depth });
    if (row.kind === 'group') emit(row.id, depth + 1);
  };
  const emit = (parent: string | undefined, depth: number) => {
    const empty = (row: Omit<Row, 'depth'>) => Number(row.kind === 'group' && !kids.has(row.id));
    const siblings = [...(kids.get(parent) ?? [])].sort((a, b) => empty(a) - empty(b));
    const blends = new Map<string, Omit<Row, 'depth'>[]>();
    for (const row of siblings) {
      const role = roleOf(row);
      if (role === undefined) continue;
      const members = blends.get(role);
      if (members) members.push(row);
      else blends.set(role, [row]);
    }
    for (const row of siblings) {
      const role = roleOf(row);
      if (role !== undefined) {
        for (const member of blends.get(role) ?? []) show(member, depth);
        blends.delete(role);
      } else show(row, depth);
    }
  };
  emit(undefined, 0);
  for (const group of groups.values()) {
    if (emitted.has(group.id)) continue;
    const seen = new Set<string>();
    let root = group.id;
    while (!seen.has(root)) {
      seen.add(root);
      const owner = groups.get(root)?.owner;
      if (owner === undefined) break;
      root = owner;
    }
    show({ id: root, kind: 'group', cycle: true }, 0);
  }
  return rows;
}

/** The voices and groups in the order their cues are submitted. */
export function orderedItems(c: Composition) {
  const items = [...c.voices, ...(c.groups ?? [])];
  if (treeFault(c) !== null) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  return rowsOf(c).flatMap(({ id }) => byId.get(id) ?? []);
}
