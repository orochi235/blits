import { release } from '../../shared.js';
import type { Query } from '../../types.js';
import { writesChannel } from '../voice/writes.js';
import type { Target } from './anchor.js';

/** Registered by name, so a mix reads it off a spec another copy of this release's `play` made. */
export const cueLayer: unique symbol = Symbol.for(`@msb235/blits/cue layer@${release}`);

/** Custom mark names on a boundary, kept in its layers’ definition order. */
export const cueLayerMarks: unique symbol = Symbol.for(`@msb235/blits/cue layer marks@${release}`);

export const cueSelectors: unique symbol = Symbol.for(`@msb235/blits/cue selectors@${release}`);
export const cueOwner: unique symbol = Symbol.for(`@msb235/blits/cue owner@${release}`);

interface Selectors {
  readonly tags?: readonly string[] | undefined;
  readonly writes: readonly unknown[];
}

export interface CueLayer {
  readonly [cueSelectors]?: readonly Selectors[] | undefined;
  readonly [cueOwner]?: number | undefined;
  readonly [cueLayerMarks]?: readonly string[] | undefined;
  readonly [cueLayer]?: symbol | undefined;
}

/** Layer anchors are private to a particular play call, independent of author names and tags. */
export function matchesCueLayer(query: Query, candidate?: object): boolean {
  const layer = (query as Query & CueLayer)[cueLayer];
  return layer === undefined || layer === (candidate as CueLayer | undefined)?.[cueLayer];
}

/** Matches the same selectors when checking, placing, or reading a departure. */
export function matchesQuery(
  q: Query,
  spec: {
    name?: string | undefined;
    score?: string | undefined;
    tags?: readonly string[] | undefined;
  },
  writes: readonly unknown[],
  score: string | undefined,
  anywhere: boolean,
  owner: number,
  asker: number,
): boolean {
  const layer = spec as CueLayer;
  if (spec.score !== score || !matchesCueLayer(q, layer)) return false;
  if (!anywhere && owner !== asker && (q.name === undefined || layer[cueOwner] !== asker))
    return false;
  if (q.name !== undefined && spec.name !== q.name) return false;
  const selectors = layer[cueSelectors];
  if (selectors === undefined) return matchesSelectors(q, spec.tags, writes);
  if (q.name === undefined) return false;
  if (q.tag === undefined && q.writes === undefined) return true;
  return selectors.some((s) => matchesSelectors(q, s.tags, s.writes));
}

function matchesSelectors(
  q: Query,
  tags: readonly string[] | undefined,
  writes: readonly unknown[],
): boolean {
  return (
    (q.tag === undefined || tags?.includes(q.tag) === true) &&
    (q.writes === undefined || writesChannel(writes, q.writes))
  );
}

/**
 * Whether a voice is the boundary that carries a layered cue's name. It plays nothing of its own, so
 * its owner counts only its layers.
 */
export function boundsCue(voice: {
  readonly spec: { readonly anchor?: { readonly end?: number | Target | undefined } | undefined };
}): boolean {
  return cueLayersOf(voice.spec.anchor?.end) !== undefined;
}

/** The layers an internally assembled boundary ends with, undefined for an end the host gave. */
export function cueLayersOf(end: number | Target | undefined): readonly symbol[] | undefined {
  if (typeof end !== 'object' || end.form !== 'all' || end.members.length === 0) return undefined;
  const layers: symbol[] = [];
  for (const m of end.members) {
    const query = m.form === 'after' ? m.query : undefined;
    const layer = typeof query === 'object' ? (query as Query & CueLayer)[cueLayer] : undefined;
    if (layer === undefined) return undefined;
    layers.push(layer);
  }
  return layers;
}
