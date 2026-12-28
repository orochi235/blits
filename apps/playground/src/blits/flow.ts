import type { Flow } from '@pg/widgets/FlowDiagram/types';
import { blendOf, stopOf } from './blend';
import { type Composition, isExpr, patchExprs } from './composition';
import { Builder, type Check, type SignalFlow, STEPS } from './flowSignals';
import { CHANNELS, type ChannelName, DEFAULT_RULES, kitFor } from './kit';
import { outlineOf } from './outline';
import { groupParams, voiceParams } from './params';
import { subjectsOf } from './stage';
import { writesOf } from './writes';

export type { SignalFlow };

/** The input a step's parameter plugs into, by the step it sets. */
const INPUT = { stagger: 'delay', target: 'match', weight: 'amount', blend: 'selector' } as const;
type Step = [kind: keyof typeof INPUT, input: string, stop?: number];

/** The signal flow of a composition: what feeds each group and voice, what each voice
 *  writes, and how each channel folds into the pose. Who holds what, what is written and how a
 *  channel folds come from `describe()` of its mix; the signals, labels and parameters from the
 *  composition, as do the holder and writes of a voice or group the mix left out. `faulted` holds
 *  the ids of voices and groups that failed to compile; they are drawn, marked. */
export function flowOf(comp: Composition, faulted: ReadonlySet<string> = new Set()): SignalFlow {
  const outline = outlineOf(comp);
  const errors = new Map<string, Set<string>>();
  for (const { voice, field } of outline.errors) {
    if (voice === null) continue;
    const fields = errors.get(voice) ?? new Set<string>();
    fields.add(field);
    errors.set(voice, fields);
  }
  /** What the compile found of a field: one of an item left out before it got there is unchecked. */
  const checkOf = (id: string, field: string): Check =>
    errors.get(id)?.has(field)
      ? 'failed'
      : outline.compiled.get(id)?.has(field)
        ? 'compiled'
        : 'unchecked';
  const ownerOf = (x: { id: string; owner?: string }): string | undefined => {
    const d = outline.voices.get(x.id);
    return d === undefined ? x.owner : d.owner === undefined ? undefined : outline.ids.get(d.owner);
  };
  const groupKinds = new Map((comp.groups ?? []).map((g) => [g.id, g.kind] as const));
  const underSpan = (x: { id: string; owner?: string }) =>
    groupKinds.get(ownerOf(x) ?? '') === 'span';
  const b = new Builder(new Map(comp.levels.map((l) => [l.name, l])));
  for (const l of comp.levels) b.level(l.name);
  // A field a voice or group sets as an expression acts on what it plays on the way out: a step
  // in its chain, with the expression feeding in. Returns the end of the chain.
  const chain = (from: string, hue: number | undefined, steps: Step[]) => {
    let at = from;
    for (const [label, input, stop] of steps) {
      const port = INPUT[label];
      const id = b.node({
        id: `step:${from}:${label}`,
        kind: 'step',
        label,
        inputs: [port],
        ...(stop === undefined ? {} : { params: [['stop', String(stop)]] }),
        ...(hue !== undefined ? { hue } : {}),
      });
      b.edge(at, id);
      b.edge(input, id, undefined, port);
      at = id;
    }
    return at;
  };
  const out = new Map<string, string>();
  const ownerOut = (owner: string) => out.get(owner) ?? `group:${owner}`;
  for (const g of comp.groups ?? []) {
    const id = b.node({
      id: `group:${g.id}`,
      kind: 'group',
      label: g.name,
      aside: outline.voices.get(g.id)?.kind ?? g.kind,
      params: groupParams(g, underSpan(g)),
      hue: g.hue,
      ...(faulted.has(g.id) ? { faulted: true } : {}),
    });
    const steps: Step[] = isExpr(g.weight)
      ? [['weight', b.field(id, 'weight', g.weight, checkOf(g.id, 'weight'))]]
      : [];
    out.set(g.id, chain(id, g.hue, steps));
  }
  // After every chain, since a group can be listed before the group that owns it.
  for (const g of comp.groups ?? []) {
    const owner = ownerOf(g);
    if (owner !== undefined) b.edge(ownerOut(owner), `group:${g.id}`);
  }
  const written = new Set<ChannelName>();
  const writes: [string, ChannelName][] = [];
  for (const v of comp.voices) {
    const blend = blendOf(comp, v);
    const id = b.node({
      id: `voice:${v.id}`,
      kind: 'voice',
      label: v.name,
      aside: v.patch.kind,
      params: voiceParams(v, blend !== undefined, underSpan(v)),
      hue: v.hue,
      ...(faulted.has(v.id) ? { faulted: true } : {}),
    });
    for (const [field, code] of patchExprs(v.patch))
      b.feed(id, field, code, checkOf(v.id, field));
    const steps: Step[] = [];
    for (const field of STEPS) {
      const e = v[field];
      if (field === 'weight' && blend) {
        const { role, by, members } = blend;
        steps.push([
          'blend',
          b.field(
            `blend:${role}`,
            'weight',
            by,
            checkOf(v.id, 'blend'),
          ),
          stopOf(members.indexOf(v), members.length),
        ]);
      } else if (isExpr(e))
        steps.push([field, b.field(id, field, e, checkOf(v.id, field))]);
    }
    const end = chain(id, v.hue, steps);
    const owner = ownerOf(v);
    if (owner !== undefined) b.edge(ownerOut(owner), id);
    const chs = (outline.voices.get(v.id)?.writes as ChannelName[]) ?? writesOf(v.patch);
    for (const ch of chs) {
      written.add(ch);
      writes.push([end, ch]);
    }
  }
  const rules = { ...DEFAULT_RULES, ...comp.rules };
  const kit = kitFor(comp);
  const rests = new Map<ChannelName, string>();
  for (const ch of CHANNELS) {
    if (!written.has(ch)) continue;
    const { rest } = kit[ch];
    if (rest !== undefined) rests.set(ch, restText(rest));
    const rule = ch === 'color' ? undefined : rules[ch];
    b.node({
      id: `ch:${ch}`,
      kind: 'channel',
      label: ch,
      detail: outline.channels.find((c) => c.name === ch)?.kind ?? 'custom',
      ...(rule ? { stamp: rule } : {}),
    });
  }
  for (const [id, ch] of writes) b.edge(id, `ch:${ch}`);
  const subjects = subjectsOf(comp.stage).length;
  b.node({
    id: 'pose',
    kind: 'pose',
    label: 'pose',
    detail: `× ${subjects} ${comp.stage.kind === 'dots' ? 'dots' : 'letters'}`,
  });
  for (const ch of CHANNELS) if (written.has(ch)) b.edge(`ch:${ch}`, 'pose');
  return { nodes: [...b.nodes.values()], edges: [...b.edges.values()], code: b.code, rests };
}

const restText = (rest: unknown) => (Array.isArray(rest) ? `[${rest.join(', ')}]` : String(rest));

/** What reaches one channel: its ancestors in `flow`, plus the rest it folds
 *  from when it has one. Empty when nothing writes the channel. */
export function foldOf(flow: Flow & Pick<SignalFlow, 'rests'>, ch: ChannelName): Flow {
  const root = `ch:${ch}`;
  if (!flow.nodes.some((n) => n.id === root)) return { nodes: [], edges: [] };
  const keep = new Set([root]);
  const queue = [root];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const e of flow.edges) {
      if (e.to === id && !keep.has(e.from)) {
        keep.add(e.from);
        queue.push(e.from);
      }
    }
  }
  const nodes = flow.nodes.filter((n) => keep.has(n.id));
  const edges = flow.edges.filter((e) => keep.has(e.from) && keep.has(e.to));
  const rest = flow.rests.get(ch);
  if (rest !== undefined) {
    const id = `rest:${ch}`;
    nodes.push({ id, kind: 'rest', label: 'rest', detail: rest });
    edges.push({ id: `${id}->${root}`, from: id, to: root });
  }
  return { nodes, edges };
}

/** The voice or group whose chain `id` ends, followed back through its steps; `id` itself for
 *  anything else. */
export function itemOf(flow: Flow, id: string): string {
  const kinds = new Map(flow.nodes.map((n) => [n.id, n.kind]));
  let at = id;
  while (kinds.get(at) === 'step') {
    const here = at;
    const back = flow.edges.find((e) => {
      const k = e.to === here ? kinds.get(e.from) : undefined;
      return k === 'voice' || k === 'group' || k === 'step';
    });
    if (back === undefined) break;
    at = back.from;
  }
  return at;
}
