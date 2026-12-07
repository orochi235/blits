import type { Composition } from '@pg/blits/composition';
import { PRESETS } from '@pg/blits/presets';

const idIn = (preset: string, id: string) => `${preset}/${id}`;

function ownedIn<T extends { id: string; owner?: string }>(preset: string, row: T): T {
  return {
    ...row,
    id: idIn(preset, row.id),
    ...(row.owner === undefined ? {} : { owner: idIn(preset, row.owner) }),
  };
}

/** Every preset's voices, groups, and blends in one flow for judging crowded layouts. */
export function crowdedComposition(): Composition {
  const first = PRESETS[0];
  if (!first) throw new Error('crowded layout needs a preset');
  return {
    ...first.comp,
    voices: PRESETS.flatMap(({ name, comp }) =>
      comp.voices.map((voice) => ({
        ...ownedIn(name, voice),
        ...(voice.role === undefined ? {} : { role: idIn(name, voice.role) }),
      })),
    ),
    groups: PRESETS.flatMap(({ name, comp }) =>
      (comp.groups ?? []).map((group) => ownedIn(name, group)),
    ),
    blends: Object.fromEntries(
      PRESETS.flatMap(({ name, comp }) =>
        Object.entries(comp.blends ?? {}).map(([role, by]) => [idIn(name, role), by] as const),
      ),
    ),
    levels: [...new Map(PRESETS.flatMap((p) => p.comp.levels).map((l) => [l.name, l])).values()],
  };
}
