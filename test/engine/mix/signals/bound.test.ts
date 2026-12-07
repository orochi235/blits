import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mixer } from '../../../../src/engine/mix/mixer.js';
import {
  input,
  keys,
  kit,
  last,
  level,
  max,
  mix,
  mixHex,
  mul,
  patch,
  spring,
  sum,
  tween,
  vec,
} from '../../../../src/index.js';
import type { Handle, Mix } from '../../../../src/types.js';

type Dot = { seed: number; x: number; y: number };

const K = kit({ gain: mul(), dark: max(), position: vec(3, sum()), color: last({ lerp: mixHex }) });
type Pose = { gain: number; dark: number; position: number[]; color: number | undefined };

const SIDE = 20;
const R = 4;

const flicker = () =>
  patch<Dot, Pose>(
    180,
    (ph, s) => ({ gain: 0.2 + 0.8 * Math.abs(Math.sin(ph * Math.PI + s.seed)), dark: ph * 0.1 }),
    { writes: ['gain', 'dark'] },
  );

interface Way {
  lanes: boolean;
  glow?: 'fn' | 'keys' | 'color' | 'stepped' | 'tween' | 'spring';
  moving?: boolean;
  /** The glow plays under an owner of weight 0.7, which weighs every child it holds. */
  owned?: boolean;
  /** Two thirds through, the owner fades out over 200 ms. */
  fading?: boolean;
  /** The glow is cued from: 'current', a third of the way through. */
  current?: boolean;
  /**
   * How the bound knows its subjects: a circle over `plot` (the default), a circle over positions
   * given one at a time by `place` and `put`, or the host's own finder over `plot`'s indices.
   */
  by?: 'plot' | 'place' | 'finder';
  /** The mix keeps history, with inputs recorded or not, and reads back earlier frames at the end. */
  history?: 'plain' | 'inputs';
  /** Steps a stateful patch in fixed ticks of this many ms. */
  stepMs?: number;
  /** A third through, a motion glow's every third subject heads somewhere else. */
  retarget?: boolean;
  /** Probe a window of this share of the subjects, moving each frame, instead of every one. */
  view?: number;
  pull?: boolean;
}

/** Each frame's poses of every subject read and the glow's weight for every subject. */
function play(way: Way, bounded: boolean, frames = 60): unknown[] {
  const m = mix<Dot, Pose>(K, {
    lanes: way.lanes,
    ...(way.stepMs === undefined ? {} : { stepMs: way.stepMs }),
    ...(way.history === undefined
      ? {}
      : { history: { ms: 100_000, inputs: way.history === 'inputs' } }),
  });
  const dots: Dot[] = Array.from({ length: SIDE * SIDE }, (_, j) => ({
    seed: j * 0.37,
    x: j % SIDE,
    y: Math.floor(j / SIDE),
  }));
  const xy = new Float64Array(dots.length * 2);
  const write = () => {
    dots.forEach((d, j) => {
      xy[2 * j] = d.x;
      xy[2 * j + 1] = d.y;
    });
  };
  const by = way.by ?? 'plot';
  write();
  const putAll = () => {
    for (const d of dots) m.put(d, d.x, d.y);
  };
  if (bounded && by === 'place') {
    for (const d of dots) m.place(d);
    putAll();
  } else if (bounded) m.plot(dots, xy, { cell: R });
  const area = { x: 0, y: 0, r: R };
  const distance = (s: Dot) => Math.max(0, 1 - Math.hypot(s.x - area.x, s.y - area.y) / R);
  const near = way.history === 'inputs' ? input(distance) : distance;
  const finder = {
    find(out: Int32Array) {
      let n = 0;
      dots.forEach((d, j) => {
        if (Math.hypot(d.x - area.x, d.y - area.y) <= R) out[n++] = j;
      });
      return n;
    },
  };
  m.cue({ patch: flicker(), loop: true });
  const shape =
    way.glow === 'keys'
      ? keys<Dot, Pose>(1000, [
          { at: 0, delta: { gain: 1.5 } },
          { at: 1, delta: { gain: 1.2 } },
        ])
      : way.glow === 'color'
        ? patch<Dot, Pose>(1000, () => ({ gain: 1.5, color: 0xffe08a }), {
            writes: ['gain', 'color'],
          })
        : way.glow === 'stepped'
          ? stepped()
          : way.glow === 'tween'
            ? tween<Dot, Pose>('gain', { from: 1, to: 2, ms: 700 })
            : way.glow === 'spring'
              ? spring<Dot, Pose>('gain', { from: 1, to: 2 })
              : patch<Dot, Pose>(1000, () => ({ gain: 1.5 }), { writes: ['gain'] });
  const owner = way.owned ? m.owns({ weight: 0.7 }) : undefined;
  const cueGlow = (): Handle<Dot> =>
    m.cue({
      patch: shape,
      weight: near,
      ...(way.glow === 'tween' || way.glow === 'spring' ? {} : { loop: true }),
      ...(owner ? { owner } : {}),
      ...(way.current ? { from: 'current' as const } : {}),
      ...(bounded ? { within: by === 'finder' ? finder : area } : {}),
    });
  let glow = way.current ? m.cue({ patch: flicker(), loop: true }) : cueGlow();
  const out = {} as Pose;
  const cols = {
    gain: new Float64Array(dots.length),
    dark: new Float64Array(dots.length),
    position: new Float64Array(dots.length * 3),
    color: new Float64Array(dots.length),
  };
  const seen: unknown[] = [];
  for (let f = 0; f < frames; f++) {
    const a = f / 9;
    area.x = SIDE / 2 + (SIDE / 3) * Math.cos(a);
    area.y = SIDE / 2 + (SIDE / 3) * Math.sin(a);
    if (way.moving) {
      dots.forEach((d, j) => {
        d.x = (j % SIDE) + 1.5 * Math.sin(f / 5 + j);
        d.y = Math.floor(j / SIDE) + 1.5 * Math.cos(f / 7 + j);
      });
      write();
      if (bounded && by === 'place') putAll();
      else if (bounded) m.moved();
    }
    if (way.retarget && f === Math.floor(frames / 3))
      dots.forEach((d, j) => {
        if (j % 3 === 0) (shape as ReturnType<typeof spring<Dot, Pose>>).to(d, 0.5);
      });
    if (way.current && f === Math.floor(frames / 3)) glow = cueGlow();
    if (owner && way.fading && f === Math.floor((2 * frames) / 3)) owner.fade({ over: 200 });
    m.sync(f * 16.7);
    const read =
      way.view === undefined
        ? dots
        : dots.filter(
            (_, j) =>
              (j - f * 37 + dots.length * 99) % dots.length < dots.length * (way.view as number),
          );
    if (way.pull) {
      m.pull(read, cols);
      seen.push(
        Array.from(cols.gain.subarray(0, read.length)),
        Array.from(cols.color.subarray(0, read.length)),
      );
    } else seen.push(read.map((d) => structuredClone(m.probe(d, out))));
    seen.push(dots.map((d) => glow.weightOf(d)));
  }
  if (way.history !== undefined)
    for (const f of [3, Math.floor(frames / 3), frames - 2])
      seen.push(dots.map((d) => structuredClone(m.project(f * 16.7).probe(d))));
  return seen;
}

/** A glow whose gain integrates toward 2 a step at a time, so it reads every step it was handed. */
const stepped = () =>
  patch<Dot, Pose, { g: number }>(1000, (_ph, _s, st) => ({ gain: st.state.g }), {
    writes: ['gain'],
    state: () => ({ g: 1 }),
    step: (st, dt) => {
      st.g += (2 - st.g) * Math.min(1, dt / 300);
    },
  });

const agree = (way: Way, frames?: number) => {
  const plain = play(way, false, frames);
  const held = play(way, true, frames);
  for (let i = 0; i < plain.length; i++) expect(held[i], `read ${i}`).toStrictEqual(plain[i]);
};

describe('a bounded signal reads as the same signal unbounded, where it is 0 beyond the bound', () => {
  for (const lanes of [true, false]) {
    const on = lanes ? 'lanes on' : 'lanes off';
    it(`a fn glow, probed, ${on}`, () => agree({ lanes }));
    it(`a keys glow, probed, ${on}`, () => agree({ lanes, glow: 'keys' }));
    it(`a glow on a channel with no rest, ${on}`, () => agree({ lanes, glow: 'color' }));
    it(`subjects moving each frame, ${on}`, () => agree({ lanes, moving: true }));
    it(`a view of 40% of subjects, weights of all, ${on}`, () => agree({ lanes, view: 0.4 }));
    it(`a view of 10%, keys, ${on}`, () => agree({ lanes, view: 0.1, glow: 'keys' }));
    it(`read by pull, ${on}`, () => agree({ lanes, pull: true }));
    it(`read by pull, moving, ${on}`, () => agree({ lanes, pull: true, moving: true }));
    it(`a glow keeping state, ${on}`, () => agree({ lanes, glow: 'stepped' }));
    it(`a glow keeping state, a view of 40%, ${on}`, () =>
      agree({ lanes, glow: 'stepped', view: 0.4 }));
    it(`a glow keeping state in fixed steps, a view of 40%, ${on}`, () =>
      agree({ lanes, glow: 'stepped', stepMs: 5, view: 0.4 }));
    it(`a tween glow, ${on}`, () => agree({ lanes, glow: 'tween' }));
    it(`positions given by place and put, moving, ${on}`, () =>
      agree({ lanes, by: 'place', moving: true }));
    it(`positions given by place and put, read by pull, ${on}`, () =>
      agree({ lanes, by: 'place', pull: true }));
    it(`a host's finder, ${on}`, () => agree({ lanes, by: 'finder' }));
    it(`a host's finder, moving, read by pull, ${on}`, () =>
      agree({ lanes, by: 'finder', moving: true, pull: true }));
    it(`a host's finder, a view of 40%, keys, ${on}`, () =>
      agree({ lanes, by: 'finder', view: 0.4, glow: 'keys' }));
    it(`a host's finder, a glow keeping state, ${on}`, () =>
      agree({ lanes, by: 'finder', glow: 'stepped' }));
    it(`a host's finder, an owner's tween, ${on}`, () =>
      agree({ lanes, by: 'finder', glow: 'tween', owned: true }));
    it(`under history, read back, ${on}`, () => agree({ lanes, history: 'plain', moving: true }));
    it(`under history with inputs, read back, ${on}`, () =>
      agree({ lanes, history: 'inputs', moving: true }));
    it(`under history with inputs, a host's finder, a view of 40%, read back, ${on}`, () =>
      agree({ lanes, history: 'inputs', by: 'finder', view: 0.4 }));
    it(`a keys glow cued from: 'current', ${on}`, () =>
      agree({ lanes, glow: 'keys', current: true }));
    it(`a keys glow cued from: 'current', read by pull, a view of 40%, ${on}`, () =>
      agree({ lanes, glow: 'keys', current: true, pull: true, view: 0.4 }));
    it(`a spring glow, read by pull, ${on}`, () => agree({ lanes, glow: 'spring', pull: true }));
    it(`a glow an owner holds, ${on}`, () => agree({ lanes, owned: true }));
    it(`a tween glow an owner holds, ${on}`, () => agree({ lanes, glow: 'tween', owned: true }));
    it(`a glow whose owner fades out, ${on}`, () => agree({ lanes, owned: true, fading: true }));
    it(`a spring glow retargeted mid-flight, ${on}`, () =>
      agree({ lanes, glow: 'spring', retarget: true }));
    it(`a tween glow retargeted mid-flight, read by pull, ${on}`, () =>
      agree({ lanes, glow: 'tween', retarget: true, pull: true }));
  }
});

const grid = () =>
  Array.from({ length: SIDE * SIDE }, (_, j) => ({
    seed: j * 0.37,
    x: j % SIDE,
    y: Math.floor(j / SIDE),
  }));
const xyOf = (dots: readonly Dot[]) => new Float64Array(dots.flatMap((d) => [d.x, d.y]));
const glowPatch = () => patch<Dot, Pose>(1000, () => ({ gain: 1.5 }), { writes: ['gain'] });

describe('within is refused', () => {
  const area = { x: 0, y: 0, r: 1 };
  const cue = (m: Mix<Dot, Pose>, spec: Record<string, unknown>) => () =>
    m.cue({ patch: flicker(), loop: true, within: area, ...spec });
  it('on a mix with no positions', () => {
    const m = mix<Dot, Pose>(K);
    expect(cue(m, { weight: () => 1 })).toThrow(/call mix.place or mix.plot first/);
  });
  it('on a voice with no signal, and on no voice that has one', () => {
    const m = mix<Dot, Pose>(K);
    const dot = { seed: 0, x: 0, y: 0 };
    m.plot([dot], new Float64Array(2), { cell: 1 });
    const recipe =
      /needs a signal weight; for a hard-edged disk use weight: mix\.around\(ball, \{ ease: \{ steps: 1, jump: 'start' \} \}\)/;
    expect(cue(m, {})).toThrow(recipe);
    expect(cue(m, { weight: 0.5 })).toThrow(recipe);
    expect(cue(m, { weight: () => 1, subjects: [dot] })).not.toThrow();
    expect(cue(m, { weight: () => 1, role: 'a' })).not.toThrow();
    expect(cue(m, { weight: () => 1, patch: stepped() })).not.toThrow();
    expect(
      cue(m, {
        weight: () => 1,
        patch: tween<Dot, Pose>('gain', { from: 1, to: 2, ms: 500 }),
        loop: false,
      }),
    ).not.toThrow();
    expect(cue(m, { weight: () => 1, owner: m.owns({}) })).not.toThrow();
  });
  it('plot with too few positions, or a cell of 0', () => {
    const m = mix<Dot, Pose>(K);
    const dots = grid();
    expect(() => m.plot(dots, new Float64Array(3))).toThrow(/two numbers a subject/);
    expect(() => m.plot(dots, xyOf(dots), 0)).toThrow(/cell/);
  });
});

describe('within keeps its signal from being read outside it', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  const ways = [
    'alone',
    'naming its subjects',
    'in a role',
    'in a role, apart',
    'keeping state',
    'a tween',
    'under an owner',
  ] as const;
  for (const lanes of [true, false])
    for (const way of ways)
      it(`calls the signal only within, and clips what it would give beyond, ${way}, lanes ${lanes ? 'on' : 'off'}`, () => {
        // The check for a clipped signal reads it outside; production makes none.
        vi.stubEnv('NODE_ENV', 'production');
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const m = mix<Dot, Pose>(K, { lanes });
        const dots = grid();
        m.plot(dots, xyOf(dots), { cell: 2 });
        const area = { x: 7, y: 9, r: 2 };
        let calls = 0;
        const wide = (s: Dot) => {
          calls++;
          return Math.max(0, 1 - Math.hypot(s.x - area.x, s.y - area.y) / 6);
        };
        const role = way.startsWith('in a role') ? { role: 'lit' } : {};
        const other = () => m.cue({ patch: glowPatch(), weight: 0.3, loop: true, role: 'lit' });
        if (way === 'in a role, apart') other();
        m.cue({ patch: flicker(), loop: true });
        if (way === 'in a role') other();
        const glow = m.cue({
          patch:
            way === 'keeping state'
              ? stepped()
              : way === 'a tween'
                ? tween<Dot, Pose>('gain', { from: 1, to: 2, ms: 2000 })
                : glowPatch(),
          weight: wide,
          loop: way !== 'a tween',
          within: area,
          ...(way === 'under an owner' ? { owner: m.owns({ weight: 0.7 }) } : {}),
          ...role,
          ...(way === 'naming its subjects' ? { subjects: dots } : {}),
        });
        const out = {} as Pose;
        const inside = dots.filter((d) => (d.x - 7) ** 2 + (d.y - 9) ** 2 <= 4);
        for (let f = 0; f < 20; f++) {
          calls = 0;
          m.sync(f * 16.7);
          for (const d of dots) m.probe(d, out);
          // A first read of a subject may call it twice, once on each path.
          if (f > 2) expect(calls).toBe(inside.length);
        }
        for (const d of dots)
          expect(glow.weightOf(d) > 0, `${d.x},${d.y}`).toBe(inside.includes(d));
        expect(warn).not.toHaveBeenCalled();
        warn.mockRestore();
      });
});

describe('outside production, a circle that cuts off its signal warns once', () => {
  const run = (lanes: boolean, falloff: number, frames = 40) => {
    const m = mix<Dot, Pose>(K, { lanes });
    const dots = grid();
    m.plot(dots, xyOf(dots), { cell: 2 });
    const area = { x: 10, y: 10, r: 3 };
    m.cue({
      patch: glowPatch(),
      weight: (s: Dot) => Math.max(0, 1 - Math.hypot(s.x - area.x, s.y - area.y) / falloff),
      loop: true,
      within: area,
      name: 'glow',
    });
    for (let f = 0; f < frames; f++) {
      m.sync(f * 16.7);
      m.pull(dots, { gain: new Float64Array(dots.length) });
      area.x = 10 + 3 * Math.cos(f / 5);
    }
  };
  for (const lanes of [true, false]) {
    const on = lanes ? 'lanes on' : 'lanes off';
    it(`warns once, naming the voice, where the signal reaches past r, ${on}`, () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      run(lanes, 6);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]?.[0]).toMatch(/glow's weight signal reads .* within ball/);
      warn.mockRestore();
    });
    it(`is silent where the signal falls to 0 by r, ${on}`, () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      run(lanes, 3);
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });
    it(`is silent in production, ${on}`, () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.stubEnv('NODE_ENV', 'production');
      run(lanes, 6);
      vi.unstubAllEnvs();
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });
  }
});

describe('positions hold their subjects as the mix does', () => {
  for (const lanes of [true, false])
    it(`lets go of plotted subjects the host no longer holds, lanes ${lanes ? 'on' : 'off'}`, async () => {
      setFlagsFromString('--expose_gc');
      const gc = runInNewContext('gc') as () => void;
      const m = mix<Dot, Pose>(K, { lanes });
      const area = { x: 0, y: 0, r: 2 };
      const other = { seed: 0, x: 50, y: 50 };
      const ref = (() => {
        const dots = grid();
        m.plot(dots, xyOf(dots), { cell: 2 });
        m.cue({
          patch: glowPatch(),
          weight: (s: Dot) => Math.max(0, 1 - Math.hypot(s.x, s.y) / 2),
          loop: true,
          within: area,
        });
        m.sync(0);
        for (const d of dots) m.probe(d);
        return new WeakRef(dots[0] as Dot);
      })();
      for (let i = 0; i < 20 && ref.deref() !== undefined; i++) {
        await new Promise((r) => setTimeout(r, 0));
        m.sync(16.7 * (i + 1));
        m.probe(other);
        gc();
      }
      expect(ref.deref()).toBeUndefined();
    });
  for (const lanes of [true, false])
    it(`a dropped subject is outside every circle until plotted again, lanes ${lanes ? 'on' : 'off'}`, () => {
      const m = mix<string, Pose>(K, { lanes });
      const ids = ['a', 'b', 'c'];
      const xy = new Float64Array([0, 0, 1, 0, 9, 9]);
      m.plot(ids, xy, { cell: 1 });
      const glow = m.cue({
        patch: glowPatch() as never,
        weight: () => 1,
        loop: true,
        within: { x: 0, y: 0, r: 2 },
      });
      const read = (t: number) => {
        m.sync(t);
        return ids.map((id) => m.probe(id).gain);
      };
      expect(read(0)).toEqual([1.5, 1.5, 1]);
      m.drop('a');
      expect(read(16)).toEqual([1, 1.5, 1]);
      expect(glow.weightOf('a')).toBe(0);
      m.plot(ids, xy, { cell: 1 });
      expect(read(32)).toEqual([1.5, 1.5, 1]);
    });
});

describe('a dry read of a bounded voice', () => {
  for (const lanes of [true, false])
    it(`weighs a subject outside the bound at 0, as its probe did, lanes ${lanes ? 'on' : 'off'}`, () => {
      const m = mix<string, Pose>(K, { lanes });
      m.plot(['in', 'out'], new Float64Array([0, 0, 9, 9]), { cell: 1 });
      // Outside the bound, a `from: 'current'` voice is still read, and in a role at weight 0 too.
      const glow = m.cue({
        patch: keys<string, Pose>(1000, [
          { at: 0, delta: { gain: 1.5 } },
          { at: 1, delta: { gain: 1.5 } },
        ]),
        role: 'glow',
        from: 'current',
        weight: () => 1,
        loop: true,
        within: { x: 0, y: 0, r: 2 },
      });
      m.sync(0);
      expect(m.probe('out').gain).toBe(1);
      expect(m.atRest('out')).toBe(true);
      expect(glow.weightOf('out')).toBe(0);
      m.probe('in');
      m.atRest('in');
      expect(glow.weightOf('in')).toBe(1);
    });
});

it('uses a finder’s reordered plot indices before the next sync', () => {
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 1, x: 0, y: 0 };
  const b = { seed: 2, x: 1, y: 1 };
  m.plot([a, b], Float64Array.of(0, 0, 1, 1));
  let slot = 0;
  m.cue({
    patch: patch<Dot, Pose>(0, () => ({ gain: 2 }), { writes: ['gain'] }),
    weight: (dot) => (dot === a ? 1 : 0),
    within: {
      find(out) {
        out[0] = slot;
        return 1;
      },
    },
  });
  m.sync(0);
  expect(m.probe(a).gain).toBe(2);
  expect(m.probe(b).gain).toBe(1);
  slot = 1;
  m.plot([b, a], Float64Array.of(1, 1, 0, 0));
  expect(m.probe(a).gain).toBe(2);
  expect(m.probe(b).gain).toBe(1);
  m.close();
});

it('settles a bounded voice after its subject leaves the bound', () => {
  const m = mix<Dot, Pose>(K, { lanes: false });
  const dot = { seed: 0, x: 0, y: 0 };
  const area = { x: 0, y: 0, r: 2 };
  m.place(dot);
  m.put(dot, 0, 0);
  const h = m.cue({ patch: flicker(), within: area, weight: () => 1, loop: true });
  m.sync(0);
  m.probe(dot);
  h.fade({ at: 'rest' });
  m.put(dot, 10, 0);
  m.sync(10);
  expect(m.probe(dot).gain).toBe(1);
  m.sync(20);
  expect(h.state).toBe('done');
});

it('keeps the first role position when its first member is outside a bound', () => {
  type Text = { text: string };
  const m = mix<Dot, Text>(
    kit({
      text: {
        rest: '',
        merge: (a, b) => a + b,
        scale: (value, weight) => (weight > 0 ? value : ''),
        lerp: (a, b, u) => (u < 1 ? a : b),
      },
    }),
    { lanes: false },
  );
  const dot = { seed: 0, x: 10, y: 0 };
  const word = (text: string) => patch<Dot, Text>(0, () => ({ text }), { writes: ['text'] });
  m.place(dot);
  m.put(dot, 10, 0);
  m.cue({ patch: word('a'), role: 'pair', within: { x: 0, y: 0, r: 2 }, weight: () => 0 });
  m.cue({ patch: word('x') });
  m.cue({ patch: word('b'), role: 'pair' });
  m.sync(0);
  expect(m.probe(dot).text).toBe('bx');
});

it.each([true, false])('rejects a negative within radius in all reads, lanes %s', (lanes) => {
  const m = mix<Dot, Pose>(K, { lanes });
  const dot = { seed: 0, x: 0, y: 0 };
  const area = { x: 0, y: 0, r: 2 };
  m.plot([dot], Float64Array.of(0, 0));
  m.cue({ patch: glowPatch(), weight: () => 1, within: area, loop: true });
  m.sync(0);
  expect(m.probe(dot).gain).toBe(1.5);
  area.r = -2;
  m.sync(16);
  expect(m.probe(dot).gain).toBe(1);
  expect(m.project(16).probe(dot).gain).toBe(1);
});

it.each([true, false])('reuses the finder across a level refill, role %s', (role) => {
  const m = mix<Dot, Pose>(K);
  const dot = { seed: 0, x: 0, y: 0 };
  const dim = level<Dot>(0);
  m.plot([dot], Float64Array.of(0, 0));
  let asks = 0;
  const h = m.cue({
    patch: glowPatch(),
    weight: () => 1,
    loop: true,
    ...(role ? { role: 'pair' } : {}),
    within: {
      find(out) {
        out[0] = 0;
        return ++asks === 1 ? 1 : 0;
      },
    },
  });
  m.cue({
    patch: flicker(),
    weight: dim,
    loop: true,
    ...(role ? { role: 'pair' } : {}),
  });
  m.sync(0);
  m.probe(dot);
  dim.set(0.5);
  m.probe(dot);
  expect(asks).toBe(1);
  expect(h.weightOf(dot)).toBe(1);
});

it('does not replace a bounded fill’s remaining indices during a nested probe', () => {
  const m = mix<Dot, Pose>(K);
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 1, y: 0 };
  const other = { seed: 2, x: 9, y: 0 };
  m.plot([a, b, other], Float64Array.of(0, 0, 1, 0, 9, 0));
  let nested = false;
  m.cue({
    name: 'outer',
    patch: patch<Dot, Pose>(
      100,
      (phase, s) => {
        if (nested && s === a) m.probe(other);
        return { gain: 1 + phase };
      },
      { writes: ['gain'] },
    ),
    weight: m.around({ x: 0, y: 0, r: 2 }, { ease: { steps: 1, jump: 'start' } }),
    loop: true,
  });
  m.cue({
    patch: patch<Dot, Pose>(0, () => ({ dark: 0.5 }), { writes: ['dark'] }),
    weight: (s) => (s === other ? 1 : 0),
    within: {
      find(out) {
        out[0] = 0;
        out[1] = 2;
        return 2;
      },
    },
  });
  m.sync(0);
  for (const s of [a, b, other]) m.probe(s);
  nested = true;
  m.sync(32);
  expect(m.probe(b).gain).toBeCloseTo(1.32);
});

it('does not stamp an index merely because it fits the finder buffer', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  for (let i = 0; i < 64; i++) m.place(i === 0 ? a : { seed: i, x: 0, y: 0 });
  let index = 0;
  m.cue({
    patch: glowPatch(),
    weight: () => 1,
    within: {
      find(out) {
        out[0] = index;
        return 1;
      },
    },
  });
  m.sync(0);
  expect(m.probe(a).gain).toBe(1.5);
  m.place({ seed: 64, x: 0, y: 0 });
  index = 65;
  m.sync(16);
  m.probe(a);
  const later = { seed: 65, x: 0, y: 0 };
  expect(m.place(later)).toBe(65);
  expect(m.probe(later).gain).toBe(1);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('found index 65'));
  warn.mockRestore();
});

it('keeps a projected finder answer out of the live frame cache', () => {
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 1, y: 0 };
  m.plot([a, b], Float64Array.of(0, 0, 1, 0));
  let index = 0;
  m.cue({
    patch: glowPatch(),
    weight: () => 1,
    within: {
      find(out) {
        out[0] = index;
        return 1;
      },
    },
  });
  m.sync(0);
  expect(m.project(0).probe(a).gain).toBe(1.5);
  index = 1;
  expect(m.probe(a).gain).toBe(1);
  expect(m.probe(b).gain).toBe(1.5);
});

it('warns about invalid indices and clipping independently, at the current pass', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 2.1, y: 0 };
  m.plot([a, b], Float64Array.of(0, 0, 2.1, 0), { cell: 1 });
  m.cue({
    patch: patch<Dot, Pose>(70, () => ({ gain: 1.5 }), { writes: ['gain'] }),
    weight: (s, setting) => (s === a || setting.pass >= 1 ? 1 : 0),
    loop: true,
    within: {
      find(out) {
        out[0] = 0;
        out[1] = 10;
        return 2;
      },
    },
  });
  for (let f = 0; f < 8; f++) {
    m.sync(f * 10);
    m.probe(a);
  }
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('found index 10'));
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('within finder did not find'));
  warn.mockRestore();
});

it('checks only reached subjects and shares keep state within each sampled read', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const m = mix<Dot, Pose>(K, { lanes: false });
  const a = { seed: 0, x: 0, y: 0 };
  const b = { seed: 1, x: 2.1, y: 0 };
  const label = { seed: 2, x: 2.2, y: 0 };
  m.plot([a, b, label], Float64Array.of(0, 0, 2.1, 0, 2.2, 0), { cell: 1 });
  const owner = {};
  const touched = new Set<Dot>();
  m.cue({
    patch: glowPatch(),
    target: (s) => s !== label,
    weight: (s, setting) => {
      touched.add(s);
      setting.keep(owner, () => ({ v: 1 })).v = s === a ? 1 : 0;
      return setting.keep(owner, () => ({ v: 1 })).v;
    },
    loop: true,
    within: { x: 0, y: 0, r: 2 },
  });
  for (let f = 0; f < 8; f++) {
    m.sync(f * 10);
    m.probe(a);
  }
  expect(touched.has(b)).toBe(true);
  expect(touched.has(label)).toBe(false);
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});

it('drops tracked records of bounded voices that always use the general fold', () => {
  type Text = { text: string };
  const m = mix<Dot, Text>(
    kit({
      text: { rest: '', merge: (a, b) => a + b, scale: (text, w) => (w > 0 ? text : '') },
    }),
  );
  const dot = { seed: 0, x: 0, y: 0 };
  m.plot([dot], Float64Array.of(0, 0));
  m.cue({
    patch: patch<Dot, Text>(0, () => ({ text: 'x' }), { writes: ['text'] }),
    weight: () => 1,
    within: { x: 0, y: 0, r: 2 },
  });
  m.sync(0);
  expect(m.probe(dot).text).toBe('x');
  const bound = (m as Mixer<Dot, Text>).cued[0]?.bound;
  expect(bound?.reads?.size).toBe(1);
  m.drop(dot);
  expect(bound?.reads?.size).toBe(0);
});
