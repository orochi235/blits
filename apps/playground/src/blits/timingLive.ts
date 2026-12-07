import type { Handle, MarkName } from '@msb235/blits';
import type { Flow, FlowTone } from '@pg/widgets/FlowDiagram/types';
import type { Built } from './compile';
import { markOf } from './markNode';
import { clockOf } from './placed';
import type { Timing, TimingEdge } from './timing';
import { hostLead, hostOffset, itemOf } from './timingClock';

export type Phase = Handle<unknown>['state'];

/**
 * What a running mix says of a composition: each voice's and group's state by id, and when the host
 * announced a mark or a voice or group passed one of its own, its five or one placed inside it, as
 * `mix.marks` times them.
 */
export interface Live {
  /** Host time the mix was last synced to. */
  host: number;
  /** Host-to-owner rate for a voice or group placement. */
  clockOf?(id: string): number | undefined;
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
 * ahead of `host` by the given host ms, or by the timing graph's lead on its running clocks.
 */
export function liveOf(built: Built, host: number, ahead: number | Timing = 0): Live {
  const handleOf = (id: string) => built.handles.get(id) ?? built.groupHandles.get(id);
  const clock = (id: string): number | undefined => {
    const h = handleOf(id);
    return h === undefined ? undefined : clockOf(h.owner) * built.transport.rate;
  };
  const look =
    typeof ahead === 'number'
      ? ahead
      : hostLead(ahead.edges, (asker) => {
          const id = itemOf(asker);
          return (id !== undefined ? clock(id) : undefined) ?? built.transport.rate;
        });
  // Each name's announcements on each score, in time order, as `marks` lists them.
  const heard = new Map<string, number[]>();
  const key = (score: string | undefined, name: string) => JSON.stringify([score ?? null, name]);
  const passed = new Map<string, number>();
  for (const m of built.mix.marks(Number.NEGATIVE_INFINITY, host + look)) {
    if (m.voice === undefined && m.name !== undefined) {
      const k = key(m.score, m.name);
      heard.set(k, [...(heard.get(k) ?? []), m.timestamp]);
    } else if (m.voice !== undefined && m.mark !== undefined) {
      const k = `${m.voice}\u0000${m.mark}`;
      if (!passed.has(k)) passed.set(k, m.timestamp);
    }
  }
  return {
    host,
    clockOf: clock,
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
  const incoming = new Map<string, TimingEdge[]>();
  for (const e of t.edges) {
    const edges = incoming.get(e.to);
    if (edges === undefined) incoming.set(e.to, [e]);
    else edges.push(e);
  }
  const known = (x: number | undefined | null): x is number => x !== undefined && x !== null;
  const clock = (e: TimingEdge) => {
    const id = e.asker === undefined ? undefined : itemOf(e.asker);
    return (id === undefined ? undefined : live.clockOf?.(id)) ?? t.clocks.get(e.asker ?? '') ?? 1;
  };
  const answerAt = (e: TimingEdge): number | undefined | null => {
    const at = timeAt(e.from, e.mark);
    if (!known(at)) return at;
    const by = hostOffset(e.by ?? 0, clock(e));
    return by === undefined ? undefined : at + by;
  };
  /** The earliest unresolved answer in owner ms, following the same join rules as blits. */
  const leadOf = (e: TimingEdge): number => {
    const node = kind.get(e.from);
    if (node?.kind !== 'join') return e.by ?? 0;
    const any = node.label === 'any';
    let lead = any ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    for (const member of incoming.get(e.from) ?? [])
      lead = any ? Math.min(lead, leadOf(member)) : Math.max(lead, leadOf(member));
    return lead;
  };
  const answers = new Map<string, number | undefined | null>();
  /** When `node` answers for `mark`, host time; undefined while unknown, null for no handle. */
  const timeAt = (node: string, mark: MarkName): number | undefined | null => {
    const key = JSON.stringify([node, mark]);
    if (answers.has(key)) return answers.get(key);
    const value = read(node, mark);
    answers.set(key, value);
    return value;
  };
  const read = (node: string, mark: MarkName): number | undefined | null => {
    const n = kind.get(node);
    if (n?.kind === 'mark') {
      const m = markOf(node);
      return m && live.heardAt(m.score, m.name, t.ranks[node] ?? 0);
    }
    if (n?.kind === 'query') return picked(node, mark);
    if (n?.kind === 'join') {
      const edges = incoming.get(node) ?? [];
      const rate = edges.length === 0 ? 1 : clock(edges[0] as TimingEdge);
      const direction = Math.sign(rate) || 1;
      const any = n.label === 'any';
      let answer: number | undefined;
      let lead = Number.POSITIVE_INFINITY;
      for (const e of edges) {
        const at = answerAt(e);
        if (known(at) && Number.isFinite(at)) {
          if (
            answer === undefined ||
            (any ? at * direction < answer * direction : at * direction > answer * direction)
          )
            answer = at;
        } else if (!any) return undefined;
        else lead = Math.min(lead, leadOf(e));
      }
      if (answer === undefined) return;
      if (any && lead !== Number.POSITIVE_INFINITY) {
        const offset = hostOffset(lead, rate);
        if (offset === undefined || (answer - live.host - offset) * direction > 0) return;
      }
      return answer;
    }
    const id = itemOf(node);
    return id === undefined ? undefined : live.at(id, mark);
  };
  // Latest and earliest choose among known times. A running out or end anchor asks from now.
  const picked = (node: string, mark: MarkName): number | undefined => {
    const p = t.picks[node];
    if (p === undefined) return undefined;
    const times = p.from.map((f) => timeAt(f, mark));
    if (p.resolver === 'latest' || p.resolver === 'earliest' || p.resolver === 'next') {
      const asker = itemOf(p.asker) ?? '';
      const started = live.at(asker, 'start');
      const leaving = p.slot === 'out' || p.slot === 'end';
      const ask =
        leaving && live.phaseOf(asker) !== 'pending'
          ? live.host
          : known(started) && started <= live.host
            ? started
            : live.host;
      const lacking = new Set(p.lacking);
      let chosen: number | undefined;
      for (let i = 0; i < times.length; i++) {
        const at = times[i];
        if (!known(at) || lacking.has(p.from[i] as string)) continue;
        if (p.resolver === 'next' && at < ask) continue;
        if (chosen === undefined || (p.resolver === 'latest' ? at > chosen : at < chosen))
          chosen = at;
      }
      return chosen;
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
    if (e.sets === undefined) return passed(answerAt(e));
    const id = itemOf(e.to);
    if (id === undefined) return undefined;
    if (e.sets !== 'turn' && passed(answerAt(e)) !== true) return false;
    return passed(live.at(id, e.sets === 'turn' ? 'start' : e.sets));
  };
  const toned = <T extends { id: string }>(x: T): T => {
    const p = phase(x.id);
    return p === undefined ? x : { ...x, tone: TONE[p] };
  };
  return {
    nodes: t.nodes.map(toned),
    boxes: t.boxes.map(toned),
    edges: t.edges.map((edge) => {
      const { mark: _mark, sets: _sets, by: _by, asker: _asker, ...e } = edge;
      const m = met(edge);
      return m === undefined ? e : { ...e, met: m };
    }),
  };
}
