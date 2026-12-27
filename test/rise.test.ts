import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { patch } from '../src/values/motion/patch.js';
import { memoryStore } from './store.js';

interface Pose {
  crawl: number;
}
const K = kit<Pose>({ crawl: sum() });
interface Part {
  id: string;
}
const crawl = patch<Part, Pose>(0, () => ({ crawl: 10 }), { writes: ['crawl'] });

describe.each([{ lanes: false }, { lanes: true }])('handle.rise, lanes $lanes', ({ lanes }) => {
  const a = { id: 'a' };
  const at = (m: ReturnType<typeof mix<Part, Pose>>, t: number) => {
    m.sync(t);
    return m.probe(a).crawl;
  };

  it('turns a fade out around from where it had got to, and climbs back over its own ramp', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: crawl, fade: { out: 100 } });
    expect(at(m, 0)).toBe(10);
    h.fade();
    expect(at(m, 40)).toBeCloseTo(6, 9);
    h.rise({ over: 100 });
    expect(h.state).toBe('live');
    expect(at(m, 40)).toBeCloseTo(6, 9);
    expect(at(m, 60)).toBeCloseTo(8, 9);
    expect(at(m, 80)).toBeCloseTo(10, 9);
    expect(at(m, 500)).toBe(10);
  });

  it('climbs back along the voice’s own curve, with no jump where it turns', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: crawl, fade: { out: 100, ease: 'ease-in-out' } });
    at(m, 0);
    h.fade();
    const turned = at(m, 30);
    h.rise({ over: 100 });
    expect(at(m, 30)).toBeCloseTo(turned, 9);
    // Back up the curve as far as it had come down: 30 ms to climb what 30 ms took.
    expect(at(m, 60)).toBeCloseTo(10, 9);
  });

  it.each([undefined, 'ease-in-out'] as const)(
    'faded again while it climbs back, only falls, and turns around again with no jump, eased %s',
    (ease) => {
      const m = mix<Part, Pose>(K, { lanes, history: { ms: 2000, tape } });
      const h = m.cue({ patch: crawl, fade: { out: 100, ease } });
      at(m, 0);
      h.fade();
      at(m, 80);
      h.rise({ over: 100 });
      const seen: [number, number][] = [[90, at(m, 90)]];
      if (ease === undefined) expect(seen[0]?.[1]).toBeCloseTo(3, 9);
      h.fade();
      for (let t = 95; t <= 175; t += 5) {
        const last = seen.at(-1)?.[1] as number;
        seen.push([t, at(m, t)]);
        expect(seen.at(-1)?.[1]).toBeLessThan(last);
      }
      const turned = at(m, 180);
      h.rise({ over: 100 });
      expect(at(m, 180)).toBeCloseTo(turned, 9);
      expect(at(m, 185)).toBeGreaterThan(turned);
      expect(at(m, 400)).toBe(10);
      for (const [t, crawl] of seen) expect(m.project(t).probe(a).crawl).toBeCloseTo(crawl, 9);
      m.seek(130);
      expect(m.probe(a).crawl).toBeCloseTo(seen.find(([t]) => t === 130)?.[1] as number, 9);
      expect(m.project(170).probe(a).crawl).toBeCloseTo(
        seen.find(([t]) => t === 170)?.[1] as number,
        9,
      );
    },
  );

  it('lets a subject fading out of a voice that climbs back only fall', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: crawl, fade: { out: 100 } });
    at(m, 0);
    h.fade();
    at(m, 80);
    h.rise({ over: 100 });
    let last = at(m, 90);
    h.fade({ subject: a, over: 200 });
    for (let t = 100; t < 290; t += 10) {
      const next = at(m, t);
      expect(next).toBeLessThan(last);
      last = next;
    }
    expect(last).toBeCloseTo(3 * 0.05, 9);
  });

  it('can be faded again once risen, and again climbs back', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: crawl, fade: { out: 100 } });
    at(m, 0);
    h.fade();
    at(m, 50);
    h.rise({ over: 100 });
    at(m, 100);
    h.fade();
    expect(at(m, 150)).toBeCloseTo(5, 9);
    h.rise();
    expect(at(m, 200)).toBeCloseTo(10, 9);
  });

  it('takes back a fade that waits for rest, at once', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: crawl, fade: { out: 100 } });
    at(m, 0);
    h.fade({ at: 'rest', deadline: 1000 });
    h.rise();
    expect(h.state).toBe('live');
    expect(at(m, 2000)).toBe(10);
  });

  it('does nothing to a voice that is not fading', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const h = m.cue({ patch: crawl, fade: { in: 100 } });
    at(m, 0);
    h.rise();
    expect(at(m, 50)).toBeCloseTo(5, 9);
  });

  it('leaves a voice faded before its start pending, to start on time as if never faded', () => {
    const m = mix<Part, Pose>(K, { lanes });
    at(m, 0);
    const h = m.cue({ patch: crawl, start: 500, seek: 100 });
    at(m, 100);
    h.fade({ over: 1000, at: 60 });
    at(m, 200);
    h.rise({ over: 0 });
    expect(h.state).toBe('pending');
    expect(at(m, 450)).toBe(0);
    expect(h.state).toBe('pending');
    expect(at(m, 500)).toBe(10);
    expect(h.state).toBe('live');
  });

  it('leaves a voice faded while it waits on an anchor pending', () => {
    const m = mix<Part, Pose>(K, { lanes });
    at(m, 0);
    m.cue({ patch: crawl, subjects: [{ id: 'b' }], start: 100, name: 'first' });
    const h = m.cue({
      patch: crawl,
      seek: 100,
      anchor: { start: { of: 'first', mark: 'start', by: 400 } },
    });
    at(m, 150);
    h.fade({ over: 1000, at: 110 });
    at(m, 200);
    h.rise({ over: 0 });
    expect(h.state).toBe('pending');
    expect(at(m, 450)).toBe(0);
    expect(at(m, 500)).toBe(10);
  });

  it('climbs back at once under reduced motion', () => {
    const m = mix<Part, Pose>(K, { lanes, reduce: true });
    const h = m.cue({ patch: crawl, fade: { out: 100 } });
    at(m, 0);
    h.fade({ over: 0 });
    expect(h.state).toBe('done');
    const g = m.cue({ patch: crawl, fade: { out: 100 } });
    at(m, 10);
    g.rise();
    expect(at(m, 20)).toBe(10);
  });
});

describe('handle.rise in history', () => {
  it('reads back as the fade it turned around before the rise, and the climb after', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K, { history: { ms: 1000 } });
    const h = m.cue({ patch: crawl, fade: { out: 100 } });
    m.sync(0);
    m.probe(a);
    h.fade();
    m.sync(40);
    m.probe(a);
    h.rise({ over: 100 });
    m.sync(70);
    m.probe(a);
    expect(m.project(20).probe(a).crawl).toBeCloseTo(8, 9);
    expect(m.project(60).probe(a).crawl).toBeCloseTo(8, 9);
  });
});

describe.each([{ lanes: false }, { lanes: true }])(
  'fade and rise over and over, lanes $lanes',
  ({ lanes }) => {
    const stallsOf = (m: unknown) =>
      (m as { cued: { stalls: object | null }[] }).cued[0]?.stalls ?? null;
    const flat = patch<number, Pose>(100, () => ({ crawl: 10 }), { writes: ['crawl'] });

    it('holds a fade begun in the past at what its fade in had climbed to by then', () => {
      const m = mix<number, Pose>(K, { lanes, history: { ms: 5000, tape } });
      m.sync(0);
      const h = m.cue({ patch: flat, loop: true, fade: { in: 500, out: 200 } });
      const at = (t: number) => {
        m.sync(t);
        m.probe(0);
        // Met late, it climbs from where it was first shown.
        if (t >= 150) m.probe(1);
      };
      at(0);
      at(100);
      h.fade();
      at(200);
      h.rise({ over: 0 });
      at(750);
      h.fade();
      at(800);
      h.rise({ over: 0 });
      h.fade({ at: 400, over: 1000 });
      const held = 0.6 * 10 * 0.6;
      expect(m.probe(0).crawl).toBeCloseTo(held, 9);
      const late = m.probe(1).crawl;
      m.sync(900);
      expect(m.probe(0).crawl).toBeCloseTo(0.6 * 10 * 0.5, 9);
      m.seek(800);
      expect(m.probe(0).crawl).toBeCloseTo(held, 9);
      expect(m.probe(1).crawl).toBeCloseTo(late, 9);
      expect(m.project(900).probe(0).crawl).toBeCloseTo(0.6 * 10 * 0.5, 9);
    });

    it('reads the same from a store, the voice still playing or gone', async () => {
      const store = memoryStore();
      const spec = {
        as: { kind: 'flat', data: null },
        patch: flat,
        loop: true,
        fade: { in: 500, out: 200 },
      };
      const m = mix<number, Pose>(K, {
        lanes,
        history: { ms: 100, tape, store, revive: () => spec },
      });
      m.sync(0);
      const h = m.cue(spec);
      const seen = new Map<number, number>();
      for (let t = 0; t <= 1600; t += 20) {
        m.sync(t);
        seen.set(t, m.probe(0).crawl);
        if (t === 100 || t === 240) h.fade();
        if (t === 200 || t === 300) h.rise({ over: 0 });
        if (t === 1000) h.fade({ over: 0 });
        if (t !== 800 && t !== 1600) continue;
        for (const [at, crawl] of seen) {
          await m.prepare(at);
          expect(m.project(at).probe(0).crawl ?? 0).toBeCloseTo(crawl ?? 0, 9);
        }
      }
      expect([...store.held.values()].some((r) => r.stream === 'controls')).toBe(true);
      await m.prepare(620);
      m.seek(620);
      expect(m.probe(0).crawl).toBeCloseTo(seen.get(620) as number, 9);
    });

    it('is whole again after thousands of fades turned around', () => {
      const m = mix<number, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({ patch: flat, loop: true, fade: { in: 100, out: 200 } });
      let t = 0;
      for (let i = 0; i < 4000; i++) {
        t += 16;
        m.sync(t);
        if (i % 2 === 0) h.fade();
        else h.rise();
        m.probe(i % 7);
      }
      m.sync(t + 1000);
      expect(m.probe(3).crawl).toBe(10);
    });

    it('keeps none for a voice with no fade in', () => {
      const m = mix<number, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({ patch: flat, loop: true, fade: { out: 200 } });
      for (let i = 1; i <= 100; i++) {
        m.sync(i * 16);
        if (i % 2 === 0) h.fade();
        else h.rise();
        m.probe(0);
      }
      expect(stallsOf(m)).toBeNull();
    });
  },
);
