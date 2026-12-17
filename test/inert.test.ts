import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { level } from '../src/engine/mix/signals/signals.js';
import { glide, spring, tween } from '../src/values/motion/motion.js';
import { keys } from '../src/values/motion/patch.js';

interface Pose {
  gain: number;
  crawl: number;
}
const PART = kit<Pose>({ gain: mul(), crawl: sum() });
interface Part {
  id: string;
}
const part = { id: 'a' };

/** crawl 10 at the first frame, 20 at the last. */
const ramp = () =>
  keys<Part, Pose>(100, [
    { at: 0, delta: { crawl: 10 } },
    { at: 1, delta: { crawl: 20 } },
  ]);

describe('inert', () => {
  it('holds once a held voice has played out, and wakes for its fade', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, freeze: 'after' });
    m.sync(0);
    m.probe(part);
    m.sync(50);
    m.probe(part);
    expect(m.inert).toBe(false);
    m.sync(5100);
    expect(m.probe(part).crawl).toBe(20);
    expect(m.inert).toBe(true);
    expect(m.live).toBe(true);
    h.fade({ over: 100 });
    expect(m.inert).toBe(false);
    m.sync(5150);
    expect(m.probe(part).crawl).toBe(20);
    m.sync(5200);
    expect(m.probe(part).crawl).toBeCloseTo(10, 9);
    expect(m.inert).toBe(false);
    m.sync(5250);
    expect(m.inert).toBe(true);
    expect(m.live).toBe(false);
  });

  it('is not inert while a voice frozen at its end is to run back, and is once it freezes at its start', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), freeze: 'both' });
    for (const t of [0, 100, 200]) m.sync(t);
    expect(m.inert).toBe(true);
    h.ramp(-1, 400);
    expect(m.inert).toBe(false);
    m.sync(210);
    expect(m.inert).toBe(false);
    for (let t = 220; t <= 2000; t += 20) m.sync(t);
    expect(m.probe(part).crawl).toBe(10);
    expect(m.inert).toBe(true);
    h.rate = 1;
    expect(m.inert).toBe(false);
    for (let t = 2020; t <= 6000; t += 20) m.sync(t);
    expect(m.probe(part).crawl).toBe(20);
    expect(m.inert).toBe(true);
  });

  it('is inert with no voices, and never while a voice loops for good', () => {
    const m = mix<Part, Pose>(PART);
    expect(m.inert).toBe(true);
    m.sync(0);
    expect(m.inert).toBe(true);
    m.cue({ patch: ramp(), loop: true });
    expect(m.inert).toBe(false);
    for (const t of [10, 1000, 100_000]) {
      m.sync(t);
      m.probe(part);
      expect(m.inert).toBe(false);
    }
  });

  it('is not inert while a held voice weighs by a signal', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: 1, freeze: 'after', weight: () => 0.5 });
    m.sync(0);
    m.probe(part);
    m.sync(5000);
    m.probe(part);
    expect(m.inert).toBe(false);
  });

  it('is not inert while a voice waits to start', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, freeze: 'after', start: 1000 });
    m.sync(0);
    m.probe(part);
    expect(h.state).toBe('pending');
    expect(m.inert).toBe(false);
  });

  it('is not inert while a held voice fades in', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: 1, freeze: 'after', fade: { in: 500 } });
    m.sync(0);
    m.probe(part);
    m.sync(200);
    m.probe(part);
    expect(m.inert).toBe(false);
    m.sync(600);
    m.probe(part);
    expect(m.inert).toBe(true);
  });

  for (const lanes of [true, false]) {
    describe(`with lanes ${lanes ? 'on' : 'off'}`, () => {
      const play = (
        m: ReturnType<typeof mix<Part, Pose>>,
        parts: Part[],
        from: number,
        to: number,
      ) => {
        for (let t = from; t <= to; t += 16) {
          m.sync(t);
          for (const p of parts) m.probe(p);
        }
      };

      it('holds once every subject a spring has met settles, and wakes for a retarget', () => {
        const s = spring<Part, Pose>('crawl', { from: 0, to: 100 });
        const m = mix<Part, Pose>(PART, { lanes });
        m.cue({ patch: s });
        const parts = [part, { id: 'b' }];
        play(m, parts, 0, 100);
        expect(m.inert).toBe(false);
        play(m, parts, 116, 5000);
        expect(m.probe(part).crawl).toBe(100);
        expect(m.inert).toBe(true);
        s.to(part, 50);
        expect(m.inert).toBe(false);
        m.sync(5020);
        expect(m.inert).toBe(false);
        m.probe(part);
        play(m, parts, 5036, 10_000);
        expect(m.probe(part).crawl).toBe(50);
        expect(m.inert).toBe(true);
      });

      it('wakes for a push on a glide at rest, and stays awake for a staggered subject', () => {
        const g = glide<Part, Pose>('crawl', { from: 0, velocity: 400, ms: 100 });
        const m = mix<Part, Pose>(PART, { lanes });
        const b = { id: 'b' };
        m.cue({ patch: g, stagger: (p) => (p === b ? 3000 : 0) });
        play(m, [part, b], 0, 2000);
        expect(m.inert).toBe(false);
        play(m, [part, b], 2016, 6000);
        expect(m.inert).toBe(true);
        g.push(part, 200);
        m.sync(6020);
        expect(m.inert).toBe(false);
      });

      it('holds once a tween ends', () => {
        const tw = tween<Part, Pose>('crawl', { from: 0, to: 10, ms: 200 });
        const m = mix<Part, Pose>(PART, { lanes });
        m.cue({ patch: tw });
        play(m, [part], 0, 100);
        expect(m.inert).toBe(false);
        play(m, [part], 116, 400);
        expect(m.inert).toBe(true);
      });
    });
  }
});

describe('a cue into a sleeping mix', () => {
  it('starts at the next sync, not back at the last one', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    expect(m.inert).toBe(true);
    m.cue({ patch: ramp() });
    m.sync(5000);
    expect(m.probe(part).crawl).toBe(10);
    m.sync(5050);
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
  });

  it('starts every voice cued before that sync there, together', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    expect(m.inert).toBe(true);
    const a = m.cue({ patch: ramp(), subjects: [part] });
    const b = m.cue({ patch: ramp(), subjects: [{ id: 'b' }] });
    m.sync(5000);
    expect([a.state, b.state]).toEqual(['live', 'live']);
    expect(m.probe(part).crawl).toBe(10);
  });

  it('starts at the last sync, as before, where the host never asked whether it was inert', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    m.cue({ patch: ramp() });
    m.sync(5000);
    expect(m.probe(part).crawl).toBe(0);
  });

  it('starts at the last sync, as before, where the mix was not asleep', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: true, subjects: [{ id: 'busy' }] });
    m.sync(0);
    m.sync(16);
    expect(m.inert).toBe(false);
    m.cue({ patch: ramp(), subjects: [part] });
    m.sync(32);
    expect(m.probe(part).crawl).toBeCloseTo(11.6, 9);
  });

  it('reads ahead as if the next sync came at the time read', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    expect(m.inert).toBe(true);
    m.cue({ patch: ramp() });
    expect(m.project(5000).probe(part).crawl).toBe(10);
    m.sync(5000);
    expect(m.probe(part).crawl).toBe(10);
  });

  it('plays the same start again after a seek back over the cue', () => {
    const m = mix<Part, Pose>(PART, { history: { ms: 20_000, tape } });
    m.sync(0);
    m.sync(16);
    expect(m.inert).toBe(true);
    m.cue({ patch: ramp() });
    m.sync(5000);
    const first = m.probe(part).crawl;
    m.sync(5050);
    const later = m.probe(part).crawl;
    m.seek(16);
    // The next sync reads the moment sought plus the host's time since its last sync.
    m.sync(5050 + (5000 - 16));
    expect(m.now).toBe(5000);
    expect(m.probe(part).crawl).toBe(first);
    m.sync(5050 + (5050 - 16));
    expect(m.probe(part).crawl).toBe(later);
  });
});

describe('a motion no probe has sampled', () => {
  // A probe at weight 0 (a fade's first frame, a level at 0) reads the voice without sampling the
  // motion, so a later frame that probes only other subjects starts nothing for it.
  for (const how of ['fade', 'fade-named', 'level', 'level-named', 'weight', 'weight-named'])
    it(`stays unstarted for a subject only probed at weight 0: ${how}`, () => {
      const read = (lanes: boolean) => {
        const m = mix<{ id: number }, { x: number }>(kit({ x: sum() }), { lanes });
        const a = { id: 12 };
        const b = { id: 5 };
        let from = 0;
        const p = spring<{ id: number }, { x: number }>('x', {
          from: () => {
            from++;
            return 0.5;
          },
          to: 1,
        });
        const l = level<{ id: number }>(0);
        const h = m.cue({
          patch: p,
          ...(how.endsWith('named') ? { subjects: [a] } : {}),
          ...(how.startsWith('fade')
            ? { fade: { in: 100 } }
            : how.startsWith('level')
              ? { weight: l }
              : { weight: 0 }),
        });
        m.sync(0);
        m.probe(a);
        m.probe(b);
        l.set(1);
        if (how.startsWith('weight')) h.weight = 1;
        m.sync(500);
        m.probe(b);
        return { inert: m.inert, read: p.read(a), from };
      };
      expect(read(false).read).toBeUndefined();
      expect(read(true)).toEqual(read(false));
    });
});

describe('a handle seek back into a motion still moving', () => {
  for (const lanes of [false, true])
    for (const kind of ['tween', 'spring'] as const)
      it(`leaves the mix not inert: ${kind} (lanes ${lanes})`, () => {
        const m = mix<{ id: number }, { x: number }>(kit({ x: sum() }), { lanes });
        const a = { id: 0 };
        m.sync(0);
        const h = m.cue({
          patch:
            kind === 'tween'
              ? tween<{ id: number }, { x: number }>('x', { from: 0, to: 1, ms: 400 })
              : spring<{ id: number }, { x: number }>('x', { from: 0, to: 1 }),
        });
        m.sync(16);
        m.probe(a);
        m.sync(3000);
        m.probe(a);
        expect(m.inert).toBe(true);
        h.seek(100);
        m.sync(3016);
        const x1 = m.probe(a).x;
        const inert = m.inert;
        m.sync(3032);
        expect(m.probe(a).x).not.toBe(x1);
        expect(inert).toBe(false);
      });
});
