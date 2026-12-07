import type { Anchor, MarkName, Query } from '@msb235/blits';
import type { Flow, FlowBox, FlowEdge, FlowNode } from '@pg/widgets/FlowDiagram/types';
import { answers, hears as hearsHost, MARKS, placesStart } from './anchor';
import type { Composition, Group, Voice } from './composition';
import { rowsOf, treeFault } from './groups';
import { markId } from './markNode';
import { writesOf } from './writes';

export type Slot = 'start' | 'in' | 'out' | 'end';
const SLOTS: readonly Slot[] = ['start', 'in', 'out', 'end'];
const FIVE: ReadonlySet<string> = new Set(MARKS);

export interface TimingEdge extends FlowEdge {
  /** The mark of `from` it waits on: one of its five, or one placed inside it. */
  mark: MarkName;
  /** What of `to` it sets: one of its marks, or its turn in a span. Unset into a join or a query. */
  sets?: Slot | 'turn';
  /** How far past the mark it waits on the anchor answers, ms; negative for one before it. */
  by?: number;
}
/** How a query node picks: its resolver, and the nodes it picks among, announcements first. */
export interface QueryPick {
  resolver: NonNullable<Query['resolver']>;
  from: string[];
  /** Those of `from` that have no mark of the name it asks for, so never give it a time. */
  lacking: string[];
  /** The voice or group whose anchor asks: a `next` picks what falls once it asks. */
  asker: string;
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
  ranks: Record<string, number>;
  /** How far before the mark it waits on any anchor answers, ms: the `ahead` its `Live` reads. */
  lead: number;
}

type Item = Voice | Group;
type Leaf = Exclude<Anchor, { all: unknown } | { any: unknown }>;
const isVoice = (x: Item): x is Voice => 'patch' in x;
const nodeOf = (x: Item) => `${isVoice(x) ? 'voice' : 'group'}:${x.id}`;
const ms = (n: number) => `${n} ms`;

const moved = (by: number | undefined) => (by ? ` ${by > 0 ? '+' : '−'}${ms(Math.abs(by))}` : '');

/** Whom a one-voice anchor asks, the mark it waits on, and how an edge says so. */
function leafOf(a: Leaf): { q: string | Query; mark: MarkName; text: string } {
  if ('after' in a) return { q: a.after, mark: 'end', text: `after${moved(a.by)}` };
  if ('with' in a) return { q: a.with, mark: 'start', text: `with${moved(a.by)}` };
  if ('before' in a)
    return { q: a.before, mark: 'start', text: a.by ? `${ms(a.by)} before` : 'before' };
  return { q: a.of, mark: a.mark, text: `its ${a.mark}${moved(a.by)}` };
}

function queryText(q: Query): string {
  const parts: string[] = [];
  if (q.name !== undefined) parts.push(`named ${q.name}`);
  if (q.tag !== undefined) parts.push(`tagged ${q.tag}`);
  if (q.writes !== undefined) parts.push(`writing ${q.writes}`);
  if (q.score !== undefined) parts.push(`in ${q.score}`);
  return `${q.resolver ?? 'last'} ${parts.join(', ')}`;
}

/** A fixed time on each mark a placement gives as a number. */
const FIXED: Record<Slot, (t: number) => string> = {
  start: (t) => `at ${ms(t)}`,
  in: (t) => `in by ${ms(t)}`,
  out: (t) => `out at ${ms(t)}`,
  end: (t) => `gone by ${ms(t)}`,
};

class Builder {
  readonly nodes = new Map<string, FlowNode>();
  readonly edges = new Map<string, TimingEdge>();
  readonly picks: Record<string, QueryPick> = {};
  readonly ranks: Record<string, number> = {};
  /** What blits can find: every voice and group but those that failed to compile. */
  private readonly items: readonly Item[];
  constructor(
    private readonly c: Composition,
    faulted: ReadonlySet<string>,
  ) {
    this.items = [...c.voices, ...(c.groups ?? [])].filter((x) => !faulted.has(x.id));
  }

  node(n: FlowNode): string {
    if (!this.nodes.has(n.id)) this.nodes.set(n.id, n);
    return n.id;
  }

  edge(e: Omit<TimingEdge, 'id'>) {
    const id = JSON.stringify([e.from, e.to, e.label ?? '']);
    if (!this.edges.has(id)) this.edges.set(id, { id, ...e });
  }

  /** Every announcement of `name` on `score`, in the composition's order, which is blits'. */
  said(score: string | undefined, name: string) {
    return (this.c.announced ?? []).filter((a) => a.score === score && a.name === name);
  }

  /** The node of the `k`th announcement of `name` on `score`, or of one the host makes as it plays. */
  mark(score: string | undefined, name: string, k = 0): string {
    const all = this.said(score, name);
    const said = all[k];
    const on = score === undefined ? '' : ` on ${score}`;
    const id = markId(score, name, k);
    this.ranks[id] = said
      ? all.filter((a, i) => a.at < said.at || (a.at === said.at && i < k)).length
      : 0;
    return this.node({
      id,
      kind: 'mark',
      label: name,
      detail: said ? `announced at ${ms(said.at)}${on}` : `when the host announces it${on}`,
    });
  }

  /** The node `asker`'s anchor waits on for `q`: a voice, a group, a mark, or a query over them. */
  source(q: string | Query, asker: Item, mark: MarkName, path: string): string {
    const query: Query = typeof q === 'string' ? { name: q } : q;
    const score = query.score;
    const hears = hearsHost(asker, query);
    const plain =
      query.tag === undefined && query.writes === undefined && query.resolver === undefined;
    const name = query.name;
    if (plain && name !== undefined) {
      const x = this.items.find((x) => x.name === name && answers(asker, x, score));
      if (x) return nodeOf(x);
      // A name alone asks for the last announcement of it, as blits' default resolver picks.
      const on = score ?? asker.score;
      if (hears) return this.mark(on, name, Math.max(0, this.said(on, name).length - 1));
    }
    const found = this.items.filter(
      (x) =>
        answers(asker, x, score) &&
        (query.name === undefined || x.name === query.name) &&
        (query.tag === undefined || (x.tags ?? []).includes(query.tag)) &&
        (query.writes === undefined ||
          (isVoice(x) && (writesOf(x.patch) as string[]).includes(query.writes))),
    );
    const on = score ?? asker.score;
    const heard = hears
      ? (this.c.announced ?? []).filter(
          (a) =>
            a.score === on &&
            (query.name === undefined || a.name === query.name) &&
            (query.tag === undefined || (a.tags ?? []).includes(query.tag)),
        )
      : [];
    const id = this.node({
      id: `query:${path}`,
      kind: 'query',
      label: queryText(query),
      ...(found.length + heard.length === 0 ? { detail: 'no voice yet' } : {}),
    });
    const from = [
      ...heard.map((a) => this.mark(on, a.name, this.said(on, a.name).indexOf(a))),
      ...found.map(nodeOf),
    ];
    for (const f of from) this.edge({ from: f, to: id, mark, dashed: true });
    const lacking = found.filter((x) => !FIVE.has(mark) && x.marks?.[mark] === undefined);
    this.picks[id] = {
      resolver: query.resolver ?? 'last',
      from,
      lacking: lacking.map(nodeOf),
      asker: nodeOf(asker),
    };
    return id;
  }

  /** Draws anchor `a` into `to`; `sets` is the mark of `to` it places, unset into a join. */
  anchor(a: Anchor, asker: Item, to: string, path: string, sets?: Slot) {
    const said = (text: string) => (sets ? `${sets} ${text}` : text);
    const join = 'all' in a ? 'all' : 'any' in a ? 'any' : null;
    if (join) {
      const id = this.node({ id: `join:${path}`, kind: 'join', label: join });
      const list = (a as Record<string, readonly Anchor[]>)[join] ?? [];
      for (const [i, x] of list.entries()) this.anchor(x, asker, id, `${path}.${i}`);
      this.edge({
        from: id,
        to,
        mark: 'start',
        ...(sets ? { sets, label: sets } : {}),
      });
      return;
    }
    const one = a as Leaf;
    const leaf = leafOf(one);
    const from = this.source(leaf.q, asker, leaf.mark, path);
    const by = 'before' in one ? -(one.by ?? 0) : (one.by ?? 0);
    this.edge({
      from,
      to,
      mark: leaf.mark,
      label: said(leaf.text),
      ...(sets ? { sets } : {}),
      ...(by ? { by } : {}),
    });
  }
}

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
    const fixed = fixedOf(g);
    if (members) {
      const label = [g.name, ...groupParts(g), ...fixed].join(' · ');
      boxes.push({ id: nodeOf(g), label, members, hue: g.hue, ...mark });
    } else {
      const detail = [...groupParts(g), ...fixed].join(' · ');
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
      // Under a budget, a fit may start a child that allows overlap sooner than its order says.
      const fits = g.span?.duration !== undefined && hintsOf(to)?.overlap === true;
      const overlaps = order === 'queue' && fits;
      b.edge({
        from,
        to,
        label: overlaps ? 'then · may overlap' : fits ? `up to ${label}` : label,
        // A fit lays a queue out by pass length, so the next child starts as the last fades out.
        mark: order === 'queue' && !overlaps ? 'out' : 'start',
        sets: 'turn',
        dashed: true,
      });
    }
  }
  const all = [...b.edges.values()];
  return {
    nodes: [...b.nodes.values()],
    edges: all,
    boxes,
    picks: b.picks,
    ranks: b.ranks,
    lead: Math.max(0, ...all.map((e) => -(e.by ?? 0))),
  };
}
