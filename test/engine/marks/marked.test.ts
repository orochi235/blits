import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Handle, Mix } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';

// Every `marks` call below is also checked against a visit to every voice: test/setup.ts turns
// `defaults.checkMarks` on, so a stale entry in the index throws where it is read.

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}

/** Writes nothing and never ends: a voice that only carries a clock and the marks on it. */
const silent = patch<Part, Pose>(0, () => ({}), { writes: [] });
const still = patch<Part, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });

/** The marks in a window as `[voice, mark, timestamp]`. */
const listed = (m: Mix<Part, Pose>, from: number, to: number) =>
  m.marks(from, to).map((k) => [k.voice, k.mark, k.timestamp]);

/** When `timer`'s `due` falls on the host clock, or undefined where nothing fixes it. */
const dueOf = (m: Mix<Part, Pose>, timer: Handle<Part>) =>
  m.marks(-1e12, 1e12).find((k) => k.voice === timer.id && k.mark === 'due')?.timestamp;

/** A timer a host re-arms: due `ms` along its own clock from now, which `seek` moves. */
const timer = (m: Mix<Part, Pose>, ms: number) =>
  m.cue({ patch: silent, marks: { due: 0 }, seek: -ms, tags: ['timer'] });

describe('marks from the index', () => {
  it('orders by time, then voice, then each voice’s own order of its marks', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const a = m.cue({ patch: still, marks: { drop: 100 } });
    const b = m.cue({ patch: still, marks: { drop: 100, beat: 0 } });
    expect(listed(m, 0, 1000)).toEqual([
      [a.id, 'start', 0],
      [a.id, 'in', 0],
      [b.id, 'start', 0],
      [b.id, 'in', 0],
      [b.id, 'beat', 0],
      [a.id, 'drop', 100],
      [b.id, 'drop', 100],
      [a.id, 'coast', 400],
      [a.id, 'out', 400],
      [a.id, 'end', 400],
      [b.id, 'coast', 400],
      [b.id, 'out', 400],
      [b.id, 'end', 400],
    ]);
    expect(listed(m, 50, 399)).toEqual([
      [a.id, 'drop', 100],
      [b.id, 'drop', 100],
    ]);
  });

  it('answers each frame with only what came due in it, once', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const timers = [250, 40, 900, 40, 600].map((ms) => timer(m, ms));
    const woke: [number, number][] = [];
    let last = 0;
    for (let t = 16; t <= 1000; t += 16) {
      m.sync(t);
      for (const k of m.marks(last + 1e-9, t))
        if (k.mark === 'due') woke.push([k.voice as number, t]);
      last = t;
    }
    const ids = timers.map((h) => h.id);
    expect(woke).toEqual([
      [ids[1], 48],
      [ids[3], 48],
      [ids[0], 256],
      [ids[4], 608],
      [ids[2], 912],
    ]);
  });

  it('follows a fade set for a time ahead', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: still, loop: true, fade: { out: 50 } });
    expect(listed(m, 1, 1e9)).toEqual([]);
    m.sync(16);
    h.fade({ at: 300 });
    expect(listed(m, 1, 1e9)).toEqual([
      [h.id, 'out', 300],
      [h.id, 'end', 350],
    ]);
  });

  it('moves a mark when its voice’s rate changes, and loses it at rate 0', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = timer(m, 100);
    expect(dueOf(m, h)).toBe(100);
    m.sync(20);
    h.rate = 0.5;
    expect(dueOf(m, h)).toBe(180);
    h.rate = 0;
    expect(dueOf(m, h)).toBeUndefined();
    m.sync(60);
    h.rate = 2;
    expect(dueOf(m, h)).toBe(100);
  });

  it('moves every mark when the mix’s own rate changes', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = timer(m, 100);
    m.sync(20);
    m.rate = 0.5;
    expect(dueOf(m, h)).toBe(180);
    m.rate = 0;
    expect(dueOf(m, h)).toBeUndefined();
    expect(m.marks(0, Number.POSITIVE_INFINITY).filter((k) => k.voice === h.id)).toEqual([]);
  });

  it('drops a voice’s marks once it leaves, and keeps them under history', () => {
    const plain = mix<Part, Pose>(K);
    plain.sync(0);
    const p = plain.cue({ patch: still, marks: { drop: 300 } });
    plain.sync(16);
    p.fade();
    plain.sync(32);
    expect(listed(plain, -1e9, 1e9)).toEqual([]);

    const kept = mix<Part, Pose>(K, { history: { ms: 5000, every: 50, tape } });
    kept.sync(0);
    const k = kept.cue({ patch: still, marks: { drop: 300 } });
    kept.sync(16);
    k.fade();
    kept.sync(32);
    expect(listed(kept, -1e9, 1e9)).toEqual([
      [k.id, 'start', 0],
      [k.id, 'in', 0],
      [k.id, 'out', 16],
      [k.id, 'end', 16],
    ]);
  });

  it('a mark a voice leaves before is never reached', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = timer(m, 500);
    m.sync(16);
    h.fade({ at: 200 });
    expect(dueOf(m, h)).toBeUndefined();
  });

  it('follows a seek of the mix back and forward', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, every: 50, tape } });
    m.sync(0);
    const h = timer(m, 300);
    for (let t = 16; t <= 400; t += 16) m.sync(t);
    h.seek(-200);
    expect(dueOf(m, h)).toBe(600);
    // Back before the handle's seek, the index answers as a visit does, which setup checks.
    m.seek(100);
    expect(dueOf(m, h)).toBeDefined();
    m.seek(400);
    expect(dueOf(m, h)).toBe(600);
  });

  it('follows a seek of the voice back and forward', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = timer(m, 300);
    m.sync(100);
    h.seek(-50);
    expect(dueOf(m, h)).toBe(150);
    h.seek(-1000);
    expect(dueOf(m, h)).toBe(1100);
  });

  it('a timer held at rate 0 is due never, and armed again at once', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = timer(m, 100);
    h.rate = 0;
    for (let t = 16; t <= 2000; t += 16) m.sync(t);
    expect(m.marks(0, 1e12).filter((k) => k.mark === 'due')).toEqual([]);
    h.seek(-250);
    h.rate = 1;
    expect(dueOf(m, h)).toBe(2250);
  });

  it('a timer armed to now is due now, and in a window ending now', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = timer(m, 1000);
    m.sync(400);
    h.seek(0);
    expect(dueOf(m, h)).toBe(400);
    expect(listed(m, 390, 400)).toEqual([[h.id, 'due', 400]]);
    // At rate 0 too: a clock standing at its mark is there now.
    h.rate = 0;
    expect(dueOf(m, h)).toBe(400);
  });

  it('a timer that came due and is armed again comes due again', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = timer(m, 50);
    m.sync(64);
    expect(listed(m, 49, 64)).toEqual([[h.id, 'due', 50]]);
    h.seek(-100);
    expect(listed(m, 49, 64)).toEqual([]);
    expect(dueOf(m, h)).toBe(164);
  });

  it('keeps the answers of a visit to every voice through cues, rates, fades and seeks', () => {
    // A small seeded walk: test/setup.ts checks each answer against a visit to every voice.
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const m = mix<Part, Pose>(K, { history: { ms: 2000, every: 50, tape } });
    const hs: Handle<Part>[] = [];
    let t = 0;
    m.sync(t);
    for (let step = 0; step < 400; step++) {
      t += 16;
      m.sync(t);
      const r = rand();
      if (r < 0.2) hs.push(timer(m, rand() * 500));
      else if (r < 0.3) hs.push(m.cue({ patch: still, marks: { drop: rand() * 399 } }));
      else if (hs.length > 0) {
        const h = hs[Math.floor(rand() * hs.length)] as Handle<Part>;
        if (h.state === 'done') continue;
        if (r < 0.45) h.rate = [0, 0.5, 1, 2][Math.floor(rand() * 4)] as number;
        else if (r < 0.6) h.seek(-rand() * 300);
        else if (r < 0.65) h.fade({ at: t + rand() * 200 });
        else if (r < 0.7) m.rate = [0, 1, 1.5][Math.floor(rand() * 3)] as number;
        else if (r < 0.72 && t > 500) m.seek(t - 300);
      }
      m.marks(t - 16, t);
      m.marks(t, t + 400);
    }
  });
});

describe('marks placed inside a voice', () => {
  it('lists one inside a patch that lasts for good', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const endless = patch<Part, Pose>(Number.POSITIVE_INFINITY, () => ({}), { writes: [] });
    const h = m.cue({ patch: endless, marks: { hit: 100 } });
    expect(m.marks(-1, 1e9).find((k) => k.voice === h.id && k.mark === 'hit')?.timestamp).toBe(100);
  });
});

describe('marks a fade moves', () => {
  /** The voice's marks by name, as `[mark, timestamp]`. */
  const own = (m: Mix<Part, Pose>, h: Handle<Part>) =>
    Object.fromEntries(
      m
        .marks(-1, 1e9)
        .filter((k) => k.voice === h.id)
        .map((k) => [k.mark, k.timestamp]),
    );

  it('keeps a voice’s own end where a fade is set for after it runs out', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }) });
    h.fade({ at: 300 });
    expect(own(m, h)).toMatchObject({ coast: 100, out: 100, end: 100 });
  });

  it('lists no in for a voice set to fade out before its fade in is over', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: still, fade: { in: 100 } });
    h.fade({ at: 25, over: 0 });
    expect(own(m, h)).toEqual({ start: 0, out: 25, end: 25 });
  });
});

describe('marks an owner reads from its children', () => {
  it('lists no mark inside a child its owner runs back through', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({});
    const c = m.cue({ owner: o, patch: still, marks: { hit: 50 } });
    expect(m.marks(-1, 1e9).some((k) => k.voice === c.id && k.mark === 'hit')).toBe(true);
    m.sync(80);
    o.rate = -1;
    expect(m.marks(-1, 1e9).some((k) => k.voice === c.id && k.mark === 'hit')).toBe(false);
  });

  it('moves an owner’s end when a child is cued under it', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({ name: 'o' });
    m.cue({ owner: o, patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }) });
    expect(m.marks(-1, 1e9).find((k) => k.name === 'o' && k.mark === 'end')?.timestamp).toBe(100);
    m.cue({ owner: o, patch: patch<Part, Pose>(200, () => ({ x: 1 }), { writes: ['x'] }) });
    expect(m.marks(-1, 1e9).find((k) => k.name === 'o' && k.mark === 'end')?.timestamp).toBe(200);
  });

  it('moves a child’s marks when its owner’s rate changes', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({});
    m.cue({ owner: o, name: 'k', start: 100, patch: still });
    expect(m.marks(-1, 1e9).find((k) => k.name === 'k' && k.mark === 'start')?.timestamp).toBe(100);
    o.rate = 2;
    expect(m.marks(-1, 1e9).find((k) => k.name === 'k' && k.mark === 'start')?.timestamp).toBe(50);
  });
});
