import { describe, expect, it, vi } from 'vitest';
import { kit, mul, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import type { Anchor } from '../src/types.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Row {
  id: string;
}

const hold = (ms: number) => patch<Row, Pose>(ms, () => ({ x: 1 }), { writes: ['x'] });
const dim = (ms: number) => patch<Row, Pose>(ms, () => ({ gain: 0.5 }), { writes: ['gain'] });

const at = (m: ReturnType<typeof mix<Row, Pose>>, from: number, to: number) =>
  m.marks(from, to).map((e) => `${e.timestamp} ${e.name ?? e.voice} ${e.mark}`);

describe('placement', () => {
  it('anchors in to a time, so the voice is fully in by it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(1000), name: 'a', fade: { in: 200 }, anchor: { in: 500 } });
    expect(at(m, 0, 600)).toEqual(['300 a start', '500 a in']);
  });

  it('lists in at the start under reduced motion, which plays no fade in', () => {
    const m = mix<Row, Pose>(K, { reduce: true });
    m.sync(0);
    m.cue({ patch: hold(100), name: 'a', start: 0, loop: false, fade: { in: 500 } });
    expect(at(m, 0, 1000)).toEqual([
      '0 a start',
      '0 a in',
      '100 a coast',
      '100 a out',
      '100 a end',
    ]);
  });

  it('anchors in and end on the time itself under reduced motion, which plays no fades', () => {
    const m = mix<Row, Pose>(K, { reduce: true });
    m.sync(0);
    m.cue({ patch: hold(1000), name: 'a', fade: { in: 200 }, anchor: { in: 500 } });
    m.cue({ patch: dim(0), name: 'b', fade: { out: 300 }, anchor: { end: 800 } });
    expect(at(m, 0, 1000).filter((e) => !e.includes(' a coast'))).toEqual([
      '0 b start',
      '0 b in',
      '500 a start',
      '500 a in',
      '800 b out',
      '800 b end',
    ]);
  });

  it("plays astv's orb, its landing text and the tint, each anchored on the one before", () => {
    // An orb flies 300 ms from 100; its row's text arrives over 240 ms once it lands; the tint is
    // in when the text has arrived, holds 500 ms, then fades over 1400.
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(300), name: 'orb', start: 100, loop: false });
    m.cue({ patch: hold(240), name: 'text', loop: false, anchor: { start: { after: 'orb' } } });
    m.cue({
      patch: dim(0),
      name: 'tint',
      fade: { out: 1400 },
      anchor: { in: { after: 'text' }, out: { after: 'text', by: 500 } },
    });
    expect(at(m, 0, 5000)).toEqual([
      '100 orb start',
      '100 orb in',
      '400 orb coast',
      '400 orb out',
      '400 orb end',
      '400 text start',
      '400 text in',
      '640 text coast',
      '640 text out',
      '640 text end',
      '640 tint start',
      '640 tint in',
      '1140 tint out',
      '2540 tint end',
    ]);
    const r = { id: 'r' };
    m.sync(500);
    expect(m.probe(r)).toEqual({ x: 1, gain: 1 });
    m.sync(800);
    expect(m.probe(r)).toEqual({ x: 0, gain: 0.5 });
    m.sync(1840);
    expect(m.probe(r).gain).toBeCloseTo(0.75, 9);
    m.sync(2600);
    expect(m.probe(r)).toEqual({ x: 0, gain: 1 });
    expect(m.live).toBe(false);
  });

  it('waits pending until its target is cued, then follows it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const late = m.cue({ patch: hold(100), anchor: { start: { with: 'cue', by: 50 } } });
    m.sync(1000);
    expect(late.state).toBe('pending');
    m.cue({ patch: hold(100), name: 'cue', start: 1200 });
    m.sync(1240);
    expect(late.state).toBe('pending');
    m.sync(1250);
    expect(late.state).toBe('live');
  });

  it('starts partway through when its anchored mark is already past', () => {
    const m = mix<Row, Pose>(K);
    const ramp = keys<Row, Pose>(1000, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 100 } },
    ]);
    m.cue({ patch: hold(1000), name: 'early', start: 0, loop: false });
    m.sync(400);
    m.cue({ patch: ramp, anchor: { start: { with: 'early' } } });
    expect(m.probe({ id: 'r' }).x).toBeCloseTo(1 + 40, 9);
  });

  it('moves a waiting start when its target leaves early', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const first = m.cue({ patch: hold(1000), name: 'first', loop: false, fade: { out: 100 } });
    const next = m.cue({ patch: hold(100), anchor: { start: { after: 'first' } } });
    expect(at(m, 0, 2000)).toContain('1100 first end');
    m.sync(300);
    first.fade();
    m.sync(350);
    expect(next.state).toBe('pending');
    m.sync(400);
    expect(next.state).toBe('live');
  });

  it("fades out on another voice's mark, and anchors end by its own fade", () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(200), name: 'cue', start: 600 });
    const a = m.cue({ patch: dim(0), fade: { out: 100 }, anchor: { out: { with: 'cue' } } });
    const b = m.cue({ patch: dim(0), fade: { out: 100 }, anchor: { end: { with: 'cue' } } });
    m.sync(550);
    expect([a.state, b.state]).toEqual(['live', 'fading']);
    m.sync(600);
    expect([a.state, b.state]).toEqual(['fading', 'done']);
    m.sync(700);
    expect(a.state).toBe('done');
  });

  it('picks by what a voice writes, with a resolver', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: dim(0), start: 300 });
    m.cue({ patch: dim(0), start: 900 });
    m.cue({ patch: hold(0), start: 100 });
    m.cue({
      patch: hold(0),
      name: 'lead',
      fade: { in: 50 },
      anchor: { in: { before: { writes: 'gain', resolver: 'next' }, by: 200 } },
    });
    expect(at(m, 0, 200).filter((e) => e.includes('lead'))).toEqual([
      '50 lead start',
      '100 lead in',
    ]);
  });

  it('refuses a placement that waits on itself, or anchors one side twice', () => {
    const m = mix<Row, Pose>(K);
    m.cue({ patch: hold(100), name: 'a', anchor: { start: { after: 'b' } } });
    expect(() => m.cue({ patch: hold(100), name: 'b', anchor: { start: { after: 'a' } } })).toThrow(
      /itself/,
    );
    expect(() => m.cue({ patch: hold(100), anchor: { start: 0, in: 10 } })).toThrow(/not both/);
    expect(() => m.cue({ patch: hold(100), start: 0, anchor: { in: 10 } })).toThrow(/not both/);
  });

  it('chains a voice after the last voice of its own name, as it does by tag', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const first = m.cue({ patch: hold(100), name: 'step', start: 0, loop: false });
    const next = m.cue({
      patch: hold(100),
      name: 'step',
      loop: false,
      anchor: { start: { after: 'step' } },
    });
    m.sync(50);
    expect(next.state).toBe('pending');
    m.sync(150);
    expect([first.state, next.state]).toEqual(['done', 'live']);
  });

  it('follows its own name after every earlier voice of it has left and been forgotten', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), name: 'step', start: 0, loop: false });
    m.cue({ patch: hold(100), name: 'step', loop: false, anchor: { start: { after: 'step' } } });
    for (const t of [100, 250, 260]) m.sync(t);
    const next = m.cue({
      patch: hold(100),
      name: 'step',
      loop: false,
      anchor: { start: { after: 'step' } },
    });
    m.sync(270);
    expect(next.state).toBe('live');
  });

  it('refuses a numeric anchor that is NaN', () => {
    const m = mix<Row, Pose>(K);
    for (const side of ['start', 'in', 'out', 'end'] as const)
      expect(() => m.cue({ patch: hold(100), anchor: { [side]: Number.NaN } })).toThrow(RangeError);
  });

  it('lets a projection ahead play what the anchors place', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(300), name: 'orb', start: 100, loop: false });
    m.cue({ patch: dim(0), anchor: { start: { after: 'orb' } } });
    const r = { id: 'r' };
    expect(m.project(200).probe(r)).toEqual({ x: 1, gain: 1 });
    expect(m.project(500).probe(r)).toEqual({ x: 0, gain: 0.5 });
    expect(m.probe(r)).toEqual({ x: 0, gain: 1 });
  });
});

describe('marks', () => {
  it("lists what changes next for astv's steps, and leaves out what nothing has fixed", () => {
    // Each step lands at k · 800: its morph runs 400 ms, then it rests.
    const m = mix<Row, Pose>(K);
    m.sync(0);
    for (const k of [1, 2, 3])
      m.cue({ patch: hold(400), name: `s${k}`, tags: ['step'], start: k * 800, loop: false });
    m.cue({ patch: hold(500), name: 'idle' });
    expect(m.marks(900, 2500).map((e) => `${e.timestamp} ${e.name} ${e.mark}`)).toEqual([
      '1200 s1 coast',
      '1200 s1 out',
      '1200 s1 end',
      '1600 s2 start',
      '1600 s2 in',
      '2000 s2 coast',
      '2000 s2 out',
      '2000 s2 end',
      '2400 s3 start',
      '2400 s3 in',
    ]);
  });

  it('carries each voice’s track on its marks and hits, and none on an announced mark', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), name: 'line 1', track: 'lead', loop: false });
    m.cue({ patch: hold(100), name: 'loose', loop: false });
    m.announce('beat', { at: 50 });
    const listed = m.marks(0, 100).map((e) => `${e.name} ${e.mark ?? '-'} ${e.track ?? '-'}`);
    expect(listed).toContain('line 1 start lead');
    expect(listed).toContain('line 1 end lead');
    expect(listed).toContain('loose start -');
    expect(listed).toContain('beat - -');
    const took: (string | undefined)[] = [];
    m.cue({ patch: hold(100), track: 'drums', hits: [{ at: 10, event: 'kick' }], loop: false });
    m.book({
      clock: () => m.now,
      ahead: 200,
      late: 0,
      take: (item) => {
        if ('hit' in item) took.push(item.track);
        return undefined;
      },
    });
    m.sync(1);
    expect(took).toEqual(['drums']);
  });
});

describe('placement read back', () => {
  it('reads a start its anchor fixed later as it stood then', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 5000 } });
    m.sync(0);
    const late = m.cue({ patch: hold(1000), anchor: { start: { with: 'cue' } } });
    const r = { id: 'r' };
    const seen = new Map<number, number>();
    for (let t = 0; t <= 1000; t += 50) {
      m.sync(t);
      if (t === 300) m.cue({ patch: dim(0), name: 'cue', start: 100 });
      seen.set(t, m.probe(r).x);
    }
    expect(late.state).toBe('live');
    for (const t of [50, 250, 300, 350, 900])
      expect([t, m.project(t).probe(r).x]).toEqual([t, seen.get(t)]);
  });
});

describe('scores', () => {
  it('keeps names apart per score, and reaches into another when a query names it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), name: 'intro', score: 'a', start: 100, loop: false });
    m.cue({ patch: hold(100), name: 'intro', score: 'b', start: 500, loop: false });
    m.cue({ patch: hold(100), name: 'next', score: 'a', anchor: { start: { after: 'intro' } } });
    m.cue({
      patch: hold(100),
      name: 'cross',
      score: 'b',
      anchor: { start: { after: { score: 'a', name: 'intro' }, by: 50 } },
    });
    const starts = m
      .marks(0, 1000)
      .filter((e) => e.mark === 'start')
      .map((e) => `${e.timestamp} ${e.score}:${e.name}`);
    expect(starts).toEqual(['100 a:intro', '200 a:next', '250 b:cross', '500 b:intro']);
  });

  it('only refuses a placement that waits on itself in its own score', () => {
    const m = mix<Row, Pose>(K);
    m.cue({ patch: hold(100), name: 'x', score: 'a', anchor: { start: { after: 'y' } } });
    expect(() =>
      m.cue({ patch: hold(100), name: 'y', score: 'b', anchor: { start: { after: 'x' } } }),
    ).not.toThrow();
    expect(() =>
      m.cue({ patch: hold(100), name: 'y', score: 'a', anchor: { start: { after: 'x' } } }),
    ).toThrow(/itself/);
  });
});

describe('announced marks', () => {
  it('starts a voice waiting on a mark when the host announces it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const burst = m.cue({ patch: dim(0), anchor: { start: { with: 'reply' } } });
    m.sync(500);
    expect(burst.state).toBe('pending');
    m.announce('reply');
    m.sync(516);
    expect(burst.state).toBe('live');
    expect(at(m, 0, 1000)).toContain(`500 ${burst.id} start`);
  });

  it('takes an announced time ahead, lists it, and lets a read ahead see it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: dim(0), fade: { in: 200 }, anchor: { in: { with: 'beat' } } });
    m.announce('beat', { at: 1200, tags: ['music'] });
    m.sync(16);
    const marks = m.marks(0, 2000);
    expect(marks.find((e) => e.name === 'beat')).toEqual({
      timestamp: 1200,
      mark: undefined,
      voice: undefined,
      score: undefined,
      name: 'beat',
      tags: ['music'],
    });
    const r = { id: 'r' };
    expect(m.project(900).probe(r).gain).toBe(1);
    expect(m.project(1100).probe(r).gain).toBeCloseTo(0.75, 9);
    expect(m.project(1300).probe(r).gain).toBe(0.5);
  });

  it('says held for a channel whose voice still waits on a mark nobody announced', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: dim(0), anchor: { start: { after: 'reply' } } });
    m.cue({ patch: hold(500) });
    const r = { id: 'r' };
    m.probe(r);
    expect(m.project(1000).assess(r)).toEqual({ x: 'exact', gain: 'held' });
  });

  it('reads back only what had been announced by then', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 5000 } });
    const r = { id: 'r' };
    m.sync(0);
    m.cue({ patch: dim(0), anchor: { start: { with: 'beat' } } });
    const seen = new Map<number, number>();
    for (let t = 0; t <= 1600; t += 50) {
      m.sync(t);
      if (t === 500) m.announce('beat', { at: 1000 });
      seen.set(t, m.probe(r).gain);
    }
    for (const t of [300, 600, 950, 1000, 1500])
      expect([t, m.project(t).probe(r).gain]).toEqual([t, seen.get(t)]);
  });

  it('keeps announced marks to their score', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const mine = m.cue({ patch: dim(0), score: 'a', anchor: { start: { with: 'go' } } });
    m.announce('go', { score: 'b' });
    m.sync(16);
    expect(mine.state).toBe('pending');
    m.announce('go', { score: 'a' });
    m.sync(32);
    expect(mine.state).toBe('live');
  });
});

describe('an anchor to a voice that has already left, without history', () => {
  const run = (m: ReturnType<typeof mix<Row, Pose>>, from: number, to: number) => {
    for (let t = from; t <= to; t += 10) m.sync(t);
  };

  it('places it as a mix with history does, and the mix comes to rest', () => {
    const states = (history: boolean) => {
      const m = mix<Row, Pose>(K, history ? { history: { ms: 10_000 } } : {});
      m.sync(0);
      m.cue({ patch: hold(100), loop: false, name: 'a' });
      run(m, 10, 300);
      const b = m.cue({ patch: hold(500), loop: false, anchor: { start: { after: 'a' } } });
      const seen: string[] = [];
      for (let t = 310; t <= 900; t += 100) {
        m.sync(t);
        seen.push(b.state);
      }
      return { seen, inert: m.inert };
    };
    const without = states(false);
    expect(without).toEqual(states(true));
    expect(without.seen).toEqual(['live', 'live', 'live', 'done', 'done', 'done']);
    expect(without.inert).toBe(true);
  });

  it('reads the last to leave under a name by default, and the first when asked', () => {
    const follows = (resolver: 'last' | 'first') => {
      const m = mix<Row, Pose>(K);
      m.sync(0);
      m.cue({ patch: hold(100), loop: false, name: 'a' });
      run(m, 10, 150);
      m.cue({ patch: hold(100), loop: false, name: 'a' });
      run(m, 160, 400);
      const b = m.cue({
        patch: hold(10),
        loop: false,
        anchor: { start: { after: { name: 'a', resolver }, by: 1000 } },
      });
      let t = 400;
      while (b.state === 'pending' && t < 3000) {
        t += 10;
        m.sync(t);
      }
      return t;
    };
    // The first `a` ended at 100 and the second at 250; each follower starts 1000 ms after its own.
    expect([follows('last'), follows('first')]).toEqual([1250, 1100]);
  });

  it('keeps no more than the first and last voice under a name, however many leave', () => {
    const m = mix<Row, Pose>(K);
    let t = 0;
    m.sync(t);
    for (let i = 0; i < 200; i++) {
      m.cue({ patch: hold(10), loop: false, name: 'a', tags: ['row'] });
      for (let k = 0; k < 3; k++) {
        t += 10;
        m.sync(t);
      }
    }
    expect((m as unknown as { departed: { all: Set<unknown> } }).departed.all.size).toBe(2);
  });

  it('answers only where no voice still in the mix does', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), loop: false, name: 'a' });
    run(m, 10, 300);
    m.cue({ patch: hold(1000), loop: false, name: 'a' });
    m.sync(310);
    const b = m.cue({
      patch: hold(10),
      loop: false,
      anchor: { start: { of: { name: 'a', resolver: 'first' }, mark: 'start', by: 1000 } },
    });
    // The `a` still playing started at 300; the first `a`, long gone, at 0.
    let t = 310;
    while (b.state === 'pending' && t < 3000) {
      t += 10;
      m.sync(t);
    }
    expect(t).toBe(1300);
  });

  it('finds one that has left even past the reach of history', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 200 } });
    m.sync(0);
    m.cue({ patch: hold(100), loop: false, name: 'a' });
    run(m, 10, 1000);
    const b = m.cue({ patch: hold(10), loop: false, anchor: { start: { after: 'a', by: 2000 } } });
    let t = 1000;
    while (b.state === 'pending' && t < 5000) {
      t += 10;
      m.sync(t);
    }
    expect(t).toBe(2100);
  });

  it("lets go of an owner's voices once the owner has left", () => {
    const m = mix<Row, Pose>(K);
    let t = 0;
    m.sync(t);
    for (let i = 0; i < 50; i++) {
      const owner = m.owns({});
      m.cue({ patch: hold(10), loop: false, name: 'child', owner });
      for (let k = 0; k < 3; k++) {
        t += 10;
        m.sync(t);
      }
      owner.fade({ over: 0 });
      for (let k = 0; k < 2; k++) {
        t += 10;
        m.sync(t);
      }
    }
    // The owners themselves stay, as first and last of their unnamed set; none of their children.
    expect(
      (m as unknown as { departed: { all: Set<unknown> } }).departed.all.size,
    ).toBeLessThanOrEqual(2);
  });
});

describe('a placement whose end comes before its start', () => {
  const scene = (lanes: boolean, end: Anchor, out = 200) => {
    const m = mix<Row, Pose>(K, { lanes });
    m.sync(0);
    m.cue({ patch: hold(300), name: 'a', start: 100, loop: false });
    const b = m.cue({
      patch: dim(1000),
      name: 'b',
      fade: { out },
      anchor: { start: { after: 'a' }, end },
    });
    m.cue({ patch: hold(100), name: 'c', loop: false, anchor: { start: { after: 'b' } } });
    return { m, b };
  };

  it('is an instant: it starts and ends at its start, and what waits on it follows', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const lanes of [true, false]) {
      const { m, b } = scene(lanes, { with: 'a' });
      expect(at(m, 0, 5000).filter((l) => / [bc] /.test(l))).toEqual([
        '400 b start',
        '400 b in',
        '400 b out',
        '400 b end',
        '400 c start',
        '400 c in',
        '500 c coast',
        '500 c out',
        '500 c end',
      ]);
      const row = { id: 'r' };
      for (let t = 16; t <= 480; t += 16) {
        m.sync(t);
        expect(m.probe(row).gain, `lanes ${lanes} at ${t}`).toBe(1);
      }
      expect(b.state).toBe('done');
    }
    warn.mockRestore();
  });

  it('warns once, naming the voice', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { m } = scene(true, { with: 'a' });
    for (let t = 16; t <= 480; t += 16) m.sync(t);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/b's placement ends before it starts/);
    warn.mockRestore();
  });

  it('shortens the fade of an end that leaves it less room than fade.out', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const lanes of [true, false]) {
      // a ends at 400, so b starts there and is to be gone 80 ms on.
      const { m } = scene(lanes, { after: 'a', by: 80 });
      expect(at(m, 0, 5000).filter((l) => / b /.test(l))).toEqual([
        '400 b start',
        '400 b in',
        '400 b out',
        '480 b end',
      ]);
      const row = { id: 'r' };
      m.sync(440);
      expect(m.probe(row).gain, `lanes ${lanes}`).toBeCloseTo(0.75);
      m.sync(480);
      expect(m.probe(row).gain, `lanes ${lanes}`).toBe(1);
    }
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('keeps an out before the start at the start, where its fade begins', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(300), name: 'a', start: 100, loop: false });
    m.cue({
      patch: dim(1000),
      name: 'b',
      fade: { out: 200 },
      anchor: { start: { after: 'a' }, out: { with: 'a' } },
    });
    expect(at(m, 0, 5000).filter((l) => / b /.test(l))).toEqual([
      '400 b start',
      '400 b in',
      '400 b out',
      '600 b end',
    ]);
  });
});

describe('marks placed inside a voice', () => {
  it('lists each beside the five, at its voice ms on the mix clock', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(1000), name: 'a', start: 100, rate: 2, marks: { drop: 340, rise: 0 } });
    expect(at(m, 0, 1000)).toEqual([
      '100 a start',
      '100 a in',
      '100 a rise',
      '270 a drop',
      '600 a coast',
      '600 a out',
      '600 a end',
    ]);
  });

  it('places another voice by one, and moves it with its voice', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const a = m.cue({ patch: hold(1000), name: 'a', start: 100, marks: { drop: 340 } });
    const b = m.cue({
      patch: hold(100),
      name: 'b',
      anchor: { start: { of: 'a', mark: 'drop', by: 10 } },
    });
    expect(at(m, 0, 500).filter((l) => / b start/.test(l))).toEqual(['450 b start']);
    m.sync(200);
    a.rate = 2;
    m.sync(210);
    // 100 voice ms in at 200, so 340 is reached 120 mix ms later.
    expect(at(m, 0, 500).filter((l) => / b start/.test(l))).toEqual(['330 b start']);
    m.sync(330);
    expect(b.state).toBe('live');
  });

  it('is reached once: on the first pass at or after where the voice starts', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(1000), name: 'a', start: 0, loop: 3, seek: 1500, marks: { drop: 340 } });
    m.cue({ patch: hold(1000), name: 'b', start: 0, loop: true, marks: { drop: 340 } });
    expect(at(m, 0, 10_000).filter((l) => / drop/.test(l))).toEqual(['340 b drop', '840 a drop']);
  });

  it('is not reached past where its voice ends, nor while its clock runs back', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(1000), name: 'a', start: 0, marks: { drop: 800 }, anchor: { end: 500 } });
    m.cue({ patch: hold(1000), name: 'b', start: 0, rate: -1, marks: { drop: 300 } });
    m.cue({ patch: hold(1000), name: 'c', start: 0, marks: { drop: 300 }, anchor: { end: 500 } });
    expect(at(m, 0, 10_000).filter((l) => / drop/.test(l))).toEqual(['300 c drop']);
  });

  it('waits pending on a mark its target does not declare, an inherited name included', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(1000), name: 'a', start: 0, marks: { drop: 340 } });
    const b = m.cue({ patch: hold(100), anchor: { start: { of: 'a', mark: 'toString' } } });
    const c = m.cue({ patch: hold(100), anchor: { start: { of: 'a', mark: 'lift' } } });
    m.sync(2000);
    expect([b.state, c.state]).toEqual(['pending', 'pending']);
  });

  it("refuses a mark named as one of the five, or outside a pass of its voice's patch", () => {
    const m = mix<Row, Pose>(K);
    expect(() => m.cue({ patch: hold(1000), marks: { end: 10 } })).toThrow(/one of a voice's own/);
    expect(() => m.cue({ patch: hold(1000), marks: { drop: 1000 } })).toThrow(/0 up to 1000/);
    expect(() => m.cue({ patch: hold(1000), marks: { drop: -1 } })).toThrow(/0 up to 1000/);
    expect(() => m.cue({ patch: hold(0), marks: { drop: Number.NaN } })).toThrow(/0 or more/);
    expect(() => m.owns({ marks: { start: 0 } })).toThrow(/one of a voice's own/);
    m.cue({ patch: hold(0), marks: { drop: 5000 } });
  });

  it("puts an owner's on its own clock", () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const o = m.owns({ name: 'o', start: 100, rate: 0.5, marks: { drop: 200 } });
    m.cue({ patch: hold(1000), owner: o, start: 0 });
    expect(at(m, 0, 10_000).filter((l) => / drop/.test(l))).toEqual(['500 o drop']);
  });

  it('answers an anchor once its voice has left, with no history', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), name: 'a', loop: false, marks: { drop: 40 } });
    for (let t = 10; t <= 300; t += 10) m.sync(t);
    const b = m.cue({
      patch: hold(1000),
      loop: false,
      anchor: { start: { of: 'a', mark: 'drop' }, end: { of: 'a', mark: 'drop', by: 400 } },
    });
    m.sync(310);
    expect(b.state).toBe('live');
    m.sync(450);
    expect(b.state).toBe('done');
  });

  it.each([Infinity, -Infinity, Number.NaN, -1])('refuses a booking window of %s ms', (ahead) => {
    const m = mix<Row, Pose>(K);
    expect(() => m.book({ clock: () => 0, ahead, late: 0, take: () => undefined })).toThrow(
      new RangeError(`blits: ahead is a finite number of ms, not ${ahead}`),
    );
  });

  it('is booked as a mark, by its name', () => {
    const m = mix<Row, Pose>(K);
    let host = 0;
    const took: string[] = [];
    m.book({
      clock: () => host,
      ahead: 100,
      late: 40,
      take(item, when) {
        if ('mark' in item) took.push(`${when} ${item.name} ${item.mark}`);
        return undefined;
      },
    });
    m.cue({ patch: hold(1000), name: 'a', start: 0, marks: { drop: 340 } });
    for (host = 0; host <= 1200; host += 16) m.sync(host);
    expect(took.filter((t) => / drop/.test(t))).toEqual(['340 a drop']);
  });

  it('is a stop for a read ahead, as the five are', () => {
    const read: number[] = [];
    const weight = (_r: Row, s: { timestamp: number }) => {
      read.push(s.timestamp);
      return 1;
    };
    const m = mix<Row, Pose>(K);
    m.cue({ patch: hold(1000), start: 0, weight, marks: { drop: 340 } });
    m.sync(0);
    m.probe({ id: 'r' });
    read.length = 0;
    m.project(600).probe({ id: 'r' });
    expect(read).toContain(340);
  });
});
