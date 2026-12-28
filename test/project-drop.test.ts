import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { transport } from '../src/engine/time/transport/transport.js';
import type { Mix, MixOptions } from '../src/types.js';
import { glide, spring, tween } from '../src/values/motion/motion.js';
import { keys, patch } from '../src/values/motion/patch.js';

// A projection is valid until its mix is next synced or cued, so a drop between leaves its answers alone.

interface Pose {
  x: number;
  y: number;
}
interface Dot {
  id: number;
  x: number;
  y: number;
}
type M = Mix<Dot, Pose>;
const K = kit<Pose>({ x: sum(), y: sum() });
const a: Dot = { id: 0, x: 1, y: 0 };
const b: Dot = { id: 1, x: 4, y: 0 };
const past: MixOptions = { history: { ms: 3000, every: 50, tape } };

const ramp = (ms: number) =>
  keys<Dot, Pose>(ms, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 100 } },
  ]);
const counter = () =>
  patch<Dot, Pose, { n: number }>(
    Number.POSITIVE_INFINITY,
    (_u, _s, { state }) => ({ y: state.n }),
    {
      state: () => ({ n: 0 }),
      step: (state, dt) => {
        state.n += dt;
      },
      writes: ['y'],
    },
  );

const scenes: Record<string, (m: M) => void> = {
  keys: (m) => void m.cue({ patch: ramp(1000) }),
  'keys naming both': (m) => void m.cue({ patch: ramp(1000), subjects: [a, b] }),
  'a stagger': (m) =>
    void m.cue({ patch: ramp(1000), subjects: [a, b], stagger: (d: Dot) => 60 * (d.id + 1) }),
  'a stepped patch': (m) => void m.cue({ patch: counter() }),
  'a spring': (m) =>
    void m.cue({ patch: spring<Dot, Pose, number>('x', { from: 0, to: (d) => 10 * d.x }) }),
  'a tween naming both': (m) =>
    void m.cue({
      patch: tween<Dot, Pose, number>('x', { from: 0, to: 50, ms: 600 }),
      subjects: [a, b],
    }),
  'a glide retargeted': (m) => {
    const g = glide<Dot, Pose, number>('x', { from: 0, to: 40, ms: 200 } as never);
    m.cue({ patch: g });
    m.sync(50);
    m.probe(a);
    g.set(a, -20);
    g.set(b, -10);
  },
  'a fade': (m) => {
    m.cue({ patch: ramp(1000), subjects: [a, b] }).fade({ over: 400 });
  },
  'an around': (m) => {
    m.plot([a, b], Float64Array.of(a.x, a.y, b.x, b.y));
    m.cue({ patch: ramp(1000), weight: m.around({ x: 0, y: 0, r: 5 }) });
  },
  'a role': (m) => {
    m.cue({ patch: ramp(1000), role: 'walk', weight: 0.5 });
    m.cue({ patch: ramp(500), role: 'walk', weight: 0.25 });
  },
  'a voice that starts later': (m) => void m.cue({ patch: ramp(200), start: 150 }),
};

const play = (scene: (m: M) => void, opts: MixOptions) => {
  const m = mix<Dot, Pose>(K, opts);
  m.sync(0);
  scene(m);
  for (const t of [60, 80, 100]) {
    m.sync(t);
    for (const d of [a, b]) m.probe(d);
  }
  return m;
};

const told = (p: { probe(d: Dot): Pose; assess(d: Dot): unknown }) =>
  [a, b].map((d) => [{ ...p.probe(d) }, p.assess(d)]);

describe('a projection made before a drop', () => {
  for (const [name, scene] of Object.entries(scenes))
    for (const [kept, opts, times] of [
      ['no history', {}, [100, 130, 400]],
      ['history', past, [70, 100, 130, 400]],
    ] as const)
      for (const t of times)
        for (const first of [false, true])
          it(`answers as it would have: ${name}, ${kept}, at ${t}, ${first ? 'probed before' : 'not probed'}`, () => {
            const want = told(play(scene, opts).project(t));
            const m = play(scene, opts);
            const p = m.project(t);
            if (first) p.probe(a);
            m.drop(a);
            expect(told(p)).toEqual(want);
            // And again, into a pose of the host's own.
            const out = { x: 7, y: 7 };
            expect({ ...p.probe(a, out) }).toEqual(want[0]?.[0]);
            expect(p.probe(a, out)).toBe(out);
          });

  it('answers across the calls a tape holds ahead', () => {
    const run = () => {
      const m = play(scenes['a stepped patch'] as (m: M) => void, past);
      m.cue({ patch: ramp(100) });
      m.sync(200);
      m.probe(a);
      m.seek(70);
      return m;
    };
    const want = told(run().project(180));
    const m = run();
    const p = m.project(180);
    m.drop(a);
    expect(told(p)).toEqual(want);
  });

  it('answers through its transport, for each mix on it', () => {
    const run = () => {
      const t = transport();
      const ms = [1000, 500].map((ms) => {
        const m = mix<Dot, Pose>(K, { transport: t });
        m.cue({ patch: ramp(ms) });
        return m;
      });
      t.sync(0);
      t.sync(100);
      return { t, ms };
    };
    const was = run();
    const want = was.ms.map((m) => told(was.t.project(200).of(m)));
    const now = run();
    const p = now.t.project(200);
    now.ms[0]?.drop(a);
    expect(now.ms.map((m) => told(p.of(m)))).toEqual(want);
  });

  it('hands out poses of its own, which a write to one leaves alone', () => {
    const m = play(scenes.keys as (m: M) => void, {});
    const p = m.project(130);
    m.drop(a);
    const pose = p.probe(a);
    const { x } = pose;
    pose.x = 999;
    expect(p.probe(a).x).toBe(x);
  });

  it('throws from its probe what the patch threw, and not from the drop', () => {
    let throws = false;
    const m = mix<Dot, Pose>(K);
    m.sync(0);
    m.cue({
      patch: patch<Dot, Pose>(
        1000,
        (u) => {
          if (throws) throw new Error('boom');
          return { x: u };
        },
        { writes: ['x'] },
      ),
    });
    m.sync(100);
    const p = m.project(200);
    throws = true;
    m.drop(a);
    expect(() => p.probe(a)).toThrow('boom');
    expect(() => p.assess(a)).toThrow('boom');
  });

  it('asks nothing of a projection a sync or a cue has ended', () => {
    for (const end of [(m: M) => m.sync(101), (m: M) => void m.cue({ patch: ramp(10) })]) {
      let asked = 0;
      const m = mix<Dot, Pose>(K);
      m.sync(0);
      m.cue({
        patch: patch<Dot, Pose>(
          1000,
          (u) => {
            asked++;
            return { x: u };
          },
          { writes: ['x'] },
        ),
      });
      m.sync(100);
      const p = m.project(200);
      end(m);
      asked = 0;
      m.drop(a);
      expect(asked).toBe(0);
      expect(p.timestamp).toBe(200);
    }
  });
});

it('continues from the state of a subject faded after the projection was made', () => {
  let seed = 10;
  const m = mix<Dot, Pose>(K, { lanes: false });
  const h = m.cue({
    patch: patch<Dot, Pose, { n: number }>(1000, (_p, _s, { state }) => ({ y: state.n }), {
      writes: ['y'],
      state: () => ({ n: seed }),
      step: (state, dt) => {
        state.n += dt;
      },
    }),
  });
  m.sync(0);
  m.probe(a);
  m.sync(100);
  m.probe(a);
  const want = m.project(130).probe(a).y;
  const p = m.project(130);
  seed = 1000;
  h.fade({ subject: a, over: 0 });
  expect(p.probe(a).y).toBe(want);
});
