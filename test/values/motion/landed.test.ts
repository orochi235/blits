import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  p: number[];
}
const K = kit<Pose>({ x: sum(), p: vec(2, sum()) });
interface Part {
  id: string;
}

describe("a handle's landed", () => {
  it('turns true once a spring lands on 1 in a sum kit, where the mix is not at rest', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: spring<Part, Pose>('x', { from: 0, to: 1 }) });
    const a = { id: 'a' };
    let t = 0;
    for (; t < 5000; t += 16) {
      m.sync(t);
      m.probe(a);
      if (h.landed) break;
    }
    expect(h.landed).toBe(true);
    expect(t).toBeGreaterThan(100);
    expect(m.probe(a).x).toBe(1);
    expect(m.atRest(a)).toBe(false);
    expect(h.state).toBe('live');
  });

  it('turns false again when the spring is sent somewhere else, and true once there', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 1 });
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: s });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(5000);
    m.probe(a);
    expect(h.landed).toBe(true);
    h.to(a, 3);
    expect(h.landed).toBe(false);
    m.sync(5016);
    m.probe(a);
    expect(h.landed).toBe(false);
    m.sync(10_000);
    m.probe(a);
    expect(h.landed).toBe(true);
  });

  it('waits on every subject the voice reaches', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({
      patch: glide<Part, Pose>('x', { from: 0, velocity: (s) => (s.id === 'a' ? 0 : 500) }),
    });
    const a = { id: 'a' };
    const b = { id: 'b' };
    m.sync(0);
    m.probe(a);
    m.probe(b);
    m.sync(100);
    m.probe(a);
    m.probe(b);
    expect(h.landed).toBe(false);
    m.sync(20_000);
    m.probe(a);
    m.probe(b);
    expect(h.landed).toBe(true);
  });

  it('is false for a voice playing no motion, and once done', () => {
    const m = mix<Part, Pose>(K);
    const plain = m.cue({ patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }) });
    const h = m.cue({ patch: spring<Part, Pose>('x', { to: 0 }) });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(16);
    m.probe(a);
    expect(plain.landed).toBe(false);
    expect(h.landed).toBe(true);
    h.fade({ over: 0 });
    m.sync(32);
    m.probe(a);
    expect(h.state).toBe('done');
    expect(h.landed).toBe(false);
  });
});

describe("settleBy: 'length'", () => {
  // The same spring with no settle, read for where it really is at each frame.
  const exact = { from: [0, 0], to: [1, 1], stiffness: 120, damping: 14, settle: 0 };

  it('lands once the distance left and the speed, each as one length, are within settle', () => {
    const settle = 0.01;
    for (const settleBy of ['axis', 'length'] as const) {
      const m = mix<Part, Pose>(K);
      const s = spring<Part, Pose, number[]>('p', { ...exact, settle, settleBy });
      const h = m.cue({ patch: s });
      const mr = mix<Part, Pose>(K);
      const ref = spring<Part, Pose, number[]>('p', exact);
      mr.cue({ patch: ref });
      const a = { id: 'a' };
      let landedAt = Number.NaN;
      let wantAt = Number.NaN;
      for (let t = 0; t < 5000 && Number.isNaN(landedAt); t += 4) {
        m.sync(t);
        m.probe(a);
        mr.sync(t);
        mr.probe(a);
        const r = ref.read(a) as { value: number[]; velocity: number[] };
        const far = r.value.map((x) => x - 1);
        const fast = r.velocity;
        const within =
          settleBy === 'length'
            ? Math.hypot(...far) <= settle && Math.hypot(...fast) <= settle
            : [...far, ...fast].every((d) => Math.abs(d) <= settle);
        if (within && Number.isNaN(wantAt)) wantAt = t;
        if (h.landed) landedAt = t;
      }
      expect(landedAt).toBe(wantAt);
    }
  });

  it('lands later than per axis on two axes moving alike', () => {
    const at = (settleBy: 'axis' | 'length') => {
      const m = mix<Part, Pose>(K);
      const h = m.cue({
        patch: spring<Part, Pose, number[]>('p', { ...exact, settle: 0.01, settleBy }),
      });
      const a = { id: 'a' };
      for (let t = 0; t < 5000; t += 1) {
        m.sync(t);
        m.probe(a);
        if (h.landed) return t;
      }
      return Number.NaN;
    };
    expect(at('length')).toBeGreaterThan(at('axis'));
  });

  it("stops a drift's start by its speed as one length", () => {
    const read = (settleBy: 'axis' | 'length') => {
      const s = spring<Part, Pose, number[]>('p', {
        from: [0, 0],
        to: [0, 0],
        velocity: [8e-5, 8e-5],
        stiffness: 0,
        damping: 0,
        settle: 1e-4,
        settleBy,
      });
      const m = mix<Part, Pose>(K);
      m.cue({ patch: s });
      const a = { id: 'a' };
      m.sync(0);
      m.probe(a);
      return (s.read(a) as { velocity: number[] }).velocity;
    };
    expect(read('axis')).toEqual([0, 0]);
    expect(read('length')).toEqual([8e-5, 8e-5]);
  });

  it('says so in its spec, and refuses a measure it does not know', () => {
    const s = spring<Part, Pose>('x', { to: 0, settleBy: 'length' });
    expect(s.motion).toMatchObject({ kind: 'spring', settleBy: 'length' });
    expect(spring<Part, Pose>('x', { to: 0 }).motion).not.toHaveProperty('settleBy');
    expect(() =>
      spring<Part, Pose>('x', { to: 0, settleBy: 'norm' as unknown as 'length' }),
    ).toThrow(RangeError);
  });
});

describe('landing queries through clock and subject changes', () => {
  const a = { id: 'a' };
  const b = { id: 'b' };

  it('leaves a previously landed tween when the clock reverses into it', () => {
    const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100, ease: 'linear' });
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [a] });
    m.sync(150);
    expect(m.probe(a).x).toBe(10);
    expect(h.landed).toBe(true);
    h.rate = -1;
    m.sync(250);
    expect(m.probe(a).x).toBeCloseTo(5);
    expect(h.landed).toBe(false);
  });

  it('checks an earlier settled stretch when seeking with state kept', () => {
    const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 });
    const m = mix<Part, Pose>(K, { history: { ms: 1000 } });
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [a] });
    m.probe(a);
    m.sync(500);
    h.to(a, 20, 500);
    m.probe(a);
    m.sync(700);
    expect(m.probe(a).x).toBe(20);
    h.seek(300, { state: 'keep' });
    expect(m.probe(a).x).toBe(10);
    expect(h.landed).toBe(true);
  });

  it('waits for an unread spring rewound into its stagger', () => {
    const m = mix<Part, Pose>(K);
    const b = { id: 'later' };
    m.sync(0);
    const h = m.cue({
      patch: spring('x', { from: 0, to: 1 }),
      subjects: [a, b],
      stagger: (subject) => (subject === b ? 100 : 0),
    });
    m.probe(b);
    m.sync(150);
    h.rate = -1;
    m.sync(201);
    expect(h.landed).toBe(false);
    expect(h.landsIn).toBe(0);
  });

  it('bounds the wait for a drift by the next retained stop after seeking back', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000 } });
    const p = spring<Part, Pose>('x', { from: 0, to: 0, velocity: 1, stiffness: 0, damping: 0 });
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [a] });
    m.probe(a);
    p.push(a, 0, 200);
    p.push(a, 0, 300);
    m.sync(350);
    m.probe(a);
    h.seek(100, { state: 'keep' });
    expect(h.landed).toBe(false);
    expect(h.landsIn).toBe(100);
  });

  it('rechecks a spring if it moves out of its settle tolerance', () => {
    const m = mix<Part, Pose>(K);
    const p = spring<Part, Pose>('x', { from: 0, to: 1, stiffness: 100, damping: 0.01, settle: 1 });
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [a] });
    expect(m.probe(a).x).toBe(1);
    expect(h.landed).toBe(true);
    m.sync(50);
    expect(m.probe(a).x).toBeLessThan(1);
    expect(h.landed).toBe(false);
  });

  it('ignores changes to a subject outside the voice', () => {
    const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 });
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [a] });
    m.sync(150);
    m.probe(a);
    p.to(b, 20);
    expect(h.landed).toBe(true);
    expect(h.landsIn).toBe(0);
  });

  it('gives a pending change priority over another subject’s infinite wait', () => {
    const m = mix<Part, Pose>(K);
    const p = spring<Part, Pose>('x', {
      from: 0,
      to: 0,
      stiffness: 0,
      damping: 0,
      velocity: 1,
    });
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [a, b] });
    m.sync(100);
    m.probe(a);
    m.probe(b);
    expect(h.landsIn).toBe(Infinity);
    p.push(b, 0, 200);
    expect(h.landsIn).toBe(0);
  });

  it.each([
    ['linear plateau', { linear: [0, 1, 1] }, 0, 75, 10, true],
    ['rounded step', { steps: 3, jump: 'start' } as const, 0, 100 * (2 / 3), 20 / 3, false],
    ['stationary tween', 'linear' as const, 10, 25, 10, true],
  ] as const)(
    'reports landing from the sampled stretch for %s',
    (_name, ease, from, time, value, landed) => {
      const m = mix<Part, Pose>(K);
      m.sync(0);
      const h = m.cue({ patch: tween('x', { from, to: 10, ms: 100, ease }), subjects: [a] });
      m.probe(a);
      m.sync(time);
      expect(m.probe(a).x).toBeCloseTo(value);
      expect(h.landed).toBe(landed);
      if (landed) expect(h.landsIn).toBe(0);
    },
  );

  it.each([
    [[0, [1, 0.5, 1.05], [0.8, 1.2]], 500],
    [[0, [1, 1.2], [1, 1.4]], 1000],
  ] as const)('lands within the tween pass with linear stops %j', (linear, at) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({
      patch: tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000, ease: { linear } }),
      subjects: [a],
    });
    m.probe(a);
    m.sync(at - 1);
    expect(h.landsIn).toBeCloseTo(1);
    expect(h.landed).toBe(false);
    m.sync(at);
    expect(m.probe(a).x).toBe(10);
    expect(h.landsIn).toBe(0);
    expect(h.landed).toBe(true);
  });

  it('lands at the final plateau of steps with jump-start', () => {
    const m = mix<Part, Pose>(K);
    const p = tween<Part, Pose>('x', {
      from: 0,
      to: 10,
      ms: 1000,
      ease: { steps: 2, jump: 'start' },
    });
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [a] });
    m.sync(250);
    expect(m.probe(a).x).toBe(5);
    expect(h.landsIn).toBe(250);
    m.sync(500);
    expect(m.probe(a).x).toBe(10);
    expect(h.landed).toBe(true);
  });
});

it.each([undefined, 'stop', { reflect: 0 }, { reflect: 0.5 }] as const)(
  'does not land a zero-settle glide released at rest inside bounds (%j)',
  (edge) => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const h = m.cue({
      patch: glide<Part, Pose>('x', { from: 50, velocity: 0, settle: 0, bounds: [0, 100], edge }),
    });
    m.sync(0);
    m.probe(a);
    expect(h.landed).toBe(false);
  },
);

it('lands a zero-settle vector when its moving axis stops at a wall', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const h = m.cue({
    patch: glide<Part, Pose, number[]>('p', {
      from: [50, 50],
      velocity: [1000, 0],
      ms: 1000,
      bounds: [
        [0, 0],
        [100, 100],
      ],
      edge: 'stop',
      settle: 0,
    }),
  });
  m.sync(0);
  m.probe(a);
  expect(h.landed).toBe(false);
  m.sync(100);
  m.probe(a);
  expect(h.landed).toBe(true);
  h.seek(0);
  m.sync(100);
  m.probe(a);
  expect(h.landed).toBe(false);
});

it.each([false, true])(
  'sleeps only if an undamped orbit stays within tolerance (in phase=%s)',
  (inPhase) => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const h = m.cue({
      patch: spring<Part, Pose, number[]>('p', {
        from: [0.8, 0],
        to: [0, 0],
        velocity: inPhase ? [0.8, 0] : [0, 0.8],
        stiffness: 1,
        mass: 1,
        damping: 0,
        settle: 1,
        settleBy: 'length',
      }),
    });
    m.sync(0);
    m.probe(a);
    expect(h.landed).toBe(true);
    expect(m.inert).toBe(!inPhase);
  },
);
