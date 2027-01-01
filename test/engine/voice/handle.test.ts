import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import type { FadeOptions, Handle, OwnerHandle, OwnerSpec, VoiceSpec } from '../../../src/types.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  p: number[];
}
const K = kit<Pose>({ x: sum(), p: vec(2, sum()) });
interface Part {
  id: string;
}
const a = { id: 'a' };
const FRAMES = [0, 16, 100, 250, 400, 700];

/** `x` at each frame, with `act` run on the frame at 100. */
function play(cued: (m: ReturnType<typeof mix<Part, Pose>>) => () => void): number[] {
  const m = mix<Part, Pose>(K);
  const act = cued(m);
  return FRAMES.map((t) => {
    m.sync(t);
    const x = m.probe(a).x;
    if (t === 100) act();
    return x;
  });
}

describe('a handle reaches its voice’s motion patch', () => {
  it('to retargets a tween as the patch’s own to does', () => {
    const make = () => tween<Part, Pose>('x', { from: 0, to: 10, ms: 300 });
    const byPatch = play((m) => {
      const p = make();
      m.cue({ patch: p });
      return () => p.to(a, -5);
    });
    const byHandle = play((m) => {
      const h = m.cue({ patch: make() });
      return () => h.to(a, -5);
    });
    expect(byHandle).toEqual(byPatch);
    expect(byHandle[5]).toBeCloseTo(-5, 9);
  });

  it('push sets a glide moving as the patch’s own push does, and read reports it', () => {
    const make = () => glide<Part, Pose>('x', { from: 1 });
    let seen: unknown;
    const byPatch = play((m) => {
      const p = make();
      m.cue({ patch: p });
      return () => p.push(a, 40);
    });
    const byHandle = play((m) => {
      const h = m.cue({ patch: make() });
      return () => {
        h.push(a, 40);
        seen = h.read(a);
      };
    });
    expect(byHandle).toEqual(byPatch);
    expect(byHandle[5]).toBeGreaterThan(1);
    expect(seen).toEqual({ value: 1, velocity: 40 });
  });

  it('set puts a glide where the patch’s own set does', () => {
    const make = () => glide<Part, Pose>('x', { from: 1, velocity: 30 });
    const byPatch = play((m) => {
      const p = make();
      m.cue({ patch: p });
      return () => p.set(a, -8);
    });
    const byHandle = play((m) => {
      const h = m.cue({ patch: make() });
      return () => h.set(a, -8);
    });
    expect(byHandle).toEqual(byPatch);
  });

  it('a spring takes both, on every axis, at a time given', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: spring<Part, Pose, number[]>('p', { from: [0, 0], to: [0, 0] }) });
    m.sync(0);
    m.probe(a);
    h.to(a, [4, -2], 0);
    h.push(a, [10, 0], 0);
    expect(h.read(a, 0)).toEqual({ value: [0, 0], velocity: [10, 0] });
    m.sync(5000);
    const p = m.probe(a).p;
    expect(p[0]).toBeCloseTo(4, 3);
    expect(p[1]).toBeCloseTo(-2, 3);
  });

  it('throws for a voice whose patch does not take the call, and reads undefined', () => {
    const m = mix<Part, Pose>(K);
    const plain = m.cue({ patch: patch<Part, Pose>(0, () => ({ x: 1 }), { writes: ['x'] }) });
    const gliding = m.cue({ patch: glide<Part, Pose>('x', { from: 0 }) });
    const tweening = m.cue({ patch: tween<Part, Pose>('x', { from: 0, to: 1, ms: 100 }) });
    const owner = m.owns({});
    m.sync(0);
    expect(() => plain.to(a, 1)).toThrow(/to needs a voice playing a spring or a tween/);
    expect(() => plain.push(a, 1)).toThrow(/push needs a voice playing a spring or a glide/);
    expect(() => plain.set(a, 1)).toThrow(/set needs a voice playing a motion patch/);
    expect(() => gliding.to(a, 1)).toThrow(/a spring or a tween/);
    expect(() => tweening.push(a, 1)).toThrow(/a spring or a glide/);
    expect(() => owner.to(a, 1)).toThrow();
    expect(plain.read(a)).toBeUndefined();
    expect(owner.read(a)).toBeUndefined();
  });

  it('a seek plays a handle’s retarget again', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    const h: Handle<Part> = m.cue({ patch: tween<Part, Pose>('x', { from: 0, to: 10, ms: 300 }) });
    const first = FRAMES.map((t) => {
      m.sync(t);
      const x = m.probe(a).x;
      if (t === 100) h.to(a, -5);
      return x;
    });
    m.seek(0);
    const again = FRAMES.map((t) => {
      // The host's clock goes on from 700, and the mix reads the time since the seek.
      if (t > 0) m.sync(700 + t);
      return m.probe(a).x;
    });
    again.forEach((x, i) => {
      expect(x).toBeCloseTo(first[i] as number, 9);
    });
    expect(again[5]).toBe(-5);
  });
});

const ten = () => patch<Part, Pose>(Infinity, () => ({ x: 10 }), { writes: ['x'] });

describe('a weight write on a signal-weighted voice multiplies into the signal', () => {
  it('scales the probe, clamped to 0..1, and warns nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const m = mix<Part, Pose>(K);
      const h = m.cue({ name: 'weighted', patch: ten(), weight: level<Part>(0.5) });
      m.sync(0);
      expect(m.probe(a).x).toBeCloseTo(5, 9);
      h.weight = 0.5;
      expect(h.weight).toBe(0.5);
      m.sync(16);
      expect(m.probe(a).x).toBeCloseTo(2.5, 9);
      expect(h.weightOf(a)).toBeCloseTo(0.25, 9);
      h.weight = 4;
      m.sync(32);
      expect(m.probe(a).x).toBeCloseTo(10, 9);
      h.weight = 0;
      m.sync(48);
      expect(m.probe(a).x).toBe(0);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it('agrees on lanes and off, for a patch, a keys voice, a tween, and a crowd', () => {
    interface Id {
      id: number;
    }
    const subjects = Array.from({ length: 24 }, (_, id) => ({ id }));
    const run = (lanes: boolean) => {
      const m = mix<Id, Pose>(K, { lanes });
      const by = (s: Id) => (s.id % 4) / 4;
      const plain = m.cue({
        patch: patch<Id, Pose>(Infinity, () => ({ x: 1 }), { writes: ['x'] }),
        subjects,
        weight: by,
      });
      const keyed = m.cue({
        patch: keys<Id, Pose>(Infinity, [{ at: 0, delta: { x: 100 } }]),
        subjects,
        weight: level<Id>(0.5),
      });
      const tweened = m.cue({
        patch: tween<Id, Pose>('x', { from: 0, to: 10_000, ms: 1000, ease: 'linear' }),
        subjects,
        weight: by,
      });
      const crowded = m.cue({
        patch: patch<Id, Pose>(Infinity, () => ({ x: 1_000_000 }), { writes: ['x'] }),
        subjects: [subjects[5] as Id],
        weight: level<Id>(1),
      });
      const frames: number[][] = [];
      for (const t of [0, 16, 32, 48, 64]) {
        if (t === 32) {
          plain.weight = 0.5;
          keyed.weight = 0.25;
          tweened.weight = 2;
          crowded.weight = 0.5;
        }
        m.sync(t);
        frames.push(subjects.map((s) => m.probe(s).x));
      }
      const laned = (m as unknown as { lanes: { laned: unknown[] } | null }).lanes;
      return { frames, laned: laned === null ? 0 : laned.laned.length };
    };
    const on = run(true);
    const off = run(false);
    expect(on.laned).toBeGreaterThan(0);
    on.frames.forEach((row, i) => {
      row.forEach((x, j) => {
        expect(x).toBeCloseTo((off.frames[i] as number[])[j] as number, 6);
      });
    });
    const last = on.frames[4] as number[];
    const tweenAt = 10_000 * 0.064;
    for (const [j, x] of last.entries()) {
      const k = (j % 4) / 4;
      const expected =
        0.5 * k + 100 * 0.125 + tweenAt * Math.min(1, 2 * k) + (j === 5 ? 500_000 : 0);
      expect(x).toBeCloseTo(expected, 6);
    }
  });

  it("multiplies a blend member's written weight into its share, on lanes and off", () => {
    const subjects = Array.from({ length: 24 }, (_, i) => ({ id: `p${i}` }));
    const run = (lanes: boolean) => {
      const m = mix<Part, Pose>(K, { lanes });
      const at = (x: number) => patch<Part, Pose>(Infinity, () => ({ x }), { writes: ['x'] });
      const [, second] = m.blend([at(0), at(10)], level<Part>(0.5), { subjects });
      const out: number[][] = [];
      for (const t of [0, 16, 32, 48]) {
        if (t === 32 && second !== undefined) second.weight = 0.5;
        m.sync(t);
        out.push(subjects.map((s) => m.probe(s).x));
      }
      return { out, share: second?.weightOf(subjects[3] as Part) };
    };
    const on = run(true);
    const off = run(false);
    expect(on.share).toBeCloseTo(0.25, 9);
    expect(off.share).toBeCloseTo(0.25, 9);
    on.out.forEach((row, i) => {
      row.forEach((x, j) => {
        expect(x).toBeCloseTo((off.out[i] as number[])[j] as number, 9);
      });
    });
    expect(on.out[3]?.[0]).not.toBeCloseTo(on.out[0]?.[0] as number, 6);
  });

  it("multiplies an owner's written weight into its signal for every child", () => {
    const m = mix<Part, Pose>(K);
    const owner = m.owns({ weight: level<Part>(0.5) });
    m.cue({ patch: ten(), owner });
    m.sync(0);
    expect(m.probe(a).x).toBeCloseTo(5, 9);
    owner.weight = 0.5;
    m.sync(16);
    expect(m.probe(a).x).toBeCloseTo(2.5, 9);
  });

  it('a seek back restores the weight before the write, and plays the write again', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    const h = m.cue({ patch: ten(), weight: level<Part>(0.5) });
    const first = FRAMES.map((t) => {
      m.sync(t);
      if (t === 100) h.weight = 0.5;
      return m.probe(a).x;
    });
    expect(first[1]).toBeCloseTo(5, 9);
    expect(first[2]).toBeCloseTo(2.5, 9);
    m.seek(50);
    expect(h.weight).toBe(1);
    expect(m.probe(a).x).toBeCloseTo(5, 9);
    m.seek(0);
    const again = FRAMES.map((t) => {
      if (t > 0) m.sync(700 + t);
      return m.probe(a).x;
    });
    again.forEach((x, i) => {
      expect(x).toBeCloseTo(first[i] as number, 9);
    });
  });
});

describe('a motion call on a done voice', () => {
  // Frame gaps from the randomized seek check that found it.
  const gaps = [
    120, 50, 33, 33, 120, 16, 16, 16, 16, 16, 33, 120, 50, 16, 120, 16, 33, 120, 33, 50,
  ];
  for (const lanes of [false, true])
    it(`does nothing, so a seek back that brings the voice back shows it as it was (lanes ${lanes})`, () => {
      const m = mix<{ id: number }, { x: number }>(kit({ x: sum() }), {
        lanes,
        history: { ms: 100_000, tape },
      });
      const d = { id: 0 };
      let t = 0;
      let h: Handle<{ id: number }> | undefined;
      const seen: { seq: number; x: number }[] = [];
      gaps.forEach((gap, f) => {
        if (f === 1)
          h = m.cue({ patch: spring<{ id: number }, { x: number }>('x', { from: 0, to: 9.49 }) });
        // Run back to its start, it leaves.
        if (f === 7) (h as Handle<{ id: number }>).rate = -1;
        t += gap;
        m.sync(t);
        seen.push({ seq: m.seq, x: m.probe(d).x });
      });
      expect(h?.state).toBe('done');
      h?.to(d, 11.12);
      m.seek({ frame: (seen[11] as { seq: number }).seq });
      m.probe(d);
      m.seek({ frame: (seen[7] as { seq: number }).seq });
      expect(m.probe(d).x).toBe((seen[7] as { x: number }).x);
    });
});

describe('a handle whose voice has left', () => {
  for (const history of [false, true])
    it(`leaves the voice as it is, as fade and to do${history ? ', under history' : ''}`, () => {
      const m = mix<Part, Pose>(K, history ? { history: { ms: 10_000, tape } } : {});
      m.sync(0);
      const once = patch<Part, Pose>(100, (ph) => ({ x: ph + 1 }), { writes: ['x'] });
      const h = m.cue({ patch: once, loop: false });
      m.sync(50);
      m.sync(200);
      expect(h.state).toBe('done');
      h.seek(10);
      h.rate = 2;
      h.ramp(3, 100);
      h.weight = 0.5;
      expect([h.state, h.weight, h.rate, h.elapsed]).toEqual(['done', 1, 1, Number.NaN]);
      m.sync(216);
      expect(m.probe(a).x).toBe(0);
    });
});

it('ignores parked motion writes and reads retained motion samples after retirement', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  m.sync(40);
  const motion = spring<Part, Pose>('x', { from: 1, to: 2 });
  const h = m.cue({ patch: motion });
  m.probe(a);
  m.sync(80);
  m.seek(0);
  h.to(a, -4, 0);
  h.push(a, 30, 0);
  h.set(a, -8, 0);
  m.sync(120);
  expect(m.probe(a).x).toBe(1);
  h.fade({ over: 0 });
  expect(h.read(a, 0)).toEqual(motion.read(a, 0));
});

it('reports the initial ramp rate while its anchor is unresolved', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    anchor: { start: { after: 'later' } },
  });
  h.ramp(2, 100);
  expect(h.state).toBe('pending');
  expect(h.rate).toBe(1);
});

it('replays the original fade duration when the caller reuses its options', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const h = m.cue({ patch: patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  m.sync(20);
  m.sync(40);
  const opts = { over: 200 };
  h.fade(opts);
  opts.over = 0;
  m.sync(80);
  const live = m.probe(a).x;
  m.seek(20);
  m.sync(140);
  expect(live).toBeGreaterThan(0);
  expect(m.probe(a).x).toBe(live);
});

it('records a handle write before an onWake listener writes to the same handle', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const h = m.cue({ patch: patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  m.sync(20);
  m.sync(40);
  const stop = m.onWake(() => {
    stop();
    h.weight = 0.25;
  });
  h.weight = 0.5;
  expect(h.weight).toBe(0.25);
  m.sync(80);
  m.seek(20);
  m.sync(140);
  expect(h.weight).toBe(0.25);
});

it('seeks and ramps a fading voice from its scheduled start', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    start: 100,
  });
  h.fade({ over: 300 });
  h.seek(25);
  h.ramp(2, 100);
  m.sync(100);
  expect(h.elapsed).toBe(25);
  expect(h.rate).toBe(1);
  m.sync(150);
  expect(h.elapsed).toBeCloseTo(87.5);
  expect(h.rate).toBeCloseTo(1.5);
});

it('restores a rate segment when an owner rewinds over a child seek', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const h = m.cue({
    patch: patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    owner,
    loop: true,
  });
  m.sync(100);
  h.rate = 2;
  m.sync(200);
  h.seek(500);
  owner.seek(150);
  expect(h.rate).toBe(2);
  expect(h.elapsed).toBeCloseTo(200);
  m.sync(201);
  expect(h.rate).toBe(2);
  expect(h.elapsed).toBeCloseTo(202);
});

it('uses option getters for a subject fade, a rise, and a state-preserving seek', () => {
  const b = { id: 'b' };
  class PartFade {
    over = 0;
    get subject() {
      return a;
    }
  }
  class Rise {
    get over() {
      return 0;
    }
  }
  class Keep {
    get state() {
      return 'keep' as const;
    }
  }
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    fade: { in: 500, out: 500 },
  });
  m.sync(500);
  h.fade(new PartFade());
  expect(m.probe(a).x).toBe(0);
  expect(m.probe(b).x).toBe(1);
  h.fade();
  m.sync(750);
  expect(m.probe(b).x).toBeLessThan(1);
  h.rise(new Rise());
  expect(m.probe(b).x).toBe(1);
  const initializing = vi.fn(() => 0);
  const stateful = m.cue({
    patch: patch<Part, Pose, number>(1000, (_p, _s, t) => ({ x: t.state }), {
      writes: ['x'],
      state: initializing,
    }),
  });
  m.probe(b);
  stateful.seek(100, new Keep());
  m.probe(b);
  expect(initializing).toHaveBeenCalledTimes(1);
});

it('keeps history-free readback after a rejected fade or rise', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: patch<Part, Pose>(1000, (phase) => ({ x: phase }), { writes: ['x'] }) });
  m.sync(100);
  expect(m.project(50).probe(a).x).toBeCloseTo(0.05);
  expect(() => h.fade({ over: -1 })).toThrow(RangeError);
  expect(() => h.rise({ over: -1 })).toThrow(RangeError);
  expect(m.project(50).probe(a).x).toBeCloseTo(0.05);
});

it('does not read an excluded subject through a motion handle at an explicit time', () => {
  const m = mix<Part, Pose>(K);
  const b = { id: 'b' };
  const springing = spring<Part, Pose>('x', { from: 0, to: 0 });
  springing.set(b, 5, 0);
  m.sync(0);
  const h = m.cue({ patch: springing, subjects: [a] });
  expect(springing.read(b, 0)?.value).toBe(5);
  expect(h.read(b, 0)).toBeUndefined();
});

it('rejects nonfinite scalar weights written to a handle', () => {
  const m = mix<Part, Pose>(K);
  const p = patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
  m.sync(0);
  const h = m.cue({ patch: p, weight: () => 0 });
  expect(() => {
    h.weight = Infinity;
  }).toThrow(RangeError);
  expect(m.probe(a).x).toBe(0);
});

it('types only owner handles as eligible to hold children', () => {
  const m = mix<Part, Pose>(K);
  const patchSpec = { patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }) };
  const owner = m.owns({});
  const child = m.cue({ ...patchSpec, owner });
  expectTypeOf({ ...patchSpec, owner: child }).not.toMatchTypeOf<VoiceSpec<Part, Pose>>();
  expectTypeOf({ owner }).toMatchTypeOf<OwnerSpec<Part>>();
  expectTypeOf(child.owner).toEqualTypeOf<OwnerHandle<Part> | undefined>();
  expect(owner.ownerHandle).toBe(true);
  expect(child.owner).toBe(owner);
  expect('ownerHandle' in child).toBe(false);
});

it('only types a deadline as valid for a rest fade', () => {
  const rest = { at: 'rest', deadline: 200 } as const;
  expectTypeOf(rest).toMatchTypeOf<FadeOptions<Part>>();
  expectTypeOf({ ...rest, at: 600 }).not.toMatchTypeOf<FadeOptions<Part>>();
  expectTypeOf({ deadline: 200 }).not.toMatchTypeOf<FadeOptions<Part>>();
});

it('waits for a known staggered subject before reporting a spring landed', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  m.sync(0);
  const handle = m.cue({
    patch: spring<Part, Pose>('x', { from: 0, to: 1 }),
    subjects: [a],
    stagger: () => 200,
  });
  expect(m.probe(a).x).toBe(0);
  expect(handle.landed).toBe(false);
  m.sync(225);
  expect(m.probe(a).x).toBeGreaterThan(0);
  expect(handle.landed).toBe(false);
  m.sync(5000);
  m.probe(a);
  expect(handle.landed).toBe(true);
});

it('keeps a seek made before the rate anchor of an already-started child', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ patch: ten(), start: 100, owner });
  child.ramp(2, 100);
  m.sync(150);
  owner.seek(50);
  child.seek(20);
  expect(child.elapsed).toBeCloseTo(20);
  m.sync(175);
  expect(child.elapsed).toBeCloseTo(45);
  expect(child.rate).toBe(1);
  m.sync(250);
  expect(child.elapsed).toBeCloseTo(132.5);
  expect(child.rate).toBeCloseTo(1.5);
});

it('keeps a pending seek’s state policy when the voice starts', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const state = vi.fn(() => 1);
  m.sync(0);
  const child = m.cue({
    patch: patch<Part, Pose, number>(1000, (_p, _s, t) => ({ x: t.state }), {
      writes: ['x'],
      state,
      step: () => {},
    }),
    start: 500,
    freeze: 'before',
  });
  expect(m.probe(a).x).toBe(1);
  expect(child.seek(150, { state: 'keep' })).toBe('held');
  m.sync(500);
  expect(m.probe(a).x).toBe(1);
  expect(state).toHaveBeenCalledTimes(1);
});

it('reads a shared motion at a given time after one of its voices leaves', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const p = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 });
  const first = m.cue({ patch: p });
  m.cue({ patch: p });
  m.sync(20);
  m.probe(a);
  first.fade({ over: 0 });
  expect(first.state).toBe('done');
  expect(first.read(a, 20)).toEqual(p.read(a, 20));
  expect(first.read(a, 20)).toBeDefined();
});

it.each([true, false])(
  'replaces a child’s discarded future clock with a write before its start (fading %s)',
  (fading) => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.sync(0);
    const owner = m.owns({});
    const child = m.cue({ patch: ten(), start: 100, owner });
    m.sync(200);
    child.rate = 2;
    if (fading) child.fade({ over: 1000 });
    owner.seek(50);
    m.sync(210);
    child.seek(25);
    child.rate = 3;
    m.sync(360);
    expect(child.rate).toBe(3);
    // It had begun, so it runs on from where it was sought, as its owner reads 60, not from its start.
    expect(child.elapsed).toBeCloseTo(475);
  },
);

it.each([1, -1])('ends a named voice at its last subject at rate %s', (rate) => {
  const m = mix<string, { x: number }>(kit({ x: sum() }));
  m.sync(0);
  const h = m.cue({
    patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: ['a', 'b'],
    stagger: (subject) => (rate > 0 ? (subject === 'a' ? -30 : -20) : subject === 'a' ? 20 : 30),
    rate,
  });
  m.sync(79);
  expect(h.state).toBe('live');
  m.sync(80);
  expect(h.state).toBe('done');
});

it.each([
  [-1, 1, 50],
  [1, -1, 150],
])(
  'starts a pending voice cued at rate %d, turned to %d, from the end its new rate says',
  (from, to, elapsed) => {
    const m = mix<string, { x: number }>(kit({ x: sum() }));
    m.sync(0);
    const h = m.cue({
      patch: patch<string, { x: number }>(200, (p) => ({ x: p }), { writes: ['x'] }),
      rate: from,
      start: 100,
    });
    m.sync(50);
    h.rate = to;
    m.sync(150);
    expect([h.state, h.elapsed]).toEqual(['live', elapsed]);
  },
);

it.each([1, -1])('opens an endless loop at the last pending direction from rate %i', (rate) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const p = patch<Part, Pose>(100, (_u, _a, { elapsed }) => ({ x: elapsed }), { writes: ['x'] });
  const h = m.cue({ patch: p, start: 100, rate, loop: true });
  h.rate = -rate;
  m.sync(110);
  expect(h.state).toBe('live');
  expect(m.probe(a).x).toBe(-10 * rate);
  m.close();
});

it('holds a pending reverse voice at its start after pausing and resumes forward', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const p = patch<Part, Pose>(100, (_u, _a, { elapsed }) => ({ x: elapsed }), { writes: ['x'] });
  const h = m.cue({ patch: p, start: 100, rate: -1 });
  h.rate = 0;
  m.sync(100);
  expect(h.state).toBe('live');
  expect(m.probe(a).x).toBe(0);
  h.rate = 1;
  m.sync(125);
  expect(m.probe(a).x).toBe(25);
  m.close();
});

it.each([false, true])(
  'holds the opening frame of a delayed reverse cue with lanes %s',
  (lanes) => {
    const m = mix<Part, Pose>(K, { lanes, history: { ms: 1000, tape } });
    m.sync(0);
    const p = patch<Part, Pose>(100, (_u, _a, { elapsed }) => ({ x: elapsed }), { writes: ['x'] });
    const h = m.cue({ patch: p, start: 200, loop: 2, freeze: 'before', stagger: () => 20 });
    m.sync(50);
    h.rate = -1;
    expect(m.project(150).probe(a).x).toBe(180);
    m.sync(150);
    expect(m.probe(a).x).toBe(180);
    m.sync(200);
    expect(m.probe(a).x).toBe(180);
    m.seek(150);
    expect(m.probe(a).x).toBe(180);
    m.close();
  },
);

describe.each([false, true])('a rate that turns a pending voice around, with lanes %s', (lanes) => {
  const moving = () =>
    patch<Part, Pose>(100, (_u, _a, { elapsed }) => ({ x: 1 + elapsed }), { writes: ['x'] });

  it('moves the frame it holds at once', () => {
    const m = mix<Part, Pose>(K, { lanes, history: { ms: 1000, tape } });
    m.sync(0);
    const h = m.cue({ patch: moving(), start: 200, freeze: 'before' });
    m.sync(50);
    expect(m.probe(a).x).toBe(1);
    h.rate = -1;
    expect(m.probe(a).x).toBe(101);
    h.rate = 1;
    expect(m.probe(a).x).toBe(1);
    h.ramp(-1, 50);
    expect(m.probe(a).x).toBe(1);
    h.rate = -1;
    expect(m.probe(a).x).toBe(101);
    m.sync(60);
    m.seek(40);
    expect(m.probe(a).x).toBe(1);
    m.sync(70);
    expect(m.probe(a).x).toBe(101);
    m.close();
  });
});

it('reports a stateless seek that uses a host field as held', () => {
  const host = { id: 'a' };
  const m = mix<Part, Pose>(K, { host });
  const h = m.cue({
    patch: patch<Part, Pose>(
      1000,
      (_p, _subject, st) => ({ x: (st.host as typeof host).id.length }),
      {
        writes: ['x'],
        reads: ['id'],
      },
    ),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(1);
  host.id = 'new';
  m.touch();
  expect(h.seek(0)).toBe('held');
  expect(m.probe(a).x).toBe(3);
});

it.each([false, true])(
  'keeps a retired child’s clock reading under later owner writes, history %s',
  (history) => {
    const m = mix<Part, Pose>(K, history ? { history: { ms: 1000, tape } } : {});
    m.sync(0);
    const outer = m.owns({});
    const inner = m.owns({ owner: outer });
    const child = m.cue({ patch: ten(), owner: inner });
    m.cue({ patch: ten(), owner: inner, loop: true });
    child.ramp(2, 200);
    m.sync(50);
    child.fade({ over: 0 });
    expect(child.rate).toBeCloseTo(1.25);
    m.sync(100);
    outer.rate = 0;
    expect(child.rate).toBeCloseTo(1.25);
    outer.seek(150);
    expect(child.rate).toBeCloseTo(1.25);
  },
);

it('keeps the rate of a finished child during an owner seek', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const p = patch<Part, Pose>(1000, (_u, _a, { elapsed }) => ({ x: elapsed }), { writes: ['x'] });
  const h = m.cue({ patch: p, owner });
  m.cue({ patch: p, owner });
  m.sync(100);
  h.ramp(3, 100);
  m.sync(125);
  m.sync(175);
  const rate = h.rate;
  expect(rate).toBeGreaterThan(1);
  h.fade({ over: 0 });
  expect(h.rate).toBe(rate);
  expect(m.timing(h).rate).toBeCloseTo(rate);
  owner.seek(20);
  expect(m.timing(h).rate).toBeCloseTo(rate);
  expect(h.rate).toBe(rate);
  m.close();
});
