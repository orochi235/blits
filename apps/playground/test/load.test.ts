import { parsed } from '@pg/app/PatchPanel';
import { compile } from '@pg/blits/compile';
import {
  type Composition,
  MAX_COLS,
  MAX_GROUPS,
  MAX_LENGTH,
  MAX_LEVELS,
  MAX_ROWS,
  MAX_TEXT,
  MAX_VOICES,
} from '@pg/blits/composition';
import { fromFile, toFile } from '@pg/blits/file';
import { fromHash, load, toHash } from '@pg/blits/load';
import { DEFAULT } from '@pg/blits/presets';
import { describe, expect, it } from 'vitest';
import { comp, voice as draftVoice, subjects } from './helpers';

const copy = (): Composition => JSON.parse(JSON.stringify(DEFAULT));
const voice = () => copy().voices[0] as unknown as Record<string, unknown>;
const withVoice = (patch: Record<string, unknown>) => ({
  ...copy(),
  voices: [{ ...voice(), ...patch }],
});

describe('load', () => {
  it('accepts a good composition', () => {
    expect(load(copy())).toEqual(DEFAULT);
  });

  it('rejects an imported group with a voice patch discriminator', () => {
    const row = { ...voice(), id: 'g', kind: 'owner' };
    expect(load({ ...copy(), groups: [row] })).toBeNull();
  });

  it('loads an aperiodic function patch', () => {
    const patch = { kind: 'fn', period: 0, writes: ['glow'], at: '() => ({ glow: 1 })' };
    expect(load(withVoice({ patch }))?.voices[0]?.patch).toEqual(patch);
    expect(load(withVoice({ patch: { ...patch, period: -1 } }))).toBeNull();
  });

  it('accepts every patch kind and the optional voice fields', () => {
    const kinds = [
      { kind: 'fn', period: 500, writes: ['glow'], at: '(p) => ({ glow: p })', state: '(s) => 0' },
      { kind: 'spring', channel: 'offset', opts: { to: [0, 4], stiffness: 120 } },
      { kind: 'glide', channel: 'turn', opts: { from: { code: '(s) => s.col' } } },
      { kind: 'tween', channel: 'scale', opts: { from: 1, to: 2, ms: 300 }, ease: 'ease-out' },
      { kind: 'wave', period: 800, shape: 'saw', cycles: 2, phase: 0.5, depth: { glow: 1 } },
      {
        kind: 'keys',
        period: 900,
        stops: [],
        ease: { steps: 3, jump: 'start' },
        easeBy: { scale: 'ease-in', turn: { bezier: [0, 0, 1, 1] } },
        delayBy: { scale: 200 },
      },
    ];
    for (const patch of kinds) expect(load(withVoice({ patch }))).not.toBeNull();
    const extras = {
      target: { code: '(s) => true' },
      freeze: 'after',
      role: 'a',
      from: 'current',
      catchUp: 'fresh',
      weight: 0.5,
      loop: 3,
      fade: { in: 1, out: 2, ease: { bezier: [0, 0, 1, 1] } },
      anchor: { start: { after: 'wave', by: 100 } },
    };
    expect(load(withVoice(extras))).not.toBeNull();
    expect(load({ ...copy(), stage: { kind: 'letters', text: 'hi' } })).not.toBeNull();
    const mixed = { stepMs: 'off', maxDt: 50, reduce: true, lanes: false };
    expect(load({ ...copy(), mix: mixed })?.mix).toEqual(mixed);
    expect(load({ ...copy(), book: { ahead: 0 } })?.book).toEqual({ ahead: 0 });
    const rules = {
      scale: { rule: 'sum', bounds: [0, 3] },
      turn: { rule: 'last' },
      color: { rule: 'average', type: 'ink' },
    };
    expect(load({ ...copy(), rules })?.rules).toEqual(rules);
    const more = {
      glow: { rule: 'norm' },
      offset: { rule: 'min', bounds: [0, 9] },
      turn: { rule: 'angle' },
    };
    expect(load({ ...copy(), rules: more })?.rules).toEqual(more);
    const blend = { color: { rule: 'screen', type: 'color' } };
    expect(load({ ...copy(), rules: blend })?.rules).toEqual(blend);
  });

  it('keeps a rule bounded to one value through a shared link', () => {
    const pinned = { ...copy(), rules: { opacity: { rule: 'mul' as const, bounds: [1, 1] } } };
    expect(load(pinned)?.rules).toEqual(pinned.rules);
    expect(fromHash(`#${toHash(pinned as unknown as Composition)}`)?.rules).toEqual(pinned.rules);
  });

  it.each([-1, 0xffffff + 1, 16711680.5])('refuses an invalid packed key color %s', (color) => {
    const patch = { kind: 'keys', period: 100, stops: [{ at: 0, delta: { color } }] };
    expect(load(withVoice({ patch }))).toBeNull();
  });

  it('keeps pasted vector bounds and an unfinished bounds expression through reload', () => {
    const p = {
      kind: 'glide' as const,
      channel: 'offset' as const,
      opts: { from: [0, 0], velocity: [100, 0] },
    };
    const literal = parsed('[[0, 0], [100, 100]]', 'bounds');
    expect(literal).toEqual([
      [0, 0],
      [100, 100],
    ]);
    for (const bounds of [literal, parsed('boundsFor(s)', 'bounds'), parsed('42', 'bounds')]) {
      if (bounds === undefined) throw new Error('missing draft bounds');
      const c = comp([draftVoice({ id: 'gliding', patch: { ...p, opts: { ...p.opts, bounds } } })]);
      expect(load(JSON.parse(JSON.stringify(c)))).toEqual(c);
    }
  });

  it('round-trips a glide with vector bounds', () => {
    const patch = {
      kind: 'glide',
      channel: 'offset',
      opts: {
        from: [0, 0],
        velocity: [1, 1],
        bounds: [
          [0, 0],
          [10, 10],
        ],
      },
    };
    const draft = withVoice({ patch });
    expect(load(JSON.parse(JSON.stringify(draft)))?.voices[0]?.patch).toEqual(patch);
  });

  it('accepts every ease blits builds as data, and refuses one it would throw on', () => {
    const fadeWith = (ease: unknown) => withVoice({ fade: { in: 100, ease } });
    for (const ease of [
      'easeInQuad',
      'easeOutBounce',
      { linear: [0, 0.2, 1] },
      { linear: [0, [0.5, 0.2, 0.8]] },
      { steps: 4, jump: 'both' },
      { steps: 2, jump: 'none' },
    ])
      expect(load(fadeWith(ease)), JSON.stringify(ease)).not.toBeNull();
    for (const ease of [
      'easeInWobble',
      'toString',
      { linear: [0] },
      { linear: [0, 'x'] },
      { steps: 1, jump: 'none' },
      { steps: 2, jump: 'sideways' },
      { bezier: [1.5, 0, 1, 1] },
    ])
      expect(load(fadeWith(ease)), JSON.stringify(ease)).toBeNull();
  });

  it('types every ease as data, so a function, which no file carries, does not compile', () => {
    const fade: Composition['voices'][number]['fade'] = {
      // @ts-expect-error a function ease would be lost on export
      ease: (u: number) => u * u,
    };
    expect(fade.ease).toBeTypeOf('function');
  });

  it('reopens the out-of-pass marks and hits left by a shortened voice', () => {
    const keys = { kind: 'keys', period: 500, stops: [] };
    for (const entry of [{ marks: { peak: 500 } }, { hits: [{ at: 600, event: 'x' }] }]) {
      const reopened = load(withVoice({ patch: keys, ...entry }));
      expect(reopened?.voices[0]).toMatchObject(entry);
      if (!reopened) throw new Error('composition failed to load');
      expect(compile(reopened, subjects).errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'cue', error: expect.stringContaining('pass') }),
        ]),
      );
    }
    expect(load(withVoice({ patch: keys, marks: { end: 200 } }))).toBeNull();
    expect(load(withVoice({ patch: keys, hits: [{ at: -1, event: 'x' }] }))).toBeNull();
  });

  it('reads a color rule saved with a path or a lerp as its type', () => {
    for (const [old, type] of [
      [{ path: 'hue' }, 'ink'],
      [{ path: 'linear' }, 'color'],
      [{ lerp: 'oklch' }, 'ink'],
      [{ lerp: 'oklab' }, 'color'],
      [{ lerp: 'oklch', path: 'linear' }, 'color'],
    ] as const) {
      const color = load({ ...copy(), rules: { color: { rule: 'replace', ...old } } })?.rules
        ?.color;
      expect(color, JSON.stringify(old)).toEqual({ rule: 'replace', type });
    }
  });

  it('reads a voice saved with hold as freeze', () => {
    const v = load(withVoice({ hold: 'after' }))?.voices[0];
    expect(v?.freeze).toBe('after');
    expect(v).not.toHaveProperty('hold');
    expect(load(withVoice({ hold: 'after', freeze: 'before' }))?.voices[0]?.freeze).toBe('before');
  });

  it('reads old names into a new composition, leaving the one it was given as it was', () => {
    const color = Object.freeze({ rule: 'replace', path: 'hue' });
    const raw = { ...withVoice({ hold: 'after' }), rules: { color } };
    const before = JSON.stringify(raw);
    const c = load(raw);
    expect(c?.voices[0]?.freeze).toBe('after');
    expect(c?.rules?.color).toEqual({ rule: 'replace', type: 'ink' });
    expect(JSON.stringify(raw)).toBe(before);
  });

  it('reads a voice saved with locus as role', () => {
    const v = load(withVoice({ locus: 'tone' }))?.voices[0];
    expect(v?.role).toBe('tone');
    expect(v).not.toHaveProperty('locus');
    expect(load(withVoice({ locus: 3 }))).toBeNull();
  });
  it('refuses a wrong version, a missing field, or junk', () => {
    expect(load({ ...DEFAULT, version: 2 })).toBeNull();
    const { voices: _, ...noVoices } = DEFAULT;
    expect(load(noVoices)).toBeNull();
    expect(load({ ...DEFAULT, voices: [{ id: 'x' }] })).toBeNull();
    expect(load('nope')).toBeNull();
    expect(load(null)).toBeNull();
    expect(load([])).toBeNull();
  });

  it('refuses a bad stage, level or voice field', () => {
    const bad: unknown[] = [
      { ...copy(), stage: { kind: 'dots', cols: 12 } },
      { ...copy(), stage: { kind: 'dots', cols: 0, rows: 3 } },
      { ...copy(), stage: { kind: 'grid', cols: 2, rows: 2 } },
      { ...copy(), stage: { kind: 'letters' } },
      { ...copy(), length: -1 },
      { ...copy(), mix: { stepMs: 0 } },
      { ...copy(), mix: { maxDt: 'big' } },
      { ...copy(), mix: { reduce: 1 } },
      { ...copy(), book: { ahead: -1 } },
      { ...copy(), book: { ahead: 1e9 } },
      { ...copy(), book: { ahead: '100' } },
      { ...copy(), rules: { offset: { rule: 'last' } } },
      { ...copy(), rules: { turn: { rule: 'last', bounds: [0, 1] } } },
      { ...copy(), rules: { turn: { rule: 'angle', bounds: [0, 1] } } },
      { ...copy(), rules: { scale: { rule: 'angle' } } },
      { ...copy(), rules: { offset: { rule: 'angle' } } },
      { ...copy(), rules: { scale: { rule: 'sum', bounds: [2, 1] } } },
      { ...copy(), rules: { color: { rule: 'replace' } } },
      { ...copy(), rules: { size: { rule: 'sum' } } },
      { ...copy(), levels: [{ name: 'lift', value: 1 }] },
      { ...copy(), voices: [voice(), voice()] },
      withVoice({ hue: '210' }),
      withVoice({ loop: 'yes' }),
      withVoice({ loop: 1.5 }),
      withVoice({ loop: 0 }),
      withVoice({ weight: 'level("lift")' }),
      withVoice({ weight: {} }),
      withVoice({ stagger: '(s) => 1' }),
      withVoice({ fade: undefined }),
      withVoice({ fade: { in: '400' } }),
      withVoice({ fade: { ease: 'bounce' } }),
      withVoice({ freeze: 'always' }),
      withVoice({ from: 'start' }),
      withVoice({ catchUp: 'late' }),
      withVoice({ role: 3 }),
      withVoice({ anchor: 'wave' }),
      withVoice({ patch: { kind: 'keys', period: 1200 } }),
      withVoice({ patch: { kind: 'keys', period: 1200, stops: [{ at: 0 }] } }),
      withVoice({ patch: { kind: 'keys', period: 1200, stops: [], ease: 'wobbly' } }),
      withVoice({ patch: { kind: 'fn', period: 1, writes: ['size'], at: '() => ({})' } }),
      withVoice({ patch: { kind: 'spring', channel: 'size', opts: {} } }),
      withVoice({ patch: { kind: 'spring', channel: 'turn', opts: { to: 'far' } } }),
      withVoice({ patch: { kind: 'spring', channel: 'turn', opts: {}, ease: 'ease-in' } }),
      withVoice({ patch: { kind: 'glide', channel: 'turn', opts: {}, ease: 'linear' } }),
      withVoice({ patch: { kind: 'shake', period: 1 } }),
      withVoice({ patch: { kind: 'keys', period: 1, stops: [], easeBy: { size: 'ease' } } }),
      withVoice({ patch: { kind: 'keys', period: 1, stops: [], delayBy: { scale: '200' } } }),
      withVoice({
        patch: { kind: 'wave', period: 1, shape: 'zigzag', cycles: 1, phase: 0, depth: {} },
      }),
      withVoice({
        patch: { kind: 'wave', period: 1, shape: 'sine', cycles: 1, phase: 0, depth: { color: 1 } },
      }),
      withVoice({
        patch: {
          kind: 'wave',
          period: 1,
          shape: 'sine',
          cycles: 1,
          phase: 0,
          depth: { turn: 'x' },
        },
      }),
    ];
    for (const c of bad) expect(load(c), JSON.stringify(c).slice(0, 200)).toBeNull();
  });

  it('round-trips a constant zero-duration keys patch', () => {
    const patch = { kind: 'keys', period: 0, stops: [{ at: 0, delta: { glow: 1 } }] };
    const score = load(withVoice({ patch }));
    expect(score?.voices[0]?.patch).toEqual(patch);
    if (!score) throw new Error('score failed to load');
    expect(fromFile(toFile(score))?.voices[0]?.patch).toEqual(patch);
    expect(fromHash(toHash(score))?.voices[0]?.patch).toEqual(patch);
  });

  it('rejects malformed imported keyframe handles', () => {
    const patch = (out: unknown) => ({
      kind: 'keys',
      period: 100,
      stops: [{ at: 0, delta: { offset: [0, 0] }, handles: { offset: { out } } }],
    });
    expect(load(withVoice({ patch: patch(null) }))).toBeNull();
    expect(load(withVoice({ patch: patch([0, 10]) }))).not.toBeNull();
  });

  it('matches the engine’s linear easing point forms', () => {
    const score = (linear: unknown[]) =>
      withVoice({ patch: { kind: 'keys', period: 100, stops: [], ease: { linear } } });
    expect(load(score([[0, 0, 0.25, 0.5], 1]))).toBeNull();
    expect(load(score([[0.5], 1]))).not.toBeNull();
  });

  it('refuses negative periods and zero on waves', () => {
    const patches = [
      { kind: 'fn', writes: ['glow'], at: '(p) => ({ glow: p })' },
      { kind: 'keys', stops: [] },
      { kind: 'wave', shape: 'sine', cycles: 1, phase: 0, depth: { glow: 1 } },
    ];
    for (const p of patches)
      for (const period of p.kind === 'wave' ? [0, -100] : [-100])
        expect(load(withVoice({ patch: { ...p, period } })), `${p.kind} ${period}`).toBeNull();
  });
});

describe('the caps', () => {
  const voices = (n: number) => Array.from({ length: n }, (_, i) => ({ ...voice(), id: `v${i}` }));
  const levels = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ name: `l${i}`, value: 0, min: 0, max: 1 }));
  const dots = (cols: number, rows: number) => ({ ...copy(), stage: { kind: 'dots', cols, rows } });
  const text = (n: number) => ({ ...copy(), stage: { kind: 'letters', text: 'é'.repeat(n) } });

  it('accepts a composition at every cap', () => {
    expect(load(dots(MAX_COLS, MAX_ROWS))).not.toBeNull();
    expect(load(text(MAX_TEXT))).not.toBeNull();
    expect(load({ ...copy(), length: MAX_LENGTH })).not.toBeNull();
    expect(load({ ...copy(), voices: voices(MAX_VOICES) })).not.toBeNull();
    expect(load({ ...copy(), levels: levels(MAX_LEVELS) })).not.toBeNull();
  });

  it('refuses one past any cap, and a length of zero', () => {
    expect(load(dots(MAX_COLS + 1, 1))).toBeNull();
    expect(load(dots(1, MAX_ROWS + 1))).toBeNull();
    expect(load(text(MAX_TEXT + 1))).toBeNull();
    expect(load({ ...copy(), length: MAX_LENGTH + 1 })).toBeNull();
    expect(load({ ...copy(), length: 0 })).toBeNull();
    expect(load({ ...copy(), voices: voices(MAX_VOICES + 1) })).toBeNull();
    expect(load({ ...copy(), levels: levels(MAX_LEVELS + 1) })).toBeNull();
  });
});

describe('the share hash', () => {
  it('round-trips a composition, characters base64 spells with + and / included', () => {
    const c = { ...copy(), title: 'wave ~~~ ??? > é 日本' };
    expect(Buffer.from(JSON.stringify(c)).toString('base64')).toMatch(/[+/]/);
    const hash = toHash(c);
    expect(hash).toMatch(/^c=[\w-]+$/);
    expect(fromHash(`#${hash}`)).toEqual(c);
  });

  it('gives null for a rule on a channel named after an Object property', () => {
    const raw = `{"rules":{"__proto__":{}},${JSON.stringify(copy()).slice(1)}`;
    expect(load(JSON.parse(raw))).toBeNull();
    expect(load({ ...copy(), rules: { constructor: { rule: 'sum' } } })).toBeNull();
  });

  it('gives null for garbage, a missing key, or an invalid composition', () => {
    expect(fromHash('#c=garbage')).toBeNull();
    expect(fromHash('')).toBeNull();
    expect(fromHash('#x=1')).toBeNull();
    expect(fromHash(`#c=${Buffer.from([0xff, 0xfe]).toString('base64url')}`)).toBeNull();
    expect(fromHash(`#${toHash({ ...copy(), version: 2 } as never)}`)).toBeNull();
  });
});

describe('load levels', () => {
  const withLevels = (levels: unknown[]) => ({ ...copy(), levels });
  const lv = (over: Record<string, unknown> = {}) => ({
    name: 'a',
    value: 0.5,
    min: 0,
    max: 1,
    ...over,
  });

  it('accepts a level whose value sits at a bound', () => {
    expect(load(withLevels([lv({ value: 1 })]))).not.toBeNull();
  });

  it.each([
    ['min at max', lv({ min: 1, max: 1, value: 1 })],
    ['min above max', lv({ min: 2, max: 1, value: 1 })],
    ['value below min', lv({ value: -1 })],
    ['value above max', lv({ value: 2 })],
    ['blank name', lv({ name: '  ' })],
  ])('refuses %s', (_, level) => {
    expect(load(withLevels([level]))).toBeNull();
  });

  it('refuses duplicate names', () => {
    expect(load(withLevels([lv(), lv()]))).toBeNull();
  });
});

describe('load groups', () => {
  const grp = (over: Record<string, unknown> = {}) => ({
    id: 'g',
    name: 'g',
    hue: 30,
    kind: 'owner',
    start: 0,
    rate: 1,
    weight: 1,
    fade: {},
    ...over,
  });
  const span = (over: Record<string, unknown> = {}) =>
    grp({ id: 's', name: 's', kind: 'span', owner: 'g', span: {}, ...over });
  const nested = (groups: unknown[], voiceOver: Record<string, unknown> = {}) => ({
    ...copy(),
    voices: [{ ...voice(), owner: 's', hints: { faster: 2, ballast: true }, ...voiceOver }],
    groups,
  });

  it('round-trips a nested composition', () => {
    const c = nested([
      grp({ weight: { code: "level('x')" }, fade: { in: 200 }, freeze: 'after' }),
      span({
        hints: { overlap: true, priority: 'strong' },
        span: {
          duration: 600,
          priority: 'required',
          order: 'stagger',
          share: 0.3,
          spill: 'overrun',
          fit: [
            { kind: 'condense' },
            { kind: 'shed' },
            { kind: 'conclude' },
            { kind: 'overrun', cap: 1.5 },
            { kind: 'code', code: '(span, kids, plan) => plan' },
          ],
        },
      }),
    ]);
    expect(load(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(fromHash(`#${toHash(c as unknown as Composition)}`)).toEqual(c);
  });

  it('accepts MAX_GROUPS and refuses one more', () => {
    const groups = (n: number) => Array.from({ length: n }, (_, i) => grp({ id: `g${i}` }));
    expect(load({ ...copy(), groups: groups(MAX_GROUPS) })).not.toBeNull();
    expect(load({ ...copy(), groups: groups(MAX_GROUPS + 1) })).toBeNull();
  });

  it('refuses a cycle', () => {
    const groups = [grp({ owner: 'h' }), grp({ id: 'h', owner: 'g' })];
    expect(load({ ...copy(), groups })).toBeNull();
  });

  it('refuses an unknown owner, on a voice or a group', () => {
    expect(load(withVoice({ owner: 'nope' }))).toBeNull();
    expect(load({ ...copy(), groups: [grp({ owner: 'nope' })] })).toBeNull();
  });

  it('refuses an owner held by a span, but not a span held by one', () => {
    expect(load(nested([grp(), span(), grp({ id: 'o', owner: 's' })]))).toBeNull();
    expect(load(nested([grp(), span(), span({ id: 't', owner: 's' })]))).not.toBeNull();
  });

  it('refuses an empty id, which the owner menus read as the mix', () => {
    expect(load({ ...copy(), groups: [grp({ id: '' })] })).toBeNull();
    expect(load({ ...copy(), voices: [{ ...voice(), id: '' }] })).toBeNull();
  });

  it('refuses an id a voice and a group share, or two groups share', () => {
    expect(load(nested([grp(), span({ id: voice().id })]))).toBeNull();
    expect(load({ ...copy(), groups: [grp(), grp()] })).toBeNull();
  });

  it('refuses a bad group or hints field', () => {
    const bad: unknown[][] = [
      [grp({ kind: 'bundle' })],
      [grp({ span: {} })],
      [grp({ rate: '1' })],
      [grp({ fade: undefined })],
      [grp({ freeze: 'always' })],
      [grp(), span({ span: { priority: 'firm' } })],
      [grp(), span({ span: { order: 'shuffle' } })],
      [grp(), span({ span: { share: 1.5 } })],
      [grp(), span({ span: { spill: 'drop' } })],
      [grp(), span({ span: { duration: '600' } })],
      [grp(), span({ span: { fit: [{ kind: 'squeeze' }] } })],
      [grp(), span({ span: { fit: [{ kind: 'overrun', cap: 'big' }] } })],
      [grp(), span({ span: { fit: [{ kind: 'code' }] } })],
      [grp(), span({ span: { fit: { kind: 'shed' } } })],
      [grp(), span({ hints: { faster: 'x' } })],
      [grp(), span({ hints: { priority: 'firm' } })],
    ];
    for (const groups of bad) expect(load(nested(groups)), JSON.stringify(groups)).toBeNull();
    expect(load(nested([grp(), span()], { hints: { overlap: 1 } }))).toBeNull();
  });
});
