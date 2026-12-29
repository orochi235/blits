import {
  type Handle,
  type Mix,
  type MixOptions,
  mix,
  type OwnerHandle,
  type Patch,
  type Placement,
  type Transport,
  transport,
} from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import type { Announced, Composition, MixSettings } from './composition';
import { cueAll, type Voices } from './cueGroups';
import { AHEAD } from './events';
import { type Faults, type Scope, scopeOf } from './expr';
import { FRAME } from './frame';
import { colorAxesOf, kitFor, type Mixed } from './kit';
import { compilePlace, type Placing } from './place';
import { Pointer, usesAround, xyOf } from './pointer';
import type { FieldError } from './spec';
import type { Subject } from './stage';

export interface Built {
  /** The one clock the full mix and every solo play on. */
  transport: Transport;
  mix: Mix<Subject, Mixed>;
  solos: Map<string, Mix<Subject, Mixed>>;
  /** Every voice and group cued in each solo mix, by solo then id, so a live change can reach them. */
  soloVoices: Map<string, Voices>;
  /** Score names allocated only to solos in this build. */
  soloScores: ReadonlySet<string>;
  /** By the tag array supplied to blits, which the mark retains without adding any tags. */
  announcements: ReadonlyMap<readonly string[], Announced>;
  handles: Map<string, Handle<Subject>>;
  patches: Map<string, Patch<Subject, Mixed, unknown>>;
  /** Each group's handle in the full mix; a span's is a `SpanHandle`. */
  groupHandles: Map<string, OwnerHandle<Subject>>;
  blendMembers: Voices['blendMembers'];
  blendFaults: Voices['blendFaults'];
  fitFaults: Voices['fitFaults'];
  levels: Map<string, { set(v: number): void }>;
  levelDefaults: ReadonlyMap<string, number>;
  /** By voice or group id. */
  faults: Map<string, Faults>;
  errors: FieldError[];
  /** The fields of each voice and group whose expressions compiled, by id. */
  compiled: ReadonlyMap<string, ReadonlySet<string>>;
  /** How far ahead the player's booker reads, ms: the composition's `book.ahead`, or `AHEAD`. */
  ahead: number;
  /** How fast the booker's own clock runs against the host's: `book.clock.rate`, or null for the host's. */
  bookRate: number | null;
  /** Numbers per subject in a `pull` color column: five for an averaging `ink`, else four. */
  colorAxes: number;
  /** The stage's pointer, which every `around` circle in every mix follows. */
  pointer: Pointer;
  /** What the full mix's expressions read: the levels, and its `around`. */
  scope: Scope;
  /** The composition's `place`, where it has one that compiles. */
  place: Placing | null;
  /** Each subject's position in dots, shared by all the mixes. */
  xy: Float64Array;
  /** Whether authored expressions need `moved` after each placement update. */
  plotted: boolean;
}

/** History kept past the composition's length, ms, so a seek to its end never falls short. */
const HISTORY_SLACK = 1000;

/** The options every mix of a composition is made with. */
export function mixOptionsOf(s: MixSettings = {}): MixOptions {
  return {
    ...(s.stepMs !== 'off' ? { stepMs: s.stepMs ?? FRAME } : {}),
    ...(s.maxDt !== undefined ? { maxDt: s.maxDt } : {}),
    ...(s.reduce !== undefined ? { reduce: s.reduce } : {}),
    ...(s.lanes !== undefined ? { lanes: s.lanes } : {}),
  };
}

export function compile(
  c: Composition,
  subjects: readonly Subject[],
  /**
   * `name`, default the title, names the full mix and, after it, each solo, so the debug panel lists them. `listed:
   * false` keeps them off the panel, for a compile that is only read, never played.
   */
  opts: { solos?: boolean; name?: string; listed?: boolean } = {},
): Built {
  const scope = scopeOf(c.levels);
  const base = opts.name ?? (c.title || 'composition');
  const kit = kitFor(c);
  const errors: FieldError[] = [];
  const faults = new Map<string, Faults>();
  const compiled = new Map<string, Set<string>>();

  const pointer = Pointer.centerOf(c.stage);
  const bounded = usesAround(c);
  const placed = c.place ? compilePlace(c.place, scope) : null;
  if (placed && 'error' in placed)
    errors.push({ voice: null, field: 'place', error: placed.error, line: placed.line });
  const place = placed && 'fn' in placed ? placed : null;
  const xy = xyOf(subjects);

  // History lets the player seek back with blits' own `seek` rather than replaying from 0.
  const clock = transport({ history: { ms: c.length + HISTORY_SLACK, inputs: true, tape } });
  const used = scoreNamesOf(c);
  const soloScores = new Set<string>();
  const announcements = new Map<readonly string[], Announced>();
  // Specs are built afresh per mix: a motion patch keeps its state on itself and plays on one voice.
  const make = (only: string | null, cued?: ReadonlySet<string>) => {
    const voice = only === null ? undefined : c.voices.find((v) => v.id === only);
    const name = voice ? `${base} · solo ${voice.name}` : base;
    const m = mix<Subject, Mixed>(kit, {
      ...mixOptionsOf(c.mix),
      name,
      transport: clock,
      ...(opts.listed === false ? { listed: false } : {}),
    });
    m.plot(subjects, xy);
    const own = only === null ? c : soloScoresOf(c, only, used, soloScores);
    for (const a of own.announced ?? []) {
      const { name, tags, ...opts } = a;
      const copy = [...(tags ?? [])];
      m.announce(name, { ...opts, tags: copy });
      if (only === null) announcements.set(copy, a);
    }
    const mixScope = { ...scope, around: pointer.aroundIn(m) };
    return {
      m,
      scope: mixScope,
      ...cueAll(own, m, {
        scope: mixScope,
        kit,
        only,
        errors,
        faults,
        cued,
        ...(only === null ? { compiled } : {}),
      }),
    };
  };
  const full = make(null);
  const solos = new Map<string, Mix<Subject, Mixed>>();
  const soloVoices = new Map<string, Voices>();
  const cued = new Set([...full.handles.keys(), ...full.groupHandles.keys()]);
  if (opts.solos)
    for (const id of full.handles.keys()) {
      const made = make(id, cued);
      solos.set(id, made.m);
      soloVoices.set(id, made);
    }
  const built: Built = {
    transport: clock,
    mix: full.m,
    solos,
    soloVoices,
    soloScores,
    announcements,
    handles: full.handles,
    patches: full.patches,
    groupHandles: full.groupHandles,
    blendMembers: full.blendMembers,
    blendFaults: full.blendFaults,
    fitFaults: full.fitFaults,
    levels: scope.levels,
    levelDefaults: new Map(c.levels.map(({ name, value }) => [name, value])),
    faults,
    errors,
    compiled,
    ahead: c.book?.ahead ?? AHEAD,
    bookRate: c.book?.clock?.rate ?? null,
    colorAxes: colorAxesOf(kit.color.rest),
    pointer,
    scope: full.scope,
    place,
    xy,
    plotted: bounded,
  };
  return built;
}

/** The names an authored item or query can use on the shared transport. */
export function scoreNamesOf(c: Composition): Set<string> {
  const names = new Set<string>();
  const collect = (value: unknown): void => {
    if (typeof value !== 'object' || value === null) return;
    for (const [key, v] of Object.entries(value)) {
      if (key === 'score' && typeof v === 'string') names.add(v);
      else collect(v);
    }
  };
  for (const item of [...c.voices, ...(c.groups ?? [])]) {
    if (item.score !== undefined) names.add(item.score);
    collect(item.anchor);
  }
  for (const a of c.announced ?? []) if (a.score !== undefined) names.add(a.score);
  return names;
}

/**
 * `c` with every score it names made the solo `id`'s own. A transport shares a named score across
 * its mixes, so a solo's copies would otherwise answer the full mix's queries, and its announced
 * marks would be heard there too.
 */
export function soloScoresOf(
  c: Composition,
  id: string,
  used = scoreNamesOf(c),
  solos = new Set<string>(),
): Composition {
  const names = new Map<string, string>();
  const own = (score: string) => {
    const existing = names.get(score);
    if (existing !== undefined) return existing;
    const base = `${score} · solo ${id}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base} ${n}`;
    used.add(name);
    solos.add(name);
    names.set(score, name);
    return name;
  };
  const anchored = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(anchored);
    if (typeof x !== 'object' || x === null) return x;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x))
      out[k] = k === 'score' && typeof v === 'string' ? own(v) : anchored(v);
    return out;
  };
  const item = <T extends { score?: string; anchor?: Placement }>(x: T): T => ({
    ...x,
    ...(x.score !== undefined ? { score: own(x.score) } : {}),
    ...(x.anchor !== undefined ? { anchor: anchored(x.anchor) as Placement } : {}),
  });
  return {
    ...c,
    voices: c.voices.map(item),
    ...(c.groups ? { groups: c.groups.map(item) } : {}),
    ...(c.announced
      ? {
          announced: c.announced.map((a) =>
            a.score === undefined ? a : { ...a, score: own(a.score) },
          ),
        }
      : {}),
  };
}

/** Takes every mix of `b` off the debug panel's list, for a compile the app is done with. */
export function close(b: Built): void {
  b.mix.close();
  for (const m of b.solos.values()) m.close();
}
