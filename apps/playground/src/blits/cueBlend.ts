import type { Handle, Mix, Signal } from '@msb235/blits';
import type { Mixed } from './kit';
import type { Spec } from './spec';
import type { Subject } from './stage';

/**
 * Cues the same blend in the full mix and solos. Solo siblings keep their timing and marks,
 * and run their patches so they settle at the same times, with no pose contributions.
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
    track: _track,
    within,
    replaces,
    as: paging,
    ...shared
  } = first.spec;
  if (within !== undefined) throw new Error('blits: a blend gives no member a bound');
  if (replaces !== undefined)
    throw new Error("blits: a blend's members are alternatives, and replace no voice");
  if (paging !== undefined)
    throw new Error('blits: a blend does not page and takes no as descriptor');
  return m.blend(
    members.map(({ id, spec }) => ({
      patch: spec.patch,
      ...(spec.track !== undefined ? { track: spec.track } : {}),
      ...(only !== null && id !== only && { muted: true }),
      ...(spec.name !== undefined ? { name: spec.name } : {}),
      ...(spec.tags !== undefined ? { tags: spec.tags } : {}),
      ...(spec.hits !== undefined ? { hits: spec.hits } : {}),
    })),
    by,
    shared,
  );
}
