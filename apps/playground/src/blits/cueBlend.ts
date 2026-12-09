import { type Handle, type Mix, patch, type Signal } from '@msb235/blits';
import type { Mixed } from './kit';
import type { Spec } from './spec';
import type { Subject } from './stage';

/**
 * Cues the same blend in the full mix and solos. Solo siblings keep their timing and marks,
 * and declare the same writes, with no contributions or patch state.
 */
export function cueBlend(
  m: Mix<Subject, Mixed>,
  members: readonly { id: string; spec: Spec }[],
  by: Signal<Subject>,
  only: string | null,
): Handle<Subject>[] {
  const [first] = members;
  if (!first) return [];
  const {
    patch: _,
    weight: __,
    role: ___,
    name: _name,
    tags: _tags,
    hits: _hits,
    replaces,
    as: paging,
    ...shared
  } = first.spec;
  if (replaces !== undefined)
    throw new Error("blits: a blend's members are alternatives, and replace no voice");
  if (paging !== undefined)
    throw new Error('blits: a blend does not page and takes no as descriptor');
  return m.blend(
    members.map(({ id, spec }) => ({
      patch: only === null || id === only ? spec.patch : silent(spec.patch),
      ...(spec.name !== undefined ? { name: spec.name } : {}),
      ...(spec.tags !== undefined ? { tags: spec.tags } : {}),
      ...(spec.hits !== undefined ? { hits: spec.hits } : {}),
    })),
    by,
    shared,
  );
}

function silent(p: Spec['patch']): Spec['patch'] {
  const empty = patch<Subject, Mixed>(p.duration, () => ({}), { writes: p.writes, kit: p.kit });
  return p.form === 'keys' ? { ...empty, form: 'keys', keys: [] } : empty;
}
