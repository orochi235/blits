import { readFileSync } from 'node:fs';
import { compose } from '@brand/glyphs.js';
import { logoHues } from '@brand/hues.js';
import { input, type SpanHandle, toHex } from '@msb235/blits';
import { compile } from '@pg/blits/compile';
import type { Expr } from '@pg/blits/composition';
import { compileExpr, scopeOf } from '@pg/blits/expr';
import { flowOf } from '@pg/blits/flow';
import { FRAME } from '@pg/blits/frame';
import { load } from '@pg/blits/load';
import { Player } from '@pg/blits/player';
import { DEFAULT, PRESETS } from '@pg/blits/presets';
import { type Subject, subjectsOf } from '@pg/blits/stage';
import { dotsLayout } from '@pg/blits/stages/draw';
import { describe, expect, it } from 'vitest';

describe.each(PRESETS)('preset $name', ({ comp }) => {
  it('compiles with no errors and plays a second with no faults', () => {
    const subjects = subjectsOf(comp.stage);
    const p = new Player(() => compile(comp, subjects, { solos: true }), subjects, {
      levels: comp.levels,
    });
    expect(p.built.errors).toEqual([]);
    expect(p.built.handles.size).toBe(comp.voices.length);
    p.seek(1000);
    for (const f of p.built.faults.values()) expect(f.count).toBe(0);
    expect(p.t).toBeCloseTo(60 * FRAME, 9);
  });

  it('loads as a shared link would', () => {
    expect(load(JSON.parse(JSON.stringify(comp)))).toEqual(comp);
  });
});

it('freeze handover: rise freezes, then fades out as drop starts', () => {
  const comp = PRESETS.find((x) => x.name === 'freeze handover')?.comp;
  if (!comp) throw new Error('no freeze handover');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  const state = (id: string) => p.built.handles.get(id)?.state;
  p.seek(1900);
  expect([state('rise'), state('drop')]).toEqual(['frozen', 'pending']);
  p.seek(2100);
  expect([state('rise'), state('drop')]).toEqual(['fading', 'live']);
  p.seek(2600);
  expect([state('rise'), state('drop')]).toEqual(['done', 'live']);
});

it('freeze handover: fades the gold continuously toward the stage color', () => {
  const comp = PRESETS.find((x) => x.name === 'freeze handover')?.comp;
  if (!comp) throw new Error('no freeze handover');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  const subject = subjects[0] as Subject;
  const colorAt = (at: number) => {
    p.seek(at);
    return toHex(p.built.mix.probe(subject).color as number[], 0x223344);
  };
  const full = colorAt(1900);
  expect(full).toBe(0xffd36b);
  const partial = colorAt(2200);
  expect(partial).not.toBe(full);
  expect(partial).not.toBe(0x223344);
  expect(colorAt(2500)).toBe(0x223344);
});

it('owner fade: the owner fades its voices in and out as one', () => {
  const comp = PRESETS.find((x) => x.name === 'owner fade')?.comp;
  if (!comp) throw new Error('no owner fade');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  const ws = () =>
    new Set(comp.voices.map((v) => p.built.handles.get(v.id)?.weightOf(subjects[0] as Subject)));
  p.seek(500);
  expect(ws().size).toBe(1);
  expect([...ws()][0]).toBeCloseTo(0.5, 9);
  p.seek(1000);
  expect(ws()).toEqual(new Set([1]));
  p.seek(2800);
  expect(comp.voices.map((v) => p.built.handles.get(v.id)?.state)).toEqual([
    'done',
    'done',
    'done',
  ]);
});

it('span fit: speeds one up, overlaps one, sheds the ballast, and runs over inside the cap', () => {
  const comp = PRESETS.find((x) => x.name === 'span fit')?.comp;
  if (!comp) throw new Error('no span fit');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  const fit = { budget: 2000, length: 2100, over: 100, skipped: 1, fell: false };
  const result = () => (p.built.groupHandles.get('fit') as SpanHandle).result;
  expect(result()).toEqual(fit);
  expect(p.built.handles.get('spin')?.rate).toBe(1.5);
  p.seek(1700);
  expect(p.built.handles.get('flash')?.state).toBe('live');
  for (let t = 1700; t <= 2200; t += 100) {
    p.seek(t);
    expect(Number.isNaN(p.columns.color[0])).toBe(true);
  }
  expect(result()).toEqual(fit);
});

it('has the presets the spec lists, the first the default', () => {
  expect(PRESETS.map((x) => x.name)).toEqual([
    'stagger wave',
    'crossfade',
    'blend',
    'spring retarget',
    'freeze handover',
    'pointer glow',
    'bounded glow',
    'fold rules',
    'owner fade',
    'span fit',
    'marks and hits',
    'anchors',
    'backward',
    'logo',
  ]);
  expect(DEFAULT).toBe(PRESETS[0]?.comp);
});

it('bounded glow: the glow follows the pointer, and a replay starts it where the pointer was', () => {
  const comp = PRESETS.find((x) => x.name === 'bounded glow')?.comp;
  if (!comp) throw new Error('no bounded glow');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects, { solos: true }), subjects, {
    levels: comp.levels,
  });
  const glow = p.built.handles.get('glow');
  const at = (col: number, row: number) =>
    subjects.findIndex((s) => s.col === col && s.row === row);
  const corner = at(0, 0);
  p.seek(100);
  expect(glow?.weightOf(subjects[corner] as Subject)).toBe(0);
  p.point(0, 0);
  expect(p.built.handles.get('glow')?.weightOf(subjects[corner] as Subject)).toBe(1);
  expect(p.columns.glow[corner]).toBe(2);
  expect(p.columns.glow[at(10, 10)]).toBe(0);
  p.seek(0);
  expect(p.built.handles.get('glow')?.weightOf(subjects[corner] as Subject)).toBe(1);
  expect(p.columns.glow[at(1, 0)]).toBeGreaterThan(0);
});

it('bounded glow: shimmer is already staggered at the loop seam and the spot tints gradually', () => {
  const comp = PRESETS.find((x) => x.name === 'bounded glow')?.comp;
  if (!comp) throw new Error('no bounded glow');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  p.seek(comp.length - FRAME);
  const lastFrame = Array.from(p.columns.opacity.subarray(0, 2));
  p.seek(comp.length);
  const seam = Array.from(p.columns.opacity.subarray(0, 2));
  p.lap(comp.length);
  expect(Array.from(p.columns.opacity.subarray(0, 2))).toEqual(seam);
  for (const [i, value] of lastFrame.entries())
    expect(Math.abs(value - (seam[i] as number))).toBeLessThan(0.01);
  expect(p.columns.opacity[1]).toBeLessThan(1);
  p.point(0, 0);
  const tint = (col: number) =>
    toHex(p.built.mix.probe(subjects[col] as Subject).color as number[], 0x223344);
  expect(tint(0)).toBe(0xffe08a);
  expect(tint(5)).not.toBe(tint(0));
  expect(tint(5)).not.toBe(tint(8));
  expect(tint(8)).toBe(0x223344);
});

it('keeps the marks-and-hits counter on the flow diagram without an opacity wire', () => {
  const comp = PRESETS.find((x) => x.name === 'marks and hits')?.comp;
  if (!comp) throw new Error('no marks and hits');
  const flow = flowOf(comp);
  expect(flow.nodes.some((n) => n.label === 'count')).toBe(true);
  expect(flow.nodes.some((n) => n.id === 'ch:opacity')).toBe(false);
});

it('every weight and blend built on a level stays an input, so a history records it', () => {
  for (const { name, comp } of PRESETS) {
    const scope = { ...scopeOf(comp.levels), around: () => input<Subject>(() => 1) };
    const exprs = [
      ...comp.voices.map((v) => v.weight),
      ...(comp.groups ?? []).map((g) => g.weight),
      ...Object.values(comp.blends ?? {}),
    ].filter((w): w is Expr => typeof w === 'object' && w.code.includes('level('));
    for (const expr of exprs) {
      const r = compileExpr(expr, scope, 0);
      if ('error' in r) throw new Error(`${name}: ${r.error}`);
      expect([name, (r.fn as { input?: boolean }).input]).toEqual([name, true]);
    }
  }
});

describe('logo', () => {
  const comp = PRESETS.find((x) => x.name === 'logo')?.comp;
  if (!comp) throw new Error('no logo');
  const play = (hover: number) => {
    const subjects = subjectsOf(comp.stage);
    const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
    p.setLevel('hover', hover);
    p.seek(1000);
    p.point(10, 5);
    return { p, subjects };
  };

  it('fits whole rainbow turns in the score', () => {
    const rainbow = comp.voices.find((v) => v.id === 'rainbow');
    if (rainbow?.patch.kind !== 'fn') throw new Error('no rainbow');
    expect(comp.length % rainbow.patch.period).toBe(0);
  });

  it("turns its hues on the rail sign's whole board, the rows below the word included", () => {
    const voice = comp.voices.find((v) => v.id === 'hues');
    if (voice?.patch.kind !== 'fn') throw new Error('no hues');
    const at = new Function(`return ${voice.patch.at}`)() as (
      phase: number,
      s: { col: number; row: number },
    ) => { color: number };
    const { CYCLE, hueAt, turnedHex } = logoHues();
    const word = compose('blits');
    // The rail's sign: a dot of padding, the word a column in, 3 rows above it and 13 below.
    const cols = word.cols + 4;
    const rows = 1 + 3 + word.rows + 13 + 1;
    for (let phase = 0; phase < 1; phase += 0.01)
      for (const s of [
        { col: 3, row: 4 },
        { col: 10, row: 9 },
      ])
        expect(at(phase, s).color).toBe(turnedHex(hueAt(phase * CYCLE, s.col, s.row, cols, rows)));
  });

  it('cuts the rainbow on the next frame while the halo still falls', () => {
    const { p, subjects } = play(0);
    const dot = subjects.find(({ row, col }) => col === 10 && row === 5);
    if (!dot) throw new Error('no pointer dot');
    const color = () => toHex(p.built.mix.probe(dot).color as number[]);
    const weight = () => p.built.handles.get('rainbow')?.weightOf(dot);
    const off = color();
    p.setLevel('hover', 1);
    p.sync(p.host + FRAME);
    expect(weight()).toBe(1);
    expect(color()).not.toBe(off);
    for (let i = 0; i < 12; i++) p.sync(p.host + FRAME);
    const on = color();
    p.setLevel('hover', 0);
    p.sync(p.host + FRAME);
    expect(weight()).toBe(0);
    expect(color()).not.toBe(on);
    expect(p.columns.glow[dot.index]).toBeGreaterThan(0);
  });

  it('lights its halo only while hovered, as the rail does', () => {
    const at = (p: Player, subjects: readonly Subject[]) =>
      p.columns.glow[subjects.findIndex((s) => s.col === 10 && s.row === 5)];
    const off = play(0);
    expect(at(off.p, off.subjects)).toBe(0);
    const on = play(1);
    expect(at(on.p, on.subjects)).toBeGreaterThan(0);
  });
});

it("the README's preset table has a row for every preset, in order", () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const table = readme.slice(readme.indexOf('## Presets'), readme.indexOf('## Widgets'));
  const rows = [...table.matchAll(/^\| (.+?) +\|/gm)].map((m) => m[1]).slice(1);
  expect(rows).toEqual(PRESETS.map((p) => p.name));
});

it.each([
  ['a line break before its arguments', 'around\n(3)'],
  ['an alias', '(() => { const near = around; return near(3); })()'],
])('an around reached through %s still has the subject positions it reads', (_, code) => {
  const stage = { kind: 'dots' as const, cols: 5, rows: 5 };
  const subjects = subjectsOf(stage);
  const keys = { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };
  const comp = {
    version: 1 as const,
    title: 't',
    stage,
    length: 1000,
    levels: [],
    voices: [
      {
        id: 'g',
        name: 'g',
        hue: 0,
        start: 0,
        rate: 1,
        loop: true,
        fade: {},
        weight: { code },
        patch: keys,
      },
    ],
  };
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  p.seek(100);
  const center = subjects.find((s) => s.col === 2 && s.row === 2) as Subject;
  expect(p.built.handles.get('g')?.weightOf(center)).toBe(1);
});

it('caches only the requested circle for an inline around expression', () => {
  const stage = { kind: 'dots' as const, cols: 5, rows: 5 };
  const subjects = subjectsOf(stage);
  const keys = { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };
  const comp = {
    version: 1 as const,
    title: 't',
    stage,
    length: 1000,
    levels: [],
    voices: [
      {
        id: 'g',
        name: 'g',
        hue: 0,
        start: 0,
        rate: 1,
        loop: true,
        fade: {},
        weight: { code: '(s) => around(3)(s)' },
        patch: keys,
      },
    ],
  };
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  p.seek(500);
  expect(Array.from(p.built.pointer.circles, (circle) => circle.r)).toEqual([3]);
});

it('owner fade: the last letter bobs and the tint blends before the fade finishes', () => {
  const comp = PRESETS.find((x) => x.name === 'owner fade')?.comp;
  if (!comp) throw new Error('no owner fade');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  const last = subjects[subjects.length - 1] as Subject;
  p.seek(650);
  const pose = p.built.mix.probe(last);
  expect(pose.offset?.[1]).toBeLessThan(0);
  const partial = toHex(pose.color as number[], 0x223344);
  expect(partial).not.toBe(0x223344);
  expect(partial).not.toBe(0xff9a3c);
});

it('pointer glow: pointer movement raises a gradual halo and tint at the default slider value', () => {
  const comp = PRESETS.find((x) => x.name === 'pointer glow')?.comp;
  if (!comp) throw new Error('no pointer glow');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  const subject = subjects[0] as Subject;
  p.point(100, 100);
  for (let i = 0; i < 10; i++) p.sync(p.host + FRAME);
  expect(p.built.mix.probe(subject).glow).toBe(0);
  p.point(subject.col, subject.row);
  for (let i = 0; i < 5; i++) p.sync(p.host + FRAME);
  const pose = p.built.mix.probe(subject);
  expect(pose.glow).toBeGreaterThan(0);
  expect(pose.glow).toBeLessThan(1.5);
  expect(toHex(pose.color as number[], 0x223344)).not.toBe(0xffe08a);
  expect(toHex(pose.color as number[], 0x223344)).not.toBe(0x223344);
});

it('span fit starts the growth pulse at normal dot size', () => {
  const comp = PRESETS.find((x) => x.name === 'span fit')?.comp;
  if (!comp) throw new Error('no span fit');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  const subject = subjects[0] as Subject;
  expect(p.built.mix.probe(subject).scale).toBe(1);
  p.seek(700);
  expect(p.built.mix.probe(subject).scale).toBeGreaterThan(1);
});

it('spring retarget: every dot stays on the stage from the first frame', () => {
  const comp = PRESETS.find((x) => x.name === 'spring retarget')?.comp;
  if (comp?.stage.kind !== 'dots') throw new Error('no spring retarget');
  const { stage } = comp;
  const subjects = subjectsOf(stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  const [w, h] = [800, 400];
  for (let t = 0; t <= 1000; t += 50) {
    p.seek(t);
    for (const { index } of subjects) {
      const y = dotsLayout(stage, w, h, index).y + (p.columns.offset[index * 2 + 1] as number);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(h);
    }
  }
});

it('stagger wave: every dot is at rest where the score wraps, and moves between', () => {
  const comp = PRESETS.find((x) => x.name === 'stagger wave')?.comp;
  if (!comp) throw new Error('no stagger wave');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  const pose = () => [Array.from(p.columns.offset), Array.from(p.columns.scale)];
  p.seek(1800);
  const moving = pose();
  p.seek(comp.length - FRAME);
  const last = pose();
  p.lap(comp.length);
  expect(last).toEqual(pose());
  expect(moving).not.toEqual(last);
});

it('keeps the backward preset’s forward dot on stage at peak rise', () => {
  const comp = PRESETS.find((x) => x.name === 'backward')?.comp;
  if (comp?.stage.kind !== 'dots') throw new Error('no backward preset');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  p.seek(1490);
  const first = subjects.find(({ row, col }) => row === 1 && col === 0);
  if (!first) throw new Error('no forward dot');
  for (const [w, h] of [
    [900, 320],
    [1400, 900],
  ] as const) {
    const dot = dotsLayout(comp.stage, w, h, first.index);
    expect(dot.y - 18 - dot.size).toBeGreaterThanOrEqual(0);
  }
  expect(p.columns.offset[first.index * 2 + 1]).toBeLessThan(-17);
});

it('cues the middle sweep within its first pass', () => {
  const comp = PRESETS.find((x) => x.name === 'backward')?.comp;
  if (!comp) throw new Error('no backward preset');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: [] });
  p.seek(500);
  const dot = subjects.find(({ row, col }) => row === 3 && col === 0);
  if (!dot) throw new Error('no middle dot');
  const pose = p.built.mix.probe(dot);
  expect(pose.offset?.[1]).toBeCloseTo(-9);
  expect(pose.turn).toBeCloseTo(90);
});

it('fades the blend tint in over the stage color', () => {
  const comp = PRESETS.find((x) => x.name === 'blend')?.comp;
  if (!comp) throw new Error('no blend preset');
  const subjects = subjectsOf(comp.stage);
  const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
  const subject = subjects[0] as Subject;
  const sample = (at: number) => {
    p.seek(at);
    return toHex(p.built.mix.probe(subject).color as number[], 0x223344);
  };
  expect(sample(0)).toBe(0x223344);
  expect(sample(150)).not.toBe(0x223344);
  expect(sample(150)).not.toBe(0xff8f3f);
  expect(sample(300)).toBe(0xff8f3f);
  const between = subjects[1] as Subject;
  const mixed = p.built.mix.probe(between).color as number[];
  expect(toHex(mixed, 0x223344)).toBe(toHex(mixed, 0xffeeee));
  p.seek(comp.length);
  p.lap(comp.length);
  expect(toHex(p.built.mix.probe(subject).color as number[], 0x223344)).toBe(0x223344);
});
