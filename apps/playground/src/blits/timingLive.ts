import type { Handle, MarkName, Wait, Waits } from '@msb235/blits';
import type { Flow, FlowTone } from '@pg/widgets/FlowDiagram/types';
import type { Built } from './compile';
import type { Announced } from './composition';
import { placedAnnouncements } from './placed';
import type { Timing, TimingEdge } from './timing';
import { announcementDetail, itemOf } from './timingBuilder';

export type Phase = Handle<unknown>['state'];

/**
 * What a running mix says of a composition, by the ids of its voices and groups: each one's state,
 * what each waits on as `mix.waits` answers, and when each passed one of its marks and the host's
 * announcements fall, as `mix.marks` times them.
 */
export interface Live {
  /** Host time the mix was last synced to. */
  host: number;
  phaseOf(id: string): Phase | undefined;
  /** What `id`'s placement waits on; undefined for an id with no handle. */
  waits(id: string): Waits | undefined;
  /** Where an authored announcement falls: host time, and composition time. */
  announcedAt(authored: Announced): { host: number; at: number } | undefined;
  /**
   * When voice or group `id` first passes `mark`, host time: undefined while the mix has not timed
   * it, null for an id with no handle.
   */
  at(id: string, mark: MarkName): number | undefined | null;
  /** The blits handle id, which a wait names its voice by; undefined for none. */
  idOf(id: string): number | undefined;
}

/** `built`'s full mix as it stands, with `host` the time it was last synced to. */
export function liveOf(built: Built, host: number): Live {
  const handleOf = (id: string) => built.handles.get(id) ?? built.groupHandles.get(id);
  const passed = new Map<string, number>();
  for (const m of built.mix.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)) {
    if (m.voice === undefined || m.mark === undefined) continue;
    const k = `${m.voice}\u0000${m.mark}`;
    if (!passed.has(k)) passed.set(k, m.timestamp);
  }
  const waits = new Map<string, Waits>();
  return {
    host,
    phaseOf: (id) => handleOf(id)?.state,
    waits: (id) => {
      const h = handleOf(id);
      if (h === undefined) return undefined;
      let of = waits.get(id);
      if (of === undefined) {
        of = built.mix.waits(h);
        waits.set(id, of);
      }
      return of;
    },
    announcedAt: (authored) => placedAnnouncements(built).get(authored),
    at: (id, mark) => {
      const h = handleOf(id);
      return h === undefined ? null : passed.get(`${h.id}\u0000${mark}`);
    },
    idOf: (id) => handleOf(id)?.id,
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
 * `t` as the mix stands: each voice and group toned by its state, and each edge met once what it
 * stands for has come: an anchor or a member of a join its answer, and then the mark it sets; a
 * query's candidate its own mark; a child's turn in a span the start it waited for.
 */
export function lit(t: Timing, live: Live): Flow {
  const phase = (node: string) => {
    const id = itemOf(node);
    return id === undefined ? undefined : live.phaseOf(id);
  };
  const passed = (at: number | undefined | null) =>
    at === null ? undefined : at !== undefined && at <= live.host;
  const met = (e: TimingEdge): boolean | undefined => {
    if (e.wait !== undefined) {
      const { id, slot, members } = e.wait;
      const waits = live.waits(id);
      if (waits === undefined) return undefined;
      let wait: Wait | undefined = waits[slot];
      for (const i of members) wait = wait?.members[i];
      if (passed(wait?.at) !== true) return false;
      return e.sets === undefined ? true : passed(live.at(id, slot));
    }
    if (e.sets === 'turn') return turned(e);
    const authored = t.announced?.get(e.from);
    if (authored !== undefined) return passed(live.announcedAt(authored)?.host);
    const id = itemOf(e.from);
    return id === undefined ? undefined : passed(live.at(id, e.mark));
  };
  /** Whether a span's child started on the turn this edge gives it, not jumped past it. */
  const turned = (e: TimingEdge): boolean | undefined => {
    const from = itemOf(e.from);
    const to = itemOf(e.to);
    if (from === undefined || to === undefined) return undefined;
    const waits = live.waits(to);
    if (waits === undefined) return undefined;
    const { turn } = waits;
    if (turn === undefined || turn.jumped || turn.voice !== live.idOf(from)) return false;
    return passed(turn.at) === true && passed(live.at(to, 'start'));
  };
  const toned = <T extends { id: string }>(x: T): T => {
    const p = phase(x.id);
    return p === undefined ? x : { ...x, tone: TONE[p] };
  };
  return {
    nodes: t.nodes.map((node) => {
      const authored = t.announced?.get(node.id);
      const point = authored && live.announcedAt(authored);
      return toned(
        authored && point ? { ...node, detail: announcementDetail(authored, point.at) } : node,
      );
    }),
    boxes: t.boxes.map(toned),
    edges: t.edges.map((edge) => {
      const { mark: _mark, sets: _sets, wait: _wait, ...e } = edge;
      const m = met(edge);
      return m === undefined ? e : { ...e, met: m };
    }),
  };
}
