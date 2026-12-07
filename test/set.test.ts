import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { glide, spring, tween } from '../src/values/motion/motion.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };

describe('set', () => {
  for (const lanes of [false, true]) {
    it(`puts a glide where it says and lets it coast on at its velocity, lanes ${lanes}`, () => {
      const g = glide<typeof a, Pose>('x', { from: 0, velocity: 400, ms: 250, settle: 0 });
      const m = mix<typeof a, Pose>(K, { lanes });
      m.cue({ patch: g });
      m.sync(0);
      m.probe(a);
      m.sync(100);
      m.probe(a);
      const v = g.read(a)?.velocity as number;
      g.set(a, 1000);
      expect(g.read(a)?.value).toBe(1000);
      expect(g.read(a)?.velocity).toBeCloseTo(v, 9);
      m.sync(10_000);
      expect(m.probe(a).x).toBeCloseTo(1000 + v * 0.25, 6);
    });
  }

  it('follows a drag exactly, then flings from where it was let go', () => {
    const g = glide<typeof a, Pose>('x', { from: 0, ms: 325, settle: 0 });
    const m = mix<typeof a, Pose>(K);
    m.cue({ patch: g });
    m.sync(0);
    m.probe(a);
    for (const [t, x] of [
      [16, 5],
      [32, 12],
      [48, 20],
    ] as const) {
      m.sync(t);
      g.set(a, x);
      expect(m.probe(a).x).toBe(x);
    }
    g.push(a, 500);
    m.sync(10_000);
    expect(m.probe(a).x).toBeCloseTo(20 + 500 * 0.325, 6);
  });

  it('moves a spring and keeps it heading for its target', () => {
    const s = spring<typeof a, Pose>('x', { from: 0, to: 100 });
    const m = mix<typeof a, Pose>(K);
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    m.sync(50);
    m.probe(a);
    const v = s.read(a)?.velocity as number;
    s.set(a, -40);
    expect(s.read(a)?.value).toBe(-40);
    expect(s.read(a)?.velocity).toBeCloseTo(v, 9);
    m.sync(5000);
    expect(m.probe(a).x).toBeCloseTo(100, 3);
  });

  it('starts a tween over its full ms again from where it was put', () => {
    const t = tween<typeof a, Pose>('x', { from: 0, to: 100, ms: 200, ease: 'linear' });
    const m = mix<typeof a, Pose>(K);
    m.cue({ patch: t });
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    t.set(a, 60);
    m.sync(200);
    expect(m.probe(a).x).toBeCloseTo(80, 6);
    m.sync(300);
    expect(m.probe(a).x).toBe(100);
  });

  it('plays a set again after a seek back past it', () => {
    const g = glide<typeof a, Pose>('x', { from: 0, ms: 300, settle: 0 });
    const m = mix<typeof a, Pose>(K, { history: { ms: 5000 } });
    const h = m.cue({ patch: g });
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    g.set(a, 50);
    g.push(a, 200);
    m.sync(400);
    const live = m.probe(a).x;
    h.seek(50);
    m.sync(750);
    expect(m.probe(a).x).toBeCloseTo(live, 9);
  });

  for (const lanes of [false, true])
    it(`leaves a set on a voice at rate 0 out of the frame before it, lanes ${lanes}`, () => {
      const s = spring<typeof a, Pose>('x', { from: 0, to: 100 });
      const m = mix<typeof a, Pose>(K, { lanes, history: { ms: 1e6, every: 50, tape } });
      m.sync(0);
      m.probe(a);
      const first = m.seq;
      m.sync(16);
      m.cue({ patch: s, rate: 0 });
      expect(m.probe(a).x).toBe(0);
      const cued = m.seq;
      m.sync(32);
      s.set(a, 40);
      expect(m.probe(a).x).toBe(40);
      // Its clock stood at 0 for both frames, so only the frame tells the set from what was before.
      expect(m.project({ frame: cued }).probe(a).x).toBe(0);
      m.seek({ frame: first });
      m.sync(48);
      expect(m.probe(a).x).toBe(0);
      m.sync(64);
      expect(m.probe(a).x).toBe(40);
    });

  for (const lanes of [false, true])
    it(`waits for its time again after a handle seek back past it, though it has left history, lanes ${lanes}`, () => {
      const run = (put: boolean) => {
        const s = spring<typeof a, Pose>('x', { from: 0, to: 100 });
        const m = mix<typeof a, Pose>(K, { lanes, history: { ms: 150 } });
        const h = m.cue({ patch: s });
        const xs: number[] = [];
        for (let t = 0; t <= 320; t += 16) {
          m.sync(t);
          if (t === 144 && put) s.set(a, 40);
          if (t === 208) h.seek(6);
          xs.push(m.probe(a).x);
        }
        return xs;
      };
      // Sought back to 6 at 208, the voice is short of the set's 144 through 320.
      expect(run(true).slice(13)).toEqual(run(false).slice(13));
    });
  for (const lanes of [false, true])
    it(`shows a set while the mix's rate 0 holds its clock from the next frame on, as a seek there does, lanes ${lanes}`, () => {
      const s = spring<typeof a, Pose>('x', { from: 0, to: 100 });
      const m = mix<typeof a, Pose>(K, { lanes, history: { ms: 1e6, tape } });
      m.cue({ patch: s });
      m.sync(0);
      m.probe(a);
      m.sync(50);
      m.rate = 0;
      const held = m.probe(a).x;
      m.sync(66);
      expect(m.probe(a).x).toBe(held);
      s.set(a, 40);
      // A probe this frame already read keeps the value it read.
      expect(m.probe(a).x).toBe(held);
      const set = m.seq;
      m.sync(82);
      expect(m.probe(a).x).toBe(40);
      m.sync(98);
      // Nothing read this frame before it, so it shows in this one.
      s.set(a, 60);
      expect(m.probe(a).x).toBe(60);
      m.seek({ frame: set });
      expect(m.probe(a).x).toBe(40);
    });
  it('reads a retarget made before the frame read the same with lanes on and off, its clock where it stood', () => {
    const read = (lanes: boolean) => {
      const tw = tween<typeof a, Pose>('x', {
        from: 0.36,
        to: 0.15,
        ms: 300,
        ease: { steps: 2, jump: 'start' },
      });
      const m = mix<typeof a, Pose>(K, { lanes });
      m.sync(0);
      m.cue({ patch: tw, weight: 0.375, loop: 2 });
      m.sync(416);
      m.probe(a);
      m.sync(432);
      m.probe(a);
      // A second frame at the same time: nothing has read it when the retarget comes.
      m.sync(432);
      tw.to(a, 2.5);
      return m.probe(a).x;
    };
    expect(read(true)).toBe(read(false));
  });
  it('reads a set made between two probes the same with lanes on and off in the next frame at that time', () => {
    const b = { id: 'b' };
    const read = (lanes: boolean) => {
      const s = spring<typeof a, Pose>('x', { from: 0, to: 100 });
      const m = mix<typeof a, Pose>(K, { lanes });
      m.cue({ patch: s, subjects: [a] });
      m.sync(0);
      m.probe(a);
      m.sync(250);
      m.probe(a);
      s.set(a, 40);
      // A probe after the set fills the lanes again this frame, keeping what `a` read.
      m.probe(b);
      m.sync(250);
      return m.probe(a).x;
    };
    expect(read(false)).toBe(40);
    expect(read(true)).toBe(read(false));
  });
});
