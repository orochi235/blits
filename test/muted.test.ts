import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { color, input, kit, last, mix, patch, spring, sum, transport, vec } from '../src/index.js';
import type { Handle, Mix, MixOptions, VoiceSpec } from '../src/types.js';
import { keys } from '../src/values/motion/patch.js';
import { type C, cells, elig, K, type P, wave } from './gpu-fixtures.js';
import { memoryStore } from './store.js';

// A muted voice runs its patch at its real weight and gives the pose nothing.

interface Pose {
  x: number;
  y: number;
  at: number[];
  tint: number[];
  tag?: string;
}
const KIT = kit<Pose>({ x: sum(), y: sum(), at: vec(2, sum()), tint: color(), tag: last() });
interface Part {
  id: string;
}
const a: Part = { id: 'a' };
const b: Part = { id: 'b' };

const ramp = (to: number) =>
  keys<Part, Pose>(1000, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: to } },
  ]);

/** Comes to rest at 300 ms where its weight is above 0, and never at weight 0. */
const settles = () =>
  patch<Part, Pose>(0, (_, __, s) => ({ x: s.weight > 0 && s.elapsed >= 300 ? 0 : 5 }), {
    writes: ['x'],
  });

const LANES: [string, MixOptions<unknown, Part>][] = [
  ['on lanes', {}],
  ['off lanes', { lanes: false }],
];

describe.each(LANES)('a muted voice, %s', (_, opts) => {
  const made = (more: MixOptions<unknown, Part> = {}) => mix<Part, Pose>(KIT, { ...opts, ...more });

  it('runs its patch at its real weight and adds nothing to the pose', () => {
    const m = made();
    const read: number[] = [];
    m.sync(0);
    m.cue({
      patch: patch<Part, Pose>(
        0,
        (_, __, s) => {
          read.push(s.weight);
          return { x: 7, at: [1, 2], tint: [1, 0, 0, 1], tag: 'muted' };
        },
        { writes: ['x', 'at', 'tint', 'tag'] },
      ),
      weight: 0.4,
      muted: true,
    });
    m.sync(10);
    const pose = m.probe(a);
    expect(read).toContain(0.4);
    expect(read).not.toContain(0);
    expect(pose.x).toBe(0);
    expect(pose.at).toEqual([0, 0]);
    expect(pose.tint).toEqual([0, 0, 0, 0]);
    expect(pose.tag).toBeUndefined();
  });

  it('leaves the voices beside it as they read without it', () => {
    const run = (muted: boolean) => {
      const m = made();
      m.sync(0);
      m.cue({ patch: ramp(100) });
      if (muted) m.cue({ patch: ramp(1000), muted: true });
      m.cue({ patch: ramp(10), weight: 0.5 });
      return [100, 500, 900].map((t) => {
        m.sync(t);
        const into = { x: new Float64Array(2) };
        m.pull([a, b], into);
        return [m.probe(a).x, m.probe(b).x, ...into.x];
      });
    };
    expect(run(true)).toEqual(run(false));
  });

  it('takes no share of its role, which its siblings split as if it were not there', () => {
    const m = made();
    m.sync(0);
    const cue = (x: number, muted = false) =>
      m.cue({
        patch: patch<Part, Pose>(0, () => ({ x }), { writes: ['x'] }),
        role: 'r',
        muted,
      });
    cue(100, true);
    cue(10);
    cue(20);
    m.sync(10);
    expect(m.probe(a).x).toBeCloseTo(15);
    const roleWeights = new Map<number, number>();
    expect(m.probe(a, undefined, { role: 'r', roleWeights }).x).toBeCloseTo(15);
    expect(roleWeights.size).toBe(2);
  });

  it('plays through its passes, sends, and ends as it would aloud', async () => {
    const run = (muted: boolean) => {
      const m = made();
      m.sync(0);
      const h = m.cue({
        patch: patch<Part, Pose>(
          200,
          (phase, _, s) => {
            if (phase > 0.5) s.send('late');
            return { x: phase };
          },
          { writes: ['x'] },
        ),
        muted,
      });
      const states = [50, 150, 250].map((t) => {
        m.sync(t);
        m.probe(a);
        return [h.state, m.drain().length];
      });
      return { states, h };
    };
    const quiet = run(true);
    expect(quiet.states).toEqual(run(false).states);
    expect(await quiet.h.played).toBe(true);
  });

  describe('a patch that reads its weight, faded out at rest', () => {
    /** The full mix and its solo on one clock: the sibling aloud in one and muted in the other. */
    const pair = () => {
      const t = transport({ history: { ms: 10_000, tape } });
      const cue = (muted: boolean): { m: Mix<Part, Pose>; h: Handle<Part> } => {
        const m = mix<Part, Pose>(KIT, { ...opts, transport: t });
        return { m, h: m.cue({ patch: settles(), weight: 0.5, muted, start: 0, name: 's' }) };
      };
      const full = cue(false);
      const solo = cue(true);
      const go = (to: number, from = 0) => {
        for (let at = from; at <= to; at += 20) {
          t.sync(at);
          full.m.probe(a);
          solo.m.probe(a);
        }
      };
      const ends = (m: Mix<Part, Pose>) =>
        m.marks(0, 5000).find((k) => k.mark === 'end')?.timestamp;
      return { t, full, solo, go, ends };
    };

    it('ends when it does aloud, forward and after a seek back', () => {
      const { t, full, solo, go, ends } = pair();
      go(100);
      full.h.fade({ at: 'rest' });
      solo.h.fade({ at: 'rest' });
      go(280, 120);
      expect([full.h.state, solo.h.state]).toEqual(['fading', 'fading']);
      expect(solo.m.probe(a).x).toBe(0);
      go(400, 300);
      expect([full.h.state, solo.h.state]).toEqual(['done', 'done']);
      const end = ends(full.m);
      expect(end).toBeDefined();
      expect(ends(solo.m)).toBe(end);
      t.seek(200);
      expect([full.h.state, solo.h.state]).toEqual(['fading', 'fading']);
      expect(solo.m.probe(a).x).toBe(0);
      expect(full.m.probe(a).x).toBe(2.5);
      go(400, 200);
      expect([full.h.state, solo.h.state]).toEqual(['done', 'done']);
      expect(ends(solo.m)).toBe(end);
    });

    it('ends when it does aloud in a projection, which gives none of it either', () => {
      const { full, solo, go } = pair();
      // Starts when the sibling ends, so a projection's pose says whether it has by then.
      for (const { m } of [full, solo])
        m.cue({
          patch: patch<Part, Pose>(0, () => ({ y: 1 }), { writes: ['y'] }),
          anchor: { start: { after: 's' } },
        });
      go(100);
      full.h.fade({ at: 'rest' });
      solo.h.fade({ at: 'rest' });
      go(200, 120);
      expect(full.m.project(260).probe(a).x).toBe(2.5);
      expect(solo.m.project(260).probe(a).x).toBe(0);
      const ended = (m: Mix<Part, Pose>) => [260, 380].map((t) => m.project(t).probe(a).y);
      // Read ahead, neither plays the frames a rest is found in, and both say the same.
      expect(ended(solo.m)).toEqual(ended(full.m));
      // Read back through history too.
      go(400, 220);
      expect(ended(full.m)).toEqual([0, 1]);
      expect(ended(solo.m)).toEqual([0, 1]);
      expect(full.m.project(240).probe(a).x).toBe(2.5);
      expect(solo.m.project(240).probe(a).x).toBe(0);
    });
  });

  it('stays muted run backward, sought, replayed, parked, and paused', () => {
    const m = made({ history: { ms: 10_000, tape } });
    m.sync(0);
    const h = m.cue({ patch: ramp(100), start: 100, freeze: 'both', muted: true });
    const beside = m.cue({ patch: ramp(10), start: 0, loop: true });
    const want = (t: number) => ((t % 1000) / 1000) * 10;
    for (const t of [50, 400, 800]) {
      m.sync(t);
      expect(m.probe(a).x).toBeCloseTo(want(t));
    }
    h.rate = -1;
    m.sync(900);
    expect(m.probe(a).x).toBeCloseTo(want(900));
    h.rate = 0;
    m.sync(950);
    m.sync(950);
    expect(m.probe(a).x).toBeCloseTo(want(950));
    for (const t of [400, 20, 900]) {
      m.seek(t);
      expect(m.probe(a).x).toBeCloseTo(want(t));
    }
    h.seek(500);
    expect(m.probe(a).x).toBeCloseTo(want(900));
    expect(beside.state).toBe('live');
  });

  it('stays muted under an owner that stops, turns back, and changes rate', () => {
    const m = made({ history: { ms: 10_000, tape } });
    m.sync(0);
    const o = m.owns({ weight: 0.5 });
    const h = m.cue({ patch: ramp(100), owner: o, muted: true });
    m.sync(200);
    expect(m.probe(a).x).toBe(0);
    expect(h.weightOf(a)).toBeCloseTo(0.5);
    for (const [rate, t] of [
      [0, 300],
      [2, 400],
      [-1, 500],
    ] as const) {
      o.rate = rate;
      m.sync(t);
      expect(m.probe(a).x).toBe(0);
    }
    m.seek(250);
    expect(m.probe(a).x).toBe(0);
  });

  it('leaves a channel with no rest absent, though its weight crosses the band', () => {
    const m = made();
    m.sync(0);
    const h = m.cue({
      patch: patch<Part, Pose>(0, () => ({ tag: 'on' }), { writes: ['tag'] }),
      weight: 0,
      muted: true,
    });
    for (const [weight, t] of [
      [1, 10],
      [0.5, 20],
      [0, 30],
      [1, 40],
    ] as const) {
      h.weight = weight;
      m.sync(t);
      expect(m.probe(a).tag).toBeUndefined();
    }
  });

  it("is not where a voice cued from: 'current' starts", () => {
    const m = made();
    m.sync(0);
    m.cue({ patch: patch<Part, Pose>(0, () => ({ x: 4 }), { writes: ['x'] }) });
    m.cue({ patch: patch<Part, Pose>(0, () => ({ x: 50 }), { writes: ['x'] }), muted: true });
    m.sync(10);
    m.probe(a);
    m.sync(20);
    expect(m.probe(a).x).toBe(4);
    m.cue({ patch: keys<Part, Pose>(100, [{ at: 1, delta: { x: 0 } }]), from: 'current' });
    m.sync(20);
    // The voice beside it, 4, and the base it read, 4.
    expect(m.probe(a).x).toBeCloseTo(8);
  });

  it('lends the velocity it moves at, as a voice at any weight does', () => {
    const m = made();
    m.sync(0);
    m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 100 }),
      subjects: [a],
      tags: ['t'],
      muted: true,
    });
    for (const t of [16, 32, 48]) {
      m.sync(t);
      expect(m.probe(a).x).toBe(0);
    }
    expect(m.velocity(a, { tag: 't' })).toBeGreaterThan(0);
  });

  it('gives a trace nothing, and leaves the channel it writes as sure as it was', () => {
    const plain = made({ history: { ms: 10_000, tape } });
    const beside = made({ history: { ms: 10_000, tape } });
    for (const m of [plain, beside]) {
      m.sync(0);
      m.cue({ patch: ramp(100) });
    }
    beside.cue({
      patch: patch<Part, Pose>(0, (_, __, s) => ({ x: Math.sin(s.elapsed) }), { writes: ['x'] }),
      weight: input(() => 0.5),
      muted: true,
    });
    for (const m of [plain, beside]) {
      m.sync(500);
      m.probe(a);
    }
    const traced = (m: Mix<Part, Pose>) => {
      const run = m.trace(500, 900).of(a, 'x');
      return structuredClone({ ...run });
    };
    expect(traced(beside)).toEqual(traced(plain));
    expect(plain.project(600).assess(a).x).toBe('exact');
    expect(beside.project(600).assess(a)).toEqual(plain.project(600).assess(a));
  });
});

it('keeps a muted voice off lanes and leaves its channel on them', () => {
  const m = mix<Part, Pose>(KIT, { lanes: true });
  m.sync(0);
  const h = m.cue({ patch: ramp(100) });
  m.sync(10);
  m.probe(a);
  // Once cued into lanes that stand, and once qualified with them.
  for (const t of [20, 30]) {
    const q = m.cue({ patch: ramp(100), muted: true });
    m.sync(t);
    m.probe(a);
    const lane = (id: number) => m.describe().voices.find((v) => v.id === id)?.lane;
    expect(lane(q.id)).toEqual({ on: false, why: 'muted' });
    expect(lane(h.id)).toEqual({ on: true });
    m.cue({ patch: patch<Part, Pose>(0, () => ({ y: 1 }), { writes: ['y'] }) });
  }
});

it('says in an outline which voices are muted', () => {
  const m = mix<Part, Pose>(KIT);
  m.cue({ patch: ramp(1), muted: true });
  m.cue({ patch: ramp(1), muted: false });
  m.cue({ patch: ramp(1) });
  const said = m.describe().voices;
  expect(said.map((v) => v.muted)).toEqual([true, undefined, undefined]);
  expect(said.map((v) => 'muted' in v)).toEqual([true, false, false]);
});

it("mutes a whole blend by its spec, and a member's own `muted` stands over it", () => {
  const m = mix<Part, Pose>(KIT);
  const held = (x: number) => patch<Part, Pose>(0, () => ({ x }), { writes: ['x'] });
  m.sync(0);
  m.blend([{ patch: held(10) }, { patch: held(20), muted: false }], () => 0.5, { muted: true });
  m.sync(10);
  // Its weight in the blend is a half, and the channel folds at the weight of those that wrote it.
  expect(m.probe(a).x).toBeCloseTo(10);
  expect(m.describe().voices.map((v) => v.muted)).toEqual([true, undefined]);
});

it('keeps its channel off the GPU, where the CPU leaves it out', () => {
  const m = mix<C, P>(K);
  m.cue({ patch: wave, subjects: cells, loop: true, muted: true });
  m.sync(0);
  const e = elig(m);
  expect(e.voices).toEqual([]);
  expect(e.reasons.map((r) => r.why)).toEqual(['it is muted']);
  expect(e.channels.has('y')).toBe(false);
});

it('stays muted paged out and back, whether or not revive says so', async () => {
  for (const says of [true, false]) {
    const store = memoryStore();
    const spec = (muted: boolean): VoiceSpec<Part, Pose> => ({
      patch: ramp(100),
      as: { kind: 'ramp', data: null },
      ...(muted && { muted }),
    });
    const m = mix<Part, Pose>(KIT, {
      keyOf: (p) => p.id,
      history: { ms: 200, tape, store, revive: () => spec(says) },
    });
    m.sync(0);
    m.cue(spec(true));
    m.cue({ patch: patch<Part, Pose>(0, () => ({ y: 1 }), { writes: ['y'] }), loop: true });
    for (let t = 20; t <= 3000; t += 20) {
      m.sync(t);
      m.probe(a);
    }
    expect([...store.held.values()].some((p) => p.stream === 'voice')).toBe(true);
    await m.prepare(500);
    m.seek(500);
    expect(m.voices()).toHaveLength(2);
    expect(m.probe(a)).toMatchObject({ x: 0, y: 1 });
    expect(m.describe().voices[0]?.muted).toBe(true);
  }
});
