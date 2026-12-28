import type { Handle, Kit, Mix, OwnerHandle, Patch, SpanSpec } from '@msb235/blits';
import { MARKS, placesStart, SPAN_PLACES_START } from './anchor';
import { type Blend, blendOf, strayOf } from './blend';
import {
  type Composition,
  type Group,
  inPass,
  isExpr,
  spanPatchFault,
  type Voice,
} from './composition';
import { cueBlend } from './cueBlend';
import { compileFit, compileNumberSignal, type Faults, type Scope } from './expr';
import { fitOf } from './fit';
import { rowsOf } from './groups';
import type { Mixed } from './kit';
import { type FieldError, markInto, messageOf, type Spec, specOf } from './spec';
import type { Subject } from './stage';

/** What one mix cued: each voice's handle and patch, and each group's handle, by id. */
export interface Voices {
  handles: Map<string, Handle<Subject>>;
  patches: Map<string, Patch<Subject, Mixed, unknown>>;
  /** A span's is a `SpanHandle`. */
  groupHandles: Map<string, OwnerHandle<Subject>>;
  /** The members actually cued, in blend stop order, and the faults of their shared signal. */
  blendMembers: Map<string, readonly string[]>;
  blendFaults: Map<string, Faults>;
  fitFaults: Map<string, ReadonlyMap<number, Faults>>;
}

export interface CueContext {
  scope: Scope;
  kit: Kit<Mixed>;
  /** The soloed voice, or null for the full mix: only the full mix reports errors and faults. */
  only: string | null;
  /** In a solo, the ids of every voice and group the full mix cued: nothing else is cued. */
  cued?: ReadonlySet<string>;
  errors: FieldError[];
  faults: Map<string, Faults>;
  /** Takes the fields of each voice and group whose expressions compiled, by id; a blend's selector
   *  is its members' `blend`. An item left out before its fields were compiled has none here. */
  compiled?: Map<string, Set<string>>;
}

type GroupSpec = SpanSpec<Subject>;
type Made<S> = { spec: S } | { errors: FieldError[] };

/** One group's spec, or the errors that kept it from being built; each code fit step's faults by step. */
function groupSpecOf(
  g: Group,
  scope: Scope,
  faults: Faults[],
  steps: Map<number, Faults>,
  compiled?: Set<string>,
): Made<GroupSpec> {
  const errors: FieldError[] = [];
  const fail = (field: string, error: string, line: number | null) =>
    errors.push({ voice: g.id, field, error, line });
  let weight: GroupSpec['weight'] = isExpr(g.weight) ? undefined : g.weight;
  if (isExpr(g.weight)) {
    const r = compileNumberSignal(g.weight, scope, 'weight');
    if ('error' in r) fail('weight', r.error, r.line);
    else {
      faults.push(r.faults);
      compiled?.add('weight');
      weight = r.fn;
    }
  }
  const s = g.kind === 'span' ? (g.span ?? {}) : undefined;
  const made = fitOf(s?.fit, (code, step) => {
    const r = compileFit(code);
    if (!('error' in r)) {
      faults.push(r.faults);
      steps.set(step, r.faults);
    }
    return r;
  });
  const fit = made !== undefined && 'error' in made ? undefined : made;
  if (made !== undefined && 'error' in made) fail(`span.fit.${made.step}`, made.error, made.line);
  if (s && g.rate < 0)
    fail('rate', 'a span lays out its members forward, so it takes none below 0', null);
  if (errors.length > 0) return { errors };
  const spec: GroupSpec = { start: g.start, rate: g.rate, weight, fade: g.fade, name: g.name };
  if (g.seek !== undefined) spec.seek = g.seek;
  if (g.freeze) spec.freeze = g.freeze;
  markInto(spec, g);
  if (g.anchor) {
    spec.anchor = g.anchor;
    if (placesStart(g.anchor)) delete spec.start;
  }
  if (s) {
    for (const k of ['duration', 'priority', 'order', 'share', 'spill'] as const)
      if (s[k] !== undefined) Object.assign(spec, { [k]: s[k] });
    if (fit) spec.fit = fit;
  }
  return { spec };
}

/** Why blits would refuse `x` as a span's child, as field errors; a span places what it holds. */
function spanRefusals(x: Voice | Group): FieldError[] {
  const out: FieldError[] = [];
  const no = (field: string, error: string) => out.push({ voice: x.id, field, error, line: null });
  if (placesStart(x.anchor)) no('anchor', SPAN_PLACES_START);
  if (x.start !== 0) no('start', 'a span places it, so it takes no start');
  if ('patch' in x) {
    const fault = spanPatchFault(x.patch);
    if (fault !== null) no('patch', fault);
    else if (x.loop === true) no('loop', 'a span cannot fit a voice that loops for good');
  }
  return out;
}

function blendPatchFault(v: Voice, spec: Spec): { field: string; error: string } | undefined {
  const pass = spec.patch.duration > 0 ? spec.patch.duration : undefined;
  if (spec.from === 'current' && v.patch.kind !== 'keys')
    return { field: 'from', error: "from: 'current' needs a keys patch" };
  const hit = spec.hits?.find((hit) => !inPass(hit.at, pass));
  if (hit !== undefined)
    return { field: 'hits', error: `hit at ${hit.at} ms falls outside its pass` };
  const mark = Object.entries(spec.marks ?? {}).find(
    ([name, at]) => MARKS.includes(name) || !inPass(at, pass),
  );
  if (mark !== undefined)
    return { field: 'marks', error: `mark "${mark[0]}" is reserved or outside its pass` };
  return undefined;
}

/** Sums every fault list `id`'s expressions keep into one. */
const faultsOf = (list: Faults[]): Faults => ({
  get count() {
    return list.reduce((n, f) => n + f.count, 0);
  },
  get first() {
    return list.find((f) => f.first)?.first ?? null;
  },
});

/** A voice or group ready to cue: its spec, and the faults its expressions keep. */
interface Ready<S = Spec | GroupSpec> {
  x: Voice | Group;
  spec: S;
  list: Faults[];
  steps: Map<number, Faults>;
}

/**
 * Cues every group and voice of `c` on `m` in `rowsOf` order, each group before what it holds, and
 * a blend's voices together where its first one sits. A voice or group with errors is left out,
 * and so is everything under a group left out.
 */
export function cueAll(c: Composition, m: Mix<Subject, Mixed>, cx: CueContext): Voices {
  const voices = new Map(c.voices.map((v) => [v.id, v]));
  const groups = new Map((c.groups ?? []).map((g) => [g.id, g]));
  const out: Voices = {
    handles: new Map(),
    patches: new Map(),
    groupHandles: new Map(),
    blendMembers: new Map(),
    blendFaults: new Map(),
    fitFaults: new Map(),
  };
  const named = new Map<string, 'voice' | 'group'>();
  const blended = new Set<string>();
  const report = (...e: FieldError[]) => {
    if (cx.only === null) cx.errors.push(...e);
  };
  const fail = (x: Voice | Group, field: string, error: string) =>
    report({ voice: x.id, field, error, line: null });

  const compiledOf = (id: string): Set<string> | undefined => {
    const known = cx.compiled?.get(id);
    if (known !== undefined || cx.compiled === undefined) return known;
    const fields = new Set<string>();
    cx.compiled.set(id, fields);
    return fields;
  };

  const ready = (x: Voice | Group): Ready | undefined => {
    if (cx.cued !== undefined && !cx.cued.has(x.id)) return undefined;
    const earlier = named.get(x.name);
    if (earlier) {
      const what = earlier === 'voice' ? 'another voice' : 'a group';
      fail(x, 'name', `${what} is named "${x.name}"`);
      return undefined;
    }
    const parent = x.owner === undefined ? undefined : groups.get(x.owner);
    const owner = x.owner === undefined ? undefined : out.groupHandles.get(x.owner);
    if (x.owner !== undefined && !owner) {
      fail(x, 'owner', `its group "${parent?.name ?? x.owner}" has errors`);
      return undefined;
    }
    const under = parent?.kind === 'span';
    const refused = under ? spanRefusals(x) : [];
    const list: Faults[] = [];
    const steps = new Map<number, Faults>();
    const r: Made<Spec | GroupSpec> =
      'patch' in x
        ? specOf(x, cx.scope, list, cx.kit, compiledOf(x.id))
        : groupSpecOf(x, cx.scope, list, steps, compiledOf(x.id));
    if (refused.length > 0 || 'errors' in r) {
      report(...refused, ...('errors' in r ? r.errors : []));
      return undefined;
    }
    const spec = { ...r.spec, ...(owner ? { owner } : {}) };
    if (under) {
      delete spec.start;
      const { faster, slower, overlap, ballast, priority } = x.hints ?? {};
      Object.assign(spec, {
        ...(faster === undefined ? {} : { faster }),
        ...(slower === undefined ? {} : { slower }),
        ...(overlap === undefined ? {} : { overlap }),
        ...(ballast === undefined ? {} : { ballast }),
        ...('patch' in x || x.kind !== 'span'
          ? priority === undefined
            ? {}
            : { priority }
          : { parentPriority: priority ?? 'weak' }),
      });
    }
    return { x, spec, list, steps };
  };

  // A name is taken once its voice or group cues, so one left out holds no name from a later one.
  const keep = ({ x, list, steps }: Ready) => {
    named.set(x.name, 'patch' in x ? 'voice' : 'group');
    if (cx.only !== null) return;
    cx.faults.set(x.id, faultsOf(list));
    if (steps.size > 0) out.fitFaults.set(x.id, steps);
  };

  const cueMembers = (blend: Blend) => {
    const lead = blend.members[0] as Voice;
    const names = new Set<string>();
    const made = blend.members.map((v) => {
      const stray = strayOf(lead, v);
      if (stray !== null) {
        fail(v, 'role', `a blend plays its voices by one spec: its ${stray} is not ${lead.name}'s`);
        return undefined;
      }
      if (names.has(v.name)) {
        fail(v, 'name', `another voice is named "${v.name}"`);
        return undefined;
      }
      // The blend's signal stands in for a member's weight, so a weight it throws away is not compiled.
      const r = ready({ ...v, weight: 1 });
      if (!r || !('patch' in r.spec)) return undefined;
      const fault = blendPatchFault(v, r.spec);
      if (fault !== undefined) {
        fail(v, fault.field, fault.error);
        return undefined;
      }
      names.add(v.name);
      return { ...r, id: v.id, spec: r.spec };
    });
    const members = made.filter((r) => r !== undefined);
    // Members sit at stops spread over them all, so the rest are never re-spaced without one.
    if (members.length < made.length) {
      for (const r of members) fail(r.x, 'role', 'its blend has errors');
      return;
    }
    if (members.length === 0) return;
    const by = compileNumberSignal(blend.by, cx.scope, 'blend');
    if ('error' in by) {
      for (const { id } of members)
        report({ voice: id, field: 'blend', error: by.error, line: by.line });
      return;
    }
    for (const { id } of members) compiledOf(id)?.add('blend');
    try {
      const handles = cueBlend(m, members, by.fn, cx.only);
      out.blendMembers.set(
        blend.role,
        members.map((member) => member.id),
      );
      out.blendFaults.set(blend.role, by.faults);
      members.forEach((r, i) => {
        out.handles.set(r.id, handles[i] as Handle<Subject>);
        out.patches.set(r.id, r.spec.patch);
        keep(r);
      });
    } catch (err) {
      const index = err instanceof Error && 'member' in err ? err.member : undefined;
      const member = typeof index === 'number' ? members[index] : undefined;
      for (const r of members) {
        if (member === undefined || r === member) fail(r.x, 'cue', messageOf(err));
        else fail(r.x, 'role', 'its blend has errors');
      }
    }
  };

  for (const row of rowsOf(c)) {
    const x = row.kind === 'voice' ? voices.get(row.id) : groups.get(row.id);
    if (!x) continue;
    if (row.cycle) {
      fail(x, 'owner', 'its group ownership forms a cycle');
      continue;
    }
    const blend = 'patch' in x ? blendOf(c, x) : undefined;
    if (blend) {
      if (!blended.has(blend.role)) cueMembers(blend);
      blended.add(blend.role);
      continue;
    }
    const r = ready(x);
    if (!r) continue;
    try {
      if ('patch' in r.spec) {
        const solo = cx.only === null || cx.only === x.id;
        out.handles.set(x.id, m.cue(solo ? r.spec : { ...r.spec, weight: 0 }));
        out.patches.set(x.id, r.spec.patch);
      } else {
        const span = 'kind' in x && x.kind === 'span';
        out.groupHandles.set(x.id, span ? m.span(r.spec) : m.owns(r.spec));
      }
    } catch (err) {
      fail(x, 'cue', messageOf(err));
      continue;
    }
    keep(r);
  }
  return out;
}
