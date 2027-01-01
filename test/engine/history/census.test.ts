// Holds `Mixer`, `Voice` and `Transport` to the census: every field named, and each doing what it says
// under a seek back and a projection.
import { createHistory as tape } from '@weasel-js/history';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { kit, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import {
  type Fate,
  type Field,
  mixFields,
  transportFields,
  voiceFields,
} from '../../../src/engine/history/census.js';
import { Store } from '../../../src/engine/history/seek/store.js';
import { projectStopped } from '../../../src/engine/history/tape/project.js';
import { Lanes } from '../../../src/engine/lanes/lanes.js';
import { Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { gridRevision, sampleOf } from '../../../src/engine/time/grid.js';
import { Transport, transport } from '../../../src/engine/time/transport/transport.js';
import { Voice } from '../../../src/engine/voice/voice.js';
import type { Mix, MixOptions } from '../../../src/types.js';
import { Motions } from '../../../src/values/motion/motions.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';
import {
  type AnyMixer,
  type AnyVoice,
  type Part,
  type Pose,
  parts,
  type Scene,
  scene,
  type Ways,
} from './census-scene.js';
import { type Small, smalls } from './census-scenes.js';

type Fields = Readonly<Record<string, Field>>;
type State = Record<string, unknown>;

/** The mix time the tests seek back to, before the host's later calls, and the one they play to first. */
const BACK = 200;
const LATER = 300;

const WAYS: Ways[] = [
  { lanes: true },
  { lanes: false },
  { lanes: true, shared: true },
  { lanes: true, store: true },
];
const said = (w: Ways) =>
  `lanes ${w.lanes ? 'on' : 'off'}${w.shared ? ', on a transport' : ''}${w.store ? ', with a store' : ''}`;

const state = (o: object) => o as State;

/** How far a departed index had looked, the last view of places a read back made, a seat's crowd. */
const UNSAID = new Set(['nextFrom', 'viewed', 'crowd']);

/** What a value says, by content, with the engine's own objects and the subjects by name. */
function digest(v: unknown, depth = 0, above: readonly unknown[] = []): string {
  if (typeof v === 'function') return 'fn';
  if (typeof v !== 'object' || v === null) return Object.is(v, -0) ? '-0' : String(v);
  if (v instanceof Voice) return `voice ${v.id}`;
  if (v instanceof Mixer) return 'mix';
  if (v instanceof Transport) return v.heard === null ? 'transport' : 'stopped transport';
  // Its changes are rewound by it, and what it works out from them is written by any read.
  if (v instanceof Motions) return 'motion';
  // So is what lanes have sampled.
  if (v instanceof Lanes) return 'lanes';
  const part = parts.indexOf(v as never);
  if (part >= 0) return `part ${part}`;
  if (above.includes(v)) return 'above';
  if (depth > 5) return '…';
  const inner = [...above, v];
  const at = (e: unknown) => digest(e, depth + 1, inner);
  if (ArrayBuffer.isView(v)) return `[${Array.from(v as Float64Array).join()}]`;
  if (Array.isArray(v)) return `[${v.map(at).join()}]`;
  // Only a plain store: one a seek or a projection made fills itself as it is asked.
  if (v instanceof Store && v.constructor === Store)
    return `Store{${parts.map((p) => at(v.get(p)))}}`;
  if (v instanceof Set) return `{${[...v].map(at).join()}}`;
  if (v instanceof Map) return `{${[...v].map(([k, e]) => `${at(k)}=${at(e)}`).join()}}`;
  const own = Object.entries(v)
    .filter(([k]) => !UNSAID.has(k))
    .map(([k, e]) => `${k}:${at(e)}`);
  return `${v.constructor?.name ?? ''}{${own.join()}}`;
}

/** An object's fields as they stand: each value, and what it says. */
type Taken = Map<string, { value: unknown; says: string }>;
const take = (o: object): Taken =>
  new Map(Object.entries(o).map(([k, value]) => [k, { value, says: digest(value) }]));

interface All {
  mix: Taken;
  transport: Taken;
  /** The transport's second mix, where the scene has one. */
  other: Taken | undefined;
  voices: Map<string, Taken>;
}
const takeAll = (s: Pick<Scene, 'm' | 't' | 'voices' | 'other'>): All => ({
  mix: take(s.m),
  transport: take(s.t),
  other: s.other === undefined ? undefined : take(s.other),
  voices: new Map([...s.voices].map(([name, v]) => [name, take(v)])),
});

const bare = patch<unknown, object>(0, () => ({}), { writes: [] });
/** What a voice, mix and transport hold before anything has happened to them. */
const blankVoice = (m: AnyMixer) =>
  state(
    new Voice<unknown, unknown>(
      0,
      { patch: bare as never },
      bare as never,
      {},
      0,
      0,
      m.slotOf,
      m.channels,
      undefined,
      () => {},
      null,
      null,
    ),
  );
const blankMix = (m: AnyMixer, opts: MixOptions = {}, lanes: AnyMixer['lanesOf'] = null) =>
  state(new Mixer(m.kit, opts, lanes));
const blankTransport = () => state(new Transport(undefined, true));

const holds = (fields: Fields, back: Fate, stale = false): string[] =>
  Object.keys(fields).filter(
    (k) => fields[k]?.back === back && (fields[k]?.stale ?? false) === stale,
  );

const kind = (fields: Fields) =>
  fields === voiceFields ? 'voice' : fields === mixFields ? 'mix' : 'transport';

/**
 * The `logged` and `derived` fields no scene here changes between the frame sought and the seek, so
 * the checks below say nothing of them. One that comes to move, or a new one that never does, fails
 * until this says so.
 */
const UNMOVED: string[] = [
  // Lanes' own, where the suite runs without them.
  ...(process.env.BLITS_LANES === 'off' ? ['mix.pulledSlots', 'voice.laned'] : []),
  // A voice under history shares no record, and has one for each subject it does not reach.
  'mix.sharers',
  'mix.staggerFits',
  'mix.endFits',
  'mix.unshared',
  'voice.deltas',
  'voice.everyone',
  'voice.shared',
  'voice.sharing',
  'voice.sighted',
  'voice.stamps',
  'voice.unreachedBits',
  'voice.weights',
  // These scenes do not place an absolute floor on a stationary span or keep an owner for a quiet return.
  'voice.fitBounds',
  'voice.fitLimit',
  'voice.floorSeenAt',
  'voice.returnFrom',
  'voice.returnsAt',
  // No scene fades a voice while a drive runs its clock.
  'voice.outOnDrive',
  // Moved only once history lets a voice go, or by a second seek.
  'mix.departed',
  'voice.spares',
  // Set only while its mix is off the transport.
  'mix.returnGrids',
  // Held by record or replaced whole, so their contents say nothing here: the checks below and in
  // seek.test.ts read what they give.
  'mix.lanes',
  'mix.lastPoses',
  'mix.owesFit', // Only set when a retiring child’s fit throws.
  'mix.sends',
  'mix.stepBatches',
  // Empty again by the end of every sync.
  'mix.retired',
  'mix.unbooked',
];

const sys = (s: Scene) => (s.t.shared ? s.t : s.m);

/** Plays past `LATER`, then seeks back, with every field as it stood at each. */
async function sought(ways: Ways) {
  const s = scene(ways);
  s.until(BACK);
  const was = takeAll(s);
  const { seq } = s.t;
  s.until(LATER);
  const later = takeAll(s);
  if (ways.store) await sys(s).prepare(BACK);
  sys(s).seek(BACK);
  return { s, seq, was, later, back: takeAll(s) };
}

/** As `sought`, for a small mix, whose frame may hold changes made in the sleep after it. */
async function soughtSmall(small: Small) {
  const s = { ...small, t: small.m.transport };
  s.first();
  const was = takeAll(s);
  const { seq } = s.t;
  s.on();
  const later = takeAll(s);
  if (small.name === 'cued and pulled later') s.reduce();
  s.m.seek({ frame: seq });
  return { s, seq, was, later, back: takeAll(s) };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the census names every field', () => {
  for (const ways of WAYS)
    it(said(ways), async () => {
      const { s } = await sought(ways);
      for (const [fields, instances] of [
        [voiceFields, [...s.voices.values()]],
        [mixFields, [s.m]],
        [transportFields, [s.t]],
      ] as [Fields, object[]][])
        for (const o of instances)
          expect(Object.keys(o).sort()).toEqual(Object.keys(fields).sort());
    });

  it('without history, or anything else', () => {
    const m = blankMix(scene({ lanes: false }).m);
    expect(Object.keys(m).sort()).toEqual(Object.keys(mixFields).sort());
    expect(Object.keys(m.transport as object).sort()).toEqual(Object.keys(transportFields).sort());
  });
});

describe('a seek back does to each field what the census says', () => {
  /** Fields a class's own check below stands in for. */
  const apart = new Set(['subjects', 'staggers', 'frames', 'places', 'grids', 'dueEntries']);
  /** What a seek sets these to, wherever they stood. */
  const outright: State = { looked: false, stirred: true, woken: true };
  /** Those whose contents a digest cannot see, which a seek replaces. */
  const replaced = new Set(['lanes', 'lastPoses']);
  /** Indexes a seek clears where they stand, and how each shows it. */
  const cleared: Record<string, (m: AnyMixer) => boolean> = {
    goneIx: (m) => m.goneIx.count === 0 && m.goneIx.general.length === 0,
    markIx: (m) => state(m.markIx).all === true,
    scored: (m) => m.scored.cued === null || m.scored.cued === m.cued,
    due: (m) => m.cued.every((v) => v.dueEntries <= 1),
    pullTrail: (m) => {
      if (m.pullTrail === null) return true;
      const { now, before } = state(m.pullTrail as object) as Record<string, { at: number }>;
      return Number.isNaN(now?.at) && Number.isNaN(before?.at);
    },
    probes: (m) => m.probes === null || state(m.probes).count === 0,
  };

  /** Fields some run below changes after the frame it seeks back to, in what outlives the seek. */
  const moved = new Set<string>();
  const runs: {
    name: string;
    main: boolean;
    run: ReturnType<typeof soughtSmall | typeof sought>;
  }[] = [
    ...WAYS.filter((w) => !w.store).map((w) => ({ name: said(w), main: true, run: sought(w) })),
    ...smalls.map((make) => {
      const small = make();
      return { name: small.name, main: false, run: soughtSmall(small) };
    }),
  ];

  for (const { name, main, run } of runs)
    describe(name, () => {
      /** Each kept voice, the mix and the transport, as each stood. */
      const each = async () => {
        const { s, was, later, back } = await run;
        const blank = take(blankVoice(s.m));
        const kept = s.m.cued as AnyVoice[];
        const rows = [...s.voices]
          .filter(([name, v]) => kept.includes(v) && was.voices.has(name))
          .map(([name]) => ({
            name,
            fields: voiceFields,
            was: was.voices.get(name) as Taken,
            later: later.voices.get(name) as Taken,
            back: back.voices.get(name) as Taken,
            blank,
          }));
        expect(rows.length).toBeGreaterThan(main ? 20 : 2);
        const all = [
          ...rows,
          {
            name: 'mix',
            fields: mixFields,
            was: was.mix,
            later: later.mix,
            back: back.mix,
            blank: take(blankMix(s.m)),
          },
          {
            name: 'transport',
            fields: transportFields,
            was: was.transport,
            later: later.transport,
            back: back.transport,
            blank: take(blankTransport()),
          },
        ];
        if (was.other !== undefined)
          all.push({
            name: 'other mix',
            fields: mixFields,
            was: was.other,
            later: later.other as Taken,
            back: back.other as Taken,
            blank: take(blankMix(s.m)),
          });
        for (const r of all)
          for (const k of Object.keys(r.fields))
            if (r.was.get(k)?.says !== r.later.get(k)?.says) moved.add(`${kind(r.fields)}.${k}`);
        return all;
      };
      type Row = Awaited<ReturnType<typeof each>>[number];
      /** The fields of `fate` that `ok` finds wrong, named by what holds them. */
      const wrong = async (fate: Fate, ok: (r: Row, k: string) => boolean): Promise<string[]> =>
        (await each()).flatMap((r) =>
          holds(r.fields, fate)
            .filter((k) => !apart.has(k) && !ok(r, k))
            .map(
              (k) =>
                `${r.name}.${k}: ${r.was.get(k)?.says.slice(0, 200)} → ${r.later.get(k)?.says.slice(0, 200)} → ${r.back.get(k)?.says.slice(0, 200)}`,
            ),
        );
      const at = (t: Taken, k: string) => t.get(k) as { value: unknown; says: string };

      it('fixed: the same throughout', async () => {
        expect(
          await wrong(
            'fixed',
            (r, k) =>
              Object.is(at(r.was, k).value, at(r.later, k).value) &&
              Object.is(at(r.later, k).value, at(r.back, k).value),
          ),
        ).toEqual([]);
      });

      it('logged: as it stood at the end of the frame', async () => {
        // A voice sought while it slept at its end says so until it wakes, and a motion change woken
        // since keeps the time the wake gave it.
        const moves = (r: Row, k: string) =>
          name === 'woken' &&
          ((r.name === 'sleeps' && k === 'state') || (r.fields === mixFields && k === 'dozed'));
        expect(
          await wrong('logged', (r, k) => moves(r, k) || at(r.was, k).says === at(r.back, k).says),
        ).toEqual([]);
        if (!main) return;
        const { s, seq, was, later, back } = await run;
        const frames = s.t.frames.all();
        // The seek begins one of its own.
        expect(frames.filter((f) => f.seq > seq)).toHaveLength(1);
        expect(frames.filter((f) => f.seq <= seq)).toHaveLength(BACK / 20 + 1);
        for (const name of was.voices.keys()) {
          const v = s.voices.get(name) as AnyVoice;
          if (!s.m.cued.includes(v)) continue;
          const store = at(later.voices.get(name) as Taken, 'subjects').value;
          expect(at(back.voices.get(name) as Taken, 'subjects').value, name).not.toBe(store);
        }
        expect(s.m.grid).toBe(0);
        // The subject dropped later has its index back.
        expect(parts.map((p) => s.m.places?.at.get(p))).toEqual([0, 1, 2, 3]);
      });

      it('derived: dropped, or worked out again', async () => {
        const { s } = await run;
        expect(
          await wrong('derived', (r, k) => {
            const now = at(r.back, k);
            if (r.fields === mixFields && k in cleared) {
              const of = r.name === 'mix' ? s.m : (s as Scene).other;
              return (cleared[k] as (m: AnyMixer) => boolean)(of as AnyMixer);
            }
            if (replaced.has(k) && now.value !== null) return now.value !== at(r.later, k).value;
            const anew =
              typeof now.value === 'object' &&
              now.value !== null &&
              now.value !== at(r.later, k).value;
            // Linked afresh from what moved: no head is current.
            if (k === 'chains' || k === 'chained' || k === 'steps')
              return anew || s.m.version > (at(r.later, 'version').value as number);
            return anew || now.says === at(r.was, k).says || now.says === at(r.blank, k).says;
          }),
        ).toEqual([]);
      });

      it('host: as it was before the seek', async () => {
        expect(
          await wrong('host', (r, k) => Object.is(at(r.later, k).value, at(r.back, k).value)),
        ).toEqual([]);
      });

      it('count: never back', async () => {
        expect(
          await wrong(
            'count',
            (r, k) => !((at(r.back, k).value as number) < (at(r.later, k).value as number)),
          ),
        ).toEqual([]);
      });

      it('clock: no longer as the later frame had it', async () => {
        const { s, seq } = await run;
        expect(
          await wrong('clock', (r, k) => {
            if (r.fields === mixFields) {
              const m = r.name === 'mix' ? s.m : (s as Scene).other;
              if (k === 'waking')
                return (
                  m === undefined ||
                  (m.dozed === null && !m.cued.some((v) => v.dozed || v.waking)) ||
                  at(r.back, k).value === true
                );
              if (k === 'reducedNow') return at(r.back, k).value === m?.reduced;
            }
            return k in outright
              ? at(r.back, k).value === outright[k]
              : at(r.was, k).says === at(r.later, k).says ||
                  at(r.back, k).says !== at(r.later, k).says;
          }),
        ).toEqual([]);
        const t = s.t.frames.numbered(seq)?.at;
        expect([s.t.now, s.m.sentTo, s.m.heldTo]).toEqual([t, t, t]);
      });

      it.runIf(main)('parks a voice cued later with nothing it worked out', async () => {
        const { s, later, back } = await run;
        const was = later.voices.get('late') as Taken;
        const now = back.voices.get('late') as Taken;
        const blank = take(blankVoice(s.m));
        expect(now.get('parked')?.value).toBe(true);
        for (const k of [...holds(voiceFields, 'fixed'), ...holds(voiceFields, 'host')])
          expect(now.get(k)?.value, k).toBe(
            k === 'laneDecision' ? blank.get(k)?.value : was.get(k)?.value,
          );
        for (const k of [...holds(voiceFields, 'derived'), ...holds(voiceFields, 'scratch')])
          if (!apart.has(k)) expect(now.get(k)?.says, k).toBe(blank.get(k)?.says);
      });
    });

  it('changes every field it can, but those listed', () => {
    const fates: Fate[] = ['logged', 'derived'];
    const still = [voiceFields, mixFields, transportFields].flatMap((fields) =>
      fates
        .flatMap((fate) => holds(fields, fate))
        .map((k) => `${kind(fields)}.${k}`)
        .filter((k) => !moved.has(k) && !apart.has(k.slice(k.indexOf('.') + 1))),
    );
    expect(still.sort()).toEqual([...UNMOVED].sort());
  });
});

/** Plays the scene, back and on again, with `touch` let at it after every frame and the seek. */
async function played(ways: Ways, touch: (s: Scene, sought: boolean) => void): Promise<string[]> {
  const s = scene(ways);
  const out: string[] = [];
  const read = () => {
    out.push(
      `${s.m.now}: ${parts
        .slice(0, 3)
        .map((p) => JSON.stringify(s.m.probe(p)))
        .join()}`,
    );
    out.push(JSON.stringify(s.m.marks(0, 1000)));
  };
  const frame = () => {
    s.next();
    read();
    touch(s, false);
  };
  for (let t = 0; t <= LATER; t += 20) frame();
  if (ways.store) await sys(s).prepare(BACK);
  sys(s).seek(BACK);
  touch(s, true);
  out.push(JSON.stringify(s.m.describe().voices.map((v) => v.lane)));
  read();
  for (let t = 0; t < 160; t += 20) frame();
  out.push(JSON.stringify(s.m.drain().map((e) => [e.timestamp, e.voice, e.event])));
  return out;
}

describe('what the census says nothing reads', () => {
  /** Sets `names` on `o` to what a new one holds. */
  const clear = (o: object, names: readonly string[], blank: State) => {
    for (const k of names) state(o)[k] = blank[k];
  };
  it('keeps a pending projection available to a later drop after clearing scratch', () => {
    const want = scene({ lanes: false });
    const have = scene({ lanes: false });
    want.until(LATER);
    have.until(LATER);
    const expected = want.m.project(BACK);
    const pending = have.m.project(BACK);
    expect(have.t.outstanding).not.toBeNull();
    clear(have.t, holds(transportFields, 'scratch'), blankTransport());
    expect(have.t.outstanding).not.toBeNull();
    have.m.drop(parts[0] as Part);
    expect(pending.probe(parts[0] as Part)).toEqual(expected.probe(parts[0] as Part));
  });

  it('keeps the wake scheduled by a seek into sleep', async () => {
    const play = async (clearStale: boolean) => {
      const make = smalls.find((make) => make().name === 'woken') as () => Small;
      const { s } = await soughtSmall(make());
      expect(s.m.cued.some((v) => v.dozed || v.waking) || s.m.dozed !== null).toBe(true);
      if (clearStale) {
        const names = Object.keys(mixFields).filter((k) => mixFields[k]?.stale);
        clear(s.m, names, blankMix(s.m));
      }
      expect(s.m.waking).toBe(true);
      s.on();
      return takeAll(s).mix.get('dozed')?.says;
    };
    expect(await play(true)).toBe(await play(false));
  });

  for (const ways of WAYS)
    describe(said(ways), () => {
      const clearing = (fate: Fate | 'stale') => (s: Scene) => {
        const names = (fields: Fields) =>
          fate === 'stale'
            ? Object.keys(fields).filter((k) => fields[k]?.stale)
            : holds(fields, fate);
        for (const v of s.voices.values()) clear(v, names(voiceFields), blankVoice(s.m));
        clear(s.m, names(mixFields), blankMix(s.m));
        clear(s.t, names(transportFields), blankTransport());
      };

      it('plays the same with every scratch field cleared between calls', async () => {
        expect(await played(ways, clearing('scratch'))).toEqual(await played(ways, () => {}));
      });

      it('plays the same with what a seek leaves stale cleared', async () => {
        const stale = clearing('stale');
        expect(
          await played(ways, (s, sought) => {
            if (sought) stale(s);
          }),
        ).toEqual(await played(ways, () => {}));
      });
    });
});

type Way = 'ahead' | 'back' | 'standing';

/** Reads `m` at `at`, and names each field of its copies that is not what the census says. */
function projected(m: AnyMixer, at: number, way: Way) {
  const t = m.transport;
  const copy = vi.spyOn(Voice.prototype, 'copy');
  const join = vi.spyOn(Transport.prototype, 'join');
  const places = m.places === null ? undefined : vi.spyOn(m.places, 'backTo');
  const p = t.project(at).of(m as Mix<Part, Pose>);
  const copies = copy.mock.contexts.map((v, i) => [v, copy.mock.results[i]?.value]) as [
    object,
    object,
  ][];
  const j = join.mock.calls.findIndex(([on]) => on.name === m.name);
  const mixed = join.mock.calls[j]?.[0] as unknown as AnyMixer;
  /** Filled by the copy's own reads, if at all. */
  const sampled = (): boolean => {
    const { sampledFor, sampledIs, sampledRev } = state(mixed);
    return Number.isNaN(sampledFor)
      ? sampledIs === null && sampledRev === -1
      : sampledIs === sampleOf(mixed, sampledFor as number) && sampledRev === gridRevision();
  };
  const wrong: string[] = [];
  const check = (fields: Fields, live: object, of: object, blank: State, name: string) => {
    for (const [k, { copy: rule }] of Object.entries(fields)) {
      const how =
        typeof rule === 'string' ? rule : (way === 'standing' && rule.standing) || rule[by];
      const a = state(live)[k];
      const b = state(of)[k];
      const ok = CACHED.has(k)
        ? how === 'own' && sampled()
        : how === 'view'
          ? a === null
            ? b === null
            : places?.mock.results.length === 1 && b === places.mock.results[0]?.value
          : how === 'resample'
            ? b === m.reduced
            : how === 'share'
              ? Object.is(a, b)
              : how === 'blank'
                ? digest(b) === digest(blank[k])
                : typeof a !== 'object' || a === null || a !== b;
      if (!ok) wrong.push(`${name}.${k} is not ${how}: ${digest(a)} → ${digest(b)}`.slice(0, 400));
    }
  };
  const by = way === 'ahead' ? 'ahead' : 'back';
  // A read back takes each voice's controls as they stood then; one of now takes them as they are.
  if (way === 'ahead')
    for (const [live, of] of copies)
      check(voiceFields, live, of, blankVoice(m), (live as AnyVoice).spec.name ?? '');
  check(mixFields, m, mixed, blankMix(m), 'mix');
  check(transportFields, t, mixed.transport, blankTransport(), 'transport');
  return { p, wrong, voices: copies.length, mixed };
}

/** What each mix keeps of the last time it sampled, which its copies' own reads fill. */
const CACHED = new Set(['sampledFor', 'sampledIs', 'sampledRev']);

/** Mixes whose named fields differ from a new mix's, so a copy cannot match by chance. */
interface Unlike {
  name: string;
  fields: string[];
  /** `back` is left out where the mix refuses a read back. */
  make(): { m: AnyMixer; now: number; back?: number; history?: false };
}

const K = kit<Pose>({ x: sum(), y: sum(), g: mul(), z: sum(), p: vec(2, sum()) });
const lasting = patch<Part, Pose>(1000, (at) => ({ x: at }), { writes: ['x'] });
const past = { ms: 1e6, every: 40, tape };
const made = (opts: MixOptions) => mix<Part, Pose>(K, { name: 'unlike', ...opts }) as AnyMixer;

const unlike: Unlike[] = [
  {
    name: 'made with options its copies are made with too',
    fields: ['retargets', 'roleTags'],
    make() {
      const m = made({ retargets: true, roles: ['lead'], history: past });
      m.cue({ patch: lasting, loop: true });
      m.sync(0);
      m.sync(100);
      return { m, now: 100, back: 0 };
    },
  },
  {
    name: 'with an owner sought forward since the sync',
    fields: ['leapt'],
    make() {
      const m = made({ history: past });
      const h = m.owns({});
      m.cue({ patch: lasting, owner: h });
      m.sync(0);
      m.sync(100);
      h.seek(500);
      return { m, now: 100, back: 0 };
    },
  },
  {
    name: 'with a wake pending',
    fields: ['waking'],
    make() {
      const m = made({ history: past });
      m.sync(0);
      m.sync(100);
      m.sync(200);
      expect(m.inert).toBe(true);
      m.cue({ patch: lasting });
      return { m, now: 200, back: 0 };
    },
  },
  {
    name: 'with a grid sample out of date',
    fields: ['sampledFor', 'sampledIs', 'sampledRev', 'grids'],
    make() {
      const t = transport({ history: past });
      const m = made({ transport: t, grid: 40 });
      m.cue({ patch: lasting, loop: true });
      t.sync(0);
      t.sync(100);
      m.probe(parts[0] as Part);
      made({ name: 'another', grid: 10 }).grid = 20;
      expect(state(m).sampledRev).not.toBe(gridRevision());
      return { m, now: 100, back: 0 };
    },
  },
  {
    name: 'with places and no history',
    fields: ['places'],
    make() {
      const m = made({});
      m.plot(parts, new Float64Array(8));
      m.sync(0);
      m.cue({ patch: lasting });
      m.sync(100);
      m.sync(200);
      return { m, now: 200, back: 150, history: false };
    },
  },
  {
    // A start is pinned only once a rate is set, and with no history that ends reading back.
    name: 'with a pinned start to come and no history',
    fields: ['pins'],
    make() {
      const m = made({});
      m.sync(0);
      m.cue({ patch: lasting, start: 500 });
      m.rate = 2;
      m.sync(100);
      return { m, now: 200, history: false };
    },
  },
  {
    name: 'with a pinned start to come and history',
    fields: ['pins'],
    make() {
      const m = made({ history: past });
      m.sync(0);
      m.cue({ patch: lasting, start: 500 });
      m.rate = 2;
      m.sync(100);
      return { m, now: 200, back: 0 };
    },
  },
];

describe('a projection’s copy takes of each field what the census says', () => {
  for (const { name, fields, make } of unlike)
    for (const back of [false, true])
      it(`${name}, read ${back ? 'back' : 'at the mix’s own time'}`, () => {
        const u = make();
        if (back && u.back === undefined) {
          expect(() => u.m.project(0)).toThrow('needs a mix made with history');
          return;
        }
        const blank = blankMix(u.m);
        for (const k of fields) expect(digest(state(u.m)[k]), k).not.toBe(digest(blank[k]));
        const way = !back ? 'ahead' : u.history === false ? 'standing' : 'back';
        const { p, wrong, mixed } = projected(u.m, back ? (u.back as number) : u.now, way);
        expect(mixed).toBeDefined();
        expect(wrong).toEqual([]);
        p.probe(parts[0] as Part);
      });

  for (const ways of WAYS.filter((w) => !w.store))
    for (const back of [false, true])
      it(`${said(ways)}, read ${back ? 'back' : 'at the mix’s own time'}`, () => {
        const s = scene(ways);
        s.until(LATER);
        const before = takeAll(s);
        const { p, wrong, voices } = projected(s.m, back ? BACK : s.t.now, back ? 'back' : 'ahead');
        if (!back) expect(voices).toBeGreaterThan(20);
        expect(wrong).toEqual([]);

        // Reading through the copies writes to them alone.
        for (const part of parts) {
          p.probe(part);
          p.assess(part);
        }
        const after = takeAll(s);
        const moved = (fields: Fields, was: Taken, now: Taken, name: string) =>
          Object.keys(fields)
            .filter(
              (k) =>
                // Making the projection registers it on the live transport.
                !(name === 'transport' && k === 'outstanding') &&
                fields[k]?.back !== 'scratch' &&
                was.get(k)?.says !== now.get(k)?.says,
            )
            .map((k) => `${name}.${k}: ${was.get(k)?.says} → ${now.get(k)?.says}`.slice(0, 400));
        expect([
          ...moved(mixFields, before.mix, after.mix, 'mix'),
          ...moved(transportFields, before.transport, after.transport, 'transport'),
          ...[...before.voices].flatMap(([name, was]) =>
            moved(voiceFields, was, after.voices.get(name) as Taken, name),
          ),
        ]).toEqual([]);
      });
});

it('shares a stopped clock’s announcement filters with its projection', () => {
  const t = transport({ history: { ...past, store: memoryStore() } });
  const joined = mix<Part, Pose>(K, { name: 'unlike', transport: t });
  joined.cue({ patch: lasting, role: 'lead' });
  t.sync(0);
  t.drop(joined);
  const m = joined as AnyMixer;
  expect(m.clock.heard).not.toBeNull();
  expect(m.clock.stored).not.toBeNull();
  const join = vi.spyOn(Transport.prototype, 'join');
  projectStopped(m, { role: 'lead' });
  const copied = join.mock.calls.find(([on]) => on.name === m.name)?.[0];
  expect(copied).toBeDefined();
  for (const field of ['heard', 'stored'] as const) {
    const want = transportFields[field]?.copy === 'share' ? m.clock[field] : null;
    expect(copied?.transport[field]).toBe(want);
  }
});
