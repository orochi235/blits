import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { patch } from '../src/values/motion/patch.js';

interface Pose {
  crawl: number;
}
const PART = kit<Pose>({ crawl: sum() });
interface Part {
  id: string;
}

// Sends a discharge each time its charge passes 1, charging at `rate` per ms: a stand-in for
// magicsmoke's process, deterministic and stateful.
const charger = (rate: number) =>
  patch<Part, Pose, { charge: number; count: number }>(0, () => ({}), {
    writes: [],
    state: () => ({ charge: 0, count: 0 }),
    step: (s, dt, _subject, setting) => {
      s.charge += rate * dt;
      while (s.charge >= 1) {
        s.charge -= 1;
        setting.send({ n: s.count++ });
      }
    },
  });

describe('events', () => {
  for (const stepMs of [undefined, 5])
    it(`rest reads preserve the calling step's state (stepMs ${stepMs})`, () => {
      const a = { id: 'a' };
      const b = { id: 'b' };
      const m = mix<Part, Pose>(PART, { lanes: false, stepMs });
      m.cue({
        patch: patch<Part, Pose, object>(0, () => ({}), {
          writes: [],
          state: () => ({}),
          step: (state, _dt, subject, setting) => {
            if (subject !== a) return;
            m.atRest(b);
            expect(setting.state).toBe(state);
          },
        }),
      });
      m.sync(0);
      m.probe(a);
      m.sync(10);
      m.probe(a);
    });

  it('ages out a fixed-step send burst while the subject keeps playing quietly', () => {
    const part = { id: 'a' };
    const m = mix<Part, Pose>(PART, {
      lanes: false,
      stepMs: 5,
      history: { ms: 25, tape },
    }) as Mixer<Part, Pose>;
    m.sync(0);
    m.cue({
      patch: patch<Part, Pose, object>(0, () => ({}), {
        writes: [],
        state: () => ({}),
        step: (_state, _dt, _subject, setting) => {
          if (setting.timestamp <= 20) setting.send('burst');
        },
      }),
    });
    for (let t = 0; t <= 60; t += 5) {
      m.sync(t);
      m.probe(part);
      m.drain();
    }
    const held = m.cued[0]?.subjects.get(part);
    const log = held && m.sends?.get(held);
    expect(log).toHaveLength(6);
    expect(log?.slice(-2)).toEqual([20, 4]);
  });

  it('keeps one rebuild and one count a frame however often a handle seek rebuilds in it', () => {
    const part = { id: 'a' };
    const m = mix<Part, Pose>(PART, {
      lanes: false,
      stepMs: 10,
      history: { ms: 1000, tape },
    }) as Mixer<Part, Pose>;
    m.sync(0);
    const h = m.cue({ patch: charger(0.1) });
    const play = (t: number) => {
      m.sync(t);
      m.probe(part);
      return m.drain().map((e) => [e.timestamp, e.event]);
    };
    play(50);
    m.sync(100);
    for (let i = 0; i < 100; i++) {
      h.seek(600);
      m.probe(part);
      h.seek(300 + (i % 3) * 10);
      m.probe(part);
    }
    m.drain();
    const frame = m.seq;
    const held = m.cued[0]?.subjects.get(part);
    const log = (held && m.sends?.get(held)) ?? [];
    expect(log.filter((seq, i) => i % 3 === 0 && seq === frame)).toHaveLength(2);
    const played = [110, 130, 160, 200].map(play);
    expect(played.flat()).toHaveLength(10);
    m.seek({ frame });
    m.probe(part);
    m.drain();
    expect([110, 130, 160, 200].map((t) => play(t + 100))).toEqual(played);
  });

  for (const stepMs of [undefined, 5])
    it(`discards only the failed step’s sends (stepMs ${stepMs})`, () => {
      const a = { id: 'a' };
      const b = { id: 'b' };
      const m = mix<Part, Pose>(PART, { lanes: false, stepMs });
      let fail = true;
      m.cue({
        patch: patch<Part, Pose, object>(0, () => ({}), {
          writes: [],
          state: () => ({}),
          step: (_state, _dt, subject, setting) => {
            setting.send(subject.id);
            if (subject !== a || !fail) return;
            m.probe(b);
            setting.send('failed');
            fail = false;
            throw new Error('step failed');
          },
        }),
      });
      m.sync(0);
      m.probe(a);
      m.probe(b);
      m.sync(5);
      expect(() => m.probe(a)).toThrow('step failed');
      m.probe(a);
      expect(m.drain().map((send) => send.event)).toEqual(['b', 'a']);
    });

  it('attributes nested fixed-step sends only to the step that sends them', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const m = mix<Part, Pose>(PART, {
      lanes: false,
      stepMs: 5,
      history: { ms: 25, tape },
    }) as Mixer<Part, Pose>;
    m.sync(0);
    m.cue({
      patch: patch<Part, Pose, object>(0, () => ({}), {
        writes: [],
        state: () => ({}),
        step: (_state, _dt, subject, setting) => {
          if (subject === a) m.probe(b);
          else setting.send('nested');
        },
      }),
    });
    m.probe(a);
    m.probe(b);
    m.sync(5);
    m.probe(a);
    const voice = m.cued[0];
    const outer = voice?.subjects.get(a);
    const inner = voice?.subjects.get(b);
    expect(outer && m.sends?.get(outer)).toBeUndefined();
    expect(inner && m.sends?.get(inner)?.at(-1)).toBe(1);
    expect(m.drain().map((send) => send.event)).toEqual(['nested']);
  });

  it('refuses a drain from inside a step, so one that throws takes its events back', () => {
    const m = mix<Part, Pose>(PART);
    const a = { id: 'a' };
    let throws = true;
    let how: () => unknown = () => {};
    m.cue({
      patch: patch<Part, Pose, { n: number }>(0, () => ({}), {
        writes: [],
        state: () => ({ n: 0 }),
        step: (_s, _dt, _subject, setting) => {
          setting.send('sent');
          how();
          if (throws) throw new Error('step');
        },
      }),
      tags: ['t'],
    });
    m.sync(0);
    m.probe(a);
    m.drain();
    m.sync(16);
    for (const drain of [() => m.drain(), () => m.drain('t'), () => m.drain('none')]) {
      how = drain;
      expect(() => m.probe(a)).toThrow(/cannot drain inside a patch/);
    }
    how = () => {};
    expect(() => m.probe(a)).toThrow('step');
    expect(m.drain()).toEqual([]);
    throws = false;
    m.probe(a);
    expect(m.drain().map((e) => e.event)).toEqual(['sent']);
  });

  it('drains what step sent, earliest first, with its subject and voice, and only once', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const m = mix<Part, Pose>(PART, { stepMs: 5 });
    const fast = m.cue({ patch: charger(1 / 10) });
    const slow = m.cue({ patch: charger(1 / 15) });
    m.sync(0);
    m.probe(a);
    m.probe(b);
    m.sync(30);
    m.probe(b);
    m.probe(a);
    const got = m.drain<{ n: number }>();
    expect(got.map((e) => [e.timestamp, e.subject.id, e.voice])).toEqual([
      [10, 'b', fast.id],
      [10, 'a', fast.id],
      [15, 'b', slow.id],
      [15, 'a', slow.id],
      [20, 'b', fast.id],
      [20, 'a', fast.id],
      [30, 'b', fast.id],
      [30, 'b', slow.id],
      [30, 'a', fast.id],
      [30, 'a', slow.id],
    ]);
    expect(m.drain()).toEqual([]);
  });

  it('sends the same events at the same times at any frame rate under stepMs', () => {
    const run = (fps: number): [number, number][] => {
      const m = mix<Part, Pose>(PART, { stepMs: 5 });
      m.cue({ patch: charger(1 / 7) });
      const part = { id: 'a' };
      const out: [number, number][] = [];
      for (let n = 0; n * (1000 / fps) <= 500; n++) {
        m.sync(n * (1000 / fps));
        m.probe(part);
        for (const e of m.drain<{ n: number }>()) out.push([e.timestamp, e.event.n]);
      }
      m.sync(500);
      m.probe(part);
      for (const e of m.drain<{ n: number }>()) out.push([e.timestamp, e.event.n]);
      return out;
    };
    const exact = run(200);
    expect(exact.length).toBeGreaterThan(60);
    for (const fps of [144, 120, 60, 30]) expect(run(fps)).toEqual(exact);
  });

  it('a second probe in the same frame sends nothing more', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: charger(1 / 10) });
    const part = { id: 'a' };
    m.sync(0);
    m.probe(part);
    m.sync(20);
    m.probe(part);
    m.probe(part);
    m.atRest(part);
    expect(m.drain()).toHaveLength(2);
  });

  // Outside the ball the weight reads 0 unasked, but the patch still steps there.
  it("stamps what a subject outside its voice's bound sent with that subject and voice", () => {
    const a = { id: 'a' };
    const far = { id: 'far' };
    const m = mix<Part, Pose>(PART, { stepMs: 5 });
    m.plot([a, far], new Float64Array([0, 0, 10, 0]));
    const near = m.cue({ patch: charger(1 / 10) });
    const bound = m.cue({ patch: charger(1 / 10), weight: m.around({ x: 0, y: 0, r: 1 }) });
    m.sync(0);
    m.probe(a);
    m.probe(far);
    m.sync(10);
    m.probe(a);
    m.probe(far);
    expect(m.drain().map((e) => [e.timestamp, e.subject.id, e.voice])).toEqual([
      [10, 'a', near.id],
      [10, 'a', bound.id],
      [10, 'far', near.id],
      [10, 'far', bound.id],
    ]);
  });
});
