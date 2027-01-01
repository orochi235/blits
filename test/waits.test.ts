import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type MixOptions, mix, type Patch, sum, transport, type VoiceSpec } from '../src/index.js';
import { memoryStore } from './store.js';

interface Pose {
  x: number;
}
const on = (duration = 100): Patch<number, Pose> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  at: () => ({ x: 1 }),
});
const made = (opts: MixOptions = {}) => mix<number, Pose>({ x: sum() }, opts);
const taped = { history: { ms: 1e6, tape: createHistory } };
type Spec = Partial<VoiceSpec<number, Pose>>;
const cuing = (m: ReturnType<typeof made>) => (spec: Spec) => m.cue({ patch: on(), ...spec });

describe('waits', () => {
  it('gives whose mark an anchor follows and when, its offset counted', () => {
    const m = made();
    const cue = cuing(m);
    const a = cue({ name: 'a', start: 50 });
    const b = cue({ anchor: { start: { after: 'a', by: 20 }, out: 400 } });
    m.sync(0);
    expect(m.waits(b)).toEqual({
      start: {
        form: 'after',
        state: 'known',
        at: 170,
        voice: a.id,
        announced: undefined,
        members: [],
      },
    });
    expect(m.waits(a)).toEqual({});
  });

  it('names an announcement, ahead or passed', () => {
    const m = made();
    const x = cuing(m)({ anchor: { start: { with: 'beat', by: 5 } } });
    m.sync(0);
    expect(m.waits(x).start).toMatchObject({ state: 'waiting', at: undefined, voice: undefined });
    m.announce('beat', { at: 200, tags: ['t'] });
    const said = { state: 'known', at: 205, announced: { name: 'beat', tags: ['t'] } };
    expect(m.waits(x).start).toMatchObject(said);
    for (const t of [100, 210, 5000]) m.sync(t);
    expect(m.waits(x).start).toMatchObject(said);
  });

  it('gives a voice picked that has no time yet', () => {
    const m = made();
    const cue = cuing(m);
    const held = cue({ name: 'a', anchor: { start: { with: 'never' } } });
    const b = cue({ anchor: { start: { with: 'a' } } });
    m.sync(0);
    expect(m.waits(b).start).toMatchObject({ state: 'waiting', at: undefined, voice: held.id });
  });

  it('gives each member of a join, and settles on what each gave', () => {
    const m = made();
    const cue = cuing(m);
    const a = cue({ name: 'a', start: 100 });
    const x = cue({ anchor: { start: { any: [{ with: 'a' }, { all: [{ with: 'no' }] }] } } });
    m.sync(0);
    expect(m.waits(x).start).toMatchObject({ form: 'any', state: 'waiting' });
    m.sync(120);
    const members = [
      { form: 'with', state: 'known', at: 100, voice: a.id },
      { form: 'all', state: 'never', members: [{ form: 'with', state: 'never' }] },
    ];
    expect(m.waits(x).start).toMatchObject({ form: 'any', state: 'known', at: 100, members });
  });

  it('keeps what placed a start, though its query would pick another since', () => {
    for (const opts of [{}, taped]) {
      const m = made(opts);
      const cue = cuing(m);
      const first = cue({ name: 'a', start: 10 });
      const x = cue({ patch: on(5000), anchor: { start: { with: 'a' } } });
      m.sync(0);
      m.sync(20);
      const later = cue({ name: 'a', start: 60 });
      m.sync(30);
      m.sync(300);
      expect(m.waits(x).start).toMatchObject({ state: 'known', at: 10, voice: first.id });
      expect(later.id).not.toBe(first.id);
    }
  });

  it('answers an open side as the next sync will place it', () => {
    const m = made();
    const cue = cuing(m);
    cue({ name: 'a', start: 100 });
    const x = cue({ anchor: { start: { with: 'a' } } });
    m.sync(0);
    const next = cue({ name: 'a', start: 300 });
    expect(m.waits(x).start).toMatchObject({ at: 300, voice: next.id });
    m.sync(1);
    expect(m.waits(x).start).toMatchObject({ at: 300, voice: next.id });
  });

  it('settles an out as its fade begins, and leaves out one the host set', () => {
    const m = made();
    const cue = cuing(m);
    const long = { patch: on(5000), fade: { out: 100 } };
    const a = cue({ ...long, name: 'a' });
    const x = cue({ ...long, anchor: { out: { with: 'stop' } } });
    const y = cue({ ...long, anchor: { out: { with: 'stop' } } });
    m.sync(0);
    expect(m.waits(x).out).toMatchObject({ state: 'waiting' });
    y.fade({ at: 80 });
    expect(m.waits(y).out).toBeUndefined();
    m.announce('stop', { at: 50 });
    m.sync(60);
    m.announce('stop', { at: 90 });
    m.sync(95);
    expect(m.waits(x).out).toMatchObject({ state: 'known', at: 50 });
    expect(a.state).toBe('live');
  });

  it('puts back what each followed then, sought either way, replayed, or on a new branch', () => {
    const m = made(taped);
    const cue = cuing(m);
    const first = cue({ name: 'a', start: 100 });
    const x = cue({ patch: on(5000), anchor: { start: { with: 'a' } } });
    m.sync(0);
    m.sync(20);
    const second = cue({ name: 'a', start: 200 });
    m.sync(30);
    m.sync(250);
    // A seek keeps the host's clock running, so what stays put is the mix time.
    const said = () => {
      const { at, voice } = m.waits(x).start ?? {};
      return [m.time(at as number), voice];
    };
    expect(said()).toEqual([200, second.id]);
    m.seek(10);
    expect(said()).toEqual([100, first.id]);
    m.seek(250);
    expect(said()).toEqual([200, second.id]);
    m.seek(10);
    const third = cue({ name: 'a', start: 60 });
    m.sync(m.timestamp + 1);
    m.sync(m.timestamp + 100);
    expect(m.waits(x).start).toMatchObject({ voice: third.id });
  });

  it('answers nothing for a voice sent back to before its cue', () => {
    const m = made(taped);
    m.sync(0);
    m.sync(50);
    const x = cuing(m)({ anchor: { start: { with: 'a' } } });
    m.sync(60);
    m.seek(10);
    expect(m.waits(x)).toEqual({});
  });

  it('dates an offset on the owner’s clock: turned down, ramping, held, and run back', () => {
    const m = made(taped);
    const cue = cuing(m);
    const owner = m.owns({ rate: 0.5 });
    cue({ patch: on(5000), name: 'a', owner, start: 100 });
    const x = cue({ patch: on(5000), owner, anchor: { start: { with: 'a', by: 100 } } });
    m.sync(0);
    expect(m.waits(x).start?.at).toBe(400);
    owner.rate = 0;
    expect(m.waits(x).start).toMatchObject({ state: 'waiting', at: undefined });
    m.sync(50);
    owner.ramp(1, 100);
    const ahead = m.waits(x).start?.at as number;
    expect(ahead).toBeCloseTo(300);
    m.sync(299);
    expect(x.state).toBe('pending');
    m.sync(301);
    expect(x.state).toBe('live');
    owner.rate = -1;
    m.sync(400);
    expect(m.waits(x).start?.at).toBeCloseTo(300);
  });

  it('dates by the mix’s rate, and has no date where the mix is held', () => {
    const m = made();
    const cue = cuing(m);
    cue({ patch: on(200), name: 'a' });
    const x = cue({ anchor: { start: { after: 'a' } } });
    m.sync(0);
    m.rate = 2;
    expect(m.waits(x).start?.at).toBe(100);
    m.rate = 0;
    expect(m.waits(x).start).toMatchObject({ state: 'waiting', at: undefined });
    m.sync(500);
    m.sync(500);
    m.rate = 1;
    expect(m.waits(x).start?.at).toBe(700);
  });

  it.each([
    ['without history', {}],
    ['with history', taped],
  ])('agrees with where the mix puts the start, then holds it, %s', (_, opts) => {
    const m = made(opts);
    const cue = cuing(m);
    const owner = m.owns({ rate: 2 });
    cue({ patch: on(300), name: 'a', owner });
    const x = cue({ patch: on(9000), owner, anchor: { start: { after: 'a', by: 70 } } });
    m.sync(0);
    const start = () =>
      m.marks(-1e6, 1e6).find((k) => k.voice === x.id && k.mark === 'start')?.timestamp;
    const check = () => {
      expect(m.waits(x).start?.at).toBeCloseTo(start() as number);
    };
    for (const [t, rate, over] of [
      [20, 0.5, 100],
      [60, 3, 30],
      [90, 1, 0],
      [400, 0.25, 0],
      [500, -1, 0],
      [600, 1, 50],
      [700, 0, 0],
      [800, 1, 0],
    ] as const) {
      m.sync(t);
      check();
      owner.ramp(rate, over);
      check();
    }
    expect(start()).toBeCloseTo(286);
  });

  it('changes nothing it reads', () => {
    const run = (ask: boolean) => {
      const m = made(taped);
      const cue = cuing(m);
      const next = { tag: 'b', resolver: 'next' } as const;
      const x = cue({ anchor: { start: { all: [{ with: next }, { with: 'gate' }] } } });
      cue({ name: 'gate', start: 120 });
      const out: unknown[] = [];
      for (let t = 0; t < 300; t += 10) {
        if (t === 30 || t === 90) m.announce('b', { tags: ['b'], at: t + 25 });
        m.sync(t);
        if (ask) m.waits(x);
        out.push(x.state, m.seq, m.probe(0));
      }
      return out;
    };
    expect(run(true)).toEqual(run(false));
  });

  it('gives back what placed a voice a store paged out, once sought back to it', async () => {
    const spec: VoiceSpec<string, Pose> = {
      patch: on() as unknown as Patch<string, Pose>,
      as: { kind: 'on', data: null },
      anchor: { start: { with: 'beat', by: 5 } },
    };
    const m = mix<string, Pose>(
      { x: sum() },
      {
        history: {
          ms: 200,
          tape: createHistory,
          store: memoryStore(),
          revive: () => spec,
        },
        keyOf: (s) => s,
      },
    );
    m.sync(0);
    m.announce('beat', { at: 40, tags: ['t'] });
    const x = m.cue(spec);
    for (let t = 10; t <= 2000; t += 10) {
      m.sync(t);
      m.probe('s');
    }
    expect(() => m.waits(x)).toThrow(/waits cannot answer .* paged out/);
    await m.prepare(80);
    m.seek(80);
    const { state, at, announced } = m.waits(x).start ?? {};
    expect([state, m.time(at as number), announced]).toEqual([
      'known',
      45,
      { name: 'beat', score: undefined, tags: ['t'] },
    ]);
  });

  it('keeps the beat a next query picked while its join waits, though the mix has let the beat go', () => {
    const m = made();
    const x = cuing(m)({
      patch: on(5000),
      anchor: { out: { all: [{ with: { tag: 'beat', resolver: 'next' } }, { with: 'late' }] } },
    });
    m.announce('b', { at: 500, tags: ['beat'] });
    const beat = { state: 'known', at: 500, announced: { name: 'b' } };
    for (let t = 0; t <= 1300; t += 100) {
      if (t === 1000) m.announce('late', { at: 1200 });
      m.sync(t);
      expect(m.waits(x).out?.members[0]).toMatchObject(beat);
    }
    expect(m.waits(x).out).toMatchObject({ state: 'known', at: 1200 });
    expect(x.state).toBe('done');
  });

  it('says never for an end nothing answered before the voice ran out', () => {
    const m = made();
    const x = cuing(m)({ anchor: { end: { with: 'no' } } });
    for (const t of [0, 50, 200]) m.sync(t);
    expect(x.state).toBe('done');
    expect(m.waits(x).end).toMatchObject({ state: 'never', at: undefined });
  });

  it('throws for a handle of another mix', () => {
    const h = cuing(made())({});
    expect(() => made().waits(h)).toThrow(/waits takes a handle this mix returned/);
  });

  it('follows a voice of another mix on the transport, and answers once dropped', () => {
    const t = transport();
    const a = made({ transport: t });
    const b = made({ transport: t });
    const lead = cuing(a)({ name: 'lead', score: 's', start: 40 });
    const x = cuing(b)({
      patch: on(5000),
      anchor: { start: { with: { name: 'lead', score: 's' } } },
    });
    t.sync(0);
    const was = b.waits(x);
    expect(was.start).toMatchObject({ at: 40, voice: lead.id });
    t.sync(50);
    t.drop(b);
    t.sync(500);
    expect(b.waits(x)).toEqual(was);
  });
});

describe('a span’s turns', () => {
  it('say which child each was laid after, and when it lets go', () => {
    const m = made(taped);
    const span = m.span({});
    const cue = cuing(m);
    const a = cue({ owner: span, patch: on(100) });
    const b = cue({ owner: span, patch: on(100) });
    const c = cue({ owner: span, patch: on(100) });
    m.sync(0);
    expect(m.waits(a)).toEqual({});
    expect(m.waits(b).turn).toEqual({ voice: a.id, at: 100, jumped: false });
    expect(m.waits(c).turn).toEqual({ voice: b.id, at: 200, jumped: false });
    for (const t of [90, 110, 190, 230, 280]) m.sync(t);
    expect(m.waits(b).turn).toEqual({ voice: a.id, at: 100, jumped: false });
    expect(m.waits(c).turn).toEqual({ voice: b.id, at: 200, jumped: false });
    m.seek(50);
    expect(m.waits(c).turn?.voice).toBe(b.id);
    expect(m.time(m.waits(c).turn?.at as number)).toBe(200);
  });

  it('move up where the one before leaves early', () => {
    const m = made();
    const span = m.span({});
    const cue = cuing(m);
    const a = cue({ owner: span, patch: on(100) });
    const b = cue({ owner: span, patch: on(100) });
    m.sync(0);
    m.sync(40);
    a.fade({ over: 0 });
    m.sync(50);
    const start = m.marks(-1e6, 1e6).find((k) => k.voice === b.id && k.mark === 'start');
    expect(m.waits(b).turn).toEqual({ voice: a.id, at: start?.timestamp, jumped: false });
  });

  it('are timed by the share of a stagger, and by none under together', () => {
    const m = made();
    const cue = cuing(m);
    const s = m.span({ order: 'stagger', share: 0.5 });
    const a = cue({ owner: s });
    const b = cue({ owner: s });
    const t = m.span({ order: 'together' });
    cue({ owner: t });
    const d = cue({ owner: t });
    m.sync(0);
    expect(m.waits(b).turn).toEqual({ voice: a.id, at: 50, jumped: false });
    expect(m.waits(d).turn).toBeUndefined();
  });

  it('say a spill jumped a child past the order', () => {
    const m = made();
    const cue = cuing(m);
    const span = m.span({ duration: 50, priority: 'strong', spill: 'instant' });
    const a = cue({ owner: span, patch: on(100), priority: 'required' });
    const b = cue({ owner: span, patch: on(100), priority: 'weak' });
    m.sync(0);
    expect(m.waits(b).turn).toMatchObject({ voice: a.id, jumped: true });
  });

  it('have no time behind a child still waiting on its earliest', () => {
    const m = made();
    const cue = cuing(m);
    const span = m.span({});
    const a = cue({ owner: span });
    const b = cue({ owner: span, earliest: { with: { name: 'go', score: 's' } } });
    const c = cue({ owner: span });
    m.sync(0);
    expect(m.waits(b)).toMatchObject({
      earliest: { state: 'waiting' },
      turn: { voice: a.id, at: undefined },
    });
    expect(m.waits(c).turn).toEqual({ voice: b.id, at: undefined, jumped: false });
    m.announce('go', { at: 130, score: 's' });
    m.sync(10);
    expect(m.waits(b)).toMatchObject({
      earliest: { state: 'known', at: 130 },
      turn: { voice: a.id, at: 100 },
    });
    expect(m.waits(c).turn).toEqual({ voice: b.id, at: 230, jumped: false });
  });
});

it('reports an earliest anchor only for children placed by a span', () => {
  const m = made();
  const cue = cuing(m);
  const earliest = { with: 'beat' };
  const plain = m.owns({});
  const span = m.span({ duration: 500 });
  expect(m.waits(cue({ earliest })).earliest).toBeUndefined();
  expect(m.waits(cue({ owner: plain, earliest })).earliest).toBeUndefined();
  expect(m.waits(cue({ owner: span, earliest })).earliest?.state).toBe('waiting');
});

it.each([{ over: 100 }, { at: 0, over: 100 }, { at: 'rest' as const }])(
  'omits an out anchor superseded by a host fade %j',
  (fade) => {
    const m = made();
    const voice = cuing(m)({ patch: on(1000), anchor: { out: { with: 'stop' } } });
    m.sync(0);
    expect(m.waits(voice).out?.state).toBe('waiting');
    voice.fade(fade);
    expect(m.waits(voice).out).toBeUndefined();
    voice.rise();
    expect(m.waits(voice).out?.state).toBe('waiting');
  },
);
