import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { glide, tween } from '../../../../src/values/motion/motion.js';
import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const a: Part = { id: 'a' };
const K = kit<Pose>({ x: sum() });

describe('a change played again by the tape', () => {
  for (const timed of [false, true])
    for (const store of [false, true])
      it(`keeps the length a ${timed ? 'timed' : 'plain'} retarget was given${store ? ', with a store' : ''}`, async () => {
        let ms = 100;
        const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: () => ms, ease: 'linear' });
        const m = mix<Part, Pose>(K, {
          history: store
            ? { ms: 60, every: 50, tape, store: memoryStore() }
            : { ms: 1e4, every: 50, tape },
          keyOf: (s) => s.id,
        });
        const at = (t: number) => {
          m.sync(t);
          return m.probe(a).x;
        };
        m.sync(0);
        m.cue({ patch: p, subjects: [a] });
        at(0);
        at(100);
        p.to(a, 100, timed ? 120 : undefined);
        const from = timed ? 120 : 100;
        const played = [130, 150, 170].map(at);
        expect(played[1]).toBeCloseTo(150 - from, 9);
        ms = 200;
        await m.prepare(50);
        m.seek(50);
        expect([130, 150, 170].map((t) => m.project(t).probe(a).x)).toEqual(played);
        for (const [i, t] of [130, 150, 170].entries()) {
          m.seek(t);
          expect(m.probe(a).x, `${t}`).toBeCloseTo(played[i] as number, 9);
        }
        // A new retarget asks anew.
        p.to(a, 0);
        const was = m.probe(a).x;
        expect(at(270)).toBeCloseTo(was / 2, 9);
      });

  it('keeps the bounds a glide’s push was given', () => {
    let edge = 50;
    const p = glide<Part, Pose>('x', { from: 0, velocity: 0, ms: 100, bounds: () => [0, edge] });
    const m = mix<Part, Pose>(K, { history: { ms: 1e4, tape } });
    m.sync(0);
    m.cue({ patch: p, subjects: [a] });
    m.probe(a);
    m.sync(100);
    m.probe(a);
    p.push(a, 5000);
    m.sync(1000);
    const played = m.probe(a).x;
    expect(played).toBeCloseTo(50, 1);
    edge = 200;
    m.seek(50);
    expect(m.project(1000).probe(a).x).toBe(played);
    m.seek(1000);
    expect(m.probe(a).x).toBe(played);
  });

  it('keeps a length first asked for while playing again', () => {
    let ms = 100;
    const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: () => ms, ease: 'linear' });
    const m = mix<Part, Pose>(K, { history: { ms: 1e4, tape } });
    m.sync(0);
    m.cue({ patch: p, subjects: [a] });
    m.probe(a);
    m.sync(100);
    m.probe(a);
    p.to(a, 100, 150);
    // Taken back before anything reached it.
    m.seek(50);
    m.seek(200);
    expect(m.probe(a).x).toBeCloseTo(50, 9);
    ms = 200;
    m.seek(50);
    m.seek(200);
    expect(m.probe(a).x).toBeCloseTo(50, 9);
  });
});
