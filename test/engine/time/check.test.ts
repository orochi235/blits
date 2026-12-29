import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Row {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const hold = (ms: number) => patch<Row, Pose>(ms, () => ({ x: 1 }), { writes: ['x'] });
type M = ReturnType<typeof mix<Row, Pose>>;
const startOf = (m: M, name: string) =>
  m.marks(0, 10_000).find((e) => e.name === name && e.mark === 'start')?.timestamp;

// docs/schema.html, Score: "A placement that waits on itself is refused at cue."
describe('a placement that waits on itself', () => {
  it.each([false, true])(
    'takes a known any branch regardless of member order, self first %s',
    (selfFirst) => {
      const m = mix<Row, Pose>(K);
      m.sync(0);
      m.cue({ patch: hold(100), name: 'A', start: 0 });
      const b = m.cue({
        patch: hold(100),
        name: 'B',
        anchor: {
          start: {
            any: selfFirst ? [{ after: 'B' }, { with: 'A' }] : [{ with: 'A' }, { after: 'B' }],
          },
        },
      });
      m.sync(10);
      expect([b.state, startOf(m, 'B')]).toEqual(['live', 0]);
    },
  );

  it('refuses an all join requiring a member that waits on itself', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), name: 'A', start: 0 });
    expect(() =>
      m.cue({
        patch: hold(100),
        name: 'B',
        anchor: { start: { all: [{ with: 'A' }, { after: 'B' }] } },
      }),
    ).toThrow(/itself/);
  });

  it('is taken where an announced mark of its own name answers it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.announce('beat', { at: 500 });
    const v = m.cue({ patch: hold(100), name: 'beat', anchor: { start: { with: 'beat' } } });
    m.sync(550);
    expect([v.state, startOf(m, 'beat')]).toEqual(['live', 500]);
  });

  it.each([
    { resolver: 'first', early: true, places: true },
    { resolver: 'first', early: false, places: false },
    { resolver: 'last', early: true, places: false },
    { resolver: 'last', early: false, places: true },
  ] as const)(
    'uses host announcement order for $resolver placement, announced early $early',
    ({ resolver, early, places }) => {
      const m = mix<Row, Pose>(K);
      m.sync(0);
      if (early) m.announce('Lead', { at: 500 });
      m.cue({ patch: hold(100), name: 'Lead', anchor: { start: { with: 'Reply' } } });
      if (!early) m.announce('Lead', { at: 500 });
      const cue = () =>
        m.cue({
          patch: hold(100),
          name: 'Reply',
          anchor: { start: { with: { name: 'Lead', resolver } } },
        });
      if (places) {
        const reply = cue();
        m.sync(550);
        expect([reply.state, startOf(m, 'Reply')]).toEqual(['live', 500]);
      } else expect(cue).toThrow(/itself/);
    },
  );

  it('is taken where its query names a tag the voice lacks', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const v = m.cue({
      patch: hold(100),
      name: 'beat',
      tags: ['follow'],
      anchor: { start: { with: { name: 'beat', tag: 'lead' } } },
    });
    m.cue({ patch: hold(100), name: 'beat', tags: ['lead'], start: 200 });
    m.sync(250);
    expect([v.state, startOf(m, 'beat')]).toEqual(['live', 200]);
  });

  it('is refused where only another mix on the transport forgot a voice of its name', () => {
    const t = transport();
    const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
    const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
    t.sync(0);
    a.cue({ patch: hold(100), name: 'A', start: 0, loop: false });
    t.sync(150);
    t.sync(160);
    expect(() => b.cue({ patch: hold(100), name: 'A', anchor: { start: { with: 'A' } } })).toThrow(
      /itself/,
    );
  });

  it('is taken where the loop runs through a gone voice, whose marks are fixed', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const a = m.cue({ patch: hold(100), name: 'A', anchor: { out: { with: 'B' } } });
    m.sync(10);
    a.fade({ over: 50 });
    m.sync(100);
    expect(a.state).toBe('done');
    const b = m.cue({ patch: hold(100), name: 'B', anchor: { start: { after: 'A' } } });
    m.sync(110);
    expect([b.state, startOf(m, 'B')]).toEqual(['live', 60]);
  });

  it('is taken where the loop runs through a voice already started', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.announce('a', { at: 50 });
    const b = m.cue({ patch: hold(1000), name: 'b', anchor: { start: { with: 'a' } } });
    m.sync(100);
    expect(b.state).toBe('live');
    const v = m.cue({ patch: hold(100), name: 'a', anchor: { start: { with: 'b' } } });
    m.sync(110);
    expect(v.state).toBe('live');
  });

  it('is taken where a resolver picking by time can pick a voice the cue does not hold up', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), name: 'seed', tags: ['beat'], start: 100 });
    m.cue({
      patch: hold(100),
      name: 'b',
      anchor: { start: { with: { tag: 'beat', resolver: 'earliest' } } },
    });
    const a = m.cue({
      patch: hold(100),
      name: 'a',
      tags: ['beat'],
      anchor: { start: { with: 'b' } },
    });
    m.sync(150);
    expect([a.state, startOf(m, 'b'), startOf(m, 'a')]).toEqual(['live', 100, 100]);
  });

  it("is refused for a child waiting on its plain owner's end, which waits on the child's", () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const group = m.owns({ name: 'group', score: 's' });
    expect(() =>
      m.cue({
        owner: group,
        patch: hold(100),
        loop: false,
        anchor: { start: { after: { score: 's', name: 'group' } } },
      }),
    ).toThrow(/itself/);
  });
});

it.each([false, true])('places a start fixed by an independent out, swapped %s', (swapped) => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const a = {
    patch: hold(1000),
    name: 'A',
    loop: true,
    anchor: { start: { with: 'B' }, out: 500 },
  } as const;
  const b = { patch: hold(1000), name: 'B', anchor: { start: { of: 'A', mark: 'out' } } } as const;
  m.cue(swapped ? b : a);
  m.cue(swapped ? a : b);
  expect([startOf(m, 'A'), startOf(m, 'B')]).toEqual([500, 500]);
  m.sync(510);
});

it.each([false, true])('allows a fade out at exactly the in mark, swapped %s', (swapped) => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const a = {
    patch: hold(1000),
    name: 'A',
    fade: { in: 100 },
    anchor: { out: { with: 'B' } },
  } as const;
  const b = { patch: hold(1000), name: 'B', anchor: { start: { of: 'A', mark: 'in' } } } as const;
  m.cue(swapped ? b : a);
  m.cue(swapped ? a : b);
  m.sync(90);
  expect(startOf(m, 'B')).toBe(100);
});

it.each([
  ['together', 100],
  ['queue', 200],
] as const)('places a span floor after an independent sibling under %s', (order, start) => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const owner = m.span({ duration: 300, order });
  m.cue({ owner, patch: hold(100), name: 'A', earliest: { with: 'B' } });
  m.cue({ owner, patch: hold(100), name: 'B', rank: -1, earliest: 100 });
  m.sync(90);
  expect([startOf(m, 'A'), startOf(m, 'B')]).toEqual([start, 100]);
});

it('places a dependent start just after an inner mark it cuts off', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.cue({ patch: hold(100), name: 'A', marks: { hit: 50 }, anchor: { out: { with: 'B' } } });
  m.cue({ patch: hold(100), name: 'B', anchor: { start: { of: 'A', mark: 'hit', by: 1 } } });
  m.sync(10);
  expect(startOf(m, 'B')).toBe(51);
});
