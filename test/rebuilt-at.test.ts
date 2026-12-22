import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mix, patch, sum } from '../src/index.js';

interface Pose {
  y: number;
}
const subject = { id: 0 };
const past = { history: { ms: 1e5, every: 100, tape } };
/** Counts the ms it was stepped. */
const counter = (ms: number) =>
  patch<object, Pose, { n: number }>(ms, (_u, _s, { state }) => ({ y: state.n }), {
    writes: ['y'],
    state: () => ({ n: 0 }),
    step: (s, dt) => {
      s.n += dt;
    },
  });

describe('a rebuild is dated when the clock it was for began', () => {
  it('retries a failed rebuild at the same mix time', () => {
    const m = mix<object, Pose>(kit<Pose>({ y: sum() }));
    let count = 0;
    let fail = false;
    m.sync(0);
    const h = m.cue({
      patch: patch<object, Pose, number>(100, (_u, _s, { state }) => ({ y: state }), {
        writes: ['y'],
        state: () => {
          if (fail) throw new Error('initialization failed');
          return ++count;
        },
      }),
    });
    m.probe(subject);
    h.seek(20);
    expect(m.probe(subject).y).toBe(2);
    h.seek(20);
    fail = true;
    expect(() => m.probe(subject)).toThrow('initialization failed');
    fail = false;
    expect(m.probe(subject).y).toBe(3);
  });

  for (const frames of [
    [160, 176, 192, 208, 224, 240],
    [160, 192, 224, 240],
    [160, 224, 240],
  ])
    it(`started between frames, then sought with its state kept: ${frames.length} frames`, () => {
      const m = mix<object, Pose>(kit<Pose>({ y: sum() }));
      m.sync(160);
      const h = m.cue({
        patch: counter(400),
        start: 208,
        seek: 130,
        rate: 0.5,
        freeze: 'after',
        loop: false,
      });
      m.probe(subject);
      for (const t of frames.slice(1)) {
        m.sync(t);
        if (t === 224) h.seek(800, { state: 'keep' });
        m.probe(subject);
      }
      // From -52, where its clock reads 0, to the seek past its end at 224.
      expect(m.probe(subject).y).toBe(276);
    });

  for (const writes of ['a seek', 'a seek and a rate', 'a seek twice'])
    it(`under an owner given ${writes} in a sleep, and the same once sought back to`, () => {
      const m = mix<object, Pose>(kit<Pose>({ y: sum() }), past);
      m.sync(0);
      const owner = m.owns({});
      m.cue({ patch: counter(50), owner, freeze: 'after', loop: false });
      for (let t = 0; t <= 200; t += 20) {
        m.sync(t);
        m.probe(subject);
      }
      expect(m.inert).toBe(true);
      if (writes === 'a seek twice') owner.seek(30);
      owner.seek(0);
      if (writes === 'a seek and a rate') owner.rate = 0.5;
      const read = (t: number) => {
        m.sync(t);
        return m.probe(subject).y;
      };
      const times = [1000, 1020, 1040, 1200];
      const shown = times.map(read);
      expect(shown).toEqual(writes === 'a seek and a rate' ? [0, 20, 40, 100] : [0, 20, 40, 50]);
      m.seek(200);
      expect(times.map(read)).toEqual(shown);
    });

  for (const owned of [false, true])
    for (const between of [true, false])
      it(`by a seek${owned ? ' of its owner' : ''}, then another in that frame that keeps state, read ${between ? 'between them' : 'after them'}`, () => {
        const m = mix<object, Pose>(kit<Pose>({ y: sum() }));
        m.sync(0);
        const owner = m.owns({ rate: 0.5 });
        const h = m.cue({ patch: counter(0), ...(owned ? { owner } : { rate: 0.5 }) });
        for (let t = 0; t <= 80; t += 20) {
          m.sync(t);
          m.probe(subject);
        }
        (owned ? owner : h).seek(90);
        if (between) m.probe(subject);
        (owned ? owner : h).seek(10, { state: 'keep' });
        // 90 at half rate is 180 ms of mix time.
        expect(m.probe(subject).y).toBe(180);
        m.sync(100);
        expect(m.probe(subject).y).toBe(200);
      });

  it('of a voice whose rate is written at the time it starts, then sought back over', () => {
    const m = mix<object, Pose>(kit<Pose>({ y: sum() }), past);
    for (const t of [0, 50]) m.sync(t);
    const h = m.cue({ patch: counter(0), start: 100, seek: 130, freeze: 'before' });
    m.sync(100);
    h.rate = 0;
    expect(m.probe(subject).y).toBe(130);
    m.sync(200);
    m.seek(50);
    m.seek(200);
    // Steps count mix time, so standing still it goes on.
    expect(m.probe(subject).y).toBe(230);
  });
});
