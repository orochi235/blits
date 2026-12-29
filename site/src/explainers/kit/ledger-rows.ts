import type { VoiceDef } from './scene';

export type Switch = { name: string; color: string; on: boolean; set(on: boolean): void };

export interface Row {
  key: string;
  /** The voice's index, or -1 for a switched-off voice's row. */
  i: number;
  name: string;
  color: string;
  /** The switch, on the first row of the voices it names. */
  toggle: Switch | undefined;
}

/**
 * Each switchable voice in its own order, playing or not, then every other voice playing. A switch
 * names voices by name, so it gets a row for each voice of that name, its checkbox on the first.
 */
export function rows<I, O>(
  voices: VoiceDef<I, O>[],
  toggles: readonly Switch[] | undefined,
): Row[] {
  const switched = (toggles ?? []).flatMap((t): Row[] => {
    const named = voices.flatMap((v, i) => (v.name === t.name ? [i] : []));
    if (!t.on || named.length === 0)
      return [{ key: `switch ${t.name}`, i: -1, name: t.name, color: t.color, toggle: t }];
    return named.map((i, n) => ({
      key: n === 0 ? `switch ${t.name}` : `voice ${i}`,
      i,
      name: t.name,
      color: voices[i].color,
      toggle: n === 0 ? t : undefined,
    }));
  });
  const named = new Set(toggles?.map((t) => t.name));
  const rest = voices.flatMap((v, i): Row[] =>
    named.has(v.name)
      ? []
      : [{ key: `voice ${i}`, i, name: v.name, color: v.color, toggle: undefined }],
  );
  return [...switched, ...rest];
}
