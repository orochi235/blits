import { mix } from '@msb235/blits';
import type { Flow, FlowNode } from '@pg/widgets/FlowDiagram/types';
import type { Composition, Expr } from './composition';
import { type Scope, scopeOf } from './expr';
import { itemOf } from './flow';
import { kitOf, type Mixed } from './kit';
import { valueAt } from './moves';
import { compilePlace, writePlaces } from './place';
import { Pointer, usesAround, xyOf } from './pointer';
import { type Subject, subjectsOf } from './stage';
import { delaysIn } from './stagger';
import { drawnWeight } from './weight';

/** How many steps a stamp follows its weight in: it is redrawn only when the nearest one changes. */
const STAMP_STEPS = 10;

/** `flow` with each stamped channel drawn at the weight of the strongest voice writing it now, by
 *  `weights` (a voice's `weightOf` by its id), to a tenth; the same flow when nothing moved. */
export function stampWeights(flow: Flow, weights: ReadonlyMap<string, number>): Flow {
  const strongest = new Map<string, number>();
  for (const e of flow.edges) {
    if (!e.to.startsWith('ch:')) continue;
    const item = itemOf(flow, e.from);
    if (!item.startsWith('voice:')) continue;
    const w = drawnWeight(weights.get(item.slice('voice:'.length)) ?? 0);
    strongest.set(e.to, Math.max(strongest.get(e.to) ?? 0, w));
  }
  let moved = false;
  const nodes = flow.nodes.map((n) => {
    if (n.stamp === undefined) return n;
    const w = Math.min(Math.max(strongest.get(n.id) ?? 0, 0), 1);
    const stampWeight = Math.round(w * STAMP_STEPS) / STAMP_STEPS;
    if (n.stampWeight === stampWeight) return n;
    moved = true;
    return { ...n, stampWeight };
  });
  return moved ? { ...flow, nodes } : flow;
}

/** The stage laid out as a grid, and a number for each of its subjects in screen order. */
export interface Grid {
  cols: number;
  rows: number;
  values: readonly number[];
}

type PreviewScope = Scope & { subjects: readonly Subject[] };

/**
 * A scope to read `comp`'s expressions ahead of play: its levels, and an `around` that reads as the
 * player's mix does with the pointer at its center, each as the player stages them at 0 ms: a level
 * where its recorded moves open, but for one in `moved`, and a subject where `place` puts it.
 */
function previewScopeOf(
  comp: Composition,
  moved: ReadonlyMap<string, number> | undefined,
  ...extra: Expr[]
): PreviewScope {
  const subjects = subjectsOf(comp.stage);
  const levels = comp.levels.map((level) => ({
    ...level,
    value: moved?.get(level.name) ?? valueAt(level, 0),
  }));
  const scope = { ...scopeOf(levels), subjects };
  if (!usesAround(comp, ...extra)) return scope;
  const layer = mix<Subject, Mixed>(kitOf(comp.rules), { name: 'flow delays', listed: false });
  layer.close();
  const xy = xyOf(subjects);
  const place = comp.place ? compilePlace(comp.place, scope) : null;
  if (place && 'fn' in place) writePlaces(place, subjects, 0, xy);
  layer.plot(subjects, xy);
  return { ...scope, around: Pointer.centerOf(comp.stage).aroundIn(layer) };
}

/** What `stagger` gives each subject of `comp`'s stage, ms, as `delaysIn` reads it for a voice
 *  with that stagger and `target`. Null when either does not compile. */
export function delaysOf(
  comp: Composition,
  code: string,
  opts: { scope?: PreviewScope; target?: Expr } = {},
): Grid | null {
  const voice = { stagger: { code }, ...(opts.target ? { target: opts.target } : {}) };
  const scope =
    opts.scope ??
    previewScopeOf(comp, undefined, voice.stagger, ...(opts.target ? [opts.target] : []));
  const { subjects } = scope;
  const values = delaysIn(voice, subjects, scope);
  if (values === null) return null;
  const cols = comp.stage.kind === 'dots' ? comp.stage.cols : subjects.length;
  const rows = comp.stage.kind === 'dots' ? comp.stage.rows : 1;
  return { cols, rows, values: comp.stage.kind === 'letters'
    ? subjects.reduce<number[]>((screen, s) => {
        screen[s.col] = values[s.index] as number;
        return screen;
      }, [])
    : values };
}

const ms = (n: number) => `${Math.round(n)} ms`;

/** `flow` with each voice's stagger step drawn as its stage, every subject shaded by its delay,
 *  and the delays' spread as a parameter beside it. */
export function stampDelays(
  flow: Flow,
  comp: Composition,
  overrides?: ReadonlyMap<string, number>,
): Flow {
  const scope = previewScopeOf(comp, overrides);
  const voices = new Map(comp.voices.map((v) => [`step:voice:${v.id}:stagger`, v]));
  let moved = false;
  const nodes = flow.nodes.map((n): FlowNode => {
    const v = voices.get(n.id);
    const code = v?.stagger?.code;
    if (!n.id.startsWith('step:voice:') || !n.id.endsWith(':stagger')) return n;
    const grid =
      code === undefined
        ? null
        : delaysOf(comp, code, { scope, ...(v?.target ? { target: v.target } : {}) });
    const params = (n.params ?? []).filter(([key]) => key !== 'spread');
    if (grid === null) {
      if (n.grid === undefined && params.length === (n.params?.length ?? 0)) return n;
      const { grid: _grid, params: _params, ...rest } = n;
      moved = true;
      return params.length > 0 ? { ...rest, params } : rest;
    }
    const known = grid.values.filter(Number.isFinite);
    const spread: [string, string][] = known.length
      ? [['spread', `${ms(Math.min(...known))}–${ms(Math.max(...known))}`]]
      : [];
    moved = true;
    return {
      ...n,
      grid,
      params: [...params, ...spread],
    };
  });
  return moved ? { ...flow, nodes } : flow;
}
