import type { FlowPortTone } from '@pg/widgets/FlowDiagram/types';
import { findsOnly, markQueryFor, waitOn, waitsOnSelfIn } from './anchor';
import { blendOf, setBlend, withVoice } from './blend';
import { type Composition, type Group, isExpr, type Voice } from './composition';
import { setGroup } from './groupEdits';
import { underSpan } from './groups';
import { load } from './load';
import { markOf } from './markNode';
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

function placed(
  c: Composition,
  node: string,
  slot: 'start' | 'end',
  from: Voice | Group | { mark: string; score?: string },
  edge: 'start' | 'end',
): Composition {
  const id = idOf(node);
  const item = itemOf(c, node);
  const name = 'mark' in from ? from.mark : from.name;
  if (!item || (!('mark' in from) && item.id === from.id) || (slot === 'start' && underSpan(c, id)))
    return c;
  // blits looks for a name only among the asker's siblings on its score, where another sharing it
  // may answer instead, and for the host's mark only there or under a query naming its score.
  const q =
    'mark' in from ? markQueryFor(item, name, from.score) : findsOnly(c, item, from) && name;
  if (!q) return c;
  const anchor = waitOn(item.anchor, slot, q, edge);
  if (sameJson(anchor, item.anchor)) return c;
  const next =
    'patch' in item ? withVoice(c, { ...item, anchor }) : setGroup(c, { ...item, anchor });
  // A blend passes the anchor to every member, the source among them; a loop closes on itself.
  return waitsOnSelfIn(c, next) ? c : next;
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
    const mark = markOf(from.node);
    const source =
      rf === 'mark' ? mark && { mark: mark.name, score: mark.score } : itemOf(c, from.node);
    if (source !== undefined) next = placed(c, to.node, rt, source, rf === 'end' ? 'end' : 'start');
  }
  return next !== c && load(next) !== null ? next : null;
}

function itemOf(c: Composition, node: string): Voice | Group | undefined {
  const id = idOf(node);
  return c.voices.find((x) => x.id === id) ?? c.groups?.find((x) => x.id === id);
}
