import { beforeEach, describe, expect, it } from 'vitest';
import { kit, last, mul, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { gate, lag, slew } from '../../../../src/engine/mix/signals/follow.js';
import { reading } from '../../../../src/engine/mix/signals/reading.js';
import {
  heard,
  input,
  inputChangedSince,
  level,
  peak,
  scale,
  subjectFree,
} from '../../../../src/engine/mix/signals/signals.js';
import type { Setting } from '../../../../src/types.js';
import { mixHex } from '../../../../src/values/color/color.js';
import { spring, tween } from '../../../../src/values/motion/motion.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  gain: number;
  crawl: number;
  color?: number;
}
const PART = kit<Pose>({ gain: mul(), crawl: sum(), color: last<number>({ lerp: mixHex }) });
interface Part {
  id: string;
}
const part = { id: 'a' };

// One voice and one subject's worth of kept state, as the mix would hold it.
let kept = new Map<object, unknown>();
beforeEach(() => {
  kept = new Map();
});
const frame = (now: number, dt: number): Setting => ({
  timestamp: now,
  dt,
  elapsed: now,
  pass: 0,
  weight: 0,
  state: undefined as never,
  host: undefined,
  keep: (owner, init) => {
    if (!kept.has(owner)) kept.set(owner, init());
    return kept.get(owner) as never;
  },
  send: () => {},
});

describe('band quiet', () => {
  it('a signal held inside a gate band for a whole pass produces no switch', () => {
    const input = level<Part>(0.9);
    const held = gate<Part>(input, { on: 0.6, off: 0.4 });
    expect(held(part, frame(0, 0))).toBe(1);

    const wander = [0.55, 0.45, 0.59, 0.41, 0.5, 0.58];
    wander.forEach((v, i) => {
      input.set(v);
      expect(held(part, frame(16 * (i + 1), 16))).toBe(1);
    });

    input.set(0.3);
    expect(held(part, frame(200, 16))).toBe(0);
    input.set(0.5);
    expect(held(part, frame(216, 16))).toBe(0);
  });

  it("a rest-less channel's contribution holds inside the band rather than flickering", () => {
    const k = level<Part>(1);
    const m = mix<Part, Pose>(PART, { band: { on: 0.6, off: 0.4 } });
    m.cue({
      patch: patch<Part, Pose>(0, () => ({ color: 0x00ff00 }), { writes: ['color'] }),
      weight: k,
    });
    m.sync(0);
    expect(m.probe(part).color).toBe(0x00ff00);

    for (const [i, w] of [0.55, 0.45, 0.58, 0.42].entries()) {
      k.set(w);
      m.sync(16 * (i + 1));
      expect(m.probe(part).color).toBe(0x00ff00);
    }

    k.set(0.2);
    m.sync(100);
    expect(m.probe(part).color).toBeUndefined();
  });
});

describe('slew', () => {
  it('takes no options and follows at once', () => {
    const input = level<Part>(0);
    const followed = slew<Part>(input);
    expect(followed(part, frame(0, 0))).toBe(0);
    input.set(1);
    expect(followed(part, frame(16, 16))).toBe(1);
  });

  it('follows its input no faster than the rate limit, and snaps on an infinite dt', () => {
    const input = level<Part>(0);
    const followed = slew<Part>(input, { riseMs: 100, fallMs: 200 });
    expect(followed(part, frame(0, 0))).toBe(0);

    input.set(1);
    expect(followed(part, frame(50, 50))).toBeCloseTo(0.5, 9);
    expect(followed(part, frame(100, 50))).toBeCloseTo(1, 9);

    input.set(0);
    expect(followed(part, frame(150, 50))).toBeCloseTo(0.75, 9);

    expect(followed(part, frame(200, Number.POSITIVE_INFINITY))).toBe(0);
  });

  it('starts at from on first sight and climbs from there, not from its input', () => {
    const followed = slew<Part>(level<Part>(1), { riseMs: 100, from: 0 });
    expect(followed(part, frame(0, 0))).toBe(0);
    expect(followed(part, frame(50, 50))).toBeCloseTo(0.5, 9);
    expect(followed(part, frame(100, 50))).toBeCloseTo(1, 9);
  });

  it('lag starts at from too, and closes the exponential share of the way from it', () => {
    const followed = lag<Part>(level<Part>(1), { riseMs: 100, from: 0, floor: 0 });
    expect(followed(part, frame(0, 0))).toBe(0);
    expect(followed(part, frame(100, 100))).toBeCloseTo(1 - Math.exp(-1), 9);
  });

  it('starts on its input rather than at from when dt is infinite', () => {
    const inf = Number.POSITIVE_INFINITY;
    expect(slew<Part>(level<Part>(1), { riseMs: 100, from: 0 })(part, frame(0, inf))).toBe(1);
    kept = new Map();
    expect(lag<Part>(level<Part>(1), { riseMs: 100, from: 0 })(part, frame(0, inf))).toBe(1);
  });

  it('a mix under reduced motion shows a from-started slew on its input from the first frame', () => {
    const crawl = patch<Part, Pose>(0, () => ({ crawl: 1 }), { writes: ['crawl'] });
    const m = mix<Part, Pose>(PART, { reduce: true });
    m.cue({ patch: crawl, weight: slew<Part>(level<Part>(1), { riseMs: 100, from: 0 }) });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(1);
  });

  it('answers twice in one frame with one value, so a wrapper probing twice costs nothing', () => {
    const input = level<Part>(1);
    const followed = slew<Part>(input, { riseMs: 100 });
    followed(part, frame(0, 0));
    const first = followed(part, frame(50, 50));
    const second = followed(part, frame(50, 50));
    expect(second).toBe(first);
  });

  it('state belongs to the voice reading it, so two voices handed one slew follow on their own', () => {
    const input = level<Part>(0);
    const shared = slew<Part>(input, { riseMs: 100 });
    const gain = patch<Part, Pose>(0, () => ({ gain: 0 }), { writes: ['gain'] });
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: gain, weight: shared });
    m.sync(0);
    m.probe(part);
    input.set(1);
    m.cue({ patch: gain, weight: shared, start: 50 });
    m.sync(50);
    // The first voice is halfway up and the second, seeing the part for the first time, snaps to
    // 1: gain is (1 − 0.5)(1 − 1). One shared state would read 0.5 for both, and 0.25.
    expect(m.probe(part).gain).toBeCloseTo(0, 9);
  });

  it('measures its own gap, not the gap the voice caught up by', () => {
    const input = level<Part>(0);
    const m = mix<Part, Pose>(PART);
    m.cue({
      patch: patch<Part, Pose>(0, () => ({ gain: 0 }), { writes: ['gain'] }),
      weight: slew(input, { riseMs: 1000 }),
    });
    m.sync(0);
    m.probe(part);
    input.set(1);
    const seen: number[] = [];
    for (let t = 100; t <= 500; t += 100) {
      m.sync(t);
      seen.push(1 - m.probe(part).gain);
    }
    for (const [i, w] of seen.entries()) expect(w).toBeCloseTo(0.1 * (i + 1), 9);
  });

  it('marks itself driven by outside input when what it follows is', () => {
    expect(slew(level<Part>(0), { riseMs: 100 }).input).toBe(true);
    expect(gate(peak(level<Part>(0)), 0.5).input).toBe(true);
    expect(slew<Part>(() => 0.5, { riseMs: 100 }).input).toBeUndefined();
  });
});

describe('input', () => {
  it('marks a host’s own read as an input, and one built on others as they are', () => {
    const own = input<Part>(() => 0.5);
    expect(own.input).toBe(true);
    expect(own(part, frame(0, 16))).toBe(0.5);
    const plain = (): number => 0.25;
    expect(input<Part>((p, s) => own(p, s) * 2, [own]).input).toBe(true);
    expect(input<Part>((p, s) => plain() + own(p, s), [plain, own]).input).toBe(true);
    expect(input<Part>(() => plain(), [plain]).input).toBeUndefined();
  });

  it('gives each use of the same callback its own signal and dependencies', () => {
    const read = () => 0.5;
    const source = input<Part>(read);
    const wrapper = input<Part>(read, [source]);
    const other = input<Part>(read, [wrapper]);
    expect(source).not.toBe(read);
    expect(wrapper).not.toBe(source);
    expect(other).not.toBe(wrapper);
    for (const signal of [source, wrapper, other]) {
      const before = reading.inputs;
      signal.touch();
      expect(inputChangedSince(source, before)).toBe(true);
    }
  });

  it('reports first touches through nested wrappers and combinators', () => {
    const source = input<Part>(() => 0.5);
    const direct = input<Part>(source.bind(undefined), [source]);
    const combined = peak(direct, level<Part>());
    const wrapper = input<Part>(combined.bind(undefined), [combined]);
    const before = reading.inputs;
    wrapper.touch();
    expect(inputChangedSince(source, before)).toBe(true);
  });

  it('reports its changes through what is built on it, unless a hand-flagged signal is among them', () => {
    const own = input<Part>(() => 0.5);
    const flagged = Object.assign((): number => 1, { input: true });
    expect(heard(own)).toBe(true);
    expect(heard(gate(peak(own), 0.5))).toBe(true);
    expect(heard(input<Part>((p, s) => own(p, s), [own]))).toBe(true);
    expect(heard(input<Part>((p, s) => own(p, s) * flagged(), [own, flagged]))).toBe(false);
    expect(heard(level<Part>(0))).toBe(true);
  });
});

describe('lag', () => {
  it('takes no options and follows at once', () => {
    const input = level<Part>(0);
    const followed = lag<Part>(input);
    expect(followed(part, frame(0, 0))).toBe(0);
    input.set(1);
    expect(followed(part, frame(16, 16))).toBe(1);
  });

  it('closes 1 − exp(−gap / ms) of the distance, rising and falling on their own constants', () => {
    const input = level<Part>(0);
    const followed = lag<Part>(input, { riseMs: 100, fallMs: 200 });
    expect(followed(part, frame(0, 0))).toBe(0);

    input.set(1);
    expect(followed(part, frame(100, 100))).toBeCloseTo(1 - Math.exp(-1), 12);

    input.set(0);
    const from = 1 - Math.exp(-1);
    expect(followed(part, frame(300, 200))).toBeCloseTo(from * Math.exp(-1), 12);

    expect(followed(part, frame(316, Number.POSITIVE_INFINITY))).toBe(0);
  });

  it('lands on its input once within floor of it, and never with floor 0', () => {
    const input = level<Part>(1);
    const landing = lag<Part>(input, { fallMs: 100 });
    const exact = lag<Part>(input, { fallMs: 100, floor: 0 });
    landing(part, frame(0, 0));
    exact(part, frame(0, 0));
    input.set(0);
    expect(landing(part, frame(1400, 1400))).toBe(0);
    expect(exact(part, frame(1400, 1400))).toBeCloseTo(Math.exp(-14), 15);
    expect(exact(part, frame(1400, 1400))).toBeGreaterThan(0);
  });

  it('reads the same at any frame spacing while its input holds still', () => {
    const read = (every: number): number => {
      kept = new Map();
      const input = level<Part>(0);
      const followed = lag<Part>(input, { riseMs: 100, fallMs: 100 });
      followed(part, frame(0, 0));
      input.set(1);
      let v = 0;
      for (let t = every; t <= 240; t += every) v = followed(part, frame(t, every));
      return v;
    };
    const exact = 1 - Math.exp(-240 / 100);
    for (const every of [5, 8, 16, 30, 48, 80, 240]) expect(read(every)).toBeCloseTo(exact, 12);
  });

  it('marks itself driven by outside input when what it follows is', () => {
    expect(lag<Part>(level<Part>(0), { riseMs: 10 }).input).toBe(true);
  });
});

describe('peak', () => {
  it('takes the peak of negative readings, which can then be scaled into a weight', () => {
    const loudest = peak(level<Part>(-12), level<Part>(-6));
    const setting = frame(0, 0);
    expect(loudest(part, setting)).toBe(-6);
    expect(scale(loudest, -12, 0)(part, setting)).toBe(0.5);
    expect(peak()(part, setting)).toBe(0);
  });

  it('is the loudest of its inputs', () => {
    const a = level<Part>(0.2);
    const b = level<Part>(0.7);
    expect(peak(a, b)(part, frame(0, 0))).toBe(0.7);
    b.set(0.1);
    expect(peak(a, b)(part, frame(16, 16))).toBe(0.2);
  });
});

describe('scale', () => {
  const at = (v: number, from: number, to: number) =>
    scale<Part>(() => v, from, to)(part, frame(0, 16));

  it('reads its input along a host range as 0..1, held at either end', () => {
    expect(at(0, 0, 400)).toBe(0);
    expect(at(100, 0, 400)).toBe(0.25);
    expect(at(400, 0, 400)).toBe(1);
    expect(at(-50, 0, 400)).toBe(0);
    expect(at(900, 0, 400)).toBe(1);
    expect(at(-30, -60, 0)).toBe(0.5);
  });

  it('runs backward when from is above to, and steps when they meet', () => {
    expect(at(100, 400, 0)).toBe(0.75);
    expect(at(500, 400, 0)).toBe(0);
    expect(at(4, 5, 5)).toBe(0);
    expect(at(5, 5, 5)).toBe(1);
  });

  it('bends the climb along a curve, held to 0..1 where the curve overshoots', () => {
    const along = (v: number, curve: Parameters<typeof scale>[3]) =>
      scale<Part>(() => v, 0, 400, curve)(part, frame(0, 16));
    expect(along(200, { curve: (u) => u * u })).toBe(0.25);
    expect(along(200, { curve: 'linear' })).toBe(0.5);
    expect(along(100, { curve: 'ease-in' })).toBeLessThan(0.25);
    expect(along(900, { curve: 'ease-in' })).toBe(1);
    expect(along(200, { curve: { steps: 4 } })).toBe(0.5);
    expect(along(200, { curve: (u) => u * 3 })).toBe(1);
    expect(along(200, { curve: (u) => u - 1 })).toBe(0);
    expect(along(Number.NaN, { curve: (u) => u * u })).toBeNaN();
    expect(() => scale<Part>(() => 0, 0, 1, { curve: 'wobble' as never })).toThrow(/no easing/);
  });

  it('is an input, reports its changes and reads alike for every subject where its input does', () => {
    const own = input<Part>(() => 0.5);
    const lvl = level<Part>(0);
    expect(scale(own, 0, 1).input).toBe(true);
    expect(heard(scale(own, 0, 1))).toBe(true);
    expect(subjectFree(scale(own, 0, 1))).toBe(false);
    expect(subjectFree(scale(lvl, 0, 1))).toBe(true);
    expect(scale<Part>(() => 1, 0, 1).input).toBeUndefined();
  });

  it('weights a voice by a host value in its own units', () => {
    const m = mix<Part, Pose>(PART, { name: 'scale' });
    const scroll = level<Part>(0);
    const crawl = patch<Part, Pose>(0, () => ({ crawl: 10 }), { writes: ['crawl'] });
    m.cue({ patch: crawl, weight: scale(scroll, 0, 400) });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(0);
    scroll.set(300);
    m.sync(16);
    expect(m.probe(part).crawl).toBeCloseTo(7.5);
  });
});

describe.each([
  ['slew', () => slew<Part>(() => 1, { riseMs: 1000, from: 0 })],
  ['lag', () => lag<Part>(() => 1, { riseMs: 1000, from: 0 })],
] as const)('%s under maxDt', (_name, make) => {
  it('moves by no more than maxDt across a long gap', () => {
    const m = mix<Part, Pose>(PART, { maxDt: 50, lanes: false });
    const crawl = patch<Part, Pose>(0, () => ({ crawl: 1 }), { writes: ['crawl'] });
    m.cue({ patch: crawl, weight: make() });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(0);
    m.sync(10_000);
    const w = m.probe(part).crawl;
    expect(w).toBeGreaterThan(0);
    expect(w).toBeLessThanOrEqual(0.05 + 1e-9);
  });
});

describe('a motion under a signal weight, set between two probes of one frame', () => {
  // A probe this frame already read keeps the value it read: the set shows on the next frame.
  for (const named of [false, true])
    for (const met of [false, true])
      it(`reads the same before and after the set, lanes on or off (named ${named}, met ${met})`, () => {
        const read = (lanes: boolean) => {
          const m = mix<Part, { x: number }>(kit({ x: sum() }), { lanes });
          const p = tween<Part, { x: number }>('x', { from: 0, to: 1, ms: 300 });
          m.sync(1000);
          m.cue({ patch: p, weight: level<Part>(0.5), ...(named ? { subjects: [part] } : {}) });
          m.sync(1400);
          if (met) m.probe(part);
          m.sync(1465);
          const before = m.probe(part).x;
          p.set(part, 0.8);
          const after = m.probe(part).x;
          p.set(part, 0.2);
          return [before, after, m.probe(part).x];
        };
        expect(read(false)).toEqual([0.5, 0.5, 0.5]);
        expect(read(true)).toEqual([0.5, 0.5, 0.5]);
      });

  // A sync again at the same time reuses what a probe at that time read, as within one frame.
  it('reads the same lanes on or off after a sync again at the same time', () => {
    const read = (lanes: boolean) => {
      const m = mix<{ id: number }, { x: number }>(kit({ x: sum() }), { lanes });
      const parts = Array.from({ length: 6 }, (_, id) => ({ id }));
      const p = spring<{ id: number }, { x: number }>('x', {
        from: (s) => 0.375 + s.id * 0.01,
        to: 1.58,
      });
      m.sync(1000);
      m.cue({ patch: p, weight: level<{ id: number }>(0.3), loop: 2 });
      const out: number[] = [];
      m.sync(1432);
      out.push(m.probe(parts[2] as { id: number }).x);
      m.sync(1682);
      out.push(m.probe(parts[2] as { id: number }).x, m.probe(parts[5] as { id: number }).x);
      p.set(parts[5] as { id: number }, 1.586);
      m.sync(1682);
      out.push(m.probe(parts[5] as { id: number }).x);
      return out;
    };
    expect(read(true)).toEqual(read(false));
  });
});
