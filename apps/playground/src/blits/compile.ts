import {
  type Handle,
  type Mix,
  type MixOptions,
  mix,
  type Patch,
  type Transport,
  transport,
} from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import type { Composition, MixSettings } from './composition';
import { cueAll, type Voices } from './cueGroups';
import { AHEAD } from './events';
import { type Faults, scopeOf } from './expr';
import { FRAME } from './frame';
import { colorAxesOf, kitOf, type Mixed } from './kit';
import { Pointer, usesAround, xyOf } from './pointer';
import { soloScored } from './soloScore';
import type { FieldError } from './spec';
import type { Subject } from './stage';

export interface Built {
  /** The one clock the full mix and every solo play on. */
  transport: Transport;
  mix: Mix<Subject, Mixed>;
  solos: Map<string, Mix<Subject, Mixed>>;
  /** Every voice and group cued in each solo mix, by solo then id, so a live change can reach them. */
  soloVoices: Map<string, Voices>;
  handles: Map<string, Handle<Subject>>;
  patches: Map<string, Patch<Subject, Mixed, unknown>>;
  /** Each group's handle in the full mix; a span's is a `SpanHandle`. */
  groupHandles: Map<string, Handle<Subject>>;
  levels: Map<string, { set(v: number): void }>;
  /** By voice or group id. */
  faults: Map<string, Faults>;
  errors: FieldError[];
  /** How far ahead the player's booker reads, ms: the composition's `book.ahead`, or `AHEAD`. */
  ahead: number;
  /** Numbers per subject in a `pull` color column: five for an averaging `ink`, else four. */
  colorAxes: number;
  /** The stage's pointer, which every `around` circle in every mix follows. */
  pointer: Pointer;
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
   * `name` names the full mix and, after it, each solo, so the debug panel lists them. `listed:
   * false` keeps them off the panel, for a compile that is only read, never played.
   */
  opts: { solos?: boolean; name?: string; listed?: boolean } = {},
): Built {
  const scope = scopeOf(c.levels);
  const kit = kitOf(c.rules);
  const errors: FieldError[] = [];
  const faults = new Map<string, Faults>();

  const pointer = Pointer.centerOf(c.stage);
  const bounded = usesAround(c);
  const xy = bounded ? xyOf(subjects) : null;

  // History lets the player seek back with blits' own `seek` rather than replaying from 0.
  const clock = transport({ history: { ms: c.length + HISTORY_SLACK, inputs: true, tape } });
  // Specs are built afresh per mix: a motion patch keeps its state on itself and plays on one voice.
  const make = (only: string | null, cued?: ReadonlySet<string>) => {
    const voice = only === null ? undefined : c.voices.find((v) => v.id === only);
    const name = opts.name && (voice ? `${opts.name} · solo ${voice.name}` : opts.name);
    const m = mix<Subject, Mixed>(kit, {
      ...mixOptionsOf(c.mix),
      ...(name ? { name } : {}),
      transport: clock,
    });
    if (xy !== null) m.plot(subjects, xy);
    const played = only === null ? c : soloScored(c, only);
    for (const { name, at, ...opts } of played.announced ?? []) m.announce(name, { at, ...opts });
    const mixScope = { ...scope, around: pointer.aroundIn(m) };
    return { m, ...cueAll(played, m, { scope: mixScope, kit, only, errors, faults, cued }) };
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
    handles: full.handles,
    patches: full.patches,
    groupHandles: full.groupHandles,
    levels: scope.levels,
    faults,
    errors,
    ahead: c.book?.ahead ?? AHEAD,
    colorAxes: colorAxesOf(kit.color.rest),
    pointer,
  };
  if (opts.listed === false) close(built);
  return built;
}

/** Takes every mix of `b` off the debug panel's list, for a compile the app is done with. */
export function close(b: Built): void {
  b.mix.close();
  for (const m of b.solos.values()) m.close();
}
