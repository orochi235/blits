import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, sum } from '../../../../src/engine/fold/channels.js';
import { standingAt } from '../../../../src/engine/history/tape/project.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const a: Part = { id: 'a' };
const flat = (ms: number, x = 10) => patch<Part, Pose>(ms, () => ({ x }), { writes: ['x'] });

describe('the copies a read ahead or a timing read is made on', () => {
  it('are placed in the order their mixes are, once an earlier mix has dropped', () => {
    const t = transport();
    const temps = [mix<Part, Pose>(K, { transport: t }), mix<Part, Pose>(K, { transport: t })];
    const first = mix<Part, Pose>(K, { transport: t });
    const second = mix<Part, Pose>(K, { transport: t });
    for (const m of temps) t.drop(m);
    t.sync(0);
    first.cue({ patch: flat(300), score: 's', name: 'lead', anchor: { start: { with: 'go' } } });
    const follower = second.cue({
      patch: flat(300),
      score: 's',
      anchor: { start: { with: { name: 'lead', score: 's' } } },
    });
    first.announce('go', { score: 's' });
    const asked = second.timing(follower);
    t.sync(0);
    expect(asked).toEqual(second.timing(follower));
    expect(asked.state).toBe('shows');
  });

  it('refuse a write a patch makes from its clone, on any mix of the transport', () => {
    for (const other of [false, true])
      for (const ask of ['project', 'timing'] as const) {
        const t = transport();
        const m = mix<Part, Pose>(K, { transport: t });
        const beside = mix<Part, Pose>(K, { transport: t });
        const to = other ? beside : m;
        let write = false;
        const h = m.cue({
          patch: patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
            writes: ['x'],
            state: () => ({ x: 0 }),
            step: (s) => {
              s.x++;
            },
            clone: (s) => {
              if (write) to.touch(a);
              return { ...s };
            },
          }),
        });
        const waits = m.cue({ patch: flat(100), anchor: { start: { with: 'go' } } });
        t.sync(0);
        m.probe(a);
        h.fade({ subject: a, over: 100 });
        m.announce('go');
        write = true;
        expect(
          () => (ask === 'project' ? m.project(50) : m.timing(waits)),
          `${ask} ${other}`,
        ).toThrow(/cannot touch/);
        write = false;
        to.touch(a);
        expect(ask === 'project' ? m.project(50).probe(a).x : m.timing(waits).rate).toBeTypeOf(
          'number',
        );
      }
  });
});

it('uses the pinned start under the current rate when choosing stops', () => {
  const m = mix<Part, Pose>(K);
  const owner = {};
  m.sync(0);
  m.rate = 0.5;
  m.cue({
    patch: patch<Part, Pose>(0, (_p, _s, st) => ({ x: ++st.keep(owner, () => ({ n: 0 })).n }), {
      writes: ['x'],
    }),
  });
  expect(m.probe(a).x).toBe(1);
  m.cue({ patch: flat(100), start: 100 });
  m.rate = 2;
  const projected = m.project(150).probe(a).x;
  m.sync(75);
  expect(m.probe(a).x).toBe(2);
  expect(projected).toBe(2);
});

it('reports an anchor placement before a stirred sync on a held drive', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.cue({ patch: flat(1000) });
  m.sync(0);
  m.sync(100);
  m.rate = -1;
  m.rate = 0;
  const waiting = m.cue({ patch: flat(300), anchor: { start: { with: 'go' } } });
  expect(m.timing(waiting).state).toBe('waiting');
  m.announce('go');
  m.touch(a);
  const timing = m.timing(waiting);
  m.sync(150);
  expect(m.now).toBe(100);
  expect(timing.shows?.from).toBe(m.timing(waiting).shows?.from);
  expect(timing.shows?.from).toBe(100);
  expect(timing.state).toBe('shows');
});

it('takes the base of an unread retarget at its start', () => {
  const m = mix<Part, { x?: number }>(
    kit<{ x?: number }>({ x: last({ lerp: (a, b, u) => (a ?? 0) * (1 - u) + (b ?? 0) * u }) }),
  );
  m.sync(0);
  m.cue({ patch: patch(1000, (p) => ({ x: p * 10 }), { writes: ['x'] }) });
  m.cue({ patch: keys(100, [{ at: 1, delta: { x: 10 } }]), from: 'current', start: 200 });
  const projected = m.project(250).probe(a).x;
  m.sync(200);
  m.probe(a);
  m.sync(250);
  expect([projected, m.probe(a).x]).toEqual([6, 6]);
});

it('leaves a sleeping cue pending until the next grid boundary', () => {
  const m = mix<Part, Pose>(K, { grid: 100 });
  m.sync(0);
  m.sync(130);
  expect(m.inert).toBe(true);
  m.cue({ patch: flat(1000) });
  const within = m.project(160).probe(a).x;
  const boundary = m.project(200).probe(a).x;
  m.sync(160);
  expect(m.probe(a).x).toBe(0);
  expect(within).toBe(0);
  m.sync(200);
  expect(m.probe(a).x).toBe(10);
  expect(boundary).toBe(10);
});

it('preserves the sample of each mix until that mix advances', () => {
  const t = transport();
  const owner = {};
  const mixes = [100, 50, undefined].map((grid) =>
    mix<Part, Pose>(K, { transport: t, ...(grid === undefined ? {} : { grid }) }),
  );
  for (const m of mixes)
    m.cue({
      patch: patch<Part, Pose>(0, (_p, _s, st) => ({ x: ++st.keep(owner, () => ({ n: 0 })).n }), {
        writes: ['x'],
      }),
    });
  t.sync(100);
  expect(mixes.map((m) => m.probe(a).x)).toEqual([1, 1, 1]);
  for (const at of [110, 120, 150]) t.announce(`at ${at}`, { at, score: 'stops' });
  const readAt = (at: number) => {
    const projection = t.project(at);
    return mixes.map((m) => projection.of(m).probe(a).x);
  };
  const within = readAt(120);
  const next = readAt(200);
  for (const at of [110, 120, 150, 200]) {
    t.sync(at);
    const shown = mixes.map((m) => m.probe(a).x);
    if (at === 120) expect(within).toEqual(shown);
    if (at === 200) expect(next).toEqual(shown);
  }
});

it.each([50, 110])(
  'resolves an anchor to a lead that leaves before the next stop (from %i)',
  (from) => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.cue({
      patch: patch<Part, Pose, { n: number }>(0, () => ({ x: 0 }), {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (s) => {
          s.n++;
        },
      }),
    });
    m.cue({ patch: flat(100, 0), loop: false, score: 's', name: 'lead' });
    m.announce('intermediate', { at: 110 });
    for (const at of [0, 50, 100, 110, 120]) m.sync(at);
    m.cue({
      patch: flat(300),
      anchor: { start: { after: { name: 'lead', score: 's' }, by: 30 } },
    });
    m.sync(150);
    const shown = m.probe(a).x;
    expect(shown).toBe(10);
    m.seek(from);
    expect(m.project(150).probe(a).x).toBe(shown);
    const projected = standingAt(m as Mixer<Part, Pose>, 150);
    const departed = [...(projected?.departed.all ?? [])].map(({ name }) => name);
    const gone = (projected?.gone ?? []).map((v) => v.spec.name);
    expect([...departed, ...gone]).toContain('lead');
  },
);

function cloneDuringProjection(m: ReturnType<typeof mix<Part, Pose>>, fn: () => void) {
  const h = m.cue({
    patch: patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
      writes: ['x'],
      state: () => ({ x: 1 }),
      step: () => {},
      clone: (state) => {
        fn();
        return { ...state };
      },
    }),
  });
  return () => {
    m.probe(a);
    h.fade({ subject: a, over: 100 });
  };
}

it('keeps a clone’s sibling probe from publishing a pose on the live transport', () => {
  const t = transport();
  const sibling = mix<Part, Pose>(K, { transport: t }) as Mixer<Part, Pose>;
  const copier = mix<Part, Pose>(K, { transport: t });
  sibling.cue({ patch: flat(100) });
  let reading = false;
  let sampled: number | undefined;
  const prime = cloneDuringProjection(copier, () => {
    if (reading) sampled = sibling.probe(a).x;
  });
  t.sync(0);
  prime();
  const order = sibling.sampleOrder;
  reading = true;
  copier.project(20);
  expect(sampled).toBe(10);
  expect(sibling.sampleOrder).toBe(order);
  expect(sibling.probe(a).x).toBe(10);
  expect(sibling.sampleOrder).toBeGreaterThan(order);
});

it.each([false, true])(
  'releases every scoped read before waking a sibling, reverse order %s',
  (reverse) => {
    const t = transport();
    const first = mix<Part, Pose>(K, { transport: t });
    const second = mix<Part, Pose>(K, { transport: t });
    const [sleeper, copier] = reverse ? [second, first] : [first, second];
    const weight = level<Part>(0);
    sleeper.cue({ patch: flat(100), weight, freeze: 'after' });
    let reading = false;
    const prime = cloneDuringProjection(copier, () => {
      if (reading) weight.set(1);
    });
    t.sync(0);
    t.sync(200);
    sleeper.probe(a);
    expect(sleeper.inert).toBe(true);
    prime();
    sleeper.onWake(() => {
      copier.gain = 0.5;
    });
    reading = true;
    copier.project(220);
    expect(copier.gain).toBe(0.5);
  },
);
