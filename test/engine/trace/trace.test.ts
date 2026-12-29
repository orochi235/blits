import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import { stepsIn } from '../../../src/engine/trace/trace-steps.js';
import { kit, last, sum, wave } from '../../../src/index.js';
import type { Easing, TraceOptions } from '../../../src/types.js';
import { glide, motionOf, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';
import { along, K, matches, type Part, type Pose, rng } from '../../trace-helpers.js';

const ramp = keys<Part, Pose>(400, [
  { at: 0, delta: { x: 0 } },
  { at: 0.25, delta: { x: 10 } },
  { at: 0.75, delta: { x: -10 } },
  { at: 1, delta: { x: 0 } },
]);

describe('trace', () => {
  it('gives a keys voice its own breakpoints, exactly', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: ramp, loop: true });
    m.sync(10);
    const run = m.trace(10, 410).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at).toEqual([10, 100, 300, 400, 410]);
    expect(run.value[1]).toBeCloseTo(10, 9);
    expect(run.value[2]).toBeCloseTo(-10, 9);
    matches(m, run, a, 'x');
  });

  it('gives two points at one time for a jump', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const saw = keys<Part, Pose>(100, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 10 } },
    ]);
    m.cue({ patch: saw, loop: true });
    m.cue({ patch: keys<Part, Pose>(0, [{ at: 0, delta: { x: 5 } }]), start: 150 });
    m.sync(20);
    const run = m.trace(20, 220).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at).toEqual([20, 100, 100, 150, 150, 200, 200, 220]);
    expect(run.value[1]).toBeCloseTo(10, 9);
    expect(run.value[2]).toBeCloseTo(0, 9);
    expect(run.value[3]).toBeCloseTo(5, 9);
    expect(run.value[4]).toBeCloseTo(10, 9);
    matches(m, run, a, 'x');
  });

  it('keeps both sides of a sampled jump at the window end', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(kit<Pose>({ ...K, x: sum({ bounds: [-1, 1] }) }));
    m.sync(0);
    m.cue({ patch: wave<Part, Pose>(100, { shape: 'square', depth: { x: 1 } }), loop: true });
    const run = m.trace(10, 50).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(run.at.slice(-2)).toEqual([50, 50]);
    expect(run.value.slice(-2)).toEqual([1, -1]);
  });

  it('sums voices, staggers and delays exactly', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: ramp, loop: 2, stagger: (s) => (s.id === 'b' ? 70 : 0), weight: 0.5 });
    const late = keys<Part, Pose>(
      300,
      [
        { at: 0, delta: { x: 0 } },
        { at: 0.5, delta: { x: 4 } },
        { at: 1, delta: { x: 1 } },
      ],
      { delayBy: () => 60 },
    );
    m.cue({ patch: late, start: 30, freeze: 'after' });
    m.sync(5);
    for (const s of [a, b]) {
      // To 790: past a subject's own end, a staggered voice leaves when its last subject ends.
      const run = m.trace(5, 790).of(s, 'x');
      expect(run.exact).toBe(true);
      matches(m, run, s, 'x');
    }
  });

  it('is exact for one voice on a mul channel, not two', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const g = keys<Part, Pose>(200, [
      { at: 0, delta: { gain: 1 } },
      { at: 1, delta: { gain: 0 } },
    ]);
    m.cue({ patch: g, weight: 0.8 });
    m.sync(1);
    const one = m.trace(1, 150).of(a, 'gain');
    expect(one.exact).toBe(true);
    matches(m, one, a, 'gain');
    m.cue({ patch: g });
    m.sync(2);
    const two = m.trace(2, 150, { grid: 10 }).of(a, 'gain');
    expect(two.exact).toBe(false);
    matches(m, two, a, 'gain', 1, 11);
  });

  it('samples on the grid where a voice is eased, between its exact breakpoints', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const eased = keys<Part, Pose>(
      200,
      [
        { at: 0, delta: { x: 0 } },
        { at: 0.5, delta: { x: 10 } },
        { at: 1, delta: { x: 0 }, ease: 'ease-in' },
      ],
      {},
    );
    m.cue({ patch: eased });
    m.sync(0);
    const run = m.trace(0, 200, { grid: 20 }).of(a, 'x');
    expect(run.exact).toBe(false);
    // The straight half is two points; the eased half is read every 20 ms.
    expect(run.at).toEqual([0, 100, 120, 140, 160, 180, 200]);
    for (let i = 0; i < run.at.length - 1; i++)
      expect(run.value[i]).toBeCloseTo(m.project(run.at[i] as number).probe(a).x, 4);
  });

  it('gives an eased stretch as its two ends and a bend, when asked', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const eased = keys<Part, Pose>(200, [
      { at: 0, delta: { x: 0 } },
      { at: 0.5, delta: { x: 10 } },
      { at: 1, delta: { x: 0 }, ease: 'ease-in' },
    ]);
    m.cue({ patch: eased });
    m.sync(0);
    const run = m.trace(0, 200, { grid: 20, bends: true }).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at).toEqual([0, 100, 200]);
    expect(run.bends?.map((b) => b.index)).toEqual([1]);
    matches(m, run, a, 'x');
    expect(m.trace(0, 200).of(a, 'x').bends).toBeUndefined();
  });

  it('bends where eased stretches of two voices overlap, through every kind of easing', () => {
    const a = { id: 'a' };
    for (const ease of [
      'ease-out',
      'ease-in-out',
      { bezier: [0.3, -0.4, 0.6, 1.5] },
      { steps: 4 },
      (u: number) => u * u * u,
    ] as const) {
      const m = mix<Part, Pose>(K);
      m.sync(0);
      m.cue({
        patch: keys<Part, Pose>(300, [
          { at: 0, delta: { x: 0 } },
          { at: 1, delta: { x: 30 }, ease },
        ]),
        loop: true,
      });
      m.cue({
        patch: keys<Part, Pose>(200, [
          { at: 0, delta: { x: 5 } },
          { at: 0.3, delta: { x: 5 } },
          { at: 1, delta: { x: -8 }, ease: 'ease' },
        ]),
        start: 40,
        weight: 0.5,
      });
      m.sync(10);
      const run = m.trace(10, 700, { bends: true }).of(a, 'x');
      expect(run.exact).toBe(true);
      matches(m, run, a, 'x', 0.7);
    }
  });

  it("bends a tween's stretch, and samples one with a change still to come", () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    const slide = tween<Part, Pose>('x', { from: 0, to: 40, ms: 300, ease: 'ease-in-out' });
    m.sync(0);
    m.cue({ patch: slide });
    m.sync(16);
    m.probe(a);
    slide.to(a, -20);
    m.sync(100);
    m.probe(a);
    const run = m.trace(100, 600, { bends: true }).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at).toEqual([100, 316, 600]);
    matches(m, run, a, 'x');
    slide.to(a, 10, 200);
    expect(m.trace(100, 600, { bends: true }).of(a, 'x').exact).toBe(false);
  });

  it('bends a tween nothing has probed, with a retarget already due', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    const slide = tween<Part, Pose>('x', { from: 0, to: 40, ms: 300 });
    m.sync(0);
    m.cue({ patch: slide });
    m.sync(100);
    const first = m.trace(100, 600, { bends: true }).of(a, 'x');
    expect(first.exact).toBe(true);
    expect(first.at).toEqual([100, 300, 600]);
    matches(m, first, a, 'x');
    slide.to(a, -20, 80);
    const run = m.trace(100, 600, { bends: true }).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at).toEqual([100, 380, 600]);
    matches(m, run, a, 'x');
  });

  it('bends a spring or a glide until it settles, and samples one with a change to come', () => {
    const a = { id: 'a' };
    for (const make of [
      () => spring<Part, Pose>('x', { from: 0, to: 40, damping: 8 }),
      () => spring<Part, Pose>('x', { from: 0, to: 40, damping: 40 }),
      () => glide<Part, Pose>('x', { from: 0, velocity: 2, ms: 300 }),
    ]) {
      const m = mix<Part, Pose>(K);
      const p = make();
      m.sync(0);
      m.cue({ patch: p, weight: 0.5 });
      m.sync(16);
      m.probe(a);
      const run = m.trace(16, 3000, { bends: true }).of(a, 'x');
      expect(run.exact).toBe(true);
      matches(m, run, a, 'x', 3);
      p.push(a, 1, 100);
      expect(m.trace(16, 3000, { bends: true }).of(a, 'x').exact).toBe(false);
    }
  });

  it('bends a voice exactly while its rate ramps, and after', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({
      patch: keys<Part, Pose>(400, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 40 }, ease: 'ease-in-out' },
      ]),
      loop: true,
    });
    m.sync(50);
    h.ramp(0.5, 100);
    m.sync(100);
    const during = m.trace(100, 600, { bends: true }).of(a, 'x');
    expect(during.exact).toBe(true);
    expect(during.at).toContain(150);
    matches(m, during, a, 'x');
    expect(m.trace(100, 600).of(a, 'x').exact).toBe(false);
    m.sync(160);
    const run = m.trace(160, 1200, { bends: true }).of(a, 'x');
    expect(run.exact).toBe(true);
    matches(m, run, a, 'x');
  });

  it('bends the rest of a stretch its voice was paused in, once its rate ramps back up', () => {
    const a = { id: 'a' };
    const patches = [
      keys<Part, Pose>(400, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 100 }, ease: 'ease-in-out' },
      ]),
      tween<Part, Pose>('x', { from: 0, to: 100, ms: 400, ease: 'ease-in' }),
      spring<Part, Pose>('x', { from: 0, to: 100, damping: 8 }),
      wave<Part, Pose>(400, { depth: { x: 10 } }),
    ];
    for (const patch of patches) {
      const m = mix<Part, Pose>(K);
      m.sync(0);
      const h = m.cue({ patch, freeze: 'after' });
      m.probe(a);
      m.sync(100);
      h.rate = 0;
      m.sync(200);
      h.ramp(1, 50);
      const run = m.trace(200, 460, { bends: true }).of(a, 'x');
      matches(m, run, a, 'x', 3);
      // Past the ramp, where only the stretch itself bends.
      const after = m.trace(260, 460, { bends: true }).of(a, 'x');
      expect(after.exact).toBe(true);
      expect(after.bends?.length).toBeGreaterThan(0);
      matches(m, after, a, 'x', 3);
    }
  });

  it('keeps a number channel exact beside one keyed with something else', () => {
    interface Labelled {
      x: number;
      label?: string;
    }
    const a = { id: 'a' };
    const m = mix<Part, Labelled>(kit<Labelled>({ x: sum(), label: last<string>() }));
    m.sync(0);
    m.cue({
      patch: keys<Part, Labelled>(100, [
        { at: 0, delta: { x: 0, label: 'a' } },
        { at: 0.32, delta: { x: 10 } },
        { at: 1, delta: { x: 0, label: 'b' } },
      ]),
    });
    const run = m.trace(0, 90).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at).toEqual([0, 32, 90]);
    expect(run.value[1]).toBeCloseTo(10, 9);
  });

  it('refuses a change an easing makes to its mix, while it fits a bend and after', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    let calls = 0;
    let refused = 0;
    const meddling = (u: number): number => {
      calls++;
      try {
        m.gain = 0.5;
      } catch {
        refused++;
      }
      return u * u;
    };
    const stops = [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 10 }, ease: meddling },
    ];
    m.sync(0);
    m.cue({ patch: keys<Part, Pose>(100, stops), loop: true, fade: { in: 50, ease: meddling } });
    const run = m.trace(0, 90, { bends: true }).of(a, 'x');
    expect(run.bends?.length).toBeGreaterThan(0);
    expect(refused).toBe(calls);
    const fitted = calls;
    for (const bend of run.bends ?? []) bend.off(0.5);
    expect(calls).toBeGreaterThan(fitted);
    expect(refused).toBe(calls);
    // Each read ended, so the host may change the mix again.
    m.gain = 0.5;
    expect(m.gain).toBe(0.5);
  });

  it('joins a steep easing to the ends of its stretch, and samples one of the host’s own', () => {
    const a = { id: 'a' };
    const steep: Easing[] = [{ bezier: [0, 1, 0, 1] }, { bezier: [1, 0, 1, 0] }];
    for (const ease of [...steep, Math.sqrt])
      for (const start of [0, 12345.678])
        for (const fading of [false, true]) {
          const m = mix<Part, Pose>(K);
          m.sync(start);
          const stops = [
            { at: 0, delta: { x: fading ? 100 : 0 } },
            { at: 1, delta: { x: 100 }, ease: fading ? undefined : ease },
          ];
          m.cue({
            patch: keys<Part, Pose>(100, stops),
            freeze: 'after',
            fade: fading ? { in: 100, ease } : undefined,
          });
          const whole = m.trace(start, start + 200, { bends: true }).of(a, 'x');
          if (ease === Math.sqrt) {
            // Nothing tells its steep start from a jump there.
            expect(whole.exact).toBe(false);
            continue;
          }
          expect(whole.exact).toBe(true);
          expect(whole.at).toHaveLength(3);
          expect(whole.value[0]).toBeCloseTo(0, 6);
          expect(whole.value[1]).toBeCloseTo(100, 6);
          const off = whole.bends?.[0]?.off;
          expect(Math.abs(off?.(1e-15) as number)).toBeLessThan(0.01);
          expect(Math.abs(off?.(1 - 1e-15) as number)).toBeLessThan(0.01);
          matches(m, whole, a, 'x', 3);
          const cut = m.trace(start + 33, start + 70, { bends: true }).of(a, 'x');
          expect(cut.exact).toBe(true);
          expect(cut.at).toHaveLength(2);
          matches(m, cut, a, 'x', 3);
        }
  });

  it('samples a channel a signal weighs, one with bounds, and one folded by max', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const all = keys<Part, Pose>(200, [
      { at: 0, delta: { x: 0, clip: 0, top: 0 } },
      { at: 1, delta: { x: 10, clip: 10, top: 10 } },
    ]);
    m.cue({ patch: all, weight: level(0.5) });
    m.cue({ patch: keys<Part, Pose>(200, [{ at: 0, delta: { clip: 1, top: 1 } }]) });
    m.sync(0);
    const t = m.trace(0, 100, { grid: 25 });
    for (const ch of ['x', 'clip', 'top'] as const) {
      const run = t.of(a, ch);
      expect(run.exact).toBe(false);
      expect(run.at).toEqual([0, 25, 50, 75, 100]);
    }
  });

  it('is one point for an empty window, and rest where nothing plays', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: ramp });
    m.sync(50);
    const once = m.trace(50, 50).of(a, 'x');
    expect(once.at).toEqual([50]);
    expect(once.value[0]).toBeCloseTo(m.probe(a).x, 9);
    const still = m.trace(50, 300).of(a, 'gain');
    expect(still).toEqual({ at: [50, 300], value: [1, 1], exact: true });
  });

  it('samples a window behind the mix', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: ramp, loop: true });
    m.sync(200);
    expect(() => m.trace(300, 100)).toThrow(RangeError);
    expect(() => m.trace(0, 1000, { grid: 1e-9 })).toThrow(/at most/);
    const run = m.trace(100, 300, { grid: 50 }).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(run.at).toEqual([100, 150, 200, 250, 300]);
  });

  it('keeps a playing voice exact under a mix rate, and samples one waiting', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.cue({ patch: ramp, loop: true });
    m.rate = 2;
    m.sync(0);
    m.cue({ patch: keys<Part, Pose>(0, [{ at: 0, delta: { gain: 2 } }]), start: 300 });
    const t = m.trace(0, 400);
    expect(t.of(a, 'x').exact).toBe(true);
    expect(t.of(a, 'gain').exact).toBe(false);
  });

  it('shares its reads across subjects and moves nothing', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: ramp, loop: true });
    m.sync(10);
    const before = m.probe(a).x;
    const t = m.trace(10, 400);
    expect(t.of(a, 'x')).toEqual(t.of(b, 'x'));
    expect(t.from).toBe(10);
    expect(t.to).toBe(400);
    expect(m.now).toBe(10);
    expect(m.probe(a).x).toBe(before);
  });
});

describe('trace over random scenes', () => {
  it('agrees with project between its points wherever it says exact', () => {
    let exact = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const r = rng(seed);
      const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)] as T;
      const a = { id: 'a' };
      const b = { id: 'b' };
      const m = mix<Part, Pose>(K);
      m.sync(0);
      const voices = 1 + Math.floor(r() * 3);
      for (let v = 0; v < voices; v++) {
        const ch = pick(['x', 'x', 'gain'] as const);
        const n = 2 + Math.floor(r() * 4);
        const stops = Array.from({ length: n }, (_, i) => ({
          at: i === 0 ? pick([0, 0.1]) : i === n - 1 ? pick([1, 0.9]) : r(),
          delta: { [ch]: ch === 'gain' ? r() * 2 : r() * 20 - 10 },
          ease:
            r() < 0.15
              ? pick(['ease-in', 'ease-in-out', { bezier: [0.2, 0.7, 0.4, 1] }] as const)
              : undefined,
        }));
        m.cue({
          patch: keys<Part, Pose>(pick([0, 50, 120, 300]), stops, {
            delayBy: r() < 0.3 ? () => pick([20, 60]) : undefined,
          }),
          loop: pick([undefined, true, 2, 3]),
          start: pick([0, 0, 40, 170]),
          stagger: r() < 0.3 ? (s: Part) => (s.id === 'b' ? 35 : 0) : undefined,
          weight: pick([1, 1, 0.5]),
          freeze: pick([undefined, 'after', 'before', 'both'] as const),
          fade: r() < 0.2 ? { in: 30 } : undefined,
        });
      }
      const now = pick([0, 25, 90]);
      m.sync(now);
      m.probe(a);
      m.probe(b);
      const t = m.trace(now, now + 400, { grid: 7, bends: seed % 2 === 0 });
      for (const s of [a, b])
        for (const ch of ['x', 'gain'] as const) {
          const run = t.of(s, ch);
          if (run.exact) {
            exact++;
            matches(m, run, s, ch);
          } else
            for (let i = 1; i + 1 < run.at.length; i++)
              if (run.at[i - 1] !== run.at[i] && run.at[i + 1] !== run.at[i])
                expect(run.value[i]).toBeCloseTo(m.project(run.at[i] as number).probe(s)[ch], 4);
        }
    }
    // Most runs of these scenes are exact; a check that never runs proves nothing.
    expect(exact).toBeGreaterThan(80);
  }, 15_000);
});

describe('a point within rounding of the window', () => {
  it('is the window’s end, not a second point beside it', () => {
    const m = mix<Part, Pose>(K);
    const p: Part = { id: 'p' };
    m.cue({
      patch: keys<Part, Pose>(1500, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 300 } },
      ]),
      subjects: [p],
      loop: true,
    });
    m.sync(0);
    // The loop's end at 1500, and a window ending a hair past it, as a rebased clock lands.
    const run = m.trace(1450, 1500 + 1e-12).of(p, 'x');
    expect(run.at.filter((t) => Math.abs(t - 1500) < 1e-9)).toEqual([1500 + 1e-12, 1500 + 1e-12]);
  });

  it('does not bend the stretch before it with the bend that starts there', () => {
    const m = mix<Part, Pose>(K);
    const p: Part = { id: 'p' };
    m.cue({
      patch: keys<Part, Pose>(1500, [
        { at: 0, delta: { x: 0 } },
        { at: 0.5, delta: { x: 300 }, ease: 'ease-in-out' },
        { at: 1, delta: { x: 0 } },
      ]),
      subjects: [p],
      loop: true,
    });
    m.sync(0);
    // The next pass's eased stretch starts at 1500, a hair inside the window.
    const run = m.trace(1450, 1500 + 1e-12, { bends: true }).of(p, 'x');
    expect(run.bends).toEqual([]);
  });
});

it('reads numeric channel keys and preserves tiny jumps through the end of the window', () => {
  type Numeric = { 0: number };
  const subject = {};
  const m = mix<object, Numeric>(kit({ 0: sum() }));
  m.sync(0);
  m.cue({
    patch: keys<object, Numeric>(100, [
      { at: 0, delta: { 0: 0 } },
      { at: 1, delta: { 0: 5e-7 } },
    ]),
    loop: true,
  });
  const interior = m.trace(0, 120).of(subject, 0);
  expect(interior.exact).toBe(true);
  expect(interior.at.filter((t) => t === 100)).toHaveLength(2);
  const terminal = m.trace(0, 100).of(subject, 0);
  expect(terminal.at.slice(-2)).toEqual([100, 100]);
  expect(terminal.value.at(-1)).toBe(0);
});

it('counts both endpoints against the grid limit', () => {
  const m = mix<Part, Pose>(K);
  expect(() => m.trace(0, 1_000_000, { grid: 1 })).toThrow(/at most 1000000 times/);
});

it('counts both ends and the recorded calls against the limit on the mix’s own grid', () => {
  const m = mix<Part, Pose>(K, { grid: 5, history: { ms: 1000, tape } });
  m.sync(0);
  expect(() => m.trace(0, 5_000_000)).toThrow(/at most 1000000 times/);
  // Ten times: the ends of 0 to 45, and the eight boundaries between them.
  const steps = (to: number) => () => stepsIn(m as unknown as Mixer<Part, Pose>, 0, to, 10);
  expect(steps(50)).toThrow(/at most 10 times/);
  expect(steps(45)()?.at).toHaveLength(8);
  // On a boundary, a call adds no time of its own.
  m.sync(5);
  m.cue({ patch: ramp });
  expect(steps(45)()?.at).toHaveLength(8);
  m.sync(12);
  m.cue({ patch: ramp });
  expect(steps(45)).toThrow(/at most 10 times/);
  expect(steps(40)()?.at).toEqual([5, 10, 12, 15, 20, 25, 30, 35]);
});

it('reads by the grid it was made with, and counts only the times that grid gives', () => {
  const a = { id: 'a' };
  const gridded = (grid: number) => {
    const m = mix<Part, Pose>(K, { grid });
    m.sync(0);
    m.cue({ patch: ramp, loop: true });
    return m;
  };
  // The mix's own cells: 720 of them, however many 5 ms steps the window holds.
  const coarse = gridded(10_000);
  expect(coarse.trace(0, 7_200_000).of(a, 'x').exact).toBe(true);
  // The trace's own grid: 121 reads, however many cells the mix has.
  const fine = gridded(1);
  const run = fine.trace(0, 1_200_000, { grid: 10_000 }).of(a, 'x');
  expect(run.exact).toBe(false);
  expect(run.at).toHaveLength(121);
  expect(() => fine.trace(0, 1_200_000)).toThrow('at most 1000000 times');
  expect(() => fine.trace(0, 10, { grid: 0 })).toThrow('grid');
  // One options object made two traces from.
  const m = gridded(100);
  const opts: TraceOptions = {};
  const cells = m.trace(0, 300, opts);
  opts.grid = 25;
  expect(cells.of(a, 'x').at).toEqual(m.trace(0, 300).of(a, 'x').at);
  expect(m.trace(0, 300, opts).of(a, 'x').at).toHaveLength(13);
});

describe('trace boundaries and fitted segments', () => {
  const a = { id: 'a' };
  const rise = (ease?: Parameters<typeof keys<Part, Pose>>[1][number]['ease']) =>
    keys<Part, Pose>(100, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 100 }, ease },
    ]);

  it('uses the target answer the voice already kept', () => {
    const subject = { id: 'target', enabled: true };
    const m = mix<Part & { enabled: boolean }, Pose>(K);
    m.sync(0);
    m.cue({
      patch: keys(100, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 100 } },
      ]),
      loop: true,
      target: (s) => s.enabled,
    });
    m.probe(subject);
    subject.enabled = false;
    const run = m.trace(25, 125).of(subject, 'x');
    expect(run.exact).toBe(true);
    expect(run.at.filter((t) => t === 100)).toHaveLength(2);
    expect(along(run, 105)).toBeCloseTo(m.project(105).probe(subject).x);
  });

  it('keeps known and sampled loop resets on an epoch clock', () => {
    const epoch = 1_800_000_000_000;
    const m = mix<Part, Pose>(K);
    m.sync(epoch);
    m.cue({ patch: rise(), loop: true });
    const exact = m.trace(epoch, epoch + 101).of(a, 'x');
    expect(exact.exact).toBe(true);
    expect(along(exact, epoch + 100.5)).toBeCloseTo(0.5);
    const other = mix<Part, Pose>(K);
    other.sync(epoch);
    other.cue({ patch: rise('ease-in'), loop: true });
    const sampled = other.trace(epoch, epoch + 200).of(a, 'x');
    expect(sampled.exact).toBe(false);
    expect(sampled.value.filter((_, i) => sampled.at[i] === epoch + 100)).toEqual([
      expect.closeTo(100, 2),
      0,
    ]);
  });

  it('keeps a window-end jump after an earlier sampled stretch', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({
      patch: keys(100, [
        { at: 0, delta: { x: 0 } },
        { at: 0.5, delta: { x: 50 }, ease: 'ease-in' },
        { at: 1, delta: { x: 100 } },
      ]),
      loop: true,
    });
    const run = m.trace(0, 100).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(run.value.slice(-2)).toEqual([100, 0]);
  });

  it('represents the projected value at an interior jump with either sidedness', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({
      patch: wave<Part, Pose>(100, { shape: 'square', phase: 0.75, cycles: -1, depth: { x: 1 } }),
    });
    const run = m.trace(0, 90).of(a, 'x');
    expect(run.exact).toBe(true);
    expect([along(run, 24), along(run, 25), along(run, 26)]).toEqual([-1, -1, 1]);
  });

  it('keeps an isolated breakpoint value that equals neither side', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    for (const cycles of [1, -1]) {
      m.cue({ patch: wave<Part, Pose>(100, { shape: 'square', cycles, depth: { x: 1 } }) });
    }
    const run = m.trace(25, 75).of(a, 'x');
    expect(run.exact).toBe(true);
    expect([along(run, 49), along(run, 50), along(run, 51)]).toEqual([0, -2, 0]);
  });

  it('splits a fade at a short piecewise-linear easing peak', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({
      patch: keys(0, [{ at: 0, delta: { x: 1 } }]),
      fade: { in: 100, ease: { linear: [0, [0.01, 0.01], [0.5, 0.015], [0.02, 0.02], 1] } },
    });
    const run = m.trace(0, 100, { grid: 0.5, bends: true }).of(a, 'x');
    expect(run.at).toContain(1.5);
    expect(along(run, 1.5)).toBeCloseTo(0.5);
  });

  it('keeps a fitted fade at zero where the mix clamps its weight', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({
      patch: keys(0, [{ at: 0, delta: { x: 1 } }]),
      fade: { in: 100, ease: { bezier: [0.4, -0.05, 0.6, 1] } },
    });
    const run = m.trace(0, 100, { bends: true }).of(a, 'x');
    expect(along(run, 1)).toBeCloseTo(m.project(1).probe(a).x, 6);
  });

  it('samples opaque easings that only appear to give the same bend', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: rise((u) => u * u), freeze: 'after' });
    m.cue({
      patch: rise((u) => u * u + 0.1 * Math.max(0, 1 - Math.abs((u - 0.015) / 0.005))),
      freeze: 'after',
    });
    const run = m.trace(0, 100, { grid: 0.5, bends: true }).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(along(run, 1.5)).toBeCloseTo(m.project(1.5).probe(a).x);
  });

  it('preserves a short change in a piecewise-linear easing', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({
      patch: rise({
        linear: [
          [0, 0],
          [0.01, 0.01],
          [0.5, 0.015],
          [0.02, 0.02],
          [1, 1],
        ],
      }),
      freeze: 'after',
    });
    const run = m.trace(0, 100, { bends: true }).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(along(run, 1.5)).toBeCloseTo(50);
  });

  it('samples an opaque easing when its probes all agree with the chord', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: rise((u) => (u > 0.01 && u < 0.02 ? 0.5 : u)), freeze: 'after' });
    const run = m.trace(0, 100, { bends: true, grid: 0.5 }).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(along(run, 1.5)).toBeCloseTo(50);
  });

  it('samples phase remaps on the grid', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: rise(), remap: { curve: (u) => u * u } });
    const run = m.trace(0, 90).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(along(run, 50)).toBeCloseTo(25);
  });

  it('keeps a returned bend when the live rate changes', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const voice = m.cue({ patch: rise((u) => u * u) });
    const run = m.trace(0, 90, { bends: true }).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(along(run, 45)).toBeCloseTo(20.25);
    voice.rate = 0;
    expect(along(run, 45)).toBeCloseTo(20.25);
  });

  it('knots the negative passes of a beginless loop that turns forward', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const voice = m.cue({ patch: rise(), loop: true, rate: -1 });
    m.sync(175);
    voice.rate = 1;
    const run = m.trace(175, 325).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at.filter((t) => t === 250)).toHaveLength(2);
    expect(along(run, 249)).toBeCloseTo(m.project(249).probe(a).x);
    expect(along(run, 251)).toBeCloseTo(m.project(251).probe(a).x);
  });

  it('keeps stagger for planning, projecting, and later play under history', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.sync(0);
    let calls = 0;
    m.cue({
      patch: keys<Part, Pose>(1000, [{ at: 0, delta: { x: 1 } }]),
      stagger: () => (++calls === 1 ? 100 : 200),
    });
    const run = m.trace(0, 300).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(along(run, 150)).toBeCloseTo(1);
    m.sync(150);
    expect(m.probe(a).x).toBe(1);
    expect(calls).toBe(1);
  });

  it('keeps stagger for the frame it was planned in without history, and asks again after', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    let calls = 0;
    m.cue({
      patch: keys<Part, Pose>(1000, [{ at: 0, delta: { x: 1 } }]),
      stagger: () => (++calls === 1 ? 100 : 200),
    });
    expect(along(m.trace(0, 300).of(a, 'x'), 150)).toBeCloseTo(1);
    expect(m.project(150).probe(a).x).toBe(1);
    expect(calls).toBe(1);
    m.sync(150);
    expect(m.probe(a).x).toBe(0);
    expect(calls).toBe(2);
    m.sync(200);
    expect(m.probe(a).x).toBe(1);
    expect(calls).toBe(2);
  });

  it('samples an easing when its steps exceed the breakpoint budget', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: rise({ steps: 65536 }), freeze: 'after' });
    const run = m.trace(0, 100).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(run.at).toHaveLength(21);
  });

  it('keeps a curved ramp and its endpoint jump over a large constant', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: keys<Part, Pose>(0, [{ at: 0, delta: { x: 1e12 } }]) });
    m.cue({ patch: rise((u) => u * u), loop: true });
    const run = m.trace(0, 100, { bends: true }).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.at.slice(-2)).toEqual([100, 100]);
    expect(along(run, 50) - 1e12).toBeCloseTo(25, 3);
    expect(along(run, 100)).toBe(1e12);
  });

  it('includes the projected endpoint values at wave jumps', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({
      patch: wave<Part, Pose>(100, { shape: 'square', phase: 0.75, cycles: -1, depth: { x: 1 } }),
    });
    const run = m.trace(25, 75).of(a, 'x');
    expect(run.exact).toBe(true);
    expect(run.value[0]).toBe(m.project(25).probe(a).x);
    expect(run.value.at(-1)).toBe(m.project(75).probe(a).x);
  });

  it('reports a one-point trace on a nonlinear channel as exact', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const run = m.trace(50, 50).of(a, 'top');
    expect(run.exact).toBe(true);
    expect(run.value).toEqual([m.project(50).probe(a).top]);
  });

  it('keeps a fine grid all the way up to both endpoints', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const run = m.trace(0, 0.00002, { grid: 0.0000001 }).of(a, 'top');
    expect(run.exact).toBe(false);
    expect(run.at).toHaveLength(201);
  });
});

it.each(['keys', 'wave'] as const)(
  'samples a %s loop with pass indices beyond integer precision',
  (form) => {
    const a = { id: 'far pass' };
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({
      patch:
        form === 'keys'
          ? keys<Part, Pose>(1, [{ at: 0, delta: { x: 1 } }])
          : wave<Part, Pose>(1, { shape: 'square', depth: { x: 1 } }),
      loop: true,
      seek: 2 ** 53,
    });
    const run = m.trace(0, 1, { grid: 0.25 }).of(a, 'x');
    expect(run.exact).toBe(false);
    expect(run.at).toEqual([0, 0.25, 0.5, 0.75, 1]);
  },
);

it('lets a retained trace release an object subject', async () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const trace = m.trace(0, 5);
  const ref = (() => {
    const subject = { id: 'temporary' };
    trace.of(subject, 'x');
    return new WeakRef(subject);
  })();
  for (let i = 0; i < 20 && ref.deref() !== undefined; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    globalThis.gc?.();
  }
  expect(ref.deref()).toBeUndefined();
  expect(trace.of({ id: 'later' }, 'x').value).toEqual([0, 0]);
});

it('samples a midpoint when both interior trace probes round to it', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const from = 1;
  const to = 1 + 2 * Number.EPSILON;
  const run = m.trace(from, to).of({ id: 'tiny window' }, 'x');
  expect(run).toEqual({ at: [from, 1 + Number.EPSILON, to], value: [0, 0, 0], exact: true });
});

it('does not reserve a current voice’s stagger when tracing its earlier history', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  m.sync(100);
  let delays = 0;
  m.cue({
    patch: keys(100, [{ at: 0, delta: { x: 1 } }]),
    stagger: () => 10 * ++delays,
  });
  const run = m.trace(0, 50).of({ id: 'archived' }, 'x');
  expect(run.exact).toBe(false);
  expect(run.value.every((x) => x === 0)).toBe(true);
  expect(delays).toBe(0);
  m.probe({ id: 'live' });
  expect(delays).toBe(1);
});

it('lets a retained trace drop its projection snapshots', async () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const project = m.project.bind(m);
  const refs: WeakRef<ReturnType<typeof project>>[] = [];
  m.project = (t) => {
    const snapshot = project(t);
    refs.push(new WeakRef(snapshot));
    return snapshot;
  };
  const trace = m.trace(0, 20);
  trace.of({ id: 'first' }, 'x');
  expect(refs.length).toBeGreaterThan(0);
  for (let i = 0; i < 20 && refs.some((ref) => ref.deref() !== undefined); i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    globalThis.gc?.();
  }
  expect(refs.every((ref) => ref.deref() === undefined)).toBe(true);
  expect(trace.of({ id: 'next' }, 'x').value).toEqual([0, 0]);
});

it('leaves unseen string subjects out of the live first-run store after a trace', () => {
  const m = mix<string, Pose>(K);
  const p = tween<string, Pose>('x', { from: 1, to: 2, ms: 100, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: p });
  for (const s of ['a', 'b']) {
    expect(m.trace(0, 100).of(s, 'x').exact).toBe(true);
    expect(motionOf<string>(p)?.firsts?.has(s) ?? false).toBe(false);
    expect(motionOf<string>(p)?.known(s)).toBeUndefined();
  }
});

it('plans the timed stretch after an unstamped change queued before cue', () => {
  const m = mix<string, Pose>(K);
  const p = tween<string, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  p.to('a', 10);
  m.sync(0);
  m.cue({ patch: p });
  m.sync(50);
  p.to('a', 20);
  const drawn = m.trace(60, 170).of('a', 'x');
  expect(drawn.at).toContain(150);
  expect(drawn.value.at(-1)).toBeCloseTo(20);
});

it('does not claim an exact line across a sleeping retarget’s unknown release', () => {
  const m = mix<string, Pose>(K, { lanes: false });
  const p = tween<string, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: p });
  m.sync(1000);
  m.probe('a');
  expect(m.inert).toBe(true);
  p.to('a', 10);
  p.to('a', 20, 950);
  expect(m.trace(1000, 1200).of('a', 'x').exact).toBe(false);
});

it('reads a new gain for cached and fresh subjects, and reads each time once between', () => {
  for (const grid of [0, 50]) {
    let asked = 0;
    const still = patch<Part, Pose>(
      100,
      () => {
        asked++;
        return { x: 10 };
      },
      { writes: ['x'] },
    );
    const m = mix<Part, Pose>(K, { grid });
    m.sync(0);
    m.cue({ patch: still, loop: true });
    m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { gain: 0.5 } }]), loop: true });
    const cached = { id: 'cached' };
    const trace = m.trace(0, 200, { bends: true });
    expect(trace.of(cached, 'x').value[0]).toBe(10);
    expect(trace.of(cached, 'gain').value[0]).toBeCloseTo(0.5, 9);
    const once = asked;
    trace.of(cached, 'x');
    expect(asked).toBe(once);
    m.gain = 0;
    for (const s of [cached, { id: 'fresh' }]) {
      expect(trace.of(s, 'x').value.every((v) => v === 0)).toBe(true);
      expect(trace.of(s, 'gain').value.every((v) => v === 1)).toBe(true);
    }
  }
});

it('reads the same input revision for cached and fresh subjects after touch', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const b = { id: 'b' };
  const table = new Map([
    ['a', 1],
    ['b', 2],
  ]);
  m.cue({
    patch: patch<Part, Pose>(Infinity, (_phase, subject) => ({ x: table.get(subject.id) ?? 0 }), {
      writes: ['x'],
    }),
  });
  m.sync(0);
  const trace = m.trace(0, 5);
  expect(trace.of(a, 'x').value).toEqual([1, 1]);
  table.set('a', 3);
  table.set('b', 4);
  m.touch();
  expect(trace.of(b, 'x').value).toEqual([4, 4]);
  expect(trace.of(a, 'x').value).toEqual([3, 3]);
});

it('guards a trace’s initial channel copy against changes to the live mix', () => {
  let change = () => {};
  const k = kit<{ x: number }>({
    x: {
      ...sum(),
      copy(value) {
        change();
        return value;
      },
    },
  });
  const m = mix<Part, { x: number }>(k);
  const dot = { id: 'a' };
  const motion = patch<Part, { x: number }>(100, (p) => ({ x: p }), { writes: ['x'] });
  m.cue({ patch: motion });
  m.sync(0);
  change = () => {
    m.cue({ patch: motion });
  };
  expect(() => m.trace(0, 100).of(dot, 'x')).toThrow(/cannot cue/);
  expect(m.voices()).toHaveLength(1);
  change = () => {};
  expect(m.trace(0, 100).of(dot, 'x').value.length).toBeGreaterThan(0);
  m.close();
});
