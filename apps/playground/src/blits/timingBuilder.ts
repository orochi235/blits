import type { Anchor, MarkName, Query } from '@msb235/blits';
import type { FlowNode } from '@pg/widgets/FlowDiagram/types';
import { answers, hears as hearsHost, MARKS } from './anchor';
import type { Announced, Composition, Group, Voice } from './composition';
import { orderedItems } from './groups';
import { markId } from './markNode';
import type { QueryPick, Slot, TimingEdge } from './timing';
import { writesOf } from './writes';

const FIVE: ReadonlySet<string> = new Set(MARKS);

export type Item = Voice | Group;
type Leaf = Exclude<Anchor, { all: unknown } | { any: unknown }>;
const isVoice = (x: Item): x is Voice => 'patch' in x;
export const nodeOf = (x: Item) => `${isVoice(x) ? 'voice' : 'group'}:${x.id}`;
export const ms = (n: number) => `${n} ms`;

export const announcementDetail = (a: Announced, at = a.at) =>
  `announced at ${ms(at)}${a.score === undefined ? '' : ` on ${a.score}`}`;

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
  readonly ranks: Record<string, number> = {};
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
    const id = JSON.stringify([e.from, e.to, e.mark, e.sets, e.by, e.label ?? '']);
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
    if (said !== undefined) this.announced.set(id, said);
    this.ranks[id] = said
      ? all.filter((a, i) => a.at < said.at || (a.at === said.at && i < k)).length
      : 0;
    return this.node({
      id,
      kind: 'mark',
      label: name,
      detail: said ? announcementDetail(said) : `when the host announces it${on}`,
    });
  }

  /** The node `asker`'s anchor waits on for `q`: a voice, a group, a mark, or a query over them. */
  source(
    q: string | Query,
    asker: Item,
    mark: MarkName,
    path: string,
    slot: Slot | undefined,
  ): string {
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
    const lacking = found.filter((x) => !FIVE.has(mark) && !Object.hasOwn(x.marks ?? {}, mark));
    this.picks[id] = {
      resolver: query.resolver ?? 'last',
      from,
      lacking: lacking.map(nodeOf),
      asker: nodeOf(asker),
      slot,
    };
    return id;
  }

  /** Draws anchor `a` into `to`; `sets` is the mark of `to` it places, unset into a join. */
  anchor(a: Anchor, asker: Item, to: string, path: string, sets?: Slot, slot = sets) {
    const said = (text: string) => (sets ? `${sets} ${text}` : text);
    const join = a.all !== undefined ? 'all' : a.any !== undefined ? 'any' : null;
    if (join) {
      const id = this.node({ id: `join:${path}`, kind: 'join', label: join });
      const list = a[join] ?? [];
      for (const [i, x] of list.entries())
        this.anchor(x, asker, id, `${path}.${i}`, undefined, slot);
      this.edge({
        from: id,
        to,
        mark: 'start',
        asker: nodeOf(asker),
        ...(sets ? { sets, label: sets } : {}),
      });
      return;
    }
    const one = a as Leaf;
    const leaf = leafOf(one);
    const from = this.source(leaf.q, asker, leaf.mark, path, slot);
    const by = one.before !== undefined ? -(one.by ?? 0) : (one.by ?? 0);
    // Only an implicit-score start can be read on an owner's clock before it opens.
    const scored = typeof leaf.q !== 'string' && leaf.q.score !== undefined;
    const opening = leaf.mark === 'start' && !scored ? undefined : asker.owner;
    this.edge({
      from,
      to,
      mark: leaf.mark,
      asker: nodeOf(asker),
      label: said(leaf.text),
      ...(opening === undefined ? {} : { opening }),
      ...(sets ? { sets } : {}),
      ...(by ? { by } : {}),
    });
  }
}
