import { mix, watched } from '@msb235/blits';
import { hexOf, packedColor } from '@pg/blits/color';
import { compile } from '@pg/blits/compile';
import type { Voice } from '@pg/blits/composition';
import { coursesOf, finish, tracing, tracksOf, weighing } from '@pg/blits/course';
import { FRAME } from '@pg/blits/frame';
import { KIT } from '@pg/blits/kit';
import { Player } from '@pg/blits/player';
import { hexAt } from '@pg/blits/stages/draw';
import { area, curve, spread, stops } from '@pg/widgets/ScoreLanes/track';
import { describe, expect, it, vi } from 'vitest';
import { comp, group, play, subjects, voice } from './helpers';

const bob = voice({
  id: 'bob',
  owner: 'g',
  patch: {
    kind: 'keys',
    period: 500,
    stops: [
      { at: 0, delta: { offset: [0, 0], scale: 1 } },
      { at: 0.5, delta: { offset: [0, -20], scale: 1.1 } },
      { at: 1, delta: { offset: [0, 0], scale: 1 } },
    ],
  },
});
const warm = voice({
  id: 'warm',
  start: 500,
  patch: {
    kind: 'keys',
    period: 500,
    stops: [
      { at: 0, delta: { color: 0xff8f3f } },
      { at: 1, delta: { color: 0x3fa9ff } },
    ],
  },
});

describe('coursesOf', () => {
  const tracks = coursesOf(comp([bob, warm], [group({ id: 'g' })]), subjects, 0, 21);

  it('samples every voice and group n times across the length, each at its frame', () => {
    expect([...tracks.keys()].sort()).toEqual(['bob', 'g', 'warm']);
    for (const t of tracks.values()) {
      expect(t.weights).toHaveLength(21);
      expect(t.at).toHaveLength(21);
      expect(t.at[0]).toBe(0);
      for (const ms of t.at) expect(ms / FRAME).toBeCloseTo(Math.round(ms / FRAME), 9);
    }
  });

  it('reads each weight off what blits played', () => {
    expect(tracks.get('bob')?.weights.every((w) => w === 1)).toBe(true);
    const warmW = tracks.get('warm')?.weights ?? [];
    expect(warmW[0]).toBe(0);
    expect(warmW.at(-1)).toBe(1);
  });

  it('draws the channel that moves most, and a color-only voice as its colors', () => {
    expect(tracks.get('bob')).toMatchObject({ channel: 'offset y' });
    expect(tracks.get('bob')?.values).toHaveLength(21);
    const w = tracks.get('warm');
    expect(w?.channel).toBe('color');
    expect(w?.values).toBeUndefined();
    expect(new Set(w?.colors).size).toBeGreaterThan(1);
    expect(tracks.get('g')?.channel).toBeUndefined();
  });
});

describe('track paths', () => {
  it('spreads values to fill 0..1, and a flat run to the middle', () => {
    expect(spread([2, 4, 3])).toEqual([0, 1, 0.5]);
    expect(spread([5, 5])).toEqual([0.5, 0.5]);
  });

  it('insets a curve from the box, and fills an area to its foot', () => {
    expect(curve([0, 1], [0, 100], 100)).toBe('M0.00000,0.900 L1.00000,0.100');
    expect(area([1, 0], [0, 100], 100)).toBe(
      'M0.00000,0.000 L1.00000,1.000 L1.00000,1 L0.00000,1 Z',
    );
  });

  it('keeps the final gradient color and computes ranges on long tracks', () => {
    const at = Array.from({ length: 120 }, (_, i) => i);
    const colors = at.map((i) => (i === 119 ? 'red' : 'blue'));
    expect(stops(colors, at, 119).at(-1)).toEqual({ at: 1, color: 'red', opacity: 1 });
    const values = Array.from({ length: 200_000 }, (_, i) => i);
    expect(spread(values).at(-1)).toBe(1);
  });

  it('normalizes the full span of large finite values', () => {
    expect(spread([-1e308, 0, 1e308])).toEqual([0, 0.5, 1]);
  });

  it('fills each finite run to its own baseline and leaves gaps empty', () => {
    const at = [0, 25, 50, 75, 100];
    expect(area([1, 1, NaN, 1, 1], at, 100)).toBe(
      'M0.00000,0.000 L0.25000,0.000 L0.25000,1 L0.00000,1 Z M0.75000,0.000 L1.00000,0.000 L1.00000,1 L0.75000,1 Z',
    );
    expect(area([NaN, NaN], [0, 100], 100)).toBe('');
    expect(curve([NaN, 0.5, NaN, 0, 1], at, 100)).toBe(
      'M0.25000,0.500 L0.25000,0.500 M0.75000,0.900 L1.00000,0.100',
    );
  });

  it('puts each sample where it was taken, so unevenly spaced samples of a ramp draw it straight', () => {
    // A ramp read on frames 0, 1, 3 and 4 of 4: spaced by index its middle would bend.
    const at = [0, 25, 75, 100];
    const xs = curve([0, 0.25, 0.75, 1], at, 100, 0)
      .split(' ')
      .map((p) => p.slice(1).split(',').map(Number));
    for (const [x, y] of xs) expect((x ?? 0) + (y ?? 0)).toBeCloseTo(1, 5);
  });

  it('fades through clear samples using the adjacent written colors', () => {
    expect(
      stops(['transparent', 'red', 'transparent', 'blue', 'transparent'], [0, 1, 2, 3, 4], 4),
    ).toEqual([
      { at: 0, color: 'red', opacity: 0 },
      { at: 0.25, color: 'red', opacity: 1 },
      { at: 0.5, color: 'red', opacity: 0 },
      { at: 0.5, color: 'blue', opacity: 0 },
      { at: 0.75, color: 'blue', opacity: 1 },
      { at: 1, color: 'blue', opacity: 0 },
    ]);
    expect(stops(['transparent', 'transparent'], [0, 1], 1)).toEqual([]);
  });

  it('keeps a brief flash between two flat runs', () => {
    const at = Array.from({ length: 241 }, (_, k) => k * 10);
    const colors = at.map((t) => (t === 310 ? 'red' : 'blue'));
    expect(stops(colors, at, 2400)).toEqual([
      { at: 0, color: 'blue', opacity: 1 },
      { at: 300 / 2400, color: 'blue', opacity: 1 },
      { at: 310 / 2400, color: 'red', opacity: 1 },
      { at: 320 / 2400, color: 'blue', opacity: 1 },
      { at: 1, color: 'blue', opacity: 1 },
    ]);
  });
});

describe('coursesOf, when a mix throws', () => {
  it('does not reuse a previous frame’s weights when its pull fails', () => {
    const probe = mix(KIT);
    const prototype = Object.getPrototypeOf(probe);
    const original = prototype.pull;
    let calls = 0;
    const pull = vi.spyOn(prototype, 'pull').mockImplementation(function (
      this: unknown,
      ...args: unknown[]
    ) {
      if (++calls === 2) throw new Error('refused');
      return original.apply(this, args);
    });
    probe.close();
    try {
      const c = { ...comp([held('a')]), length: FRAME };
      expect(coursesOf(c, subjects, 0, 2).get('a')?.weights).toEqual([1, Number.NaN]);
    } finally {
      pull.mockRestore();
    }
  });

  it('still draws a track for every voice, and closes every mix it opened', () => {
    const probe = mix(KIT);
    const pull = vi.spyOn(Object.getPrototypeOf(probe), 'pull').mockImplementation(() => {
      throw new Error('refused');
    });
    probe.close();
    const open = watched().entries().length;
    try {
      const tracks = coursesOf(comp([bob], [group({ id: 'g' })]), subjects, 0, 21);
      expect([...tracks.keys()].sort()).toEqual(['bob', 'g']);
    } finally {
      pull.mockRestore();
    }
    expect(watched().entries().length).toBe(open);
  });
});

const held = (id: string, over: Partial<Voice> = {}) =>
  voice({
    id,
    patch: { kind: 'fn', period: 1000, writes: ['glow'], at: '(p) => ({ glow: p })' },
    ...over,
  });

describe('coursesOf, at the edges of the run', () => {
  it('samples the nearest played frame when the last frame is short', () => {
    const c = { ...comp([held('a')]), length: 1010 };
    expect(coursesOf(c, subjects, 0, 3).get('a')?.at).toEqual([0, 30 * FRAME, 1010]);
  });

  it('samples the end of a length that stops partway through a frame', () => {
    const c = { ...comp([held('late', { start: 1005 })]), length: 1010 };
    const t = coursesOf(c, subjects, 0, 21).get('late');
    expect(t?.at.at(-1)).toBe(1010);
    expect(t?.weights.at(-1)).toBeGreaterThan(0);
  });
});

describe('coursesOf, for a group yet to start', () => {
  it('draws no weight before it starts', () => {
    const c = comp([held('kid', { owner: 'g', start: 0 })], [group({ id: 'g', start: 500 })]);
    const w = coursesOf(c, subjects, 0, 21).get('g')?.weights ?? [];
    expect(w[0]).toBe(0);
    expect(w.at(-1)).toBe(1);
  });
});

it('counts a pending owner where its frozen child already contributes', () => {
  const c = comp(
    [held('kid', { owner: 'g' })],
    [group({ id: 'g', start: 500, freeze: 'before', weight: 0.5 })],
  );
  const weights = finish(weighing(c, subjects, 21)).weights;
  expect(weights.get('kid')?.[0]).toBe(0.5);
  expect(weights.get('g')?.[0]).toBe(0.5);
});

it('leaves stale owner weight behind when the last child of a subject ends', () => {
  const c = comp(
    [
      held('short', {
        owner: 'g',
        target: { code: '(s) => s.col === 0' },
        loop: false,
        patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
      }),
      held('long', { owner: 'g', target: { code: '(s) => s.col === 1' } }),
    ],
    [group({ id: 'g', weight: { code: '(s) => s.col === 0 ? 1 : 0.25' } })],
  );
  const weights = finish(weighing(c, subjects, 21)).weights;
  expect(weights.get('g')?.[0]).toBe(1);
  expect(weights.get('g')?.at(-1)).toBe(0.25);
});

describe('coursesOf, for a voice that writes a clear color', () => {
  it.each(['replace', 'multiply'] as const)('draws no color track under %s', (rule) => {
    const c = comp([
      voice({
        id: 'clear',
        start: 500,
        patch: {
          kind: 'fn',
          period: 1000,
          writes: ['color'],
          at: '() => ({})',
        },
      }),
    ]);
    const withRule = { ...c, rules: { color: { rule, type: 'color' as const } } };
    expect(coursesOf(withRule, subjects, 0, 21).get('clear')?.channel).toBeUndefined();
  });
});

describe('coursesOf, with gaps', () => {
  it('picks a last channel that moves only once its voice starts', () => {
    const c = {
      ...comp([
        voice({
          id: 'spin',
          start: 500,
          patch: { kind: 'fn', period: 1000, writes: ['turn'], at: '(p) => ({ turn: p })' },
        }),
      ]),
      rules: { turn: { rule: 'last' as const } },
    };
    const t = coursesOf(c, subjects, 0, 21).get('spin');
    expect(t?.channel).toBe('turn');
    expect(Number.isNaN(t?.values?.[0])).toBe(true);
  });

  it('leaves a blank sample where a solo throws on its probe, and still draws the rest', () => {
    const c = comp([held('a')]);
    let throws = false;
    const probe = mix(KIT);
    const real = Object.getPrototypeOf(probe).probe;
    const spy = vi.spyOn(Object.getPrototypeOf(probe), 'probe').mockImplementation(function (
      this: unknown,
      ...a: unknown[]
    ) {
      if (throws) throw new Error('refused');
      return real.apply(this, a);
    });
    probe.close();
    try {
      throws = true;
      const t = coursesOf(c, subjects, 0, 21).get('a');
      expect(t?.weights).toHaveLength(21);
    } finally {
      spy.mockRestore();
    }
  });

  it('breaks a curve at a gap and spreads around it', () => {
    expect(spread([0, Number.NaN, 2])).toEqual([0, Number.NaN, 1]);
    expect(curve([0, Number.NaN, 1], [0, 50, 100], 100, 0)).toBe(
      'M0.00000,1.000 L0.00000,1.000 M1.00000,0.000 L1.00000,0.000',
    );
  });
});

describe('the track passes', () => {
  it('advances state on the frames between plotted samples', () => {
    const c = {
      ...comp([
        held('a', {
          stepMs: 0,
          patch: {
            kind: 'fn',
            period: 1000,
            writes: ['glow'],
            state: '() => ({ count: 0 })',
            step: '(state) => { state.count++ }',
            at: '(phase, subject, { state }) => ({ glow: state.count })',
          },
        }),
      ]),
      length: 100,
    };
    const dense = coursesOf(c, subjects, 0, 7).get('a')?.values;
    const sparse = coursesOf(c, subjects, 0, 2).get('a')?.values;
    expect(dense?.at(-1)).toBeGreaterThan(1);
    expect(sparse).toEqual([dense?.[0], dense?.at(-1)]);
  });

  it('yield frame by frame, and close their mixes when canceled', () => {
    const open = watched().entries().length;
    const c = comp([bob], [group({ id: 'g' })]);
    for (const g of [weighing(c, subjects), tracing(c, subjects)]) {
      expect(g.next().done).toBe(false);
      expect(g.next().done).toBe(false);
      g.return(undefined as never);
    }
    expect(watched().entries().length).toBe(open);
  });
});

it('finds a moving channel in a track with more samples than call arguments', () => {
  const c = comp([]);
  const values = Array.from({ length: 200_000 }, (_, i) => i);
  const tracks = tracksOf(
    { comp: c, at: values, weights: new Map([['a', []]]) },
    { comp: c, subject: 0, at: values, values: new Map([['a', [values]]]), colors: new Map() },
  );
  expect(tracks.get('a')?.values).toBe(values);
});

it('samples a length just beyond a frame at its exact endpoint', () => {
  const c = { ...comp([held('late')]), length: 1000.00000001 };
  expect(coursesOf(c, subjects, 0, 2).get('late')?.at).toEqual([0, c.length]);
});

it('keeps course weights without traces sampled on another grid', () => {
  const c = { ...comp([held('a')]), length: 750 };
  const w = finish(weighing(c, subjects, 241));
  const t = finish(tracing(c, subjects, 0, 2));
  const track = tracksOf(w, t).get('a');
  expect(track?.weights).toHaveLength(241);
  expect(track?.values).toBeUndefined();
});

it('traces the short path of a rotation across the angle wrap', () => {
  const c = {
    ...comp([
      held('spin', {
        patch: {
          kind: 'keys',
          period: 1000,
          stops: [
            { at: 0, delta: { turn: 170 } },
            { at: 1, delta: { turn: 190 } },
          ],
        },
      }),
    ]),
    length: 950,
    rules: { turn: { rule: 'angle' as const } },
  };
  const track = coursesOf(c, subjects, 0, 5).get('spin');
  expect(track?.channel).toBe('turn');
  expect(track?.values?.[0]).toBeCloseTo(170);
  expect(track?.values?.at(-1)).toBeCloseTo(189);
});

it('composites blend-mode color traces over the supplied stage accent', () => {
  const c = {
    ...comp([warm]),
    rules: { color: { rule: 'multiply' as const, type: 'color' as const } },
  };
  const red = finish(tracing(c, subjects, 0, 9, '#fe2030')).colors.get('warm');
  const teal = finish(tracing(c, subjects, 0, 9, '#21feca')).colors.get('warm');
  expect(red).toHaveLength(9);
  expect(teal).toHaveLength(9);
  expect(red).not.toEqual(teal);
});

it.each(['average', 'replace', 'multiply'] as const)(
  'traces a fading voice under %s in the colors its solo paints on the stage',
  (rule) => {
    const accent = '#2030fe';
    const c = {
      ...comp([
        held('red', {
          fade: { in: 1000 },
          patch: { kind: 'keys', period: 500, stops: [{ at: 0, delta: { color: 0xff2020 } }] },
        }),
      ]),
      rules: { color: { rule, type: 'color' as const } },
    };
    const traced = finish(tracing(c, subjects, 0, 5, accent));
    const p = new Player(() => compile(c, subjects, { solos: true, listed: false }), subjects);
    const { colorAxes } = p.built;
    const out = Player.columnsFor(subjects.length, colorAxes);
    const painted = traced.at.map((at) => {
      play(p, at);
      p.solo('red', out);
      const color = hexAt(out.color, 0, colorAxes, packedColor(accent));
      return Number.isNaN(color) ? 'transparent' : hexOf(color);
    });
    expect(traced.colors.get('red')).toEqual(painted);
  },
);

it.each([
  ['rgb(0, 128, 255)', '#0080ff', 128],
  ['#08f', '#0088ff', 136],
])('uses the stage parser for a %s track backdrop', (accent, equivalent, green) => {
  const ctx = {
    fillStyle: '',
    fillRect: vi.fn(),
    getImageData: () => ({ data: [0, green, 255, 255] }),
  };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  try {
    const c = {
      ...comp([warm]),
      rules: { color: { rule: 'multiply' as const, type: 'color' as const } },
    };
    const trace = (backdrop: string) =>
      finish(tracing(c, subjects, 0, 9, backdrop)).colors.get('warm');
    expect(trace(accent)).toEqual(trace(equivalent));
    expect(ctx.fillStyle).toBe(accent);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('samples the audible weight of a still pending voice frozen before its cue', () => {
  const c = comp([held('early', { start: 200, freeze: 'before' })]);
  expect(coursesOf(c, subjects, 0, 21).get('early')?.weights[0]).toBe(1);
});

it('unwraps full turns between plotted samples using the intermediate frames', () => {
  const c = {
    ...comp([
      held('spin', {
        loop: true,
        patch: { kind: 'fn', period: 500, writes: ['turn'], at: 'p => ({ turn: 360 * p })' },
      }),
    ]),
    length: 1500,
    rules: { turn: { rule: 'angle' as const } },
  };
  const track = coursesOf(c, subjects, 0, 4).get('spin');
  expect(track?.channel).toBe('turn');
  expect(track?.values?.map(Math.round)).toEqual([0, 360, 720, 1080]);
});

it('leaves a gap for a mean offset nothing writes while the voice’s scale still traces', () => {
  const patch = {
    kind: 'keys' as const,
    period: 1000,
    stops: [
      { at: 0, delta: { scale: 1 } },
      { at: 1, delta: { scale: 2 } },
    ],
  };
  const c = { ...comp([held('grow', { patch })]), rules: { offset: { rule: 'mean' as const } } };
  const rows = finish(tracing(c, subjects, 0, 5)).values.get('grow');
  expect(rows?.[0]).toEqual([NaN, NaN, NaN, NaN, NaN]);
  expect(coursesOf(c, subjects, 0, 5).get('grow')?.channel).toBe('scale');
});

const mover = {
  name: 'k',
  value: 0,
  min: 0,
  max: 1,
  moves: [
    { at: 0, value: 0 },
    { at: 1000, value: 1 },
  ],
};

it('plays a level’s recorded moves in the weight and channel tracks', () => {
  const c = {
    ...comp([
      held('a', { weight: { code: 'level("k")' } }),
      held('b', {
        patch: {
          kind: 'fn',
          period: 500,
          writes: ['glow'],
          at: '(p, s) => ({ glow: level("k")(s) })',
        },
      }),
    ]),
    levels: [mover],
  };
  const tracks = coursesOf(c, subjects, 0, 5);
  expect(tracks.get('a')?.weights).toEqual([0, 0, 1, 1, 1]);
  expect(tracks.get('b')?.channel).toBe('glow');
  expect(tracks.get('b')?.values).toEqual([0, 0, 1, 1, 1]);
});

it('weighs and traces subjects where the composition’s place puts them', () => {
  // Every subject stands a hundred columns away until 1000 ms, then on the pointer.
  const c = {
    ...comp([
      held('near', { weight: { code: 'around(3)' } }),
      held('lit', {
        patch: {
          kind: 'fn',
          period: 500,
          writes: ['glow'],
          at: '(p, s) => ({ glow: around(3)(s) })',
        },
      }),
    ]),
    place: { code: '(s, t) => (t < 1000 ? [100, 0] : [1, 0.5])' },
  };
  const tracks = coursesOf(c, subjects, 0, 5);
  expect(tracks.get('near')?.weights).toEqual([0, 0, 1, 1, 1]);
  expect(tracks.get('lit')?.values).toEqual([0, 0, 1, 1, 1]);
});

it('keeps the owner weight at the opening of its child’s fade', () => {
  const c = {
    ...comp([held('kid', { owner: 'g', fade: { in: 100 } })], [group({ id: 'g', weight: 0.75 })]),
    mix: { lanes: false },
  };
  const weights = finish(weighing(c, subjects, 21)).weights;
  expect(weights.get('kid')?.[0]).toBe(0);
  expect(weights.get('g')?.[0]).toBe(0.75);
});
