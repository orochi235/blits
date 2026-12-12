import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, sum, vec } from '../src/engine/fold/channels.js';
import { mean } from '../src/engine/fold/mean.js';
import { mix } from '../src/engine/mix/mixer.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
  aim?: number;
  tag?: number;
  at: number[];
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum(), aim: mean(), tag: last(), at: vec(2, sum()) });
const a = { id: 'a' };
const b = { id: 'b' };
const holds = (delta: Partial<Pose>) =>
  patch<Part, Pose>(1000, () => delta, { writes: Object.keys(delta) as (keyof Pose)[] });
const line = patch<Part, Pose>(1000, (phase) => ({ x: phase * 100 }), { writes: ['x'] });

describe('mix gain', () => {
  for (const lanes of [false, true])
    it(`multiplies every voice's weight${lanes ? ', on lanes' : ''}`, () => {
      const m = mix<Part, Pose>(K, { lanes });
      m.cue({ patch: holds({ x: 4, at: [2, 6] }) });
      m.cue({
        patch: keys<Part, Pose>(1000, [
          { at: 0, delta: { x: 2 } },
          { at: 1, delta: { x: 2 } },
        ]),
        weight: 0.5,
      });
      m.sync(16);
      expect(m.probe(a).x).toBeCloseTo(5, 9);
      m.gain = 0.5;
      expect(m.probe(a).x).toBeCloseTo(2.5, 9);
      const out = { x: new Float64Array(2), at: new Float64Array(4) };
      m.pull([a, b], out);
      expect([...out.x]).toEqual([2.5, 2.5]);
      expect([...out.at]).toEqual([1, 3, 1, 3]);
      m.gain = 1;
      expect(m.probe(a).x).toBeCloseTo(5, 9);
    });

  for (const lanes of [false, true])
    it(`reaches voices naming their subjects, frozen or playing, past the next sync${lanes ? ', on lanes' : ''}`, () => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({ patch: line, subjects: [a], freeze: 'after' });
      m.cue({ patch: holds({ x: 10 }), subjects: [b], loop: true });
      m.sync(1100);
      expect(h.state).toBe('frozen');
      expect(m.probe(a).x).toBe(100);
      m.gain = 0.5;
      m.sync(1250);
      expect(m.probe(a).x).toBeCloseTo(50, 9);
      expect(m.probe(b).x).toBeCloseTo(5, 9);
    });

  it('holds a mean until 0, and switches a last off at 0', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: holds({ aim: 2, tag: 7 }), weight: 2 });
    m.cue({ patch: holds({ aim: 6 }) });
    m.sync(16);
    m.gain = 0.2;
    expect(m.probe(a).aim).toBeCloseTo(4, 9);
    expect(m.probe(a).tag).toBe(7);
    m.gain = 0;
    expect(m.probe(a).aim).toBeUndefined();
    expect(m.probe(a).tag).toBeUndefined();
  });

  it('is part of the weight a patch is handed', () => {
    const m = mix<Part, Pose>(K);
    const seen: number[] = [];
    m.cue({
      patch: patch<Part, Pose>(
        1000,
        (_p, _s, setting) => {
          seen.push(setting.weight);
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
      weight: 0.5,
    });
    m.sync(16);
    m.gain = 0.5;
    m.probe(a);
    expect(seen.at(-1)).toBeCloseTo(0.25, 9);
  });

  it('is not recorded: a seek back shows the gain standing now, and keeps the tape ahead', () => {
    const m = mix<Part, Pose>(K, {
      name: 'gained',
      history: { ms: Number.POSITIVE_INFINITY, tape },
    });
    m.sync(0);
    m.cue({ patch: line, loop: false });
    m.sync(300);
    m.gain = 0.5;
    m.sync(500);
    // A cue recorded after the gain write, which a seek forward must still find.
    m.cue({ patch: holds({ x: 1000 }), loop: false });
    m.sync(800);
    m.gain = 1;
    m.seek(400);
    expect(m.probe(a).x).toBeCloseTo(40, 9);
    m.gain = 0.5;
    m.seek(700);
    expect(m.probe(a).x).toBeCloseTo(0.5 * (70 + 1000), 9);
    expect(m.gain).toBe(0.5);
  });

  it('throws outside 0 to 1, and inside a patch', () => {
    const m = mix<Part, Pose>(K);
    expect(() => {
      m.gain = 1.5;
    }).toThrow(/0 to 1/);
    expect(() => {
      m.gain = Number.NaN;
    }).toThrow(/0 to 1/);
    m.cue({
      patch: patch<Part, Pose>(
        1000,
        () => {
          m.gain = 0.5;
          return {};
        },
        { writes: ['x'] },
      ),
    });
    m.sync(16);
    expect(() => m.probe(a)).toThrow(/set the gain/);
  });
});
