import type { MarkName, Query } from '@msb235/blits';
import type { Flow, FlowBox, FlowEdge } from '@pg/widgets/FlowDiagram/types';
import { placesStart } from './anchor';
import type { Announced, Composition, Group } from './composition';
import { ancestorsOf, rowsOf, treeFault } from './groups';
import { Builder, type Item, ms, nodeOf } from './timingBuilder';
import { hostLead } from './timingClock';

export type Slot = 'start' | 'in' | 'out' | 'end';
const SLOTS: readonly Slot[] = ['start', 'in', 'out', 'end'];
const STRENGTH = { weak: 0, strong: 1, required: 2 };

export interface TimingEdge extends FlowEdge {
  /** The mark of `from` it waits on: one of its five, or one placed inside it. */
  mark: MarkName;
  /** What of `to` it sets: one of its marks, or its turn in a span. Unset into a join or a query. */
  sets?: Slot | 'turn';
  /** How far past the mark it waits on the anchor answers, ms; negative for one before it. */
  by?: number;
  /** The voice or group whose owner clock measures the offset. */
  asker?: string;
  /** An owner that must already be open for this leaf to answer. */
  opening?: string;
}
/** How a query node picks: its resolver, and the nodes it picks among, announcements first. */
export interface QueryPick {
  resolver: NonNullable<Query['resolver']>;
  from: string[];
  /** Those of `from` that have no mark of the name it asks for, so never give it a time. */
  lacking: string[];
  /** The voice or group whose anchor asks: a `next` picks what falls once it asks. */
  asker: string;
  slot: Slot | undefined;
}
export interface Timing extends Flow {
  edges: TimingEdge[];
  boxes: FlowBox[];
  /** By query node id. */
  picks: Record<string, QueryPick>;
  /**
   * By mark node id: which of the announcements of its name on its score it is, counting from 0 in
   * time order, as the mix lists them.
   */
  announced?: ReadonlyMap<string, Announced>;
  ranks: Record<string, number>;
  /** How far before the mark it waits on any anchor answers, ms: the `ahead` its `Live` reads. */
  lead: number;
  /** Each anchor asker's owner rate at the authored cue. */
  clocks: ReadonlyMap<string, number>;
}

/** A fixed time on each mark a placement gives as a number. */
const FIXED: Record<Slot, (t: number) => string> = {
  start: (t) => `at ${ms(t)}`,
  in: (t) => `in by ${ms(t)}`,
  out: (t) => `out at ${ms(t)}`,
  end: (t) => `gone by ${ms(t)}`,
};

/** A group's kind, and a span's budget and order. */
function groupParts(g: Group): string[] {
  const parts: string[] = [g.kind];
  if (g.span?.duration !== undefined) parts.push(ms(g.span.duration));
  if (g.kind === 'span') parts.push(g.span?.order ?? 'queue');
  return parts;
}

/**
 * What waits on what in a composition: an edge from each voice, group or announced mark an anchor
 * names to what it places, through a node per `all` or `any` and per query that selects among
 * voices; a box per owner and span around what it holds; and a dashed edge from each child of a
 * span to the next, where its order makes one wait. `faulted` holds the ids of voices and groups
 * that failed to compile.
 */
export function timingOf(c: Composition, faulted: ReadonlySet<string> = new Set()): Timing {
  const b = new Builder(c, faulted);
  const groups = new Map((c.groups ?? []).map((g) => [g.id, g]));
  const kids = new Map<string, string[]>();
  const spanned = new Set<string>();
  if (treeFault(c) === null) {
    const above: string[] = [];
    for (const row of rowsOf(c)) {
      above.length = row.depth;
      const parent = above.at(-1);
      const id = `${row.kind}:${row.id}`;
      if (parent !== undefined) {
        kids.set(parent, [...(kids.get(parent) ?? []), id]);
        if (groups.get(parent)?.kind === 'span') spanned.add(row.id);
      }
      if (row.kind === 'group') above.push(row.id);
    }
  }

  // Where a voice or group starts and each fixed time its placement gives.
  const fixedOf = (x: Item): string[] => {
    const parts: string[] = [];
    const a = x.anchor ?? {};
    if (!placesStart(a) && !spanned.has(x.id)) parts.push(FIXED.start(x.start));
    for (const slot of SLOTS) {
      const at = a[slot];
      if (typeof at === 'number') parts.push(FIXED[slot](at));
    }
    return parts;
  };
  const boxes: FlowBox[] = [];
  for (const g of groups.values()) {
    const members = kids.get(g.id);
    const mark = faulted.has(g.id) ? { faulted: true } : {};
    const detail = [...groupParts(g), ...fixedOf(g)].join(' · ');
    if (members) {
      boxes.push({
        id: nodeOf(g),
        label: g.name,
        ...(detail ? { detail } : {}),
        members,
        hue: g.hue,
        ...mark,
      });
    } else {
      b.node({ id: nodeOf(g), kind: 'group', label: g.name, detail, hue: g.hue, ...mark });
    }
  }
  for (const v of c.voices) {
    const parts = fixedOf(v);
    if (v.role !== undefined) parts.push(`role ${v.role}`);
    b.node({
      id: nodeOf(v),
      kind: 'voice',
      label: v.name,
      ...(parts.length ? { detail: parts.join(' · ') } : {}),
      hue: v.hue,
      ...(faulted.has(v.id) ? { faulted: true } : {}),
    });
  }

  for (const x of [...groups.values(), ...c.voices]) {
    for (const slot of SLOTS) {
      const a = x.anchor?.[slot];
      if (a !== undefined && typeof a !== 'number')
        b.anchor(a, x, nodeOf(x), `${x.id}:${slot}`, slot);
    }
  }

  const byNode = new Map<string, Item>(
    [...c.voices, ...groups.values()].map((x) => [nodeOf(x), x]),
  );
  const hintsOf = (node: string) => byNode.get(node)?.hints;
  for (const g of groups.values()) {
    const order = g.span?.order ?? 'queue';
    // A child that failed to compile is never cued, so the next one follows the one before it.
    const members = (kids.get(g.id) ?? []).filter((m) => !faulted.has(m.slice(m.indexOf(':') + 1)));
    if (g.kind !== 'span' || order === 'together') continue;
    const label = order === 'queue' ? 'then' : `${Math.round((g.span?.share ?? 0.5) * 100)}% in`;
    for (const [i, to] of members.entries()) {
      const from = members[i - 1];
      if (from === undefined) continue;
      const fits = g.span?.duration !== undefined && hintsOf(to)?.overlap === true;
      const overlaps = order === 'queue' && fits;
      const end = byNode.get(from)?.anchor;
      const anchoredOut = order === 'queue' && (end?.out !== undefined || end?.end !== undefined);
      const child = byNode.get(to);
      const maySpill =
        child !== undefined &&
        'patch' in child &&
        child.rate >= 0 &&
        g.span?.duration !== undefined &&
        (g.span.spill ?? 'instant') === 'instant' &&
        STRENGTH[hintsOf(to)?.priority ?? 'weak'] < STRENGTH[g.span.priority ?? 'strong'];
      b.edge({
        from,
        to,
        label: `${
          overlaps
            ? 'then · may overlap'
            : fits
              ? `up to ${label}`
              : anchoredOut
                ? 'then · span fit'
                : label
        }${maySpill ? ' · may spill' : ''}`,
        mark: order === 'queue' && !overlaps ? (anchoredOut ? 'coast' : 'out') : 'start',
        sets: 'turn',
        dashed: true,
      });
    }
  }
  const all = [...b.edges.values()];
  const clocks = new Map<string, number>();
  for (const [node, item] of byNode)
    clocks.set(
      node,
      ancestorsOf(c, item.id).reduce((rate, owner) => rate * owner.rate, 1),
    );
  return {
    nodes: [...b.nodes.values()],
    edges: all,
    boxes,
    picks: b.picks,
    announced: b.announced,
    ranks: b.ranks,
    clocks,
    lead: hostLead(all, (asker) => clocks.get(asker) ?? 1),
  };
}
