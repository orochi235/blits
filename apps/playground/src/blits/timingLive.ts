import type { Handle, Mark, MarkName } from '@msb235/blits';
import type { Flow, FlowTone } from '@pg/widgets/FlowDiagram/types';
import type { Built } from './compile';
import { markId, type Timing, type TimingEdge } from './timing';

export type Phase = Handle<unknown>['state'];

/**
 * What a running mix says of a composition: each voice's and group's state by id, the mark
 * nodes (`markId`) announced so far, and whether a voice or group has reached a mark placed
 * inside it.
 */
export interface Live {
  phaseOf(id: string): Phase | undefined;
  heard: ReadonlySet<string>;
  passed(id: string, mark: string): boolean | undefined;
}

/** `built`'s full mix as it stands, with `host` the time it was last synced to. */
export function liveOf(built: Built, host: number): Live {
  const heard = new Set<string>();
  const inner = new Set<string>();
  for (const m of built.mix.marks(Number.NEGATIVE_INFINITY, host)) {
    if (m.timestamp > host) continue;
    if (m.voice === undefined && m.name !== undefined) heard.add(markId(m.score, m.name));
    else if (m.voice !== undefined && m.mark !== undefined && !Object.hasOwn(PAST, m.mark))
      inner.add(`${m.voice}\u0000${m.mark}`);
  }
  const handleOf = (id: string) => built.handles.get(id) ?? built.groupHandles.get(id);
  return {
    phaseOf: (id) => handleOf(id)?.state,
    heard,
    passed: (id, mark) => {
      const h = handleOf(id);
      return h === undefined ? undefined : inner.has(`${h.id}\u0000${mark}`);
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

const PAST: Record<Mark, readonly Phase[]> = {
  start: ['live', 'frozen', 'fading', 'done'],
  in: ['live', 'frozen', 'fading', 'done'],
  coast: ['frozen', 'fading', 'done'],
  out: ['fading', 'done'],
  end: ['done'],
};

/**
 * `t` as the mix stands: each voice and group toned by its state, and each edge met or not. An
 * edge that sets a mark is met when its voice has passed that mark, which is exact; one into a
 * join or a query is met when its source's state says the awaited mark is behind it.
 */
export function lit(t: Timing, live: Live): Flow {
  const phase = (node: string) =>
    node.startsWith('voice:') || node.startsWith('group:')
      ? live.phaseOf(node.slice(node.indexOf(':') + 1))
      : undefined;
  const kind = new Map(t.nodes.map((n) => [n.id, n]));
  const into = (node: string) => t.edges.filter((e) => e.to === node);
  const reached = (node: string, mark: MarkName): boolean | undefined => {
    const n = kind.get(node);
    if (n?.kind === 'mark') return live.heard.has(node);
    if (n?.kind === 'query') return into(node).some((e) => reached(e.from, mark) === true);
    if (n?.kind === 'join') {
      const each = into(node).map((e) => reached(e.from, e.mark) === true);
      return n.label === 'all' ? each.every(Boolean) : each.some(Boolean);
    }
    if (!Object.hasOwn(PAST, mark))
      return node.startsWith('voice:') || node.startsWith('group:')
        ? live.passed(node.slice(node.indexOf(':') + 1), mark)
        : undefined;
    const p = phase(node);
    return p === undefined ? undefined : PAST[mark as Mark].includes(p);
  };
  const met = (e: TimingEdge): boolean | undefined => {
    if (e.sets === undefined) return reached(e.from, e.mark);
    const p = phase(e.to);
    if (p === undefined) return undefined;
    return PAST[e.sets === 'turn' || e.sets === 'in' ? 'start' : e.sets].includes(p);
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
