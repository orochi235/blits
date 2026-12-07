import type { Anchor, Placement, Query } from '@msb235/blits';
import type { Composition } from './composition';

/**
 * `c` as solo `id` plays it: every score a voice, group, announcement or query names moved onto one
 * of the solo's own. A query naming a score looks in every mix on the transport, so without this
 * one in a solo would answer from the full mix and the other solos as well.
 */
export function soloScored(c: Composition, id: string): Composition {
  const on = (score: string) => `solo\u0000${id}\u0000${score}`;
  const scored = <T extends { score?: string }>(x: T): T =>
    x.score === undefined ? x : { ...x, score: on(x.score) };
  const query = (q: string | Query): string | Query => (typeof q === 'string' ? q : scored(q));
  const anchor = (a: Anchor): Anchor => {
    if ('all' in a) return { ...a, all: a.all.map(anchor) };
    if ('any' in a) return { ...a, any: a.any.map(anchor) };
    if ('after' in a) return { ...a, after: query(a.after) };
    if ('with' in a) return { ...a, with: query(a.with) };
    if ('before' in a) return { ...a, before: query(a.before) };
    return { ...a, of: query(a.of) };
  };
  const placement = (p: Placement): Placement => {
    const out: Placement = {};
    for (const slot of ['start', 'in', 'out', 'end'] as const) {
      const at = p[slot];
      if (at !== undefined) out[slot] = typeof at === 'number' ? at : anchor(at);
    }
    return out;
  };
  const item = <T extends { score?: string; anchor?: Placement }>(x: T): T => {
    const y = scored(x);
    return y.anchor === undefined ? y : { ...y, anchor: placement(y.anchor) };
  };
  return {
    ...c,
    voices: c.voices.map(item),
    ...(c.groups ? { groups: c.groups.map(item) } : {}),
    ...(c.announced ? { announced: c.announced.map(scored) } : {}),
  };
}
