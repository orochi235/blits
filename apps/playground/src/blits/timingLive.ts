import type { Handle, MarkName } from '@msb235/blits';
import type { Flow, FlowTone } from '@pg/widgets/FlowDiagram/types';
import type { Built } from './compile';
import { markOf } from './markNode';
import type { Timing, TimingEdge } from './timing';

export type Phase = Handle<unknown>['state'];

/**
 * What a running mix says of a composition: each voice's and group's state by id, the marks
 * announced so far, and whether a voice or group has passed one of its marks, its five or one
 * placed inside it, as `mix.marks` times them.
 */
export interface Live {
  phaseOf(id: string): Phase | undefined;
  /** When the `rank`th announcement of `name` on `score` fell, in time order; undefined for none yet. */
  heardAt(score: string | undefined, name: string, rank: number): number | undefined;
  passed(id: string, mark: MarkName): boolean | undefined;
  /** The blits handle id, the order a query's `first` and `last` compare; undefined for none. */
  idOf(id: string): number | undefined;
}

/** `built`'s full mix as it stands, with `host` the time it was last synced to. */
export function liveOf(built: Built, host: number): Live {
  // Each name's announcements on each score, in time order, as `marks` lists them.
  const heard = new Map<string, number[]>();
  const key = (score: string | undefined, name: string) => JSON.stringify([score ?? null, name]);
  const passed = new Set<string>();
  for (const m of built.mix.marks(Number.NEGATIVE_INFINITY, host)) {
    if (m.timestamp > host) continue;
    if (m.voice === undefined && m.name !== undefined) {
      const k = key(m.score, m.name);
      heard.set(k, [...(heard.get(k) ?? []), m.timestamp]);
    } else if (m.voice !== undefined && m.mark !== undefined)
      passed.add(`${m.voice}\u0000${m.mark}`);
  }
  const handleOf = (id: string) => built.handles.get(id) ?? built.groupHandles.get(id);
  return {
    phaseOf: (id) => handleOf(id)?.state,
    idOf: (id) => handleOf(id)?.id,
    heardAt: (score, name, rank) => heard.get(key(score, name))?.[rank],
    passed: (id, mark) => {
      const h = handleOf(id);
      return h === undefined ? undefined : passed.has(`${h.id}\u0000${mark}`);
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
 * it waits on, or the mark it sets, has passed, as the mix times it.
 */
export function lit(t: Timing, live: Live): Flow {
  const phase = (node: string) => {
    const id = itemOf(node);
    return id === undefined ? undefined : live.phaseOf(id);
  };
  const kind = new Map(t.nodes.map((n) => [n.id, n]));
  const into = (node: string) => t.edges.filter((e) => e.to === node);
  const reached = (node: string, mark: MarkName): boolean | undefined => {
    const n = kind.get(node);
    if (n?.kind === 'mark') {
      const m = markOf(node);
      return m !== undefined && live.heardAt(m.score, m.name, t.ranks[node] ?? 0) !== undefined;
    }
    if (n?.kind === 'query') return picked(node, mark);
    if (n?.kind === 'join') {
      const each = into(node).map((e) => reached(e.from, e.mark) === true);
      return n.label === 'all' ? each.every(Boolean) : each.some(Boolean);
    }
    const id = itemOf(node);
    return id === undefined ? undefined : live.passed(id, mark);
  };
  // As blits' resolvers answer: `latest` once every candidate has passed, `earliest` and `next`
  // once one has, `first` and `last` once the one cued first or last has.
  const picked = (node: string, mark: MarkName): boolean => {
    const p = t.picks[node];
    if (p === undefined) return false;
    const ok = (f: string) => reached(f, mark) === true;
    if (p.resolver === 'latest') return p.from.length > 0 && p.from.every(ok);
    if (p.resolver === 'earliest' || p.resolver === 'next') return p.from.some(ok);
    // The host announces before any voice is cued, so an announcement comes first.
    const ranked = p.from.flatMap((f, i) => {
      const id = itemOf(f);
      const order = id === undefined ? i - p.from.length : live.idOf(id);
      return order === undefined ? [] : [{ f, order }];
    });
    if (ranked.length === 0) return false;
    const pick = ranked.reduce((a, b) =>
      (p.resolver === 'first' ? b.order < a.order : b.order > a.order) ? b : a,
    );
    return ok(pick.f);
  };
  const met = (e: TimingEdge): boolean | undefined => {
    if (e.sets === undefined) return reached(e.from, e.mark);
    const id = itemOf(e.to);
    return id === undefined ? undefined : live.passed(id, e.sets === 'turn' ? 'start' : e.sets);
  };
  const toned = <T extends { id: string }>(x: T): T => {
    const p = phase(x.id);
    return p === undefined ? x : { ...x, tone: TONE[p] };
  };
  return {
    nodes: t.nodes.map(toned),
    boxes: t.boxes.map(toned),
    edges: t.edges.map((edge) => {
      const { mark: _mark, sets: _sets, ...e } = edge;
      const m = met(edge);
      return m === undefined ? e : { ...e, met: m };
    }),
  };
}
