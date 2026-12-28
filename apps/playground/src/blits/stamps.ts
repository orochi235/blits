import { mix } from '@msb235/blits';
import type { Flow, FlowNode } from '@pg/widgets/FlowDiagram/types';
import type { Composition, Expr } from './composition';
import { scopeOf } from './expr';
import { itemOf } from './flow';
import { kitFor, type Mixed } from './kit';
import { valueAt } from './moves';
import { compilePlace, writePlaces } from './place';
import { Pointer, usesAround, xyOf } from './pointer';
import { type Subject, subjectsOf } from './stage';
import { compileDelays } from './stagger';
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

/** Compile against authored levels, then stage live inputs before reading the preview. */
function previewOf(comp: Composition, ...extra: Expr[]) {
  const subjects = subjectsOf(comp.stage);
  const scope = scopeOf(comp.levels);
  const place = comp.place ? compilePlace(comp.place, scope) : null;
  const layer = usesAround(comp, ...extra)
    ? mix<Subject, Mixed>(kitFor(comp), { name: 'flow delays', listed: false })
    : null;
  const xy = layer ? xyOf(subjects) : null;
  if (layer && xy) {
    layer.close();
    layer.plot(subjects, xy);
  }
  return {
    scope: layer ? { ...scope, around: Pointer.centerOf(comp.stage).aroundIn(layer) } : scope,
    subjects,
    stage(moved?: ReadonlyMap<string, number>) {
      for (const level of comp.levels)
        scope.levels.get(level.name)?.set(moved?.get(level.name) ?? valueAt(level, 0));
      if (layer && xy && place && 'fn' in place) {
        writePlaces(place, subjects, 0, xy);
        layer.moved();
      }
    },
  };
}

/** What the stagger gives each subject on the stage, in milliseconds. */
export function delaysOf(
  comp: Composition,
  code: string,
  opts: { target?: Expr } = {},
): Grid | null {
  const stagger = { code };
  const preview = previewOf(comp, stagger, ...(opts.target ? [opts.target] : []));
  const delays = compileDelays({ stagger, ...opts }, preview.scope);
  preview.stage();
  return gridOf(comp, preview.subjects, delays(preview.subjects));
}

function gridOf(
  comp: Composition,
  subjects: readonly Subject[],
  values: number[] | null,
): Grid | null {
  if (values === null) return null;
  const cols = comp.stage.kind === 'dots' ? comp.stage.cols : subjects.length;
  const rows = comp.stage.kind === 'dots' ? comp.stage.rows : 1;
  return {
    cols,
    rows,
    values:
      comp.stage.kind === 'letters'
        ? subjects.reduce<number[]>((screen, s) => {
            screen[s.col] = values[s.index] as number;
            return screen;
          }, [])
        : values,
  };
}

const ms = (n: number) => `${Math.round(n)} ms`;

/** `flow` with each voice's stagger step drawn as its stage, every subject shaded by its delay,
 *  and the delays' spread as a parameter beside it. */
export function stampDelays<F extends Flow>(
  flow: F,
  comp: Composition,
  overrides?: ReadonlyMap<string, number>,
): F {
  const preview = previewOf(comp);
  const delays = new Map(
    comp.voices
      .filter((v) => v.stagger !== undefined)
      .map((v) => [`step:voice:${v.id}:stagger`, compileDelays(v, preview.scope)]),
  );
  preview.stage(overrides);
  let moved = false;
  const nodes = flow.nodes.map((n): FlowNode => {
    if (!n.id.startsWith('step:voice:') || !n.id.endsWith(':stagger')) return n;
    const grid = gridOf(comp, preview.subjects, delays.get(n.id)?.(preview.subjects) ?? null);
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
