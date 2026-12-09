import type { Query } from '../../types.js';

export const cueLayer = Symbol('cue layer');

export interface CueLayer {
  readonly [cueLayer]?: symbol | undefined;
}

/** Layer anchors are private to a particular play call, independent of author names and tags. */
export function matchesCueLayer(query: Query, candidate?: object): boolean {
  const layer = (query as Query & CueLayer)[cueLayer];
  return layer === undefined || layer === (candidate as CueLayer | undefined)?.[cueLayer];
}
