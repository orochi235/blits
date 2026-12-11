import type { Anchor, Query } from '../../types.js';

export const cueLayer = Symbol('cue layer');

export interface CueLayer {
  readonly [cueLayer]?: symbol | undefined;
}

/** Layer anchors are private to a particular play call, independent of author names and tags. */
export function matchesCueLayer(query: Query, candidate?: object): boolean {
  const layer = (query as Query & CueLayer)[cueLayer];
  return layer === undefined || layer === (candidate as CueLayer | undefined)?.[cueLayer];
}

/** Whether this is an internally assembled boundary, which has no public query representation. */
export function cueLayerEnd(
  end: Anchor | number | undefined,
): end is { all: readonly { after: Query & CueLayer }[] } {
  return (
    typeof end === 'object' &&
    end.all !== undefined &&
    end.all.length > 0 &&
    end.all.every((a) => typeof a.after === 'object' && !matchesCueLayer(a.after))
  );
}
