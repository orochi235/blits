import type { Anchor, MarkName, Query } from '@msb235/blits';
import type { FlowNode } from '@pg/widgets/FlowDiagram/types';
import { announcementsFor, answers, hears as hearsHost, MARKS, matches, soleFirst } from './anchor';
import type { Announced, Composition, Group, Voice } from './composition';
import { orderedItems } from './groups';
import { markId } from './markNode';
import type { QueryPick, Slot, TimingEdge } from './timing';

const FIVE: ReadonlySet<string> = new Set(MARKS);

export type Item = Voice | Group;
type Leaf = Exclude<Anchor, { all: unknown } | { any: unknown }>;
const isVoice = (x: Item): x is Voice => 'patch' in x;
export const nodeOf = (x: Item) => `${isVoice(x) ? 'voice' : 'group'}:${x.id}`;
/** The id of the voice or group a node stands for; undefined for a mark, a query or a join. */
export const itemOf = (node: string) =>
  node.startsWith('voice:') || node.startsWith('group:')
    ? node.slice(node.indexOf(':') + 1)
    : undefined;
export const ms = (n: number) => `${n} ms`;

/** `at` to a tenth: read back through the transport's clock, a time comes a rounding error off. */
export const announcementDetail = (a: Announced, at = a.at) =>
  `announced at ${ms(Math.round(at * 10) / 10)}${a.score === undefined ? '' : ` on ${a.score}`}`;

const moved = (by: number | undefined) => (by ? ` ${by > 0 ? '+' : '−'}${ms(Math.abs(by))}` : '');

/** Whom a one-voice anchor asks, the mark it waits on, and how an edge says so. */
function leafOf(a: Leaf): { q: string | Query; mark: MarkName; text: string } {
  if (a.after !== undefined) return { q: a.after, mark: 'end', text: `after${moved(a.by)}` };
  if (a.with !== undefined) return { q: a.with, mark: 'start', text: `with${moved(a.by)}` };
  if (a.before !== undefined)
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

/** The nodes and edges of a timing graph, drawn anchor by anchor. */
export class Builder {
  readonly nodes = new Map<string, FlowNode>();
  readonly edges = new Map<string, TimingEdge>();
  readonly picks: Record<string, QueryPick> = {};
  readonly announced = new Map<string, Announced>();
  /** What blits can find: every voice and group but those that failed to compile. */
  private readonly items: readonly Item[];
  constructor(
    private readonly c: Composition,
    faulted: ReadonlySet<string>,
  ) {
    this.items = orderedItems(c).filter((x) => !faulted.has(x.id));
  }

  node(n: FlowNode): string {
    if (!this.nodes.has(n.id)) this.nodes.set(n.id, n);
    return n.id;
  }

  edge(e: Omit<TimingEdge, 'id'>) {
    const id = JSON.stringify([e.from, e.to, e.mark, e.sets, e.label ?? '', e.wait]);
    if (!this.edges.has(id)) this.edges.set(id, { id, ...e });
  }

  /** Every announcement of `name` on `score`, in the composition's order, which is blits'. */
  said(score: string | undefined, name: string) {
    return (this.c.announced ?? []).filter((a) => a.score === score && a.name === name);
  }

  /** The node of the `k`th announcement of `name` on `score`, or of one the host makes as it plays. */
  mark(score: string | undefined, name: string, k = 0): string {
    const said = this.said(score, name)[k];
    const on = score === undefined ? '' : ` on ${score}`;
    const id = markId(score, name, k);
    if (said !== undefined) this.announced.set(id, said);
    return this.node({
      id,
      kind: 'mark',
      label: name,
      detail: said ? announcementDetail(said) : `when the host announces it${on}`,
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
      const x = this.items.filter((x) => x.name === name && answers(asker, x, score)).at(-1);
      if (x) return nodeOf(x);
      // A name alone asks for the last announcement of it, as blits' default resolver picks.
      const on = score ?? asker.score;
      if (hears) return this.mark(on, name, Math.max(0, this.said(on, name).length - 1));
    }
    const found = this.items.filter((x) => matches(asker, x, query));
    const on = score ?? asker.score;
    const heard = announcementsFor(this.c.announced ?? [], asker, query);
    if (name !== undefined && soleFirst(query, found.length + heard.length))
      return found[0] ? nodeOf(found[0]) : this.mark(on, name);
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
    const resolver = query.resolver ?? 'last';
    const lacking = new Set(
      found.filter((x) => !FIVE.has(mark) && !Object.hasOwn(x.marks ?? {}, mark)).map(nodeOf),
    );
    const candidates =
      resolver === 'first'
        ? from.slice(0, 1)
        : resolver === 'last'
          ? from.slice(-1)
          : from.filter((f) => !lacking.has(f));
    for (const f of candidates) this.edge({ from: f, to: id, mark, dashed: true });
    this.picks[id] = { from: candidates };
    return id;
  }

  /**
   * Draws the anchor on `slot` of `asker`, or the member of its joins at `members`, into `to`. An
   * anchor of its own places that mark of `to`; a member only answers its join.
   */
  anchor(a: Anchor, asker: Item, to: string, slot: Slot, members: readonly number[] = []) {
    const path = [`${asker.id}:${slot}`, ...members].join('.');
    const sets = members.length === 0 ? slot : undefined;
    const wait = { id: asker.id, slot, members };
    const said = (text: string) => (sets ? `${sets} ${text}` : text);
    const join = a.all !== undefined ? 'all' : a.any !== undefined ? 'any' : null;
    if (join) {
      const id = this.node({ id: `join:${path}`, kind: 'join', label: join });
      for (const [i, x] of (a[join] ?? []).entries())
        this.anchor(x, asker, id, slot, [...members, i]);
      this.edge({ from: id, to, mark: 'start', wait, ...(sets ? { sets, label: sets } : {}) });
      return;
    }
    const one = a as Leaf;
    const leaf = leafOf(one);
    this.edge({
      from: this.source(leaf.q, asker, leaf.mark, path),
      to,
      mark: leaf.mark,
      wait,
      label: said(leaf.text),
      ...(sets ? { sets } : {}),
    });
  }
}
