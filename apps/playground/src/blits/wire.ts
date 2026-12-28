import type { Query } from '@msb235/blits';
import type { FlowPortTone } from '@pg/widgets/FlowDiagram/types';
import { type Item, markQueryFor, matches, waitOn } from './anchor';
import { cuedIn } from './anchorFaults';
import { setBlend, withVoice } from './blend';
import { blendOf } from './blendSpec';
import { type Composition, isExpr } from './composition';
import { setGroup } from './groupEdits';
import { underSpan } from './groups';
import { load } from './load';
import { markId, markOf } from './markNode';
import { queryPicking } from './pickQuery';
import { sameJson } from './same';

/**
 * What a port of a diagram node does when dragged in the Both tab. A voice or group takes a weight
 * at its top (`n`) and is placed by its start (`w`) and end (`e`); a level, a signal or a whole
 * `weight` gives a signal from its bottom (`s`), and so does a mark.
 */
export type Job = 'weight' | 'start' | 'end' | 'signal' | 'mark';

/** A port of a node, by the node's id in the flow or timing and the port's compass name. */
export interface End {
  node: string;
  port: string;
}

const isItem = (node: string) => node.startsWith('voice:') || node.startsWith('group:');
const idOf = (node: string) => node.slice(node.indexOf(':') + 1);

/** The job of `port` on `node`, or null for a port that does nothing; `code` is `flowOf`'s. */
export function jobOf(code: ReadonlyMap<string, string>, node: string, port: string): Job | null {
  if (isItem(node))
    return port === 'n' ? 'weight' : port === 'w' ? 'start' : port === 'e' ? 'end' : null;
  if (port !== 's') return null;
  if (/^mark[:@]/.test(node)) return 'mark';
  return code.has(node) ? 'signal' : null;
}

const TONE: Record<Job, FlowPortTone> = {
  weight: 'flow',
  signal: 'flow',
  start: 'timing',
  end: 'timing',
  mark: 'timing',
};

/** The kind of edge `port` on `node` makes, which it is drawn in the color of; null for none. */
export function toneOf(code: ReadonlyMap<string, string>, node: string, port: string) {
  const job = jobOf(code, node, port);
  return job === null ? null : TONE[job];
}

const SOURCES: readonly Job[] = ['signal', 'mark'];

function weighted(c: Composition, node: string, code: string): Composition {
  const id = idOf(node);
  const v = c.voices.find((x) => x.id === id);
  if (v) {
    const blend = blendOf(c, v);
    if (blend) return blend.by.code === code ? c : setBlend(c, blend.role, { code });
    if (isExpr(v.weight) && v.weight.code === code) return c;
    return withVoice(c, { ...v, weight: { code } });
  }
  const g = c.groups?.find((x) => x.id === id);
  if (!g || (isExpr(g.weight) && g.weight.code === code)) return c;
  return setGroup(c, { ...g, weight: { code } });
}

/** How `item` names the announced mark `node` draws; one nobody has announced yet, by name where no voice takes that name. */
function queryForMark(c: Composition, item: Item, node: string): string | Query | undefined {
  const mark = markOf(node);
  if (mark === undefined) return;
  const { name, score } = mark;
  const said = (c.announced ?? []).filter((a) => a.name === name && a.score === score);
  const source = said.find((_, i) => node === markId(score, name, i));
  if (source !== undefined) return queryPicking(c, item, source);
  const q = markQueryFor(item, name, score);
  if (q === undefined || said.length > 0) return;
  const query = typeof q === 'string' ? { name: q } : q;
  const members = 'patch' in item ? (blendOf(c, item)?.members ?? [item]) : [item];
  const taken = members.some((x) => cuedIn(c).some((y) => y.id !== x.id && matches(x, y, query)));
  return taken ? undefined : q;
}

function placed(
  c: Composition,
  node: string,
  slot: 'start' | 'end',
  from: Item | string,
  edge: 'start' | 'end',
): Composition {
  const id = idOf(node);
  const item = itemOf(c, node);
  if (!item || !cuedIn(c).some((x) => x.id === id) || (slot === 'start' && underSpan(c, id)))
    return c;
  const q = typeof from === 'string' ? queryForMark(c, item, from) : queryPicking(c, item, from);
  if (q === undefined) return c;
  const anchor = waitOn(item.anchor, slot, q, edge);
  if (sameJson(anchor, item.anchor)) return c;
  // Each refuses an anchor that waits on itself, as one a blend passes to its own source does.
  return 'patch' in item ? withVoice(c, { ...item, anchor }) : setGroup(c, { ...item, anchor });
}

/**
 * `c` with the edge a drag from port `a` to port `b` describes, or null when it describes none,
 * changes nothing, leaves something `load` refuses, or leaves a voice or group waiting on itself.
 * A signal dropped on a voice's or group's top becomes its `weight`, or a blend's signal for a
 * voice in one. From a start or end, or a mark, to a start or end anchors the second to the first:
 * `{ with }` its start or a mark, `{ after }` its end. A drag the other way, from a top or a start
 * onto a signal or a mark, is read in reverse.
 * Under a span, a start is the span's to place and is refused.
 */
export function wired(
  c: Composition,
  code: ReadonlyMap<string, string>,
  a: End,
  b: End,
): Composition | null {
  let [from, to] = [a, b];
  let [rf, rt] = [jobOf(code, a.node, a.port), jobOf(code, b.node, b.port)];
  if (rf === null || rt === null || a.node === b.node) return null;
  if (SOURCES.includes(rt) && !SOURCES.includes(rf)) [from, to, rf, rt] = [to, from, rt, rf];
  let next = c;
  if (rf === 'signal') {
    if (rt === 'weight') next = weighted(c, to.node, code.get(from.node) ?? '');
  } else if (rf !== 'weight' && (rt === 'start' || rt === 'end')) {
    const source = rf === 'mark' ? from.node : itemOf(c, from.node);
    if (source !== undefined) next = placed(c, to.node, rt, source, rf === 'end' ? 'end' : 'start');
  }
  return next !== c && load(next) !== null ? next : null;
}

function itemOf(c: Composition, node: string): Item | undefined {
  const id = idOf(node);
  return c.voices.find((x) => x.id === id) ?? c.groups?.find((x) => x.id === id);
}
