import type { Handle, MarkName } from '@msb235/blits';
import type { Flow, FlowTone } from '@pg/widgets/FlowDiagram/types';
import type { Built } from './compile';
import type { Announced } from './composition';
import { markOf } from './markNode';
import { clockOf, placedAnnouncements } from './placed';
import type { Timing, TimingEdge } from './timing';
import { announcementDetail } from './timingBuilder';
import { hostLead, hostOffset, itemOf, rampShift } from './timingClock';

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
  shift?(id: string, host: number, by: number): number | undefined;
  /** A scheduled mark can already be known to a latest query beyond the graph's lookahead. */
  announcedAt?(authored: Announced, future?: boolean): { host: number; at: number } | undefined;
  futureAt?(id: string, mark: MarkName): number | undefined | null;
  futureHeardAt?(score: string | undefined, name: string, rank: number): number | undefined;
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
  const ownerRate = (id: string): number => clockOf(handleOf(id)?.owner);
  const clock = (id: string): number | undefined =>
    handleOf(id) === undefined ? undefined : ownerRate(id) * built.transport.rate;
  const shift = (id: string, from: number, by: number): number | undefined => {
    if (by === 0) return from;
    const owner = handleOf(id)?.owner;
    const moving = rampShift(owner, built.transport.now, built.transport.time(from), by);
    if (moving !== null) {
      const shifted = moving === undefined ? Number.NaN : built.transport.when(moving);
      return Number.isFinite(shifted) ? shifted : undefined;
    }
    const local = hostOffset(by, ownerRate(id));
    if (local === undefined) return undefined;
    const moved = built.transport.when(built.transport.time(from) + local);
    return Number.isFinite(moved) ? moved : undefined;
  };
  let look = typeof ahead === 'number' ? ahead : 0;
  if (typeof ahead !== 'number') {
    look = hostLead(ahead.edges, (asker) => clock(itemOf(asker) ?? '') ?? built.transport.rate);
    for (const { asker, by } of ahead.edges) {
      if (asker === undefined || by === undefined) continue;
      const id = itemOf(asker) ?? '';
      const rate = ownerRate(id) * built.transport.rate;
      if (by * rate >= 0) continue;
      const horizon = shift(id, host, -by);
      if (horizon !== undefined) look = Math.max(look, horizon - host);
    }
  }
  const key = (score: string | undefined, name: string) => JSON.stringify([score ?? null, name]);
  const collect = (until: number) => {
    const heard = new Map<string, number[]>();
    const passed = new Map<string, number>();
    for (const m of built.mix.marks(Number.NEGATIVE_INFINITY, until)) {
      if (m.voice === undefined && m.name !== undefined) {
        const k = key(m.score, m.name);
        const marks = heard.get(k);
        if (marks === undefined) heard.set(k, [m.timestamp]);
        else marks.push(m.timestamp);
      } else if (m.voice !== undefined && m.mark !== undefined) {
        const k = `${m.voice}\u0000${m.mark}`;
        if (!passed.has(k)) passed.set(k, m.timestamp);
      }
    }
    return { heard, passed };
  };
  const marks = collect(host + look);
  let announced: ReturnType<typeof placedAnnouncements> | undefined;
  let future: ReturnType<typeof collect> | undefined;
  const far = () => (future ??= collect(Number.POSITIVE_INFINITY));
  const at = (id: string, mark: MarkName, times: ReadonlyMap<string, number>) => {
    const h = handleOf(id);
    return h === undefined ? null : times.get(`${h.id}\u0000${mark}`);
  };
  return {
    host,
    announcedAt: (authored, future = false) => {
      announced ??= placedAnnouncements(built);
      const point = announced.get(authored);
      return point && (future || point.host <= host + look) ? point : undefined;
    },
    clockOf: clock,
    shift,
    phaseOf: (id) => handleOf(id)?.state,
    idOf: (id) => handleOf(id)?.id,
    heardAt: (score, name, rank) => marks.heard.get(key(score, name))?.[rank],
    at: (id, mark) => at(id, mark, marks.passed),
    futureHeardAt: (score, name, rank) => far().heard.get(key(score, name))?.[rank],
    futureAt: (id, mark) => at(id, mark, far().passed),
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
    if (e.opening !== undefined) {
      const opened = live.futureAt
        ? live.futureAt(e.opening, 'start')
        : live.at(e.opening, 'start');
      if (!known(opened) || at < opened) return undefined;
    }
    return shifted(e, at, e.by ?? 0);
  };
  const shifted = (e: TimingEdge, at: number, by: number): number | undefined => {
    const id = e.asker === undefined ? undefined : itemOf(e.asker);
    if (id !== undefined && live.shift !== undefined) return live.shift(id, at, by);
    const offset = hostOffset(by, clock(e));
    return offset === undefined ? undefined : at + offset;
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
  const timeAt = (node: string, mark: MarkName, future = false): number | undefined | null => {
    const key = JSON.stringify([node, mark, future]);
    if (answers.has(key)) return answers.get(key);
    const value = read(node, mark, future);
    answers.set(key, value);
    return value;
  };
  const read = (node: string, mark: MarkName, future: boolean): number | undefined | null => {
    const n = kind.get(node);
    if (n?.kind === 'mark') {
      const authored = t.announced?.get(node);
      if (authored && live.announcedAt) return live.announcedAt(authored, future)?.host;
      const m = markOf(node);
      const heardAt = (future && live.futureHeardAt) || live.heardAt;
      return m && heardAt(m.score, m.name, t.ranks[node] ?? 0);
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
        const edge = edges[0];
        const limit = edge === undefined ? undefined : shifted(edge, live.host, lead);
        if (limit === undefined || (answer - limit) * direction > 0) return;
      }
      return answer;
    }
    const id = itemOf(node);
    const at = (future && live.futureAt) || live.at;
    return id === undefined ? undefined : at(id, mark);
  };
  // Latest and earliest choose among known times. A running out or end anchor asks from now.
  const picked = (node: string, mark: MarkName): number | undefined => {
    const p = t.picks[node];
    if (p === undefined) return undefined;
    const times = p.from.map((f) => timeAt(f, mark, p.resolver === 'latest'));
    if (p.resolver === 'latest' || p.resolver === 'earliest' || p.resolver === 'next') {
      const asker = itemOf(p.asker) ?? '';
      const started = live.at(asker, 'start');
      const leaving = p.slot === 'out' || p.slot === 'end';
      const out = leaving ? live.at(asker, 'out') : undefined;
      const ask =
        leaving && live.phaseOf(asker) !== 'pending'
          ? known(out) && out <= live.host
            ? out
            : live.host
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
    const answer = answerAt(e);
    if (e.sets === 'turn') {
      const start = live.at(id, 'start');
      return known(start) && known(answer) && start >= answer && start <= live.host;
    }
    if (passed(answer) !== true) return false;
    return passed(live.at(id, e.sets));
  };
  const toned = <T extends { id: string }>(x: T): T => {
    const p = phase(x.id);
    return p === undefined ? x : { ...x, tone: TONE[p] };
  };
  return {
    nodes: t.nodes.map((node) => {
      const authored = t.announced?.get(node.id);
      const point = authored === undefined ? undefined : live.announcedAt?.(authored, true);
      return toned(
        authored && point ? { ...node, detail: announcementDetail(authored, point.at) } : node,
      );
    }),
    boxes: t.boxes.map(toned),
    edges: t.edges.map((edge) => {
      const { mark: _mark, sets: _sets, by: _by, asker: _asker, opening: _opening, ...e } = edge;
      const m = met(edge);
      return m === undefined ? e : { ...e, met: m };
    }),
  };
}
