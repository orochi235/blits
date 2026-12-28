import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type Easing, kit, type MixOptions, mix, sum, tween } from '../../../src/index.js';
import { motionOf } from '../../../src/values/motion/motion.js';

type Pose = { x: number };
type Part = { id: string };
const a: Part = { id: 'a' };
const b: Part = { id: 'b' };
const K = kit<Pose>({ x: sum() });
const HISTORY: MixOptions = { history: { ms: 1e6, tape } };

const made = (opts: MixOptions = {}) => mix<Part, Pose>(K, opts);
const slide = () => tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: 'linear' });

describe('a motion patch several voices play', () => {
  it('keeps the clock of a mix still playing once the one cued last retires', () => {
    const p = slide();
    const [first, second] = [made(), made()];
    first.sync(0);
    second.sync(0);
    first.cue({ patch: p });
    const last = second.cue({ patch: p });
    for (const m of [first, second]) {
      m.sync(100);
      m.probe(a);
    }
    last.fade({ over: 0 });
    second.sync(200);
    first.sync(300);
    first.probe(a);
    expect(p.read(a)?.value).toBeCloseTo(30);
    // And one change after it lands at that clock, not at its next read.
    p.set(a, 50);
    first.sync(400);
    expect(first.probe(a).x).toBeCloseTo(55);
  });

  it.each([
    ['one mix', false],
    ['two mixes', true],
  ])('reads and retargets each subject by the voice playing it, on %s', (_, apart) => {
    for (const order of [
      [a, b],
      [b, a],
    ]) {
      const p = slide();
      const m = made();
      const other = apart ? made() : m;
      m.sync(0);
      other.sync(0);
      m.cue({ patch: p, subjects: [a] });
      other.cue({ patch: p, subjects: [b], start: 100 });
      const show = (t: number) => {
        m.sync(t);
        if (apart) other.sync(t);
        return [m.probe(a).x, other.probe(b).x];
      };
      show(100);
      show(300);
      for (const s of order) expect(p.read(s)?.value).toBeCloseTo(s === a ? 30 : 20);
      for (const s of order) p.set(s, 50);
      const [x, y] = show(400);
      expect(x).toBeCloseTo(55);
      expect(y).toBeCloseTo(55);
    }
  });

  it('is on the voices a seek back leaves playing, and lands each subject by its own', () => {
    const p = slide();
    const m = made(HISTORY);
    m.sync(0);
    const early = m.cue({ patch: p, subjects: [a] });
    m.sync(100);
    m.probe(a);
    m.sync(500);
    m.cue({ patch: p });
    m.probe(a);
    m.sync(600);
    m.probe(a);
    m.seek(200);
    m.probe(a);
    expect(p.read(a)?.value).toBeCloseTo(20);
    m.sync(1700);
    m.probe(a);
    expect(early.landed).toBe(true);
  });

  it('waits on no subject another voice of the patch plays before it has landed', () => {
    const p = slide();
    const m = made();
    m.sync(0);
    const done = m.cue({ patch: p, subjects: [a] });
    m.probe(a);
    m.sync(900);
    m.probe(a);
    const late = m.cue({ patch: p, subjects: [b] });
    m.probe(b);
    m.sync(1100);
    m.probe(a);
    m.probe(b);
    expect([done.landed, late.landed]).toEqual([true, false]);
  });

  it('keeps nothing of the short-lived mixes that played it', () => {
    const p = slide();
    const keep = made();
    keep.sync(0);
    keep.cue({ patch: p });
    for (let i = 0; i < 50; i++) {
      const m = made();
      m.sync(0);
      const h = m.cue({ patch: p });
      m.probe(a);
      h.fade({ over: 0 });
    }
    // biome-ignore lint/suspicious/noExplicitAny: the record is private
    const state = motionOf(p) as any;
    expect(state.others).toBeNull();
    expect(state.owner.playing(state)).toBe(1);
  });

  describe.each([
    ['the mix with history cued first', true, 0],
    ['the mix with history cued last', false, 0],
    // Its frames are fewer, and its times later, than the other's.
    ['a mix without history that began later', true, 700],
  ])('with %s', (_, first, late) => {
    /** Retargets `a` at 300 and has the mix without history read past it first. */
    const play = () => {
      const p = slide();
      const kept = made({ history: { ms: 400, tape } });
      const bare = made();
      const cues = [() => kept.cue({ patch: p }), () => bare.cue({ patch: p })];
      kept.sync(0);
      bare.sync(late);
      for (const cue of first ? cues : cues.reverse()) cue();
      const show = (t: number) => {
        bare.sync(late + t);
        const x = bare.probe(a).x;
        kept.sync(t);
        expect(kept.probe(a).x).toBeCloseTo(x);
        return x;
      };
      for (let t = 0; t <= 300; t += 50) show(t);
      p.to(a, 0);
      expect(show(350)).toBeCloseTo(30 - 1.5);
      show(400);
      return { p, kept, bare, show };
    };

    it('keeps the stretches a projection reaches', () => {
      const { kept } = play();
      expect(kept.project(200).probe(a).x).toBeCloseTo(20);
      expect(kept.project(100).probe(a).x).toBeCloseTo(10);
      expect(kept.project(350).probe(a).x).toBeCloseTo(28.5);
    });

    it('keeps the stretches a seek reaches', () => {
      const { kept } = play();
      kept.seek(200);
      expect(kept.probe(a).x).toBeCloseTo(20);
    });

    it('lets go of them once nothing reaches them', () => {
      const { p, show } = play();
      // biome-ignore lint/suspicious/noExplicitAny: what it keeps is private
      const state = motionOf(p) as any;
      expect(state.older?.[0]?.length ?? 0).toBeGreaterThan(0);
      for (let t = 450; t <= 900; t += 50) show(t);
      expect(state.older?.[0] ?? []).toEqual([]);
    });
  });

  it('keeps a stretch a voice that left can still be read back at', () => {
    const p = slide();
    const kept = made(HISTORY);
    const bare = made();
    kept.sync(0);
    bare.sync(0);
    const h = kept.cue({ patch: p });
    bare.cue({ patch: p });
    for (const t of [0, 100, 200]) {
      kept.sync(t);
      kept.probe(a);
      bare.sync(t);
      bare.probe(a);
    }
    h.fade({ over: 0 });
    kept.sync(300);
    p.to(a, 0);
    for (const t of [300, 400, 500]) {
      bare.sync(t);
      bare.probe(a);
    }
    expect(kept.project(100).probe(a).x).toBeCloseTo(10);
    kept.seek(100);
    expect(kept.probe(a).x).toBeCloseTo(10);
  });

  it.each([
    ['with history', HISTORY],
    ['without', {}],
  ])('keeps what the voice behind has yet to play, %s', (_, opts) => {
    const p = slide();
    const m = made(opts);
    m.sync(0);
    m.cue({ patch: p, role: 'ahead', start: -500 });
    m.cue({ patch: p, role: 'behind' });
    m.sync(0);
    m.probe(a);
    p.to(a, 0, 600);
    for (const t of [100, 200, 300]) {
      m.sync(t);
      const x = (at: number) => (at < 600 ? at / 10 : 60 - (60 * (at - 600)) / 1000);
      expect(m.probe(a).x).toBeCloseTo(x(500 + t) + x(t));
    }
    if (opts === HISTORY) expect(m.project(0).probe(a).x).toBeCloseTo(50);
  });
});

describe('the side of an easing’s corner a motion patch reads', () => {
  const corner = { linear: [0, [0.25, 0.5], 1] } as Easing;
  const eased = () => tween<Part, Pose>('x', { from: 0, to: 100, ms: 100, ease: corner });

  it('is the one its voice runs on to, as its handle’s read gives it', () => {
    const p = eased();
    const m = made();
    m.sync(0);
    const h = m.cue({ patch: p });
    m.probe(a);
    m.sync(80);
    m.probe(a);
    expect([h.read(a, 50)?.velocity, p.read(a, 50)?.velocity]).toEqual([1500, 1500]);
    h.rate = -1;
    m.sync(110);
    m.probe(a);
    expect([h.read(a, 50), p.read(a, 50)]).toEqual([
      { value: 25, velocity: 500 },
      { value: 25, velocity: 500 },
    ]);
    expect(p.read(a)).toEqual(h.read(a));
  });

  it('is by an owner’s clock that turned back', () => {
    const p = eased();
    const m = made();
    m.sync(0);
    const owner = m.owns({ start: 0 });
    const h = m.cue({ patch: p, owner });
    m.probe(a);
    m.sync(80);
    m.probe(a);
    owner.rate = -1;
    m.sync(110);
    m.probe(a);
    expect([h.read(a, 50)?.velocity, p.read(a, 50)?.velocity]).toEqual([500, 500]);
  });

  it('is a motion’s own where an easing reads it inside another’s read', () => {
    const inner = eased();
    let velocity: unknown;
    const outer = tween<Part, Pose>('x', {
      from: 0,
      to: 100,
      ms: 100,
      ease: (u) => {
        velocity = inner.read(a, 50)?.velocity;
        return u;
      },
    });
    const [m, back] = [made(), made()];
    for (const one of [m, back]) one.sync(0);
    m.cue({ patch: inner });
    const h = back.cue({ patch: outer });
    for (const one of [m, back]) {
      one.sync(80);
      one.probe(a);
    }
    h.rate = -1;
    h.read(a, 33);
    expect(velocity).toBe(1500);
  });

  it('is the forward one for a subject no voice plays it on', () => {
    const p = eased();
    const m = made();
    m.sync(0);
    const h = m.cue({ patch: p, subjects: [b] });
    m.probe(b);
    p.to(a, 100, 500);
    m.sync(80);
    h.rate = -1;
    m.sync(90);
    expect(p.read(a, 50)?.velocity).toBe(1500);
  });
});

it('holds a tween at its start until its release, under an easing that jumps there', () => {
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ms: 100,
    ease: { steps: 4, jump: 'start' },
  });
  for (const lanes of [true, false]) {
    const m = made({ lanes });
    m.sync(0);
    m.cue({ patch: p });
    expect(m.probe(a).x).toBe(25);
    expect(p.read(a, -1)).toEqual({ value: 0, velocity: 0 });
    expect(p.read(a, 0)?.value).toBe(25);
  }
  // Nor does a stretch booked ahead play before the one it follows.
  p.set(a, 50, 300);
  expect(p.read(a, -1)?.value).toBe(0);
});
