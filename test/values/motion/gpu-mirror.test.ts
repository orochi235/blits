import { createHistory } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import type { Mixer } from '../../../src/engine/mix/mixer.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { SECOND, SECOND_TIME, setLeast } from '../../../src/gpu/anchors.js';
import { Answers } from '../../../src/gpu/answers.js';
import { codesOf } from '../../../src/gpu/eligible.js';
import { mixerOf } from '../../../src/gpu/engine.js';
import { Mirror } from '../../../src/gpu/mirror.js';
import { spanned } from '../../../src/gpu/mirrors.js';
import { motionPack } from '../../../src/gpu/runners/motion.js';
import { Timings } from '../../../src/gpu/timings.js';
import { unreadOf } from '../../../src/gpu/unread.js';
import { marginsAt } from '../../../src/gpu/wgsl/closed.js';
import { angle, glide, kit, mix, spring, sum, tween, vec } from '../../../src/index.js';
import { shortWay } from '../../../src/values/geometry/turns.js';
import type { Form } from '../../../src/values/motion/laws/forms.js';
import { motionOf } from '../../../src/values/motion/motion.js';
import type { Motions } from '../../../src/values/motion/motions.js';

interface C {
  id: number;
}
interface P {
  x: number;
}
const K = kit<P>({ x: sum() });

/** A spring cued on a mix at time 0, its `Motions`, and a mirror of `list` with `delays`. */
function setup(list: C[], meet: C[] = [], delays: Float64Array | null = null) {
  const s = spring<C, P>('x', { to: (c) => c.id });
  const m = mix<C, P>(K, { name: 'mirror' });
  m.sync(0);
  m.cue({ patch: s, subjects: list });
  for (const c of meet) m.probe(c);
  const motions = motionOf<C>(s) as Motions<C>;
  const packed = motionPack(s, codesOf(mixerOf(m)));
  if (packed === undefined || 'why' in packed) throw new Error('the spring did not pack');
  const mirror = new Mirror(motions, list, packed.values, delays);
  return { s, m, motions, mirror };
}

const cells = (n: number) => Array.from({ length: n }, (_, id) => ({ id }));

describe('motion mirror', () => {
  it('marks dirty exactly the rows of subjects retargeted', () => {
    const list = cells(1000);
    const { s, mirror } = setup(list);
    mirror.prepare(0, Number.POSITIVE_INFINITY);
    mirror.take();
    expect(mirror.dirtyRows()).toEqual([]);
    for (const i of [7, 412, 999]) s.to(list[i] as C, -5);
    expect(mirror.dirtyRows()).toEqual([7, 412, 999]);
    mirror.prepare(16, Number.POSITIVE_INFINITY);
    const stride = mirror.stride * 4;
    expect(mirror.take()).toEqual([7, 412, 999].map((r) => [r * stride, (r + 1) * stride]));
  });

  it('lays rows out in registration order, not the order the patch met subjects', () => {
    const list = cells(3);
    const reversed = [...list].reverse();
    const { motions, mirror } = setup(list, list);
    mirror.detach();
    const again = new Mirror(motions, reversed, mirror.values());
    again.prepare(0, Number.POSITIVE_INFINITY);
    const first = reversed[0] as C;
    const b = motions.base(motions.known(first) as number);
    const n = motions.n;
    const want = Array.from(motions.runs.subarray(b, b + motions.stride));
    want[0] = (want[0] as number) - again.anchor;
    expect(Array.from(again.rows.subarray(0, motions.stride))).toEqual(want);
    // The goal is the subject's id: row 0 heads for 2, the subject now first.
    expect(again.rows[3 + 2 * n]).toBe(first.id);
  });

  it('commits an untimed retarget no probe saw at the voice time', () => {
    const list = cells(4);
    const { s, m, motions, mirror } = setup(list);
    m.sync(100);
    s.to(list[2] as C, 50);
    const slot = motions.known(list[2] as C) as number;
    expect(motions.pending?.[slot]?.[0]?.at).toBeUndefined();
    mirror.prepare(100, Number.POSITIVE_INFINITY);
    const b = motions.base(slot);
    expect(motions.pending?.[slot]).toBeUndefined();
    expect(motions.runs[b]).toBe(100);
    expect(mirror.rows[2 * mirror.stride]).toBe(100 - mirror.anchor);
    expect(mirror.rows[2 * mirror.stride + 3 + 2 * motions.n]).toBe(50);
  });

  it("commits an untimed retarget at each subject's own time", () => {
    const list = cells(2);
    const { s, m, motions, mirror } = setup(list, [], Float64Array.of(0, 100));
    m.sync(150);
    for (const c of list) s.to(c, 50);
    mirror.prepare(150, Number.POSITIVE_INFINITY);
    const [b0, b1] = list.map((c) => motions.base(motions.known(c) as number));
    expect(motions.runs[b0 as number]).toBe(150);
    expect(motions.runs[b1 as number]).toBe(50);
    expect(mirror.rows[mirror.stride]).toBe(50 - (mirror.anchor - 100));
    // The voice's time stays at delay 0; each row's release already includes its delay.
    expect(mirror.values()[0]).toBe(150 - mirror.anchor);
  });

  it('keeps a retarget pending for a subject still inside its delay', () => {
    const list = cells(2);
    const { s, motions, mirror } = setup(list, [], Float64Array.of(0, 100));
    mirror.prepare(100, Number.POSITIVE_INFINITY);
    for (const c of list) s.to(c, 50, 80);
    const [s0, s1] = list.map((c) => motions.known(c) as number) as [number, number];
    mirror.prepare(150, Number.POSITIVE_INFINITY);
    expect(motions.pending?.[s0]).toBeUndefined();
    expect(motions.runs[motions.base(s0)]).toBe(80);
    expect(motions.pending?.[s1]?.length).toBe(1);
    expect(motions.runs[motions.base(s1)]).toBe(0);
    mirror.prepare(190, Number.POSITIVE_INFINITY);
    expect(motions.pending?.[s1]).toBeUndefined();
    expect(motions.runs[motions.base(s1)]).toBe(80);
    expect(mirror.rows[mirror.stride]).toBe(80 - (mirror.anchor - 100));
  });

  it('leaves an untimed retarget unstamped for a subject yet to start', () => {
    const list = cells(2);
    const { s, m, motions, mirror } = setup(list, [], Float64Array.of(0, 200));
    m.sync(150);
    for (const c of list) s.to(c, 50);
    const s1 = motions.known(list[1] as C) as number;
    mirror.prepare(150, Number.POSITIVE_INFINITY);
    expect(motions.pending?.[s1]?.[0]?.at).toBeUndefined();
    mirror.prepare(260, Number.POSITIVE_INFINITY);
    expect(motions.pending?.[s1]).toBeUndefined();
    expect(motions.runs[motions.base(s1)]).toBe(60);
  });

  it('commits a subject before its start at 0 where the voice holds its first frame', () => {
    const list = cells(2);
    const { s, m, motions, mirror } = setup(list, [], Float64Array.of(0, 200));
    m.sync(150);
    for (const c of list) s.to(c, 50);
    mirror.prepare(150, Number.POSITIVE_INFINITY, { holds: true });
    expect(motions.runs[motions.base(motions.known(list[1] as C) as number)]).toBe(0);
  });

  it('commits nothing for a row a live read would leave unsampled', () => {
    const list = cells(2);
    const { s, m, motions, mirror } = setup(list);
    m.sync(150);
    for (const c of list) s.to(c, 50);
    mirror.prepare(150, Number.POSITIVE_INFINITY, { unread: (row) => row === 1 });
    const s1 = motions.known(list[1] as C) as number;
    expect(motions.runs[motions.base(motions.known(list[0] as C) as number)]).toBe(150);
    expect(motions.pending?.[s1]?.[0]?.at).toBeUndefined();
  });

  it('reads a subject as unread where unreached, or at its first frame of a fade in', () => {
    const list = cells(3);
    const m = mix<C, P>(K);
    m.sync(0);
    m.cue({
      patch: tween<C, P>('x', { from: 0, to: 1, ms: 500 }),
      subjects: list.slice(0, 2),
      stagger: (c: C) => c.id * 100,
      fade: { in: 400 },
    });
    const mixer = mixerOf(m) as unknown as Mixer<C, unknown>;
    const voice = mixer.cued[0] as Voice<C, unknown>;
    const answers = new Answers(mixer);
    answers.register(list);
    m.sync(100);
    const unread = unreadOf(mixer, voice, answers, new Timings());
    expect([0, 1, 2].map(unread)).toEqual([false, true, true]);
  });

  it('keeps a retarget timed ahead pending until the frame reaching it', () => {
    const list = cells(4);
    const { s, motions, mirror } = setup(list);
    mirror.prepare(100, Number.POSITIVE_INFINITY);
    s.to(list[1] as C, 50, 600);
    const slot = motions.known(list[1] as C) as number;
    const b = motions.base(slot);
    for (const t of [116, 400, 599]) {
      mirror.prepare(t, Number.POSITIVE_INFINITY);
      expect(motions.pending?.[slot]?.length).toBe(1);
      expect(motions.runs[b]).toBe(0);
    }
    mirror.take();
    expect(mirror.dirtyRows()).toEqual([1]);
    mirror.prepare(616, Number.POSITIVE_INFINITY);
    expect(motions.pending?.[slot]).toBeUndefined();
    expect(motions.runs[b]).toBe(600);
    expect(mirror.dirtyRows()).toEqual([1]);
    expect(mirror.rows[mirror.stride]).toBe(600 - mirror.anchor);
  });

  it('gives an unmet subject its first row without the patch meeting it', () => {
    const list = cells(3);
    const { s, motions, mirror } = setup(list);
    mirror.prepare(0, Number.POSITIVE_INFINITY);
    for (const c of list) expect(s.read(c)).toBeUndefined();
    expect(motions.numbers.size).toBe(0);
    const n = motions.n;
    expect(mirror.rows[mirror.stride + 3]).toBe(1);
    expect(mirror.rows[mirror.stride + 3 + 2 * n]).toBe(1);
  });

  it("starts an unmet subject from one ask of a `from` that isn't deterministic, rebuilt or met", () => {
    const list = cells(2);
    let asks = 0;
    const s = spring<C, P>('x', { to: (c) => c.id, from: () => ++asks * 10 });
    const m = mix<C, P>(K, { name: 'mirror' });
    m.sync(0);
    m.cue({ patch: s, subjects: list });
    const motions = motionOf<C>(s) as Motions<C>;
    const packed = motionPack(s, codesOf(mixerOf(m)));
    if (packed === undefined || 'why' in packed) throw new Error('the spring did not pack');
    const x0 = (mirror: Mirror<C>, row: number) => mirror.rows[row * mirror.stride + 3];
    const first = new Mirror(motions, list, packed.values);
    first.prepare(0, Number.POSITIVE_INFINITY);
    const was = [x0(first, 0), x0(first, 1)];
    const again = new Mirror(motions, list, packed.values);
    again.prepare(0, Number.POSITIVE_INFINITY);
    expect([x0(again, 0), x0(again, 1)]).toEqual(was);
    expect(m.probe(list[1] as C).x).toBe(was[1]);
    expect(asks).toBe(2);
  });

  it('reads a subject retargeted after registration from its number from then on', () => {
    const list = cells(3);
    const { s, m, motions, mirror } = setup(list);
    mirror.prepare(0, Number.POSITIVE_INFINITY);
    mirror.take();
    m.sync(100);
    s.to(list[1] as C, 50);
    expect(mirror.dirtyRows()).toEqual([1]);
    mirror.prepare(100, Number.POSITIVE_INFINITY);
    const slot = motions.known(list[1] as C) as number;
    const n = motions.n;
    expect(motions.runs[motions.base(slot)]).toBe(100);
    expect(mirror.rows[mirror.stride]).toBe(100);
    expect(mirror.rows[mirror.stride + 3 + 2 * n]).toBe(50);
    s.to(list[1] as C, 70, 300);
    mirror.prepare(300, Number.POSITIVE_INFINITY);
    expect(mirror.rows[mirror.stride]).toBe(300);
    expect(mirror.rows[mirror.stride + 3 + 2 * n]).toBe(70);
    // The others are still unmet.
    expect(motions.known(list[0] as C)).toBeUndefined();
  });

  it('takes the watch from a mirror on another mix, which takes it back and renumbers', () => {
    const list = cells(2);
    const { s, motions, mirror } = setup(list);
    mirror.prepare(0, Number.POSITIVE_INFINITY);
    mirror.take();
    const other = new Mirror(motions, list, mirror.values());
    s.to(list[0] as C, 9);
    expect(other.stirred).toBe(true);
    expect(mirror.stirred).toBe(true);
    mirror.prepare(16, Number.POSITIVE_INFINITY);
    expect(motions.listener).not.toBeNull();
    expect(mirror.take()).toEqual([[0, 2 * mirror.stride * 4]]);
    expect(mirror.rows[3 + 2 * motions.n]).toBe(9);
    s.to(list[1] as C, 4);
    expect(mirror.stirred).toBe(true);
  });

  it('warns once where another mirror took its watch, since both rebuild every frame', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const list = cells(2);
    const { motions, mirror } = setup(list);
    mirror.prepare(0, Number.POSITIVE_INFINITY);
    expect(warn).not.toHaveBeenCalled();
    const other = new Mirror(motions, list, mirror.values());
    mirror.prepare(16, Number.POSITIVE_INFINITY);
    other.prepare(16, Number.POSITIVE_INFINITY);
    mirror.prepare(32, Number.POSITIVE_INFINITY);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/one motion patch is folded by two voices at once/);
    warn.mockRestore();
  });

  it('moves rows to a new anchor a share a frame, each row counting from the one its flags name', () => {
    const was = setLeast(20);
    try {
      const list = cells(50);
      const { s, m, mirror } = setup(list, list.slice(0, 10));
      mirror.prepare(0, Number.POSITIVE_INFINITY);
      mirror.take();
      const st = mirror.stride;
      const t = 2 ** 14 + 100;
      m.sync(t);
      s.to(list[30] as C, 1);
      mirror.prepare(t, Number.POSITIVE_INFINITY);
      const bytes = st * 4;
      expect(mirror.take()).toEqual([
        [0, 20 * bytes],
        [30 * bytes, 31 * bytes],
      ]);
      expect([mirror.values()[0], mirror.values()[SECOND_TIME]]).toEqual([t, 0]);
      const second = (row: number) => ((mirror.rows[row * st + 1] as number) & SECOND) !== 0;
      // Moved, and retargeted now: from the new anchor. The rest: from the old one, still.
      for (const row of [0, 19, 30]) expect(second(row)).toBe(true);
      for (const row of [20, 49]) expect(second(row)).toBe(false);
      expect(mirror.rows[0]).toBe(-t);
      expect(mirror.rows[20 * st]).toBe(0);
      expect(mirror.rows[30 * st]).toBe(0);
      mirror.prepare(t + 16, Number.POSITIVE_INFINITY);
      expect(mirror.take()).toEqual([[20 * bytes, 40 * bytes]]);
      mirror.prepare(t + 32, Number.POSITIVE_INFINITY);
      expect(mirror.take()).toEqual([[40 * bytes, 50 * bytes]]);
      for (const row of [20, 49]) expect(second(row)).toBe(true);
      expect(mirror.rows[49 * st]).toBe(-t);
    } finally {
      setLeast(was);
    }
  });

  it('hands every row over as one range when it re-anchors, each time counted from the new anchor', () => {
    const list = cells(50);
    const { s, m, motions, mirror } = setup(list, list.slice(0, 10));
    mirror.prepare(0, Number.POSITIVE_INFINITY);
    mirror.take();
    const before = Array.from(mirror.rows);
    const t = 2 ** 14 + 100;
    m.sync(t);
    s.to(list[3] as C, 1);
    mirror.prepare(t, Number.POSITIVE_INFINITY);
    expect(mirror.anchor).toBe(t);
    expect(mirror.dirtyRows()).toEqual(list.map((_, i) => i));
    expect(mirror.take()).toEqual([[0, mirror.rows.byteLength]]);
    expect(mirror.take()).toEqual([]);
    const n = motions.n;
    const st = mirror.stride;
    // Row 3 was retargeted at t: released now, heading for 1.
    expect(mirror.rows[3 * st]).toBe(0);
    expect(mirror.rows[3 * st + 3 + 2 * n]).toBe(1);
    // Every other row, met (0) or not (20), only moved its release time and the anchor its flags name.
    for (const row of [0, 20]) {
      expect(mirror.rows[row * st]).toBe(-t);
      expect(mirror.rows[row * st + 1]).toBe((before[row * st + 1] as number) | SECOND);
      expect(Array.from(mirror.rows.subarray(row * st + 2, (row + 1) * st))).toEqual(
        before.slice(row * st + 2, (row + 1) * st),
      );
    }
  });

  it('writes one span where many runs of rows changed, and each run where few did', () => {
    const run = (k: number): [number, number] => [k * 24, k * 24 + 24];
    expect(spanned(Array.from({ length: 100 }, (_, k) => run(k * 1000)))).toBe(false);
    expect(spanned(Array.from({ length: 1000 }, (_, k) => run(k * 100)))).toBe(true);
    expect(spanned(Array.from({ length: 1000 }, (_, k) => run(k * 1000)))).toBe(false);
    expect(spanned([])).toBe(false);
  });

  it('rewrites only the rows whose number was given up or handed to another', () => {
    const list = cells(10);
    const { s, m, motions, mirror } = setup(list, list.slice(0, 9));
    mirror.prepare(0, Number.POSITIVE_INFINITY);
    mirror.take();
    const freed = motions.known(list[3] as C) as number;
    m.drop(list[3] as C);
    s.to(list[9] as C, 40);
    expect(motions.known(list[9] as C)).toBe(freed);
    mirror.prepare(16, Number.POSITIVE_INFINITY);
    const stride = mirror.stride * 4;
    expect(mirror.take()).toEqual([
      [3 * stride, 4 * stride],
      [9 * stride, 10 * stride],
    ]);
    const n = motions.n;
    expect(mirror.rows[9 * mirror.stride + 3 + 2 * n]).toBe(40);
    // Subject 3, given up, is back to the run it would start with: at rest on its goal, its id.
    expect(mirror.rows[3 * mirror.stride + 3]).toBe(3);
    expect(mirror.rows[3 * mirror.stride + 3 + 2 * n]).toBe(3);
  });

  it('writes every registered row for a repeatedly listed subject', () => {
    const a = { id: 0 };
    const { s, mirror, m } = setup([a, a]);
    mirror.prepare(0, Infinity);
    mirror.take();
    m.sync(100);
    s.to(a, 12);
    expect(mirror.dirtyRows()).toEqual([0, 1]);
    mirror.prepare(100, Infinity);
    expect(mirror.rows[5]).toBe(12);
    expect(mirror.rows[mirror.stride + 5]).toBe(12);
  });

  it('refreshes an unnumbered first stretch after a drop', () => {
    const a = { id: 0 };
    const { m, motions, mirror } = setup([a]);
    mirror.prepare(0, Infinity);
    mirror.take();
    expect(motions.known(a)).toBeUndefined();
    expect(mirror.rows[3]).toBe(0);
    a.id = 9;
    m.drop(a);
    expect(mirror.stirred).toBe(true);
    mirror.prepare(16, Infinity);
    expect(mirror.rows[3]).toBe(9);
  });

  it('retries all pending rows after the first advance throws', () => {
    const list = cells(2);
    const { s, mirror, m, motions } = setup(list);
    mirror.prepare(0, Infinity);
    mirror.take();
    m.sync(100);
    for (const c of list) s.to(c, 12);
    vi.spyOn(motions, 'advance').mockImplementationOnce(() => {
      throw new Error('retarget failed');
    });
    expect(() => mirror.prepare(100, Infinity)).toThrow('retarget failed');
    mirror.prepare(116, Infinity);
    expect(mirror.rows[5]).toBe(12);
    expect(mirror.rows[mirror.stride + 5]).toBe(12);
  });

  it('commits a retarget raised by the initializer of a later subject', () => {
    const list = cells(2);
    const a = list[0] as C;
    const s = spring<C, P>('x', {
      from: (c) => {
        if (c.id === 1) s.to(a, 12, 0);
        return 0;
      },
      to: 0,
    });
    const m = mix<C, P>(K);
    m.sync(0);
    m.cue({ patch: s, subjects: list });
    const motions = motionOf<C>(s) as Motions<C>;
    const packed = motionPack(s, codesOf(mixerOf(m)));
    if (packed === undefined || 'why' in packed) throw new Error('the spring did not pack');
    const mirror = new Mirror(motions, list, packed.values);
    mirror.prepare(16, Infinity);
    expect(mirror.rows[5]).toBe(12);
  });

  it('stops listening once detached', () => {
    const list = cells(2);
    const { s, motions, mirror } = setup(list);
    mirror.detach();
    expect(motions.listener).toBeNull();
    s.to(list[0] as C, 9);
    expect(mirror.stirred).toBe(false);
  });
});

describe('packing a bounded glide', () => {
  /** `motionPack` of a bounded glide on a `vec(n, sum())`. */
  const packed = (n: number) => {
    const m = mix<C, { p: number[] }>(kit({ p: vec(n, sum()) }), { name: 'bounded' });
    const g = glide<C, { p: number[] }, number[]>('p', {
      from: Array<number>(n).fill(1),
      bounds: [Array<number>(n).fill(0), Array<number>(n).fill(10)],
    });
    return motionPack(g, codesOf(mixerOf(m)));
  };

  it('packs one on 8 axes, whose branches all fit below the second-anchor bit', () => {
    const got = packed(8);
    expect(got !== undefined && 'values' in got).toBe(true);
  });

  it('refuses one on 9 axes, whose branches would reach the second-anchor bit', () => {
    expect(packed(9)).toEqual({
      why: 'it glides inside bounds on 9 axes, and the GPU carries the branches of 8 at most',
    });
  });
});

it('does not change a recycled slot mapping while inspecting dirty rows', () => {
  const [a, b, c] = cells(3) as [C, C, C];
  const { m, s, mirror } = setup([a, b, c], [a, b]);
  mirror.prepare(0, Infinity);
  mirror.take();
  m.drop(a);
  s.to(c, 10, 0);
  s.to(a, 12, 0);
  expect(mirror.dirtyRows()).toEqual([0, 2]);
  mirror.prepare(100, Infinity);
  expect(mirror.rows[5]).toBe(12);
  expect(mirror.rows[2 * mirror.stride + 5]).toBe(10);
});

it.each(['queue', 'drop', 'drop-pending'] as const)(
  'handles %s of another row during release',
  (change) => {
    const [a, b] = cells(2) as [C, C];
    const m = mix<C, P>(K);
    m.sync(0);
    let release = false;
    const p = tween<C, P>('x', {
      from: (c) => c.id,
      to: (c) => c.id,
      ms: (c) => {
        if (release && c === a) {
          release = false;
          if (change === 'queue') p.to(b, 12, 100);
          else {
            b.id = 9;
            m.drop(b);
          }
        }
        return 100;
      },
    });
    m.cue({ patch: p, subjects: [a, b] });
    m.probe(a);
    m.probe(b);
    const motions = motionOf<C>(p) as Motions<C>;
    const mirror = new Mirror(motions, [a, b], Float32Array.of(0, 0));
    mirror.prepare(0, Infinity);
    mirror.take();
    p.to(a, 20, 100);
    if (change === 'drop-pending') p.to(b, 12, 100);
    release = true;
    mirror.prepare(150, Infinity);
    expect(mirror.rows[mirror.stride + 5]).toBe(change === 'queue' ? 12 : 9);
  },
);

it('refreshes a constructor first stretch dropped by a later initializer', () => {
  const [a, b] = cells(2) as [C, C];
  const m = mix<C, P>(K);
  const p = spring<C, P>('x', {
    from: (c) => {
      if (c === b) {
        a.id = 9;
        m.drop(a);
      }
      return c.id;
    },
    to: (c) => c.id,
  });
  m.sync(0);
  m.cue({ patch: p, subjects: [a, b] });
  const motions = motionOf<C>(p) as Motions<C>;
  const mirror = new Mirror(motions, [a, b], Float32Array.of(0, 0));
  mirror.prepare(0, Infinity);
  expect(mirror.rows[3]).toBe(9);
});

it('commits a known retarget queued by a replacement initializer', () => {
  const [a, b] = cells(2) as [C, C];
  const m = mix<C, P>(K);
  let replace = false;
  const p = spring<C, P>('x', {
    from: (c) => {
      if (replace && c === b) p.to(a, 12, 0);
      return 0;
    },
    to: 0,
  });
  m.sync(0);
  m.cue({ patch: p, subjects: [b, a] });
  const motions = motionOf<C>(p) as Motions<C>;
  const mirror = new Mirror(motions, [b, a], Float32Array.of(0, 0));
  mirror.prepare(0, Infinity);
  mirror.take();
  replace = true;
  m.drop(b);
  mirror.prepare(16, Infinity);
  expect(mirror.rows[mirror.stride + 5]).toBe(12);
});

it('rewrites a prepared first GPU run after lending it replacement velocity', () => {
  const a = { id: 1 };
  const { motions, mirror } = setup([a]);
  mirror.prepare(0, Infinity);
  mirror.take();
  expect(mirror.rows[4]).toBe(0);
  motions.lend(new Map([[a, [5]]]));
  mirror.prepare(0, Infinity);
  expect(mirror.rows[4]).toBe(5);
  expect(motions.known(a)).toBeUndefined();
});

it('packs the CPU release decision for length-settled motion', () => {
  const list = cells(3);
  const patch = spring<C, { p: number[] }, number[]>('p', {
    from: (cell) => [cell.id === 0 ? 1.00000003 : 1, 0],
    velocity: (cell) => [cell.id === 2 ? 1.00000003 : 0, 0],
    to: [0, 0],
    settle: 1,
    settleBy: 'length',
  });
  const m = mix<C, { p: number[] }>(kit({ p: vec(2, sum()) }));
  m.sync(0);
  m.cue({ patch, subjects: list });
  const packed = motionPack(patch, codesOf(mixerOf(m)));
  if (packed === undefined || 'why' in packed) throw new Error('the spring did not pack');
  const motions = motionOf<C>(patch) as Motions<C>;
  const mirror = new Mirror(motions, list, packed.values);
  mirror.prepare(0, Infinity);
  // The kernel calls a release settled where neither its distance nor its speed margin is above 0.
  const margins = marginsAt(motions.shape.law[0] as Form, 2);
  const within = (margin: number) =>
    list.map((_, row) => (mirror.rows[row * mirror.stride + margins + margin] as number) <= 0);
  expect(within(0)).toEqual([false, true, true]);
  expect(within(1)).toEqual([true, true, false]);
  m.close();
});

it('prunes obsolete current versions while the motion sample clock is on a grid', () => {
  const list = cells(1);
  const cell = list[0] as C;
  const patch = tween<C, P>('x', { from: 0, to: 100, ms: 100 });
  const m = mix<C, P>(K, { history: { ms: 100, tape: createHistory } });
  m.sync(0);
  const voice = m.cue({ patch, subjects: list });
  const packed = motionPack(patch, codesOf(mixerOf(m)));
  if (packed === undefined || 'why' in packed) throw new Error('the tween did not pack');
  const motions = motionOf<C>(patch) as Motions<C>;
  const mirror = new Mirror(motions, list, packed.values);
  mirror.prepare(0, -100);
  for (const t of [10, 20, 30]) {
    m.sync(t);
    voice.to(cell, t, t);
    mirror.prepare(t, t - 100);
  }
  m.sync(80);
  voice.to(cell, 15, 15);
  mirror.prepare(80, -20);
  const slot = motions.known(cell) as number;
  expect(motions.prior?.[slot]).toBeDefined();

  m.sync(140);
  mirror.prepare(140, 40);
  expect(motions.prior?.[slot]).toBeDefined();
  m.grid = 100;
  m.sync(185);
  const t = mixerOf(m).sampled;
  mirror.prepare(t, t - 100);
  expect(motions.older?.[slot]).toBeDefined();
  expect(motions.prior?.[slot]).toBeUndefined();
  m.close();
});

it.each([360, 2 * Math.PI])(
  'packs the release and goal of held angles for a turn of %s',
  (turn) => {
    const subjects = cells(4);
    const held = (c: C) => ((c.id < 2 ? 3 : -3) + (c.id % 2) * 8) * (turn / 2);
    const m = mix<C, P>(kit({ x: angle({ turn }) }));
    try {
      m.sync(0);
      // Where a row keeps the release and goal it shows at rest; a tween's follow its split offsets.
      for (const [make, ends] of [
        [() => tween<C, P>('x', { from: held, to: held, ms: 1000 }), [7, 8]],
        [() => spring<C, P>('x', { from: held, to: held }), [3, 5]],
        [() => glide<C, P>('x', { from: held, velocity: 0 }), [3, 5]],
      ] as const) {
        const p = make();
        m.cue({ patch: p, subjects, weight: 0.5 });
        const motions = motionOf<C>(p) as Motions<C>;
        const packed = motionPack(p, codesOf(mixerOf(m)));
        if (packed === undefined || 'why' in packed) throw new Error('motion did not pack');
        const mirror = new Mirror(motions, subjects, packed.values);
        try {
          mirror.prepare(0, Number.POSITIVE_INFINITY);
          for (const [i, c] of subjects.entries()) {
            const row = i * mirror.stride;
            const expected = shortWay(held(c), turn) / 2;
            for (const axis of ends) {
              const wrapped = shortWay(mirror.rows[row + axis] as number, Math.fround(turn));
              expect(wrapped / 2).toBeCloseTo(expected, 4);
            }
            if (ends[0] !== 7) continue;
            // While it runs, each end is an offset from the cut, split in two: high, then low.
            for (const high of [3, 5]) {
              const offset =
                (mirror.rows[row + high] as number) + (mirror.rows[row + high + 1] as number);
              expect(shortWay(turn / 2 + offset, turn) / 2).toBeCloseTo(expected, 4);
            }
          }
        } finally {
          mirror.detach();
        }
      }
    } finally {
      m.close();
    }
  },
);

it('restores a dropped GPU first pose on rewind before the CPU meets the subject', () => {
  const a = { id: 0 };
  const m = mix<C, P>(K, { history: { ms: 100, tape: createHistory } });
  const p = spring<C, P>('x', { from: (c) => c.id, to: (c) => c.id });
  m.sync(0);
  m.cue({ patch: p, subjects: [a] });
  m.sync(20);
  const motions = motionOf<C>(p) as Motions<C>;
  const mirror = new Mirror(motions, [a], Float32Array.of(0));
  mirror.prepare(20, Infinity);
  expect(motions.known(a)).toBeUndefined();
  m.sync(40);
  a.id = 9;
  m.drop(a);
  m.seek(20);
  expect(m.probe(a).x).toBe(0);
});
