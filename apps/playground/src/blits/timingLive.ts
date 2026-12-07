import type { Handle, MarkName } from '@msb235/blits';
import type { Flow, FlowTone } from '@pg/widgets/FlowDiagram/types';
import type { Built } from './compile';
import { markOf } from './markNode';
import type { Timing, TimingEdge } from './timing';

export type Phase = Handle<unknown>['state'];

/**
 * What a running mix says of a composition: each voice's and group's state by id, and when the host
 * announced a mark or a voice or group passed one of its own, its five or one placed inside it, as
 * `mix.marks` times them.
 */
export interface Live {
  /** Host time the mix was last synced to. */
  host: number;
  phaseOf(id: string): Phase | undefined;
  /** When the `rank`th announcement of `name` on `score` falls, in time order; undefined for none yet. */
  heardAt(score: string | undefined, name: string, rank: number): number | undefined;
  /**
   * When voice or group `id` first passes `mark`, host time: undefined while the mix has not timed
   * it, null for an id with no handle.
   */
  at(id: string, mark: MarkName): number | undefined | null;
  /** The blits handle id, the order a query's `first` and `last` compare; undefined for none. */
  idOf(id: string): number | undefined;
}

/**
 * `built`'s full mix as it stands, with `host` the time it was last synced to. It reads marks up to
 * `ahead` ms past `host`, so an anchor that answers before its mark (`Timing.lead`) can be met.
 */
export function liveOf(built: Built, host: number, ahead = 0): Live {
  // Each name's announcements on each score, in time order, as `marks` lists them.
  const heard = new Map<string, number[]>();
  const key = (score: string | undefined, name: string) => JSON.stringify([score ?? null, name]);
  const passed = new Map<string, number>();
  for (const m of built.mix.marks(Number.NEGATIVE_INFINITY, host + ahead)) {
    if (m.voice === undefined && m.name !== undefined) {
      const k = key(m.score, m.name);
      heard.set(k, [...(heard.get(k) ?? []), m.timestamp]);
    } else if (m.voice !== undefined && m.mark !== undefined) {
      const k = `${m.voice}\u0000${m.mark}`;
      if (!passed.has(k)) passed.set(k, m.timestamp);
    }
  }
  const handleOf = (id: string) => built.handles.get(id) ?? built.groupHandles.get(id);
  return {
    host,
    phaseOf: (id) => handleOf(id)?.state,
    idOf: (id) => handleOf(id)?.id,
    heardAt: (score, name, rank) => heard.get(key(score, name))?.[rank],
    at: (id, mark) => {
      const h = handleOf(id);
      return h === undefined ? null : passed.get(`${h.id}\u0000${mark}`);
    },
  };
}

const TONE: Record<Phase, FlowTone> = {
  pending: 'waiting',
  live: 'playing',
  frozen: 'playing',
  fading: 'playing',
  done: 'done',
};

/** The voice or group id of a node that is one, else undefined. */
const itemOf = (node: string) =>
  node.startsWith('voice:') || node.startsWith('group:')
    ? node.slice(node.indexOf(':') + 1)
    : undefined;

/**
 * `t` as the mix stands: each voice and group toned by its state, and each edge met once the mark
 * it waits on, or the mark it sets, has passed, as the mix times it. A join is met once its
 * members answer, each its source's mark moved by its offset.
 */
export function lit(t: Timing, live: Live): Flow {
  const phase = (node: string) => {
    const id = itemOf(node);
    return id === undefined ? undefined : live.phaseOf(id);
  };
  const kind = new Map(t.nodes.map((n) => [n.id, n]));
  const into = (node: string) => t.edges.filter((e) => e.to === node);
  const known = (x: number | undefined | null): x is number => x !== undefined && x !== null;
  /** When `node` answers for `mark`, host time; undefined while unknown, null for no handle. */
  const timeAt = (node: string, mark: MarkName): number | undefined | null => {
    const n = kind.get(node);
    if (n?.kind === 'mark') {
      const m = markOf(node);
      return m && live.heardAt(m.score, m.name, t.ranks[node] ?? 0);
    }
    if (n?.kind === 'query') return picked(node, mark);
    if (n?.kind === 'join') {
      const each = into(node).map((e) => {
        const at = timeAt(e.from, e.mark);
        return known(at) ? at + (e.by ?? 0) : undefined;
      });
      const times = each.filter(known);
      if (times.length === 0) return undefined;
      if (n.label === 'any') return Math.min(...times);
      return times.length === each.length ? Math.max(...times) : undefined;
    }
    const id = itemOf(node);
    return id === undefined ? undefined : live.at(id, mark);
  };
  // As blits' resolvers answer: `latest` once every candidate with the mark has passed, `earliest`
  // once one has, `next` once one has since the asker asked: from its start once it has started,
  // else from now. `first` and `last` once the one cued first or last has.
  const picked = (node: string, mark: MarkName): number | undefined => {
    const p = t.picks[node];
    if (p === undefined) return undefined;
    const times = p.from.map((f) => timeAt(f, mark));
    if (p.resolver === 'latest') {
      const can = times.filter((_, i) => !p.lacking.includes(p.from[i] as string));
      return can.length > 0 && can.every(known) ? Math.max(...can) : undefined;
    }
    if (p.resolver === 'earliest') {
      const some = times.filter(known);
      return some.length > 0 ? Math.min(...some) : undefined;
    }
    if (p.resolver === 'next') {
      const started = live.at(itemOf(p.asker) ?? '', 'start');
      const ask = known(started) && started <= live.host ? started : live.host;
      const ahead = times.filter((x) => known(x) && x >= ask) as number[];
      return ahead.length > 0 ? Math.min(...ahead) : undefined;
    }
    // The host announces before any voice is cued, so an announcement comes first.
    const ranked = p.from.flatMap((f, i) => {
      const id = itemOf(f);
      const order = id === undefined ? i - p.from.length : live.idOf(id);
      return order === undefined ? [] : [{ i, order }];
    });
    if (ranked.length === 0) return undefined;
    const pick = ranked.reduce((a, b) =>
      (p.resolver === 'first' ? b.order < a.order : b.order > a.order) ? b : a,
    );
    return times[pick.i] ?? undefined;
  };
  const passed = (at: number | undefined | null) =>
    at === null ? undefined : known(at) && at <= live.host;
  const met = (e: TimingEdge): boolean | undefined => {
    if (e.sets === undefined) return passed(timeAt(e.from, e.mark));
    const id = itemOf(e.to);
    return id === undefined ? undefined : passed(live.at(id, e.sets === 'turn' ? 'start' : e.sets));
  };
  const toned = <T extends { id: string }>(x: T): T => {
    const p = phase(x.id);
    return p === undefined ? x : { ...x, tone: TONE[p] };
  };
  return {
    nodes: t.nodes.map(toned),
    boxes: t.boxes.map(toned),
    edges: t.edges.map((edge) => {
      const { mark: _mark, sets: _sets, by: _by, ...e } = edge;
      const m = met(edge);
      return m === undefined ? e : { ...e, met: m };
    }),
  };
}
