import { compile } from '@pg/blits/compile';
import { flowOf } from '@pg/blits/flow';
import type { Rules } from '@pg/blits/kit';
import { Player } from '@pg/blits/player';
import crossfade from '@pg/blits/presets/crossfade';
import staggerWave from '@pg/blits/presets/stagger-wave';
import { subjectsOf } from '@pg/blits/stage';
import { delaysOf, stampDelays, stampWeights } from '@pg/blits/stamps';
import { stampCurves } from '@pg/widgets/FoldStamp/curves';
import { gridHeight, gridSvg } from '@pg/widgets/FoldStamp/grid';
import { stampSvg } from '@pg/widgets/FoldStamp/stamp';
import { describe, expect, expectTypeOf, it } from 'vitest';

describe('delaysOf', () => {
  it("gives each subject its stagger, in the stage's order and shape", () => {
    const c = { ...staggerWave, stage: { kind: 'dots' as const, cols: 3, rows: 2 } };
    expect(delaysOf(c, '(s) => s.col * 90 + s.row * 30')).toEqual({
      cols: 3,
      rows: 2,
      values: [0, 90, 180, 30, 120, 210],
    });
  });

  it('gives a subject the expression throws on what the mix does, and gives up on one that does not compile', () => {
    const c = { ...staggerWave, stage: { kind: 'letters' as const, text: 'ab' } };
    expect(delaysOf(c, '(s) => { if (s.index) throw 1; return 5; }')?.values).toEqual([5, 0]);
    expect(delaysOf(c, '(s) => s.col *')).toBeNull();
  });
});

describe('stampWeights', () => {
  it('stamps a channel at its strongest valid weight when another voice on it reads NaN', () => {
    const weights = new Map([
      ['warm', Number.NaN],
      ['cool', 1],
    ]);
    const scale = stampWeights(flowOf(crossfade), weights).nodes.find((n) => n.id === 'ch:scale');
    expect(scale?.stampWeight).toBe(1);
  });

  it('rounds a weight halfway between two tenths up', () => {
    const drawn = (w: number) =>
      stampWeights(flowOf(crossfade), new Map([['warm', w]])).nodes.find((n) => n.id === 'ch:scale')
        ?.stampWeight;
    const halves = Array.from({ length: 10 }, (_, i) => (2 * i + 1) / 20);
    expect(halves.map(drawn)).toEqual([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
  });
});

describe('stampDelays', () => {
  it("draws a stagger step as its stage, with the delays' spread beside it", () => {
    const flow = stampDelays(flowOf(staggerWave), staggerWave);
    const step = flow.nodes.find((n) => n.kind === 'step' && n.label === 'stagger');
    const { cols, rows } = staggerWave.stage as { cols: number; rows: number };
    expect(step?.grid?.values).toHaveLength(cols * rows);
    expect(step?.params).toContainEqual(['spread', expect.stringMatching(/^0 ms–\d+ ms$/)]);
  });
});

it('previews pointer-dependent staggers and targets on the actual plotted subjects', () => {
  const c = {
    ...staggerWave,
    stage: { kind: 'dots' as const, cols: 3, rows: 1 },
    voices: staggerWave.voices.map((v) => ({
      ...v,
      stagger: { code: 's => 100 * around(1)(s)' },
    })),
  };
  const stamped = stampDelays(flowOf(c), c);
  expect(
    stamped.nodes.find((n) => n.kind === 'step' && n.label === 'stagger')?.grid?.values,
  ).toEqual([0, 100, 0]);
  const noPointer = { ...c, voices: staggerWave.voices };
  expect(
    delaysOf(noPointer, '() => 100', { target: { code: 's => around(1)(s) > 0' } })?.values,
  ).toEqual([NaN, 100, NaN]);
});

it('previews staggers on subjects where the composition opens: its place, its recorded levels', () => {
  const c = {
    ...staggerWave,
    stage: { kind: 'dots' as const, cols: 3, rows: 1 },
    place: { code: 's => [s.col + level("shift")(s), s.row]' },
    levels: [
      { name: 'shift', value: 0, min: 0, max: 2, moves: [{ at: 0, value: 1 }] },
      { name: 'late', value: 0, min: 0, max: 2, moves: [{ at: 500, value: 1 }] },
    ],
  };
  expect(delaysOf(c, 's => 100 * around(1)(s) + level("late")(s)')?.values).toEqual([100, 0, 0]);
});

it('replaces the old spread when stamping delays again', () => {
  const flow = stampDelays(flowOf(staggerWave), staggerWave);
  const next = {
    ...staggerWave,
    voices: staggerWave.voices.map((v) => ({ ...v, stagger: { code: 's => s.col * 10' } })),
  };
  const step = stampDelays(flow, next).nodes.find(
    (n) => n.kind === 'step' && n.label === 'stagger',
  );
  expect(step?.params?.filter(([name]) => name === 'spread')).toEqual([['spread', '0 ms–110 ms']]);
});

it('clears stale delay data when the replacement stagger cannot compile', () => {
  const flow = stampDelays(flowOf(staggerWave), staggerWave);
  const next = {
    ...staggerWave,
    voices: staggerWave.voices.map((v) => ({ ...v, stagger: { code: 's =>' } })),
  };
  const step = stampDelays(flow, next).nodes.find(
    (n) => n.kind === 'step' && n.label === 'stagger',
  );
  expect(step).toBeDefined();
  expect(step?.grid).toBeUndefined();
  expect(step?.params?.some(([name]) => name === 'spread')).not.toBe(true);
});

it('plots a last rule at the given weight against the held value', () => {
  expect(stampCurves({ rule: 'last' }, 2, 0, 2).map((c) => c.runs)).toEqual([
    [
      [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
      ],
    ],
    [
      [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
      ],
    ],
  ]);
  expect(stampCurves({ rule: 'last' }, 2, 1, 2).map((c) => c.runs)).toEqual([
    [
      [
        [0, 0.25],
        [0.5, 0.25],
        [1, 0.25],
      ],
    ],
    [
      [
        [0, 0.75],
        [0.5, 0.75],
        [1, 0.75],
      ],
    ],
  ]);
});

it('flattens a bounded fold where its bounds cut it off, unbroken however steep', () => {
  const [low, high] = stampCurves({ rule: 'sum', bounds: [0, 1] }, 2, 1, 4);
  // Voices of -0.5 and 0.5 over a fold from -1 to 1, drawn on a scale from -1 to 1.
  expect(low?.runs[0]?.map(([, y]) => y)).toEqual([0.5, 0.5, 0.5, 0.5, 0.75]);
  expect(high?.runs[0]?.map(([, y]) => y)).toEqual([0.5, 0.5, 0.75, 1, 1]);
  const [, top] = stampCurves({ rule: 'max', bounds: [0, 1] }, 2, 1, 6);
  expect(top?.runs[0]?.at(-1)?.[1]).toBeLessThan(1);
  for (const c of stampCurves({ rule: 'mul', bounds: [0, 100] }, 4)) expect(c.runs).toHaveLength(1);
});

it('blends glowing paths individually', () => {
  const svg = stampSvg({ rule: 'sum', weight: 0 });
  expect(svg.match(/<path[^>]+mix-blend-mode:plus-lighter/g)).toHaveLength(44);
  // The whole stamp, not a margin of the curves: a flat run of them would leave the glow no room.
  expect(svg).toContain('filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"');
  expect(stampSvg({ rule: 'sum', line: 'bold' })).not.toContain('plus-lighter');
});

it('keeps tall grid proportions and sizes an empty ring for its cell', () => {
  expect(gridHeight(1, 8, 48)).toBe(384);
  const ring = gridSvg({ cols: 64, rows: 1, values: [NaN], size: 96 }).match(
    /r="([\d.]+)" fill="none" stroke="#45596a" stroke-width="([\d.]+)"/,
  );
  expect(Number(ring?.[2])).toBeGreaterThan(0);
  expect(Number(ring?.[2])).toBeLessThan(Number(ring?.[1]));
});

it('ranges over large grids and finite extremes without clipping the glow to the dot group', () => {
  const size = 512;
  const large = gridSvg({ cols: size, rows: size, values: Array(size * size).fill(0) });
  expect(large.indexOf('<circle')).toBeGreaterThan(0);
  const extremes = gridSvg({ cols: 2, rows: 1, values: [-1e308, 1e308] });
  expect(extremes).toContain('hsl(205 95% 66%)');
  expect(extremes).toContain('hsl(320 95% 66%)');
  expect(extremes).toContain('filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="64"');
});

it('previews stagger delays with the same level overrides the player replays', () => {
  const comp = {
    ...staggerWave,
    stage: { kind: 'dots' as const, cols: 3, rows: 1 },
    levels: [{ name: 'gap', value: 10, min: 0, max: 100 }],
    voices: staggerWave.voices.map((v) => ({
      ...v,
      stagger: { code: 's => s.index * level("gap")(s)' },
    })),
  };
  const subjects = subjectsOf(comp.stage);
  const player = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  try {
    const previous = player.moved;
    player.setLevel('gap', 30);
    const grid = (moved: ReadonlyMap<string, number>) =>
      stampDelays(flowOf(comp), comp, moved).nodes.find((n) => n.label === 'stagger');
    expect(grid(previous)?.grid?.values).toEqual([0, 10, 20]);
    expect(grid(player.moved)?.grid?.values).toEqual([0, 30, 60]);
    expect(grid(player.moved)?.params).toContainEqual(['spread', '0 ms–60 ms']);
  } finally {
    player.list(false);
  }
});

it('uses the fallback for a stagger result with a throwing numeric coercion', () => {
  const step = delaysOf(staggerWave, '() => ({ valueOf: () => { throw 1; } })');
  expect(step?.values.every((v) => v === 0)).toBe(true);
});

it('passes the held value through at weight 0, below 0 too', () => {
  const [low, high] = stampCurves({ rule: 'max', bounds: [-1, 1] }, 2, 0, 6);
  // Held values from -1.5 to 1.5, cut off at the bounds.
  const ys = [1 / 6, 1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6, 5 / 6];
  for (const c of [low, high])
    c?.runs[0]?.forEach(([, y], i) => {
      expect(y).toBeCloseTo(ys[i] as number);
    });
});

it.each([
  [0, 0],
  [0.5, 1 / 3],
  [1, 1 / 2],
])(
  'takes a mean at weight %f its share of the way from a value held at weight 1',
  (weight, share) => {
    for (const [k, c] of stampCurves({ rule: 'mean' }, 2, weight, 4).entries()) {
      const v = 0.25 + k / 2;
      for (const [a, y] of c.runs[0] ?? []) expect(y).toBeCloseTo(a + (v - a) * share);
    }
  },
);

it.each(['angle', 'mean', 'last'] as const)(
  'draws %s, which takes no bounds, the same with them',
  (rule) => {
    // @ts-expect-error Unbounded rules reject authored bounds.
    expect(stampCurves({ rule, bounds: [0, 720] }, 4)).toEqual(stampCurves({ rule }, 4));
  },
);

it('draws the stagger of a stage with no letters as an empty strip', () => {
  const c = { ...staggerWave, stage: { kind: 'letters' as const, text: '' } };
  const grid = delaysOf(c, '(s) => s.col * 90');
  if (grid === null) throw new Error('no grid');
  expect(gridSvg(grid)).toContain('viewBox="0 0 128 38" width="128" height="38"');
});

it('lays out mixed-direction stagger values by screen column', () => {
  const stage = { kind: 'letters' as const, text: 'aאבג' };
  expect(delaysOf({ ...staggerWave, stage }, 's => s.col * 100')?.values).toEqual([
    0, 100, 200, 300,
  ]);
});

it('clears the grid and spread of a removed voice', () => {
  const stamped = stampDelays(flowOf(staggerWave), staggerWave);
  const flow = stampDelays(stamped, { ...staggerWave, voices: [] });
  const step = flow.nodes.find((n) => n.label === 'stagger');
  expect(step?.grid).toBeUndefined();
  expect(step?.params ?? []).not.toContainEqual(['spread', expect.any(String)]);
});

it('compiles every stagger before staging recorded moves and slider overrides', () => {
  const template = staggerWave.voices[0];
  if (!template) throw new Error('missing voice');
  const stagger = { code: '(() => { const gap = level("gap")(); return s => s.index * gap; })()' };
  const c = {
    ...staggerWave,
    stage: { kind: 'dots' as const, cols: 3, rows: 1 },
    voices: [
      { ...template, stagger },
      { ...template, id: 'other', name: 'other', stagger },
    ],
    levels: [{ name: 'gap', value: 10, min: 0, max: 100, moves: [{ at: 0, value: 30 }] }],
  };
  const subjects = subjectsOf(c.stage);
  const player = new Player(() => compile(c, subjects, { listed: false }), subjects);
  const { mix, handles } = player.built;
  const played = [...handles.values()].map((handle) =>
    mix.timing(handle, { subjects }).subjects.map(({ delay }) => delay),
  );
  expect(played).toEqual([
    [0, 10, 20],
    [0, 10, 20],
  ]);
  for (const moved of [undefined, new Map([['gap', 40]])]) {
    const flow = stampDelays(flowOf(c), c, moved);
    expect(flow.nodes.filter((n) => n.label === 'stagger').map((n) => n.grid?.values)).toEqual(
      played,
    );
  }
});

it('types numeric fold rules by channel and whether they take bounds', () => {
  expectTypeOf<{ rule: 'angle' }>().not.toExtend<Rules['scale']>();
  expectTypeOf<{ rule: 'last' }>().not.toExtend<Rules['offset']>();
  expectTypeOf<{ rule: 'mean'; bounds: [0, 1] }>().not.toExtend<Rules['turn']>();
  expectTypeOf<{ rule: 'last'; bounds: [0, 1] }>().not.toExtend<Rules['opacity']>();
});
