import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Patch } from '../../../src/types.js';
import { curve } from '../../../src/values/motion/easing/easing.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';

interface Pose {
  x: number;
  p: number[];
}
const K = kit<Pose>({ x: sum(), p: vec(2, sum()) });
interface Part {
  id: string;
}

// Fine-stepped RK4 of m·x'' = −k(x − to) − c·x', the reference the closed form must match.
function integrate(k: number, c: number, x0: number, v0: number, to: number, ms: number): number {
  let x = x0;
  let v = v0;
  const h = 1e-5;
  const f = (xx: number, vv: number) => -k * (xx - to) - c * vv;
  for (let t = 0; t < ms / 1000 - 1e-12; t += h) {
    const k1x = v;
    const k1v = f(x, v);
    const k2x = v + (h / 2) * k1v;
    const k2v = f(x + (h / 2) * k1x, v + (h / 2) * k1v);
    const k3x = v + (h / 2) * k2v;
    const k3v = f(x + (h / 2) * k2x, v + (h / 2) * k2v);
    const k4x = v + h * k3v;
    const k4v = f(x + h * k3x, v + h * k3v);
    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return x;
}

const playTo = (s: ReturnType<typeof spring<Part, Pose>>, every: number, until: number) => {
  const m = mix<Part, Pose>(K);
  m.cue({ patch: s });
  const a = { id: 'a' };
  for (let t = 0; t < until; t += every) {
    m.sync(t);
    m.probe(a);
  }
  m.sync(until);
  return { m, a, x: m.probe(a).x };
};

describe('spring', () => {
  for (const [name, k, c] of [
    ['under-damped', 180, 12],
    ['critically damped', 100, 20],
    ['over-damped', 100, 50],
  ] as const) {
    it(`matches a fine numerical solution when ${name}`, () => {
      for (const ms of [50, 150, 300, 700]) {
        const s = spring<Part, Pose>('x', {
          from: 0,
          to: 100,
          stiffness: k,
          damping: c,
          settle: 0,
        });
        expect(playTo(s, 16, ms).x).toBeCloseTo(integrate(k, c, 0, 0, 100, ms), 6);
      }
    });
  }

  it('lands in the same place at any frame rate', () => {
    const at = (fps: number) =>
      playTo(
        spring<Part, Pose>('x', { from: 0, to: 100, stiffness: 180, damping: 12 }),
        1000 / fps,
        300,
      ).x;
    const exact = at(240);
    for (const fps of [144, 120, 60, 30, 24]) expect(at(fps)).toBeCloseTo(exact, 9);
  });

  it('keeps position and velocity through a retarget, so the curve does not kink', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100, stiffness: 180, damping: 12, settle: 0 });
    const { m, a } = playTo(s, 16, 100);
    const before = s.read(a) as { value: number; velocity: number };
    expect(before.velocity).toBeGreaterThan(100);
    s.to(a, -50);
    m.sync(100.0001);
    m.probe(a);
    const after = s.read(a) as { value: number; velocity: number };
    expect(after.value).toBeCloseTo(before.value, 2);
    expect(after.velocity).toBeCloseTo(before.velocity, 0);
    m.sync(4000);
    expect(m.probe(a).x).toBeCloseTo(-50, 3);
  });

  it('a retarget at a stated time lands the same however the frames fall', () => {
    const run = (every: number) => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100, stiffness: 180, damping: 12 });
      s.to({ id: 'unused' }, 0);
      const m = mix<Part, Pose>(K);
      m.cue({ patch: s });
      const a = { id: 'a' };
      s.to(a, -50, 120);
      for (let t = 0; t < 400; t += every) {
        m.sync(t);
        m.probe(a);
      }
      m.sync(400);
      return m.probe(a).x;
    };
    const exact = run(5);
    for (const every of [7, 16.7, 33.3, 41]) expect(run(every)).toBeCloseTo(exact, 9);
  });

  it('springs each axis of a vector on its own', () => {
    const s = spring<Part, Pose, number[]>('p', { from: [0, 10], to: [100, 10], settle: 0 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: s });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(200);
    const [x, y] = m.probe(a).p as number[];
    expect(x).toBeCloseTo(integrate(170, 26, 0, 0, 100, 200), 6);
    expect(y).toBe(10);
  });

  it('settles onto its target exactly, so the mix sees rest', () => {
    const s = spring<Part, Pose>('x', { from: 1, to: 0 });
    const { m, a } = playTo(s, 16, 3000);
    expect(m.probe(a).x).toBe(0);
    expect(m.atRest(a)).toBe(true);
  });

  it('a push changes velocity mid-flight and keeps the target', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 0, settle: 0 });
    const { m, a } = playTo(s, 16, 100);
    s.push(a, 500);
    m.sync(100.0001);
    m.probe(a);
    expect((s.read(a) as { velocity: number }).velocity).toBeCloseTo(500, 0);
    m.sync(3000);
    expect(m.probe(a).x).toBeCloseTo(0, 3);
  });
});

describe('glide', () => {
  it('comes to rest velocity · ms past where it was released', () => {
    const g = glide<Part, Pose>('x', { from: 10, velocity: 400, ms: 250 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: g });
    const a = { id: 'a' };
    m.sync(0);
    expect(m.probe(a).x).toBe(10);
    m.sync(5000);
    expect(m.probe(a).x).toBeCloseTo(10 + 400 * 0.25, 6);
  });

  it('starts at the velocity it was given, and a push continues from where it is', () => {
    const g = glide<Part, Pose>('x', { from: 0, velocity: 400, ms: 250, settle: 0 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: g });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    expect((g.read(a, 0) as { velocity: number }).velocity).toBeCloseTo(400, 9);
    m.sync(100);
    const there = m.probe(a).x;
    g.push(a, -200);
    m.sync(100.0001);
    expect(m.probe(a).x).toBeCloseTo(there, 2);
    m.sync(5000);
    expect(m.probe(a).x).toBeCloseTo(there - 200 * 0.25, 3);
  });
});

describe('a glide with bounds', () => {
  // Fine-stepped reference: friction until x passes `edge`, then a critically damped spring to it.
  function bounced(x0: number, v0: number, tau: number, k: number, edge: number, ms: number) {
    let x = x0;
    let v = v0;
    let springing = false;
    const h = 1e-6;
    for (let t = 0; t < ms / 1000 - 1e-12; t += h) {
      if (!springing && (x - edge) * Math.sign(v0) >= 0) springing = true;
      const a = springing ? -k * (x - edge) - 2 * Math.sqrt(k) * v : -v / tau;
      v += a * h;
      x += v * h;
    }
    return x;
  }

  const play = (g: Patch<Part, Pose, void>, times: number[], lanes = true) => {
    const m = mix<Part, Pose>(K, { lanes });
    m.cue({ patch: g });
    const a = { id: 'a' };
    return times.map((t) => {
      m.sync(t);
      return m.probe(a).x;
    });
  };
  const times = [0, 50, 120, 300, 700, 1500, 5000];

  it('coasts as a glide without them where it comes to rest inside', () => {
    const opts = { from: 10, velocity: 400, ms: 250, settle: 0 };
    const free = play(glide<Part, Pose>('x', opts), times);
    const held = play(glide<Part, Pose>('x', { ...opts, bounds: [0, 200] }), times);
    for (let i = 0; i < times.length; i++) expect(Object.is(held[i], free[i])).toBe(true);
  });

  it('springs back to the edge a coast crosses, from where and as fast as it crosses', () => {
    const g = glide<Part, Pose>('x', {
      from: 0,
      velocity: 1000,
      ms: 325,
      bounds: [0, 200],
      stiffness: 170,
      settle: 0,
    });
    const xs = play(g, [100, 400, 800, 10_000]);
    expect(xs[0]).toBeCloseTo(bounced(0, 1000, 0.325, 170, 200, 100), 2);
    expect(xs[1]).toBeCloseTo(bounced(0, 1000, 0.325, 170, 200, 400), 2);
    expect(xs[1] as number).toBeGreaterThan(200);
    expect(xs[2]).toBeCloseTo(bounced(0, 1000, 0.325, 170, 200, 800), 2);
    expect(xs[3]).toBeCloseTo(200, 6);
  });

  it('crosses the edge with no jump in where it is or how fast it moves', () => {
    const g = glide<Part, Pose>('x', { from: 0, velocity: 1000, ms: 325, bounds: [0, 200] });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: g });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    const cross = -325 * Math.log(1 - 200 / 325);
    const before = g.read(a, cross - 1e-6) as { value: number; velocity: number };
    const after = g.read(a, cross + 1e-6) as { value: number; velocity: number };
    expect(before.value).toBeCloseTo(200, 3);
    expect(after.value).toBeCloseTo(200, 3);
    expect(after.velocity).toBeCloseTo(before.velocity, 2);
  });

  it('springs back at once when let go past an edge, as a critically damped spring', () => {
    const k = 300;
    const g = glide<Part, Pose>('x', { from: -60, bounds: [0, 500], stiffness: k, settle: 0 });
    const s = spring<Part, Pose>('x', {
      from: -60,
      to: 0,
      stiffness: k,
      damping: 2 * Math.sqrt(k),
      settle: 0,
    });
    const held = play(g, times);
    const sprung = play(s, times);
    for (let i = 0; i < times.length; i++) expect(held[i]).toBeCloseTo(sprung[i] as number, 9);
  });

  it('coasts back inside, with no spring, when let go past an edge fast enough inward', () => {
    const opts = { from: -50, velocity: 1000, ms: 325, settle: 0 };
    const free = play(glide<Part, Pose>('x', opts), times);
    const held = play(glide<Part, Pose>('x', { ...opts, bounds: [0, 1000] }), times);
    for (let i = 0; i < times.length; i++) expect(Object.is(held[i], free[i])).toBe(true);
  });

  it('leaves a subject set past an edge there until the next push', () => {
    const g = glide<Part, Pose>('x', { from: 0, bounds: [0, 100], settle: 0 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: g });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    g.set(a, 140);
    m.sync(2000);
    expect(m.probe(a).x).toBe(140);
    g.push(a, 0);
    m.sync(6000);
    expect(m.probe(a).x).toBeCloseTo(100, 6);
  });

  it('springs back from a set inside the bounds whose coast runs past an edge', () => {
    const g = glide<Part, Pose>('x', { from: 0, velocity: 2000, bounds: [0, 100], settle: 0 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: g });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    g.set(a, 10);
    m.sync(6000);
    expect(m.probe(a).x).toBeCloseTo(100, 6);
  });

  it('gives the same pose to the bit on lanes and off', () => {
    const make = () =>
      glide<Part, Pose>('x', { from: 0, velocity: 1500, bounds: [-20, 250], settle: 0 });
    const on = play(make(), times, true);
    const off = play(make(), times, false);
    for (let i = 0; i < times.length; i++) expect(Object.is(on[i], off[i])).toBe(true);
  });

  it('plays the same after a seek back past a push', () => {
    const g = glide<Part, Pose>('x', { from: 0, bounds: [0, 300], settle: 0 });
    const m = mix<Part, Pose>(K, { history: { ms: 5000 } });
    const h = m.cue({ patch: g });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    g.push(a, 3000);
    m.sync(600);
    const live = m.probe(a).x;
    m.sync(900);
    m.probe(a);
    h.seek(50);
    m.sync(1450);
    expect(m.probe(a).x).toBe(live);
  });

  it('bounds each axis, and each subject, on its own', () => {
    const g = glide<Part, Pose, number[]>('p', {
      from: [0, 0],
      velocity: (s) => (s.id === 'a' ? [1000, -1000] : [100, 100]),
      bounds: (s) =>
        s.id === 'a'
          ? [
              [-50, -80],
              [120, 400],
            ]
          : [
              [0, 0],
              [10, 10],
            ],
      settle: 0,
    });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: g });
    const a = { id: 'a' };
    const b = { id: 'b' };
    m.sync(0);
    m.probe(a);
    m.probe(b);
    m.sync(8000);
    const [ax, ay] = m.probe(a).p as number[];
    const [bx, by] = m.probe(b).p as number[];
    expect(ax).toBeCloseTo(120, 6);
    expect(ay).toBeCloseTo(-80, 6);
    expect(bx).toBeCloseTo(10, 6);
    expect(by).toBeCloseTo(10, 6);
    expect(g.bounds(b)).toEqual([
      [0, 0],
      [10, 10],
    ]);
  });

  it('reports its stiffness, and refuses bounds on the wrong number of axes', () => {
    const g = glide<Part, Pose>('x', { from: 0, ms: 200, settle: 0, bounds: [0, 1] });
    expect(g.motion).toEqual({ kind: 'glide', ms: 200, settle: 0, stiffness: 170 });
    expect(glide<Part, Pose>('x', { from: 0 }).bounds({ id: 'a' })).toBeUndefined();
    const wrong = glide<Part, Pose, number[]>('p', { from: [0, 0], bounds: [[0], [1]] });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: wrong });
    m.sync(0);
    expect(() => m.probe({ id: 'a' })).toThrow(/as many axes/);
    expect(() => glide<Part, Pose>('x', { from: 0, stiffness: 0 })).toThrow(RangeError);
  });
});

describe('the motion form', () => {
  it('spring and glide are form motion, carrying their constants as data', () => {
    const s = spring<Part, Pose>('x', { to: 1, stiffness: 120, damping: 14 });
    expect(s.form).toBe('motion');
    expect(s.motion).toEqual({
      kind: 'spring',
      stiffness: 120,
      damping: 14,
      mass: 1,
      settle: 1e-4,
    });
    const g = glide<Part, Pose>('x', { from: 0, ms: 200, settle: 0 });
    expect(g.form).toBe('motion');
    expect(g.motion).toEqual({ kind: 'glide', ms: 200, settle: 0 });
  });

  it('seeked back past a retarget it kept history of, plays the stretch from before it', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const m = mix<Part, Pose>(K, { history: { ms: 5000 } });
    const h = m.cue({ patch: s });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(300);
    const before = m.probe(a).x;
    s.to(a, -50, 500);
    m.sync(1000);
    m.probe(a);
    h.seek(200);
    m.sync(1100);
    expect(m.probe(a).x).toBe(before);
  });

  it('replays a push made before its subject was first read where that read landed it, after a seek back before it', () => {
    for (const first of [48, 64]) {
      const s = spring<Part, Pose>('x', { from: 0, to: 100, stiffness: 180, damping: 12 });
      const m = mix<Part, Pose>(K, { history: { ms: 5000, tape }, stepMs: 4 });
      m.cue({ patch: s });
      const a = { id: 'a' };
      m.sync(0);
      m.sync(16);
      m.sync(32);
      s.push(a, 300);
      for (const t of [48, 64]) {
        m.sync(t);
        if (t >= first) m.probe(a);
      }
      const played = m.probe(a).x;
      m.seek(16);
      expect(m.project(64).probe(a).x).toBe(played);
      m.seek(64);
      expect(m.probe(a).x).toBe(played);
    }
  });

  it('lands a push made after a seek back to before its subject was first read at the next read', () => {
    const run = (back: boolean) => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100, stiffness: 180, damping: 12 });
      const m = mix<Part, Pose>(K, { history: { ms: 5000, tape }, stepMs: 4 });
      m.cue({ patch: s });
      const a = { id: 'a' };
      m.sync(0);
      m.sync(16);
      // The host's clock reads on from where it was: past the seek, its 64 is the mix's 32.
      let host = 0;
      if (back) {
        m.sync(32);
        m.sync(48);
        m.probe(a);
        m.seek(16);
        host = 32;
      }
      m.sync(host + 32);
      s.push(a, 300);
      m.sync(host + 48);
      m.sync(host + 64);
      expect(m.now).toBe(64);
      return m.probe(a).x;
    };
    expect(run(true)).toBe(run(false));
  });

  it("lands an untimed change on a subject the host skipped at the patch's latest frame", () => {
    const run = (change: (s: ReturnType<typeof spring<Part, Pose>>, b: Part) => void) => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100, stiffness: 180, damping: 12 });
      const m = mix<Part, Pose>(K);
      m.cue({ patch: s, stagger: (p) => (p.id === 'b' ? 30 : 0) });
      const a = { id: 'a' };
      const b = { id: 'b' };
      m.sync(0);
      m.probe(a);
      m.probe(b);
      m.sync(100);
      m.probe(a);
      change(s, b);
      m.sync(200);
      return m.probe(b).x;
    };
    const untimed = run((s, b) => s.to(b, -50));
    // The frame is 100, which is voice time 70 for a subject staggered 30.
    expect(untimed).toBe(run((s, b) => s.to(b, -50, 70)));
    expect(untimed).not.toBe(run((s, b) => s.to(b, -50, 170)));
  });

  it("reads with no time at the patch's latest frame, not the subject's last probe", () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: s });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(100);
    expect(s.read(a)).toEqual(s.read(a, 100));
    expect(s.read(a)).not.toEqual(s.read(a, 0));
  });

  it('applies an untimed change at the first read of a subject no frame has met', () => {
    const run = (change: (s: ReturnType<typeof spring<Part, Pose>>, a: Part) => void) => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100, stiffness: 180, damping: 12 });
      const m = mix<Part, Pose>(K);
      m.cue({ patch: s });
      const a = { id: 'a' };
      change(s, a);
      m.sync(0);
      m.probe({ id: 'other' });
      m.sync(150);
      m.probe(a);
      m.sync(300);
      return m.probe(a).x;
    };
    expect(run((s, a) => s.to(a, -50))).toBe(run((s, a) => s.to(a, -50, 150)));
  });

  it('reads nothing with no time given until a frame of its voice has met the subject', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const a = { id: 'a' };
    s.to(a, 50, 0);
    expect(s.read(a)).toBeUndefined();
    expect(s.read(a, 0)).toEqual({ value: 0, velocity: 0 });
  });

  for (const lanes of [false, true]) {
    it(`plays an untimed retarget made before a staggered subject starts, lanes ${lanes}`, () => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      const m = mix<Part, Pose>(K, { lanes });
      m.cue({ patch: s, stagger: (p) => (p.id === 'b' ? 500 : 0) });
      const a = { id: 'a' };
      const b = { id: 'b' };
      for (const t of [0, 100]) {
        m.sync(t);
        m.probe(a);
        m.probe(b);
      }
      s.to(b, -50);
      expect(s.read(b)).toBeUndefined();
      m.sync(600);
      m.probe(a);
      m.probe(b);
      m.sync(5000);
      expect(m.probe(b).x).toBe(-50);
    });

    it(`reads an untimed push the moment it is made, lanes ${lanes}`, () => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      const m = mix<Part, Pose>(K, { lanes });
      m.cue({ patch: s });
      const b = { id: 'b' };
      for (const t of [0, 100]) {
        m.sync(t);
        m.probe(b);
      }
      s.push(b, 2000);
      expect(s.read(b)?.velocity).toBe(2000);
      s.to(b, -10, 50);
      expect(s.read(b)?.velocity).toBe(2000);
      expect(s.read(b, 99)?.velocity).toBeLessThan(0);
    });
  }

  it('applies an untimed change and a later timed one in time order, not the order made', () => {
    const run = (untimedFirst: boolean) => {
      const g = glide<Part, Pose>('x', { from: 0, velocity: 300 });
      const m = mix<Part, Pose>(K);
      m.cue({ patch: g });
      const a = { id: 'a' };
      if (untimedFirst) g.push(a, 900);
      g.push(a, -500, 219);
      if (!untimedFirst) g.push(a, 900);
      const out: number[] = [];
      for (const t of [102, 308]) {
        m.sync(t);
        out.push(m.probe(a).x);
      }
      return out;
    };
    expect(run(false)).toEqual(run(true));
  });

  it('lets go of a mix the host dropped while it keeps the spring the mix played', async () => {
    setFlagsFromString('--expose_gc');
    const gc = runInNewContext('gc') as () => void;
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const ref = (() => {
      const m = mix<Part, Pose>(K);
      m.cue({ patch: s });
      m.sync(0);
      m.probe({ id: 'a' });
      return new WeakRef(m);
    })();
    for (let i = 0; i < 20 && ref.deref() !== undefined; i++) {
      await new Promise((r) => setTimeout(r, 0));
      gc();
    }
    expect(ref.deref()).toBeUndefined();
  });

  it('reads nothing with no time once the voice playing the subject is gone', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: s });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    expect(s.read(a)).toBeDefined();
    h.fade({ over: 0 });
    m.sync(116);
    m.probe(a);
    expect(s.read(a)).toBeUndefined();
    expect(s.read(a, 100)).toBeDefined();
  });

  it('forgets a subject the mix drops, so a string subject starts afresh', () => {
    const s = spring<string, Pose>('x', { from: 0, to: 100 });
    const m = mix<string, Pose>(K);
    m.cue({ patch: s });
    m.sync(0);
    m.probe('a');
    s.to('a', -50, 100);
    m.sync(200);
    const fresh = m.probe('b').x;
    expect(m.probe('a').x).not.toBe(fresh);
    m.drop('a');
    expect(s.read('a', 200)).toBeUndefined();
    expect(m.probe('a').x).toBe(fresh);
  });

  it('forgets a dropped subject on a patch that a voice not naming it still plays', () => {
    const s = spring<string, Pose>('x', { from: 0, to: 100 });
    const m = mix<string, Pose>(K);
    const a = m.cue({ patch: s, subjects: ['a'] });
    m.cue({ patch: s, subjects: ['b'] });
    m.sync(0);
    m.probe('a');
    m.probe('b');
    m.sync(50);
    a.fade({ over: 0 });
    m.sync(66);
    m.probe('b');
    expect(s.read('a', 66)).toBeDefined();
    expect(a.read('a', 66)).toEqual(s.read('a', 66));
    expect(a.read('b', 66)).toBeUndefined();
    m.drop('a');
    expect(s.read('a', 66)).toBeUndefined();
    expect(a.read('a', 66)).toBeUndefined();
  });

  it('forgets a dropped subject the host retargeted on a patch no voice played for it', () => {
    const s = spring<string, Pose>('x', { from: 0, to: 100 });
    const m = mix<string, Pose>(K);
    m.cue({ patch: s, subjects: ['b'] });
    m.sync(0);
    m.probe('b');
    s.to('a', 5, 100);
    expect(s.read('a', 50)).toBeDefined();
    m.drop('a');
    expect(s.read('a', 50)).toBeUndefined();
  });

  it('refuses a retarget or push on another number of axes, leaving the subject as it was', () => {
    const run = (bad?: (s: ReturnType<typeof spring<Part, Pose, number[]>>, a: Part) => void) => {
      const s = spring<Part, Pose, number[]>('p', { from: [0, 0], to: [1, 2] });
      const m = mix<Part, Pose>(K);
      m.cue({ patch: s });
      const a = { id: 'a' };
      m.sync(0);
      m.probe(a);
      s.to(a, [5, 6], 100);
      if (bad) expect(() => bad(s, a)).toThrow(/same number of axes/);
      return [200, 400, 800].map((t) => {
        m.sync(t);
        return [...m.probe(a).p];
      });
    };
    const clean = run();
    expect(run((s, a) => s.to(a, [1, 2, 3]))).toEqual(clean);
    expect(run((s, a) => s.to(a, [5]))).toEqual(clean);
    expect(run((s, a) => s.push(a, [1, 2, 3]))).toEqual(clean);
    expect(run((s, a) => s.set(a, [1, 2, 3]))).toEqual(clean);
  });

  it('refuses a subject whose own start, target and velocity disagree on how many axes', () => {
    const s = spring<Part, Pose, number[]>('p', {
      from: (part) => (part.id === 'b' ? [0, 0] : [0, 0, 0]),
      to: [1, 2, 3],
    });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: s });
    m.sync(0);
    expect(() => m.probe({ id: 'b' })).toThrow(/same number of axes/);
    const v = spring<Part, Pose, number[]>('p', { to: [1, 2], velocity: [1, 2, 3] });
    const n = mix<Part, Pose>(K);
    n.cue({ patch: v });
    n.sync(0);
    expect(() => n.probe({ id: 'a' })).toThrow(/same number of axes/);
    const b = { id: 'b' };
    expect(() => s.to(b, [1, 2, 3])).toThrow(/same number of axes/);
    expect(s.read(b, 0)).toBeUndefined();
  });

  it('refuses subjects moving on different numbers of axes', () => {
    const s = spring<Part, Pose, number[]>('p', {
      to: (part) => (part.id === 'a' ? [1, 2] : [1, 2, 3]),
    });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: s });
    m.sync(0);
    m.probe({ id: 'a' });
    expect(() => m.probe({ id: 'b' })).toThrow(/same number of axes/);
  });

  it('refuses an array on a channel holding a number, and a number on one holding an array', () => {
    const m = mix<Part, Pose>(K);
    // @ts-expect-error: the types refuse it too; this reaches the run-time refusal.
    const arrays = tween<Part, Pose, number[]>('x', { from: [0], to: [1], ms: 100 });
    expect(() => m.cue({ patch: arrays })).toThrow(/channel x holds a number/);
    // @ts-expect-error: as above.
    const number = tween<Part, Pose, number>('p', { from: 0, to: 1, ms: 100 });
    expect(() => m.cue({ patch: number })).toThrow(/channel p holds an array/);
    expect(m.voices()).toHaveLength(0);
  });

  it("refuses a subject whose own value is the wrong kind for its channel on that subject's first sample", () => {
    const s = spring<Part, Pose, number | number[]>('x' as never, {
      to: (part) => (part.id === 'b' ? [1] : 1),
    });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: s });
    m.sync(0);
    expect(m.probe({ id: 'a' }).x).toBeTypeOf('number');
    expect(() => m.probe({ id: 'b' })).toThrow(/channel x holds a number/);
  });

  it('refuses a patch cued on a channel holding a number in one mix and an array in another', () => {
    const s = spring<Part, Pose, number>('x', { to: 1 });
    mix<Part, Pose>(K).cue({ patch: s });
    const other = mix(kit<{ x: number[] }>({ x: vec(1, sum()) }));
    expect(() => other.cue({ patch: s as never })).toThrow(/channel x holds an array/);
  });
});

describe('tween', () => {
  const ease = curve('ease-out');
  const play = (every: number, until: number) => {
    const t = tween<Part, Pose>('x', { from: 10, to: 110, ms: 400, ease: 'ease-out' });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: t });
    const a = { id: 'a' };
    for (let at = 0; at < until; at += every) {
      m.sync(at);
      m.probe(a);
    }
    m.sync(until);
    return { t, m, a, x: m.probe(a).x };
  };

  it('lands where the closed form says at any frame rate', () => {
    for (const at of [0, 50, 150, 333, 399]) {
      const want = 10 + 100 * ease(at / 400);
      for (const every of [1, 16, 33, 100]) expect(play(every, at).x).toBeCloseTo(want, 9);
    }
  });

  it('ends exactly at to, and the mix sees rest when to is the rest', () => {
    const { t, a, x } = play(16, 400);
    expect(x).toBe(110);
    expect(t.read(a)).toEqual({ value: 110, velocity: 0 });
    const home = tween<Part, Pose>('x', { from: 1, to: 0, ms: 300 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: home });
    const b = { id: 'b' };
    for (let at = 0; at <= 320; at += 16) {
      m.sync(at);
      m.probe(b);
    }
    expect(m.probe(b).x).toBe(0);
    expect(m.atRest(b)).toBe(true);
  });

  it('reads its velocity from the slope of its easing', () => {
    const lin = tween<Part, Pose>('x', { from: 0, to: 100, ms: 200, ease: 'linear' });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: lin });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    expect((lin.read(a) as { velocity: number }).velocity).toBeCloseTo(500, 6);
  });

  it('retargets from where a subject is, over the full ms again', () => {
    const t = tween<Part, Pose>('x', { from: 0, to: 100, ms: 200, ease: 'linear' });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: t });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(100);
    expect(m.probe(a).x).toBeCloseTo(50, 9);
    t.to(a, -50);
    m.sync(200);
    expect(m.probe(a).x).toBeCloseTo(0, 9);
    m.sync(300);
    expect(m.probe(a).x).toBe(-50);
  });

  it('divides in milliseconds, so a point a whole fraction of the way lands exactly', () => {
    for (const lanes of [false, true]) {
      const t = tween<Part, Pose>('x', { from: 0, to: 100, ms: 200, ease: 'linear' });
      const m = mix<Part, Pose>(K, { lanes });
      m.cue({ patch: t });
      const a = { id: 'a' };
      m.sync(0);
      m.probe(a);
      m.sync(150);
      expect(m.probe(a).x).toBe(75);
      const c = tween<Part, Pose>('x', { from: 0, to: 255, ms: 400, ease: 'linear' });
      const n = mix<Part, Pose>(K, { lanes });
      n.cue({ patch: c, subjects: [a] });
      n.sync(0);
      n.probe(a);
      n.sync(100);
      expect(n.probe(a).x).toBe(63.75);
      n.sync(400);
      expect(n.probe(a).x).toBe(255);
    }
  });

  it('takes ms per subject, asked again each time a stretch starts', () => {
    let slow = 200;
    const t = tween<Part, Pose>('x', {
      from: 0,
      to: 100,
      ms: (s) => (s.id === 'a' ? 100 : slow),
      ease: 'linear',
    });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: t });
    const a = { id: 'a' };
    const b = { id: 'b' };
    m.sync(0);
    m.probe(a);
    m.probe(b);
    m.sync(50);
    expect(m.probe(a).x).toBeCloseTo(50, 9);
    expect(m.probe(b).x).toBeCloseTo(25, 9);
    slow = 400;
    t.to(b, 0);
    m.sync(250);
    expect(m.probe(b).x).toBeCloseTo(12.5, 9);
    expect(m.probe(a).x).toBe(100);
    const bad = tween<Part, Pose>('x', { from: 0, to: 1, ms: () => -1 });
    const n = mix<Part, Pose>(K);
    n.cue({ patch: bad });
    n.sync(0);
    expect(() => n.probe(a)).toThrow('tween ms must be finite and above 0, got -1');
  });

  it('takes from and to per subject, on every axis', () => {
    const t = tween<Part, Pose, number[]>('p', {
      from: (s) => (s.id === 'a' ? [0, 0] : [10, 10]),
      to: [20, -20],
      ms: 100,
      ease: 'linear',
    });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: t });
    m.sync(0);
    const a = { id: 'a' };
    const b = { id: 'b' };
    m.probe(a);
    m.probe(b);
    m.sync(50);
    expect(m.probe(a).p).toEqual([10, -10]);
    expect(m.probe(b).p).toEqual([15, -5]);
  });

  it('honors the voice rate', () => {
    const t = tween<Part, Pose>('x', { from: 0, to: 100, ms: 200, ease: 'linear' });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: t, rate: 2 });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(50);
    expect(m.probe(a).x).toBeCloseTo(50, 9);
  });

  it('reads back through a projection', () => {
    const t = tween<Part, Pose>('x', { from: 0, to: 100, ms: 400, ease: 'ease-out' });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: t });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    expect(m.project(200).probe(a).x).toBeCloseTo(100 * ease(0.5), 9);
  });

  it('has no push', () => {
    expect('push' in tween<Part, Pose>('x', { from: 0, to: 1, ms: 10 })).toBe(false);
  });
});

describe('a subject faded out of a motion voice', () => {
  it('comes back on `to`, met afresh from `from`', () => {
    const froms: string[] = [];
    const t = tween<Part, Pose>('x', {
      from: (s) => {
        froms.push(s.id);
        return 40;
      },
      to: (s) => (s.id === 'a' ? 100 : 40),
      ms: 100,
      ease: 'linear',
    });
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: t });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(50);
    expect(m.probe(a).x).toBeCloseTo(70, 9);
    h.fade({ subject: a, over: 0 });
    m.sync(60);
    expect(m.probe(a).x).toBe(0);
    expect(t.read(a)).toBeUndefined();
    m.sync(300);
    t.to(a, 0);
    m.sync(316);
    // Its first stretch began at voice time 0 and is long over, so the new one leaves from 100,
    // at the call.
    expect(m.probe(a).x).toBeCloseTo(84, 9);
    m.sync(366);
    expect(m.probe(a).x).toBeCloseTo(34, 9);
    expect(froms).toEqual(['a', 'a']);
  });

  it('is retargeted from the `to` call, whenever it is next probed, as one never faded is', () => {
    const read = (faded: boolean, lanes: boolean, probeAt: number) => {
      const t = tween<Part, Pose>('x', { from: 0, to: 1, ms: 300 });
      const m = mix<Part, Pose>(K, { lanes });
      const h = m.cue({ patch: t });
      const a = { id: 'a' };
      m.sync(0);
      m.probe(a);
      if (faded) h.fade({ subject: a, over: 0 });
      m.sync(450);
      if (!faded) m.probe(a);
      h.to(a, 0.6);
      for (let now = 466; now < probeAt; now += 16) m.sync(now);
      m.sync(probeAt);
      return m.probe(a).x;
    };
    for (const lanes of [true, false]) {
      const never = read(false, lanes, 500);
      expect(read(true, lanes, 500), `lanes ${lanes}`).toBeCloseTo(never, 9);
      expect(never).not.toBe(1);
      expect(read(true, lanes, 600), `lanes ${lanes}`).toBeCloseTo(read(false, lanes, 600), 9);
    }
  });

  it('retargeted inside its stagger waits for its first read, as a subject never met does', () => {
    const t = tween<Part, Pose>('x', { from: 0, to: 100, ms: 100, ease: 'linear' });
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: t, stagger: () => 200 });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    h.fade({ subject: a, over: 0 });
    m.sync(100);
    h.to(a, 0);
    m.sync(400);
    expect(m.probe(a).x).toBe(100);
    m.sync(450);
    expect(m.probe(a).x).toBeCloseTo(50, 9);
  });
});

describe('steps that jump at the start', () => {
  it('have taken their first step at 0, as CSS does, and end on 1', () => {
    const c = curve({ steps: 4, jump: 'start' });
    expect([0, 0.1, 0.25, 0.5, 0.99, 1].map(c)).toEqual([0.25, 0.25, 0.5, 0.75, 1, 1]);
    const e = curve({ steps: 4 });
    expect([0, 0.1, 0.25, 0.5, 0.99, 1].map(e)).toEqual([0, 0, 0.25, 0.5, 0.75, 1]);
  });
});

it('reports zero velocity just before a stepped tween jumps', () => {
  const a = { id: 'eased-tween' };
  const move = tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: { steps: 2 } });
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: move, subjects: [a] });
  m.probe(a);
  expect(h.read(a, 499.95)).toEqual({ value: 0, velocity: 0 });
  expect(h.read(a, 500)).toEqual({ value: 50, velocity: 0 });
});

it('does not land a tween that crosses its goal and overshoots before the end', () => {
  const a = { id: 'eased-tween' };
  const move = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ms: 1000,
    ease: { linear: [0, [1, 0.5], [1.2, 0.75], 1] },
  });
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: move, subjects: [a] });
  m.probe(a);
  m.sync(500);
  expect(m.probe(a).x).toBe(100);
  expect(h.landed).toBe(false);
  m.sync(750);
  expect(m.probe(a).x).toBeCloseTo(120);
  expect(h.landed).toBe(false);
  m.sync(1000);
  expect(m.probe(a).x).toBe(100);
  expect(h.landed).toBe(true);
});

it.each(['set first', 'retarget first'] as const)(
  'releases backdated edits before the first change from the initial pose, %s',
  (order) => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    const a = { id: 'a' };
    const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    m.cue({ patch: p });
    m.sync(0);
    m.probe(a);
    if (order === 'set first') p.set(a, 20, -50);
    else p.to(a, 100, -50);
    m.sync(10);
    m.probe(a);
    if (order === 'set first') p.to(a, 100, -100);
    else p.set(a, 20, -100);
    const expected = order === 'set first' ? 25 : 15;
    expect(p.read(a, -75)?.value).toBeCloseTo(expected);
    m.sync(20);
    m.probe(a);
    expect(p.read(a, -75)?.value).toBeCloseTo(expected);
  },
);

it('leaves a first-read retarget waiting during explicit reads', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const a = { id: 'a' };
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.cue({ patch: p });
  m.sync(0);
  m.sync(20);
  p.to(a, 100);
  expect(p.read(a, 40)?.value).toBe(0);
  m.sync(50);
  expect(m.probe(a).x).toBe(0);
  expect(p.read(a, 40)?.value).toBe(0);
});

it('reflects through more than 256 crossings without stopping early', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const p = glide<Part, Pose>('x', {
    from: 0.5,
    velocity: 1000,
    bounds: [0, 1],
    edge: { reflect: 1 },
  });
  m.cue({ patch: p });
  m.sync(0);
  m.probe(a);
  const sample = p.read(a, 600);
  expect(Math.abs(sample?.velocity as number)).toBeCloseTo(1000 * Math.exp(-600 / 325));
  expect(p.read(a, 10000)?.value).toBeCloseTo(0.5);
});

describe('a reflecting glide read as it meets a wall', () => {
  const read = (
    from: number,
    velocity: number,
    bounds: [number, number],
    reflect: number,
    at: number,
  ) => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const p = glide<Part, Pose>('x', {
      from,
      velocity,
      ms: 1000,
      bounds,
      edge: { reflect },
      settle: 0,
    });
    m.cue({ patch: p });
    m.sync(0);
    m.probe(a);
    return p.read(a, at) as { value: number; velocity: number };
  };

  it('has turned back from it, whichever wall it is', () => {
    const at = 1000 * Math.log(2);
    const low = read(0.3125, 1, [0, 0.3125], 0.625, at);
    expect(low.value).toBeCloseTo(0, 12);
    expect(low.velocity).toBeCloseTo(0.1953125, 12);
    const high = read(0, -1, [0, 0.3125], 0.625, at);
    expect(high.value).toBeCloseTo(0.3125, 12);
    expect(high.velocity).toBeCloseTo(-0.1953125, 12);
    // A hair before, it is still on its way there.
    expect(read(0.3125, 1, [0, 0.3125], 0.625, at - 1e-6).velocity).toBeCloseTo(-0.3125, 6);
    expect(read(0.3125, 1, [0, 0.3125], 0.625, at + 1e-6).velocity).toBeCloseTo(0.1953125, 6);
  });

  it('has turned back at every later one, as a walk from wall to wall does', () => {
    const ahead: unknown[] = [];
    for (const r of [0.5, 0.625, 0.9])
      for (const width of [0.03125, 0.09375, 1])
        for (const v0 of [0.5, 2, 7]) {
          // It turns at the upper wall at release. Crossing takes its width off the speed, under a
          // friction of 1 a second, and each wall keeps `r` of what is left.
          let speed = v0 * r;
          let left = 1;
          let toward = -1;
          for (let hit = 1; hit < 9 && speed > width; hit++) {
            left *= (speed - width) / speed;
            speed = (speed - width) * r;
            toward = -toward;
            const at = -1000 * Math.log(left);
            const wall = toward > 0 ? 0 : width;
            const met = read(width, v0, [0, width], r, at);
            expect(met.value).toBeCloseTo(wall, 9);
            if (met.value === wall && Math.sign(met.velocity) !== toward)
              ahead.push([r, width, v0, hit]);
            const later = read(width, v0, [0, width], r, at + 1e-6);
            expect(later.velocity).toBeCloseTo(toward * speed, 6);
          }
        }
    expect(ahead).toEqual([]);
  });
});

it('holds an unprobed subject’s retarget until a sleeping mix wakes', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const b = { id: 'b' };
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.cue({ patch: p });
  m.sync(0);
  m.probe(a);
  m.sync(1000);
  m.probe(a);
  expect(m.inert).toBe(true);
  p.to(b, 10);
  expect(m.probe(b).x).toBe(0);
  m.sync(2000);
  expect(m.probe(b).x).toBe(0);
  m.sync(2050);
  expect(m.probe(b).x).toBeCloseTo(5);
});

it('notifies a wake listener after an explicit motion write was queued', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.cue({ patch: p });
  m.sync(0);
  m.probe(a);
  m.sync(1000);
  m.probe(a);
  expect(m.inert).toBe(true);
  let observed: number | number[] | undefined;
  m.onWake(() => {
    observed = p.read(a, 1000)?.value;
  });
  p.set(a, 20, 1000);
  expect(observed).toBe(20);
});

it('projects sleeping sets in call order when waking gives them the same time', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  const h = m.cue({ patch: p });
  m.sync(0);
  m.probe(a);
  m.sync(1000);
  m.probe(a);
  expect(m.inert).toBe(true);
  p.set(a, 10);
  h.seek(500);
  p.set(a, 20);
  expect(m.project(2000).probe(a).x).toBe(20);
  m.sync(2000);
  expect(m.probe(a).x).toBe(20);
});

it('keeps a sleeping set out of live probes and direct reads until the wake sync', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = { id: 'a' };
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: p });
  m.probe(a);
  m.sync(1000);
  expect(m.inert).toBe(true);
  p.set(a, 50);
  expect(p.read(a)?.value).toBe(0);
  expect(m.probe(a).x).toBe(0);
  expect(p.read(a)?.value).toBe(0);
  m.sync(2000);
  expect(m.probe(a).x).toBe(50);
});

it('keeps a subject’s first run when its duration callback retargets it', () => {
  const a = { id: 'a' };
  let nested = false;
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 0,
    ease: 'linear',
    ms: () => {
      if (!nested) {
        nested = true;
        p.to(a, 20, 80);
      }
      return 100;
    },
  });
  p.to(a, 30, 200);
  expect(p.read(a, 100)?.value).toBeCloseTo(4);
});

it('reads a held pre-start value with zero velocity', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: p });
  m.probe(a);
  expect(p.read(a, -20)).toEqual({ value: 0, velocity: 0 });
  expect(p.read(a, -10)).toEqual({ value: 0, velocity: 0 });
  expect(p.read(a, 10)).toEqual({ value: 1, velocity: 100 });
});

it('keeps ticking after a handle seek before a committed retarget', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 5000 } });
  const a = { id: 'a' };
  const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 });
  const h = m.cue({ patch: p });
  m.sync(0);
  m.probe(a);
  p.to(a, 20, 500);
  m.sync(1000);
  expect(m.probe(a).x).toBe(20);
  h.seek(200);
  m.sync(1016);
  expect(m.probe(a).x).toBe(10);
  expect(h.landed).toBe(true);
  expect(m.inert).toBe(false);
  m.sync(1370);
  expect(m.probe(a).x).toBeGreaterThan(10);
});

it('rests a paused tween at its current pose and wakes when its clock resumes', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000, ease: 'linear' });
  const h = m.cue({ patch: p });
  m.sync(0);
  m.probe(a);
  m.sync(500);
  expect(m.probe(a).x).toBe(5);
  h.rate = 0;
  m.sync(516);
  expect(m.probe(a).x).toBe(5);
  expect(h.landed).toBe(false);
  expect(m.inert).toBe(true);
  h.rate = 1;
  expect(m.inert).toBe(false);
});

it('stays awake as an owner rewinds toward a landed child’s ramp', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const owner = m.owns({});
  const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100, ease: 'linear' });
  const h = m.cue({ owner, patch: p });
  m.sync(0);
  m.probe(a);
  m.sync(120);
  expect(m.probe(a).x).toBe(10);
  h.ramp(0, 200);
  m.sync(450);
  expect(m.probe(a).x).toBe(10);
  owner.rate = -1;
  m.sync(466);
  expect(m.probe(a).x).toBe(10);
  expect(m.inert).toBe(false);
  m.sync(860);
  expect(m.probe(a).x).toBeLessThan(10);
});

it('asks for an unread staggered tween’s duration once per landsIn read', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  let reads = 0;
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 10,
    ms: () => {
      reads++;
      return 100;
    },
  });
  const h = m.cue({ patch: p, stagger: () => 50 });
  m.sync(0);
  m.probe(a);
  m.sync(70);
  reads = 0;
  expect(h.landsIn).toBeCloseTo(80);
  expect(reads).toBe(1);
});

it.each([false, true])(
  'reads a dependent motion at the projection cut (explicit time %s)',
  (explicit) => {
    const k = kit<{ x: number; y: number }>({ x: sum(), y: sum() });
    const m = mix<Part, { x: number; y: number }>(k, { lanes: false, history: { ms: 1000, tape } });
    const a = { id: 'a' };
    const lead = tween<Part, { x: number; y: number }>('x', {
      from: 0,
      to: 10,
      ms: 100,
      ease: 'linear',
    });
    m.cue({ patch: lead, subjects: [a] });
    m.cue({
      subjects: [a],
      patch: {
        form: 'fn',
        duration: 1000,
        writes: ['y'],
        at: (_phase, subject, setting) => ({
          y: Number(lead.read(subject, explicit ? setting.elapsed : undefined)?.value ?? -1),
        }),
      },
    });
    m.sync(0);
    m.probe(a);
    m.sync(50);
    const first = m.probe(a);
    expect(first).toEqual({ x: 5, y: 5 });
    m.sync(100);
    lead.set(a, 20, 40);
    expect(m.probe(a)).toEqual({ x: 14, y: 14 });
    expect(m.project(50).probe(a)).toEqual(first);
    lead.set(a, 30, 150);
    expect(m.project(160).probe(a)).toEqual({ x: 28, y: 28 });
    m.sync(110);
    m.drop(a);
    expect(m.project(50).probe(a)).toEqual(first);
  },
);
