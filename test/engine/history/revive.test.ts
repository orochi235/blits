import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { Store } from '../../../src/engine/history/seek/store.js';
import { cover } from '../../../src/engine/history/unpage.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { type PackedVoice, reviveVoice } from '../../../src/engine/voice/gone/revive.js';
import type { HistoryOptions, Paged } from '../../../src/types.js';
import { quat } from '../../../src/values/geometry/rotation.js';
import { glide, motionOf, spring } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

type P = { x: number };
const K = kit<P>({ x: sum() });
const motion = (from: number | (() => number) = 1) => spring<string, P>('x', { from, to: from });
const as = (kind: string) => ({ kind, data: null });
const voice = (ms = 100) => patch<string, P>(ms, () => ({ x: 1 }), { writes: ['x'] });
const archive = (store = memoryStore(), revive: NonNullable<HistoryOptions['revive']>) =>
  mix<string, P>(K, { history: { ms: 100, every: 50, tape, store, revive } });

function pages(store: ReturnType<typeof memoryStore>, stream: Paged['stream'], id: number) {
  return [...store.held.values()].filter((r) => r.stream === stream && r.voice === id);
}

/** Return immutable copies of the plain data a store saved. */
function immutableStore() {
  const store = memoryStore();
  function freeze(value: unknown): void {
    if (value === null || typeof value !== 'object' || ArrayBuffer.isView(value)) return;
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
  return {
    ...store,
    async load(t: number) {
      const out = await store.load(t);
      for (const r of out) freeze(r);
      return out;
    },
  };
}

describe('rebuilding a voice from an immutable archive', () => {
  it('can cut a frozen control log on a rewind', async () => {
    const store = immutableStore();
    const spec = { patch: voice() };
    const m = archive(store, () => spec);
    m.sync(0);
    const h = m.cue({ ...spec, as: as('still') });
    m.sync(20);
    h.weight = 0.5;
    m.sync(40);
    h.rate = 0.5;
    m.sync(60);
    h.fade({ over: 0 });
    m.sync(200);
    expect(pages(store, 'voice', h.id)).toHaveLength(1);
    await m.prepare(20);
    m.seek(20);
    expect(m.probe('a').x).toBe(0.5);
  });

  it('can change the rate after restoring a complete stint log', async () => {
    const store = immutableStore();
    const spec = { patch: voice(1000) };
    const m = archive(store, () => spec);
    m.sync(0);
    const h = m.cue({ ...spec, as: as('clock') });
    m.sync(20);
    h.rate = 0.5;
    m.sync(40);
    m.probe('a');
    m.sync(60);
    h.fade({ over: 0 });
    m.sync(250);
    expect(pages(store, 'voice', h.id)).toHaveLength(1);
    await m.prepare(40);
    m.seek(40);
    h.rate = 2;
    expect(h.rate).toBe(2);
  });

  it('can commit a pending change from a frozen archived run', async () => {
    const store = immutableStore();
    const make = () => ({ patch: motion() });
    const { patch: spring } = make();
    const m = archive(store, make);
    m.sync(0);
    const h = m.cue({ patch: spring, as: as('spring') });
    m.probe('a');
    m.sync(20);
    spring.set('a', 7, 70);
    spring.set('b', 12);
    m.sync(40);
    m.sync(100);
    h.fade({ over: 0 });
    m.sync(250);
    expect(pages(store, 'voice', h.id)).toHaveLength(1);
    await m.prepare(40);
    m.seek(40);
    expect(m.probe('a').x).toBe(1);
    expect(m.probe('b').x).toBe(12);
    m.seek(70);
    expect(m.probe('a').x).toBe(7);
  });
});

it('revives a bounded voice with its excluding finder', async () => {
  const store = memoryStore();
  const spec = {
    patch: voice(),
    weight: () => 1,
    within: { x: 0, y: 0, r: 1 },
  };
  const m = archive(store, () => spec);
  m.sync(0);
  m.plot(['a', 'b'], Float64Array.of(0, 0, 10, 0), { cell: 1 });
  const h = m.cue({ ...spec, as: as('bounded') });
  m.sync(20);
  expect([m.probe('a').x, m.probe('b').x]).toEqual([1, 0]);
  m.sync(60);
  h.fade({ over: 0 });
  m.sync(230);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  await m.prepare(20);
  m.seek(20);
  expect([m.probe('a').x, m.probe('b').x]).toEqual([1, 0]);
});

it('configures a revived spring with quaternion geometry before restoring its runs', async () => {
  const store = memoryStore();
  type Q = { q: number[] };
  const make = () =>
    spring<string, Q, number[]>('q', {
      from: [0, 0, 0, 1],
      to: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
    });
  let revived: ReturnType<typeof make> | undefined;
  const m = mix<string, Q>(kit<Q>({ q: quat() }), {
    history: {
      ms: 100,
      tape,
      store,
      revive: () => {
        revived = make();
        return { patch: revived };
      },
    },
  });
  m.sync(0);
  const h = m.cue({ patch: make(), as: as('rotation') });
  m.probe('a');
  m.sync(35);
  const expected = [...m.probe('a').q];
  m.sync(65);
  h.fade({ over: 0 });
  m.sync(200);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  await m.prepare(35);
  m.seek(35);
  if (revived === undefined) throw new Error('expected a revived spring');
  expect(motionOf(revived)?.space).not.toBeNull();
  expect(m.probe('a').q).toEqual(expected);
});

it('restores an earlier voice’s run when a later cue reused its motion patch', async () => {
  const store = memoryStore();
  let from = 1;
  const shared = motion(() => from);
  const m = archive(store, () => ({ patch: motion(9) }));
  m.sync(0);
  const a = m.cue({ patch: shared, as: as('first') });
  expect(m.probe('a').x).toBe(1);
  m.sync(20);
  expect(m.probe('a').x).toBe(1);
  m.sync(40);
  a.fade({ over: 0 });
  m.sync(50);
  m.cue({ patch: shared, as: as('second') });
  m.drop('a');
  from = 9;
  expect(m.probe('a').x).toBe(9);
  m.sync(200);
  expect(pages(store, 'voice', a.id)).toHaveLength(1);
  await m.prepare(20);
  m.seek(20);
  expect(m.probe('a').x).toBe(1);
});

it('pages a release under the original voice when its motion patch is reused', () => {
  const store = memoryStore();
  const shared = motion();
  const m = archive(store, () => ({ patch: motion() }));
  m.sync(0);
  const a = m.cue({ patch: shared, as: as('first') });
  m.probe('a');
  m.sync(20);
  m.drop('a');
  a.fade({ over: 0 });
  m.sync(40);
  const b = m.cue({ patch: shared, as: as('second') });
  m.sync(180);
  expect(pages(store, 'released', a.id)).toHaveLength(1);
  expect(pages(store, 'released', b.id)).toEqual([]);
});

it('pages new releases from a revived voice that is already done', async () => {
  const store = memoryStore();
  const m = archive(store, () => ({ patch: motion(9) }));
  m.sync(0);
  const h = m.cue({ patch: motion(1), as: as('spring') });
  m.probe('a');
  m.sync(20);
  m.probe('a');
  h.fade({ over: 0 });
  m.sync(40);
  m.sync(210);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  await m.prepare(40);
  m.seek(40);
  expect(h.state).toBe('done');
  m.drop('a');
  m.sync(360);
  expect(pages(store, 'released', h.id)).toHaveLength(1);
  await m.prepare(10);
  m.seek(10);
  expect(m.probe('a').x).toBe(1);
});

it('archives send counts for a subject that left before its whole voice pages', () => {
  const store = memoryStore();
  const make = () =>
    patch<string, P, { steps: number }>(100, (_p, _s, st) => ({ x: st.state.steps }), {
      writes: ['x'],
      state: () => ({ steps: 0 }),
      step: (state, _dt, _s, setting) => setting.send(++state.steps),
      pack: (state) => ({ ...state }),
      unpack: (data) => ({ ...(data as { steps: number }) }),
    });
  const m = archive(store, () => ({ patch: make() }));
  m.sync(0);
  const h = m.cue({ patch: make(), stepMs: 10, as: as('sending') });
  for (const t of [0, 30, 55, 80, 100]) {
    m.sync(t);
    m.probe('a');
  }
  m.sync(150);
  m.drop('a');
  m.sync(210);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  expect(pages(store, 'sent', h.id).some((r) => r.subject === 'a' && r.at === 55)).toBe(true);
});

it('prunes superseded paused stretches without changing the stretch before the pause', () => {
  const store = memoryStore();
  const m = mix<string, P>(K, { history: { ms: 100, tape, store } });
  const p = motion();
  m.sync(0);
  const voice = m.cue({ patch: p });
  m.probe('a');
  m.sync(75);
  const before = m.probe('a').x;
  m.sync(100);
  m.rate = 0;
  for (let frame = 1; frame <= 150; frame++) {
    m.sync(100 + frame * 5);
    p.set('a', frame);
    m.probe('a');
  }
  expect(m.now).toBe(100);
  const stretches = motionOf(p)?.pack('a')?.stretches.length;
  expect(stretches).toBeGreaterThan(1);
  expect(stretches).toBeLessThan(60);
  expect(m.project(75).probe('a').x).toBe(before);
  expect(m.probe('a').x).toBe(150);
  const runs = motionOf(p);
  if (runs === undefined) throw new Error('expected a spring motion');
  const back = pages(store, 'stretch', voice.id);
  expect(runs.pack('a')?.stretches.some((s) => s.x0[0] === 5)).toBe(false);
  runs.restretch('a', back);
  expect(runs.pack('a')?.stretches.some((s) => s.x0[0] === 5)).toBe(true);
});

it('keeps open stretch pages in weak object-subject storage', () => {
  const store = memoryStore();
  const subject = {};
  const m = mix<object, P>(K, {
    keyOf: () => 'a',
    history: { ms: 100, tape, store },
  });
  const p = spring<object, P>('x', { from: 1, to: 1 });
  m.sync(0);
  m.cue({ patch: p });
  m.probe(subject);
  m.sync(20);
  p.set(subject, 2, 30);
  p.set(subject, 3, 1000);
  m.sync(40);
  m.probe(subject);
  m.sync(200);
  m.probe(subject);
  const cache = motionOf(p)?.paged;
  expect(cache?.get(subject)?.size).toBeGreaterThan(0);
  expect(cache).toBeInstanceOf(Store);
});

it('rewinds a compacted pause without losing the position its retained pushes inherited', () => {
  const m = mix<string, P>(K, { history: { ms: 100, tape } });
  const p = motion();
  m.sync(0);
  m.cue({ patch: p });
  m.probe('a');
  m.sync(100);
  m.rate = 0;
  let saved = 0;
  let velocity: number | undefined;
  for (let frame = 1; frame <= 150; frame++) {
    m.sync(100 + frame * 5);
    if (frame === 1) p.set('a', 5);
    else p.push('a', frame);
    m.probe('a');
    if (frame === 145) {
      saved = m.seq;
      velocity = p.read('a')?.velocity;
    }
  }
  expect(velocity).toBe(145);
  expect(m.probe('a').x).toBe(5);
  expect(motionOf(p)?.pack('a')?.stretches.length).toBeLessThan(60);
  m.seek({ frame: saved });
  expect(m.probe('a').x).toBe(5);
  expect(p.read('a')?.velocity).toBe(velocity);
});

it('restores a paged replacement loan even if the subject was never probed', async () => {
  const store = memoryStore();
  const make = () => ({
    patch: glide<string, P>('x', { from: 0, velocity: 0 }),
    subjects: ['a'],
  });
  const m = archive(store, make);
  m.sync(0);
  m.cue({
    patch: glide<string, P>('x', { from: 0, velocity: 400 }),
    subjects: ['a'],
    tags: ['old'],
  });
  m.probe('a');
  m.sync(20);
  const h = m.cue({ ...make(), as: as('loan'), replaces: 'old' });
  m.sync(40);
  const want = m.project(40).probe('a').x;
  expect(want).toBeGreaterThan(1);
  m.sync(60);
  h.fade({ over: 0 });
  m.sync(250);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  await m.prepare(40);
  m.seek(40);
  expect(m.probe('a').x).toBeCloseTo(want, 10);
});

it('keeps a reused patch’s live run when an earlier voice is projected from a page', async () => {
  const store = memoryStore();
  const spring = motion();
  const m = archive(store, () => ({ patch: spring }));
  m.sync(0);
  const old = m.cue({ patch: spring, as: as('reused') });
  m.sync(20);
  expect(m.probe('a').x).toBe(1);
  m.sync(40);
  old.fade({ over: 0 });
  m.sync(50);
  m.cue({ patch: spring });
  spring.set('a', 7);
  m.sync(250);
  const live = m.probe('a').x;
  expect(live).toBeGreaterThan(6);
  expect(pages(store, 'voice', old.id)).toHaveLength(1);
  await m.prepare(20);
  expect(m.project(20).probe('a').x).toBe(1);
  expect(m.probe('a').x).toBe(live);
  m.sync(260);
  expect(m.probe('a').x).toBeGreaterThan(6);
});

it('rejects a nested sync from a store while the gone list is paging', () => {
  const memory = memoryStore();
  let tried = false;
  const store = {
    ...memory,
    page(records: readonly Paged[]) {
      memory.page(records);
      if (!tried && records.some((r) => r.stream === 'voice')) {
        tried = true;
        expect(() => m.sync(300)).toThrow(/cannot sync inside a patch, easing or signal/);
      }
    },
  };
  const m = archive(store, () => ({ patch: voice(30) }));
  m.sync(0);
  const a = m.cue({ patch: voice(30), as: as('a') });
  const b = m.cue({ patch: voice(30), as: as('b') });
  m.sync(50);
  m.sync(200);
  expect(tried).toBe(true);
  expect(pages(memory, 'voice', a.id)).toHaveLength(1);
  expect(pages(memory, 'voice', b.id)).toHaveLength(1);
  expect(m.now).toBe(200);
});

it('pages retired voices whose same-time frames expire under a paused clock', () => {
  const store = memoryStore();
  const m = archive(store, () => ({ patch: voice() }));
  m.sync(0);
  m.rate = 0;
  const h = m.cue({ patch: voice(), as: as('paused') });
  m.probe('a');
  h.fade({ over: 0 });
  for (let t = 1; t <= 360; t++) m.sync(t);
  expect(m.now).toBe(0);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
});

it('keeps a paged target rejection without calling the target again', async () => {
  const store = memoryStore();
  let enabled = false;
  let asked = 0;
  const spec = {
    patch: voice(),
    target: () => {
      asked++;
      return enabled;
    },
  };
  const m = mix<string, P>(K, {
    lanes: false,
    history: { ms: 100, every: 50, tape, store, revive: () => spec },
  });
  m.sync(0);
  const h = m.cue({ ...spec, as: as('targeted') });
  m.sync(20);
  expect(m.probe('a').x).toBe(0);
  m.sync(40);
  m.sync(60);
  h.fade({ over: 0 });
  m.sync(250);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  enabled = true;
  await m.prepare(40);
  m.seek(40);
  const before = asked;
  expect(m.probe('a').x).toBe(0);
  expect(asked).toBe(before);
});

it('preserves a retired motion when an older voice is loaded onto the same patch', async () => {
  const store = memoryStore();
  const shared = motion();
  const m = archive(store, () => ({ patch: shared }));
  m.sync(0);
  const a = m.cue({ patch: shared, as: as('first') });
  m.probe('a');
  m.sync(20);
  a.fade({ over: 0 });
  m.sync(100);
  const b = m.cue({ patch: shared, as: as('second') });
  shared.set('a', 7);
  m.sync(130);
  expect(m.probe('a').x).toBe(7);
  m.sync(140);
  b.fade({ over: 0 });
  m.sync(170);
  expect(pages(store, 'voice', a.id)).toHaveLength(1);
  expect(pages(store, 'voice', b.id)).toHaveLength(0);
  await m.prepare(10);
  cover((m as Mixer<string, P>).transport, 10);
  m.seek(130);
  expect(m.probe('a').x).toBe(7);
});

it('restores the cue-time stagger for an unread named subject', async () => {
  const store = memoryStore();
  let delay = 20;
  let asked = 0;
  const spec = {
    patch: voice(1000),
    subjects: ['a'],
    stagger: () => {
      asked++;
      return delay;
    },
  };
  const m = archive(store, () => spec);
  m.sync(0);
  const h = m.cue({ ...spec, as: as('named') });
  m.sync(50);
  m.sync(80);
  h.fade({ over: 0 });
  m.sync(250);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  delay = 80;
  await m.prepare(50);
  expect(m.project(50).probe('a').x).toBe(1);
  m.seek(50);
  expect(m.probe('a').x).toBe(1);
  expect(asked).toBe(1);
});

it('revives each paged run independently when the reviver returns one idle motion', async () => {
  const store = memoryStore();
  const shared = motion();
  const m = archive(store, () => ({ patch: shared }));
  m.sync(0);
  const a = m.cue({ patch: motion(1), as: as('first') });
  m.sync(20);
  expect(m.probe('a').x).toBe(1);
  m.sync(30);
  a.fade({ over: 0 });
  m.sync(40);
  const b = m.cue({ patch: motion(7), as: as('second') });
  m.sync(60);
  expect(m.probe('a').x).toBe(7);
  m.sync(70);
  b.fade({ over: 0 });
  m.sync(250);
  expect(pages(store, 'voice', a.id)).toHaveLength(1);
  expect(pages(store, 'voice', b.id)).toHaveLength(1);
  await m.prepare(20);
  m.seek(20);
  expect(m.probe('a').x).toBe(1);
  m.seek(60);
  expect(m.probe('a').x).toBe(7);
});

it('repages a privately revived motion after dropping its current run', async () => {
  const store = memoryStore();
  const shared = motion(1);
  const m = archive(store, () => ({ patch: shared }));
  m.sync(0);
  const old = m.cue({ patch: shared, as: as('first') });
  m.probe('a');
  m.sync(20);
  old.fade({ over: 0 });
  m.sync(40);
  m.cue({ patch: shared });
  m.sync(60);
  m.sync(250);
  expect(pages(store, 'voice', old.id)).toHaveLength(1);
  await m.prepare(60);
  m.seek(60);
  expect(old.state).toBe('done');
  m.drop('a');
  m.sync(400);
  expect(pages(store, 'released', old.id)).toHaveLength(1);
  const [page] = pages(store, 'voice', old.id);
  expect(page?.data).toMatchObject({ runs: [] });
});

it.each([
  ['two ways of naming subjects', { subjects: ['a'], target: () => true }, /target or subjects/],
  ['an anchor of two forms', { anchor: { out: { after: 'x', with: 'y' } } }, /one form/],
])('refuses a revived voice with %s, as cue does', async (_, fault, why) => {
  const make = () => ({ patch: patch<string, P>(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  const m = archive(memoryStore(), () => ({ ...make(), ...fault }) as never);
  m.sync(0);
  const h = m.cue({ ...make(), as: { kind: 'one', data: null } });
  m.sync(20);
  m.probe('a');
  h.fade({ over: 0 });
  m.sync(400);
  await expect(
    (async () => {
      await m.prepare(20);
      m.seek(20);
    })(),
  ).rejects.toThrow(why);
});

it('orders a new owner seek after a same-time clock write from a restored store', () => {
  const store = memoryStore();
  const m = archive(store, () => ({ patch: voice() })) as Mixer<string, P>;
  m.sync(0);
  const h = m.cue({ patch: voice(), as: as('child') });
  m.sync(20);
  h.rate = 2;
  m.probe('a');
  h.fade({ over: 0 });
  m.sync(250);
  const packed = pages(store, 'voice', h.id)[0]?.data as PackedVoice;
  const savedOrder = 1e9;
  const stints = packed.stints?.map((s) => ({ ...s, order: savedOrder }));
  expect(stints?.length).toBeGreaterThan(1);
  const owner = m.owns({ name: 'owner' });
  const restored = reviveVoice(m, h.id, { ...packed, stints }, new Set()).voice;
  expect(restored.stints?.at(-1)?.order).toBe(savedOrder);
  owner.seek(50, { state: 'keep' });
  expect(m.cued.find((v) => v.spec.name === 'owner')?.stints?.at(-1)?.order).toBeGreaterThan(
    savedOrder,
  );
});

it('requires a missing voice in the frame it left after being read', async () => {
  const store = memoryStore();
  const spec = { patch: voice(1000) };
  const m = archive(store, () => spec) as Mixer<string, P>;
  m.sync(0);
  const h = m.cue({ ...spec, as: as('late departure') });
  m.sync(40);
  expect(m.probe('a').x).toBe(1);
  const frame = m.transport.seq;
  h.fade({ over: 0 });
  m.sync(250);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  for (const [key, row] of store.held) if (row.stream === 'voice') store.held.delete(key);
  await m.prepare(40);
  expect(() => m.project(40)).toThrow(/voice/);
  await m.prepare({ frame });
  expect(() => m.project({ frame })).toThrow(/voice/);
  m.seek(40);
  expect(m.probe('a').x).toBe(0);
});

it('lets a store project while a batch of gone voices is being paged', () => {
  const memory = memoryStore();
  const patch = voice(1000);
  let cId = -1;
  let during: number | undefined;
  const store = {
    ...memory,
    page(records: readonly Paged[]) {
      if (records.some((r) => r.stream === 'voice' && r.voice === cId))
        during = m.project(60).probe('a').x;
      memory.page(records);
    },
  };
  const m = archive(store, () => ({ patch }));
  m.sync(0);
  const a = m.cue({ patch, as: as('a') });
  const b = m.cue({ patch, as: as('b') });
  const c = m.cue({ patch, as: as('c') });
  cId = c.id;
  m.sync(10);
  a.fade({ over: 0 });
  m.sync(20);
  c.fade({ over: 0 });
  m.sync(60);
  m.probe('a');
  m.sync(80);
  b.fade({ over: 0 });
  m.sync(85);
  m.sync(90);
  m.seek(85);
  const before = m.project(60).probe('a').x;
  expect(before).toBe(1);
  m.sync(150);
  expect(during).toBe(before);
});

it('keeps a gone voice through a pause when earlier frames still showed it', () => {
  const m = mix<string, P>(K, { history: { ms: 100, tape } }) as Mixer<string, P>;
  m.sync(0);
  const h = m.cue({ patch: voice(100), loop: false });
  m.sync(90);
  expect(m.probe('a').x).toBe(1);
  m.sync(100);
  m.rate = 0;
  for (let t = 101; t <= 360; t++) m.sync(t);
  expect(m.gone.some((v) => v.id === h.id)).toBe(true);
  expect(m.project(90).probe('a').x).toBe(1);
});

it('keeps a gridded voice while its last live frame is still reachable', () => {
  const m = mix<string, P>(K, { grid: 100, history: { ms: 65, tape } }) as Mixer<string, P>;
  m.sync(0);
  const h = m.cue({ patch: voice(1000) });
  m.sync(100);
  m.sync(140);
  expect(m.probe('a').x).toBe(1);
  m.sync(150);
  h.fade({ over: 0 });
  m.sync(151);
  m.sync(200);
  expect(m.gone.some((v) => v.id === h.id)).toBe(true);
  expect(m.project(140).probe('a').x).toBe(1);
});

it.each([2048, 5000])('sweeps a held mix’s dead gone group of %i subjects', (count) => {
  const m = mix<object, P>(K, { history: { ms: 100, tape } }) as Mixer<object, P>;
  const subjects = Array.from({ length: count }, () => ({}));
  const p = patch<object, P>(1000, () => ({ x: 1 }), { writes: ['x'] });
  m.sync(0);
  m.rate = 0;
  m.sync(1);
  m.cue({ patch: p, subjects }).fade({ over: 0 });
  m.sync(2);
  for (const subject of subjects) m.goneIx.named.get(subject);
  for (let t = 3; t <= 500; t++) m.sync(t);
  expect(m.gone).toHaveLength(0);
  expect(m.goneIx.named).toMatchObject({ dead: [] });
});

it('leaves an open stretch page unchanged when the store throws', () => {
  const memory = memoryStore();
  let fail = true;
  const store = {
    ...memory,
    page(records: readonly Paged[]) {
      if (fail && records.some((r) => r.stream === 'stretch'))
        throw new Error('stretch write failed');
      memory.page(records);
    },
  };
  const m = mix<string, P>(K, { history: { ms: 100, tape, store } });
  const p = motion();
  const runs = motionOf<string>(p);
  m.sync(0);
  const h = m.cue({ patch: p });
  m.probe('a');
  m.sync(20);
  p.set('a', 2, 30);
  p.set('a', 3, 1000);
  m.sync(40);
  m.probe('a');
  const read = () => {
    m.sync(200);
    m.probe('a');
  };
  expect(read).toThrow('stretch write failed');
  expect(runs?.paged?.get('a')).toBeUndefined();
  fail = false;
  read();
  expect(pages(memory, 'stretch', h.id)).toHaveLength(1);
});

it.each([false, true])('rewinds a replaced but unread loan, paged %s', async (paged) => {
  const store = memoryStore();
  const p = glide<string, P>('x', { from: 0, velocity: 0 });
  const make = () => ({ patch: glide<string, P>('x', { from: 0, velocity: 0 }), subjects: ['a'] });
  const m = archive(store, make);
  m.sync(0);
  m.cue({
    patch: glide<string, P>('x', { from: 0, velocity: 400 }),
    subjects: ['a'],
    tags: ['old'],
  });
  m.probe('a');
  m.sync(20);
  const h = m.cue({ patch: p, subjects: ['a'], as: as('loan'), replaces: 'old' });
  m.sync(40);
  const want = m.project(40).probe('a').x;
  expect(want).toBeGreaterThan(1);
  m.sync(60);
  h.fade({ over: 0 });
  m.sync(80);
  m.cue({ patch: p, subjects: ['a'], replaces: 'old' });
  m.sync(paged ? 250 : 100);
  if (paged) {
    expect(pages(store, 'voice', h.id)).toHaveLength(1);
    await m.prepare(40);
  }
  m.seek(40);
  expect(m.probe('a').x).toBeCloseTo(want, 10);
});

it.each([false, true])('keeps a release newer than its expired voice, store %s', (stored) => {
  const store = stored ? memoryStore() : undefined;
  let from = 1;
  const p = motion(() => from);
  const m = mix<string, P>(K, {
    history: { ms: 100, tape, store, revive: () => ({ patch: p }) },
  });
  m.sync(0);
  const h = m.cue({ patch: p, as: as('released') });
  expect(m.probe('a').x).toBe(1);
  m.sync(100);
  h.fade({ over: 0 });
  m.sync(180);
  m.sync(190);
  m.drop('a');
  expect(motionOf(p)?.released).toHaveLength(1);
  m.sync(220);
  expect((m as Mixer<string, P>).gone).toHaveLength(0);
  expect(motionOf(p)?.released).toHaveLength(1);
  m.cue({ patch: p });
  from = 9;
  m.seek(180);
  m.cue({ patch: p });
  expect(m.probe('a').x).toBe(1);
});

it('lists the marks of a voice that left before the first sync until history passes them', () => {
  const m = mix<string, P>(K, { history: { ms: 100, tape } }) as Mixer<string, P>;
  m.cue({ patch: voice(100), name: 'early' }).fade({ over: 0 });
  const listed = () => m.marks(-1e3, 1e3).some((k) => k.name === 'early');
  m.sync(0);
  expect(listed()).toBe(true);
  m.sync(50);
  expect(listed()).toBe(true);
  m.seek(0);
  m.sync(60);
  expect(listed()).toBe(true);
  for (let t = 70; t <= 400; t += 10) m.sync(t);
  expect(m.gone).toHaveLength(0);
});

it('pages rebuilt versions of a stretch that stays current', async () => {
  const store = memoryStore();
  const m = mix<string, P>(K, { history: { ms: 50, tape, store } });
  const p = motion();
  m.sync(0);
  m.cue({ patch: p });
  m.probe('a');
  p.to('a', 100, 1000);
  const shown: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const at = 1000 + i * 10;
    m.sync(at);
    shown.push([at, m.probe('a').x]);
    m.sync(at + 1);
    p.set('a', i + 2, 900);
    m.probe('a');
  }
  let versions = 0;
  let current = motionOf(p)?.pack('a')?.stretches.at(-1);
  expect(current?.at).toBe(1000);
  while (current?.prior !== undefined) {
    versions++;
    current = current.prior.segment;
  }
  expect(versions).toBeLessThan(8);
  for (const [at, x] of shown.slice(0, 3)) {
    await m.prepare(at);
    expect(m.project(at).probe('a').x).toBeCloseTo(x, 9);
  }
  const [at, x] = shown[1] as [number, number];
  await m.prepare(at);
  m.seek(at);
  expect(m.probe('a').x).toBeCloseTo(x, 9);
  m.seek(1231);
  m.drop('a');
  m.sync(1400);
  await m.prepare(at);
  expect(m.project(at).probe('a').x).toBeCloseTo(x, 9);
});

it('reads a shared run through a paged handle while another voice plays it', async () => {
  const store = memoryStore();
  const shared = motion(4);
  const subjects = ['a'];
  const m = archive(store, () => ({ patch: shared, subjects, loop: true }));
  m.sync(0);
  const h = m.cue({ patch: shared, subjects, loop: true, as: as('first') });
  const back = m.cue({ patch: shared, loop: true });
  m.sync(20);
  m.probe('a');
  m.probe('b');
  h.fade({ over: 0 });
  const before = h.read('a', 10);
  expect(before?.value).toBe(4);
  m.sync(160);
  expect(pages(store, 'voice', h.id)).toHaveLength(1);
  expect(h.read('a', 10)).toEqual(before);
  expect(h.read('b', 10)).toBeUndefined();
  expect(h.read('a')).toBeUndefined();
  back.fade({ over: 0 });
  expect(h.read('a', 10)).toBeUndefined();
  await m.prepare(10);
  m.seek(10);
  expect(h.read('a', 10)).toEqual(before);
  m.close();
});
