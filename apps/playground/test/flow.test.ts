import { compile } from '@pg/blits/compile';
import type { Composition, Voice } from '@pg/blits/composition';
import { flowOf, foldOf, itemOf } from '@pg/blits/flow';
import { KIT } from '@pg/blits/kit';
import crossfade from '@pg/blits/presets/crossfade';
import pointerGlow from '@pg/blits/presets/pointer-glow';
import staggerWave from '@pg/blits/presets/stagger-wave';
import { subjectsOf } from '@pg/blits/stage';
import { stampWeights } from '@pg/blits/stamps';
import { writesOf } from '@pg/blits/writes';
import { describe, expect, it } from 'vitest';
import { group } from './helpers';

const edges = (c: Composition, faulted?: Set<string>) =>
  flowOf(c, faulted).edges.map((e) => [e.from, e.to, e.label ?? ''] as const);
const node = (c: Composition, id: string) => flowOf(c).nodes.find((n) => n.id === id);

const voice = (over: Partial<Voice>): Voice => ({
  id: 'v',
  name: 'v',
  hue: 0,
  start: 0,
  rate: 1,
  loop: true,
  fade: {},
  weight: 1,
  patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
  ...over,
});
const comp = (voices: Voice[], levels: Composition['levels'] = []): Composition => ({
  version: 1,
  title: 't',
  stage: { kind: 'dots', cols: 2, rows: 1 },
  length: 1000,
  levels,
  voices,
});

describe('flowOf', () => {
  it('draws the crossfade preset', () => {
    expect(new Set(flowOf(crossfade).nodes.map((n) => n.id))).toEqual(
      new Set([
        'level:mix',
        'voice:warm',
        'sig:voice:warm:weight:0',
        'step:voice:warm:weight',
        'voice:cool',
        'step:voice:cool:weight',
        'ch:color',
        'ch:scale',
        'pose',
      ]),
    );
    expect(new Set(edges(crossfade))).toEqual(
      new Set([
        ['level:mix', 'sig:voice:warm:weight:0', ''],
        ['voice:warm', 'step:voice:warm:weight', ''],
        ['sig:voice:warm:weight:0', 'step:voice:warm:weight', ''],
        ['voice:cool', 'step:voice:cool:weight', ''],
        ['level:mix', 'step:voice:cool:weight', ''],
        ['step:voice:warm:weight', 'ch:color', ''],
        ['step:voice:warm:weight', 'ch:scale', ''],
        ['step:voice:cool:weight', 'ch:color', ''],
        ['step:voice:cool:weight', 'ch:scale', ''],
        ['ch:color', 'pose', ''],
        ['ch:scale', 'pose', ''],
      ]),
    );
  });

  it('labels a channel with its rule and the pose with its subjects', () => {
    expect(node(crossfade, 'ch:color')?.detail).toBe(KIT.color.kind);
    expect(node(crossfade, 'pose')?.detail).toBe('× 32 dots');
  });

  it('makes a signal op a node of its own', () => {
    expect(node(pointerGlow, 'sig:voice:glow:weight:0')?.label).toBe(
      'slew(riseMs 150, fallMs 900)',
    );
    expect(edges(pointerGlow)).toContainEqual(['level:mouse', 'sig:voice:glow:weight:0.0', '']);
    expect(edges(pointerGlow)).toContainEqual([
      'sig:voice:glow:weight:0.0.0',
      'sig:voice:glow:weight:0.0',
      '',
    ]);
    expect(edges(pointerGlow)).toContainEqual([
      'sig:voice:glow:weight:0.0',
      'sig:voice:glow:weight:0',
      '',
    ]);
    expect(edges(pointerGlow)).toContainEqual([
      'sig:voice:glow:weight:0',
      'step:voice:glow:weight',
      '',
    ]);
  });

  it('exposes a share signal between a level and its lag', () => {
    const c = comp(
      [voice({ weight: { code: 'lag(share(level("gain"), 0, 2), { riseMs: 100 })' } })],
      [{ name: 'gain', value: 1, min: 0, max: 1 }],
    );
    expect(edges(c)).toContainEqual(['level:gain', 'sig:voice:v:weight:0.0', '']);
    expect(edges(c)).toContainEqual(['sig:voice:v:weight:0.0', 'sig:voice:v:weight:0', '']);
    expect(flowOf(c).code.get('sig:voice:v:weight:0.0')).toBe('share(level("gain"), 0, 2)');
  });

  it('keeps the source of a signal op only when it reads nothing local', () => {
    const sigs = (code: string) =>
      [...flowOf(comp([voice({ weight: { code } })])).code.keys()].filter((k) =>
        k.startsWith('sig:voice:'),
      );
    expect(sigs('(s) => lag(level("a"), { riseMs: 100 })(s)')).toHaveLength(1);
    expect(
      sigs('(() => { const gain = level("a"); return lag(gain, { riseMs: 100 }); })()'),
    ).toEqual([]);
  });

  it('keeps a blend weight apart from a voice whose id reads like the blend', () => {
    const c: Composition = {
      ...comp([
        voice({ id: 'blend:cross', weight: { code: '() => 0.25' } }),
        voice({ id: 'm', role: 'cross' }),
      ]),
      blends: { cross: { code: '() => 0.75' } },
    };
    const labels = flowOf(c)
      .nodes.filter((n) => n.kind === 'expr')
      .map((n) => n.label);
    expect(labels.sort()).toEqual(['0.25', '0.75']);
  });

  it('draws a voice whose role is a name every object inherits as unblended', () => {
    const c: Composition = {
      ...comp([voice({ role: 'toString' })]),
      blends: { other: { code: '() => 0.5' } },
    };
    expect(flowOf(c).nodes.some((n) => n.id.endsWith(':blend'))).toBe(false);
  });

  it('marks a level the composition lacks', () => {
    const c = comp([voice({ weight: { code: 'level("gone")' } })]);
    expect(node(c, 'level:gone')).toMatchObject({ faulted: true, detail: 'missing: reads 0' });
  });

  it('gives an expression with no signal calls a node with no inputs', () => {
    const c = comp([voice({ stagger: { code: '(s) => s.index / 10' } })]);
    expect(node(c, 'expr:voice:v:stagger')?.label).toBe('s.index / 10');
    expect(edges(c)).toContainEqual(['expr:voice:v:stagger', 'step:voice:v:stagger', '']);
    expect(edges(c).filter(([, to]) => to === 'expr:voice:v:stagger')).toEqual([]);
  });

  it('chains a voice through its target, stagger and weight, in the order the mix asks them', () => {
    const c = comp([
      voice({
        weight: { code: '(s) => 0.5' },
        target: { code: '(s) => s.index > 0' },
        stagger: { code: '(s) => s.index * 10' },
      }),
    ]);
    const e = edges(c);
    expect(e).toContainEqual(['voice:v', 'step:voice:v:target', '']);
    expect(e).toContainEqual(['step:voice:v:target', 'step:voice:v:stagger', '']);
    expect(e).toContainEqual(['step:voice:v:stagger', 'step:voice:v:weight', '']);
    expect(e).toContainEqual(['step:voice:v:weight', 'ch:glow', '']);
    expect(node(c, 'step:voice:v:target')).toMatchObject({ kind: 'step', label: 'target', hue: 0 });
    expect(itemOf(flowOf(c), 'step:voice:v:weight')).toBe('voice:v');
    const param = (from: string) => flowOf(c).edges.find((x) => x.from === from)?.param;
    expect(param('expr:voice:v:stagger')).toBe(true);
    expect(flowOf(c).edges.find((x) => x.from === 'expr:voice:v:stagger')?.port).toBe('delay');
    expect(node(c, 'step:voice:v:stagger')?.inputs).toEqual(['delay']);
    expect(param('voice:v')).toBeUndefined();
  });

  it('stamps a number channel with its bounds, default or authored, in the flow and its fold', () => {
    const at = 'p => ({ opacity: p, glow: p })';
    const patch = { kind: 'fn' as const, period: 500, writes: ['opacity', 'glow'] as const, at };
    const c = {
      ...comp([voice({ patch: { ...patch, writes: [...patch.writes] } })]),
      rules: { glow: { rule: 'sum' as const, bounds: [0, 1] as [number, number] } },
    };
    expect(node(c, 'ch:opacity')?.stamp).toEqual({ rule: 'mul', bounds: [0, 1] });
    const folded = foldOf(flowOf(c), 'glow').nodes.find((n) => n.id === 'ch:glow');
    expect(folded?.stamp).toEqual({ rule: 'sum', bounds: [0, 1] });
  });

  it("stamps a number channel with its rule, at its strongest writer's weight to a tenth", () => {
    const c = comp([voice({ id: 'a', weight: { code: '(s) => 1' } }), voice({ id: 'b' })]);
    const f = flowOf(c);
    expect(node(c, 'ch:glow')?.stamp).toEqual({ rule: 'max' });
    const lit = stampWeights(
      f,
      new Map([
        ['a', 0.33],
        ['b', 0.71],
      ]),
    );
    expect(lit.nodes.find((n) => n.id === 'ch:glow')?.stampWeight).toBe(0.7);
    expect(
      stampWeights(
        lit,
        new Map([
          ['a', 0.33],
          ['b', 0.68],
        ]),
      ),
    ).toBe(lit);
  });

  it('draws a voice that writes nothing, with no channel', () => {
    const c = comp([voice({ patch: { kind: 'fn', period: 1000, writes: [], at: '() => ({})' } })]);
    expect(node(c, 'voice:v')).toBeDefined();
    expect(flowOf(c).nodes.some((n) => n.kind === 'channel')).toBe(false);
  });

  it('draws one edge for a level read twice', () => {
    const c = comp(
      [voice({ weight: { code: '(s, set) => level("a")(s, set) * level("a")(s, set)' } })],
      [{ name: 'a', value: 1, min: 0, max: 1 }],
    );
    expect(edges(c).filter(([from]) => from === 'level:a')).toHaveLength(1);
  });

  it('keeps an unparsable expression as one faulted node', () => {
    const c = comp([voice({ weight: { code: 'level("a"' } })]);
    expect(node(c, 'expr:voice:v:weight')).toMatchObject({ kind: 'expr', faulted: true });
  });

  it('reads an expression with a comment after it or parentheses around it', () => {
    for (const code of ['level("a") // slider', '(level("a"))', '((s) => level("a")(s)) /* x */']) {
      const c = comp([voice({ weight: { code } })], [{ name: 'a', value: 1, min: 0, max: 1 }]);
      expect(
        flowOf(c).nodes.some((n) => n.faulted),
        code,
      ).toBe(false);
      expect(
        edges(c).some(([from, to]) => from === 'level:a' && to.endsWith(':weight')),
        code,
      ).toBe(true);
    }
  });

  it('marks a voice that failed to compile', () => {
    expect(
      flowOf(crossfade, new Set(['warm'])).nodes.find((n) => n.id === 'voice:warm')?.faulted,
    ).toBe(true);
  });

  it('puts a group between the signals and the voices it holds', () => {
    const c: Composition = {
      ...comp(
        [voice({ id: 'a', owner: 'g' }), voice({ id: 'b', owner: 'g' }), voice({ id: 'c' })],
        [{ name: 'x', value: 1, min: 0, max: 1 }],
      ),
      groups: [
        group({ id: 'g', weight: { code: "level('x')" } }),
        group({ id: 'k', kind: 'span', owner: 'g', span: { duration: 2000 } }),
      ],
    };
    expect(node(c, 'group:g')).toMatchObject({ kind: 'group', label: 'g', aside: 'owner' });
    expect(node(c, 'group:g')?.detail).toBeUndefined();
    expect(node(c, 'group:k')).toMatchObject({ aside: 'span', params: [['duration', '2000 ms']] });
    const e = edges(c);
    expect(e).toContainEqual(['level:x', 'step:group:g:weight', '']);
    expect(e).toContainEqual(['group:g', 'step:group:g:weight', '']);
    expect(e).toContainEqual(['step:group:g:weight', 'voice:a', '']);
    expect(e).toContainEqual(['step:group:g:weight', 'voice:b', '']);
    expect(e).toContainEqual(['step:group:g:weight', 'group:k', '']);
    expect(e.filter(([, to]) => to === 'voice:c')).toEqual([]);
    expect(flowOf(c, new Set(['g'])).nodes.find((n) => n.id === 'group:g')?.faulted).toBe(true);
  });

  it("feeds a group listed before its owner from the end of the owner's chain", () => {
    const c: Composition = {
      ...comp([voice({ id: 'a', owner: 'g1' })], [{ name: 'x', value: 1, min: 0, max: 1 }]),
      groups: [
        group({ id: 'g1', owner: 'g2' }),
        group({ id: 'g2', weight: { code: "level('x')" } }),
      ],
    };
    const e = edges(c);
    expect(e).toContainEqual(['step:group:g2:weight', 'group:g1', '']);
    expect(e).not.toContainEqual(['group:g2', 'group:g1', '']);
  });

  it('gives an empty composition a pose and nothing else', () => {
    expect(flowOf(comp([])).nodes.map((n) => n.id)).toEqual(['pose']);
  });
});

describe('writesOf', () => {
  it('reads keys, fn, wave and motion patches', () => {
    expect(
      writesOf({ kind: 'keys', period: 1, stops: [{ at: 0, delta: { scale: 1, color: 0 } }] }),
    ).toEqual(['scale', 'color']);
    expect(writesOf({ kind: 'fn', period: 1, writes: ['turn'], at: '' })).toEqual(['turn']);
    expect(writesOf({ kind: 'spring', channel: 'offset', opts: {} })).toEqual(['offset']);
    expect(
      writesOf({
        kind: 'wave',
        period: 1,
        shape: 'sine',
        cycles: 1,
        phase: 0,
        depth: { glow: 1, turn: 2 },
      }),
    ).toEqual(['turn', 'glow']);
  });
});

describe('foldOf', () => {
  it('keeps only what reaches the channel', () => {
    const fold = foldOf(flowOf(crossfade), 'scale');
    expect(new Set(fold.nodes.map((n) => n.id))).toEqual(
      new Set([
        'ch:scale',
        'voice:warm',
        'voice:cool',
        'step:voice:warm:weight',
        'step:voice:cool:weight',
        'sig:voice:warm:weight:0',
        'level:mix',
        'rest:scale',
      ]),
    );
    expect(fold.edges.some((e) => e.to === 'pose')).toBe(false);
  });

  it('adds the rest the channel folds from, when it has one', () => {
    const fold = foldOf(flowOf(crossfade), 'scale');
    expect(fold.nodes.find((n) => n.id === 'rest:scale')).toMatchObject({
      kind: 'rest',
      detail: String(KIT.scale.rest),
    });
    expect(fold.edges).toContainEqual(
      expect.objectContaining({ from: 'rest:scale', to: 'ch:scale' }),
    );
  });

  it('has no rest node for a channel without a rest', () => {
    expect(foldOf(flowOf(crossfade), 'color').nodes.some((n) => n.kind === 'rest')).toBe(false);
  });

  it('is empty when nothing writes the channel', () => {
    expect(foldOf(flowOf(crossfade), 'turn')).toEqual({ nodes: [], edges: [] });
  });

  it('formats a vector rest', () => {
    const fold = foldOf(flowOf(staggerWave), 'offset');
    expect(fold.nodes.find((n) => n.kind === 'rest')?.detail).toBe('[0, 0]');
  });
});

it('folds a channel from the rest of the kit the composition compiles with', () => {
  const patch = { kind: 'keys' as const, period: 1000 };
  const c: Composition = {
    ...comp(
      Array.from({ length: 5 }, (_, i) =>
        voice({
          id: `v${i}`,
          name: `v${i}`,
          patch: {
            ...patch,
            stops: [{ at: 0, delta: { color: 0xff0000, scale: 2, offset: [1, 1] } }],
          },
        }),
      ),
    ),
    rules: {
      scale: { rule: 'last' },
      offset: { rule: 'max' },
      color: { rule: 'overlay', type: 'ink' },
    },
  };
  const mixed = compile(c, subjectsOf(c.stage), { listed: false }).mix.pose();
  const rest = (ch: 'scale' | 'offset' | 'color') =>
    foldOf(flowOf(c), ch).nodes.find((n) => n.kind === 'rest')?.detail;
  expect(rest('scale')).toBeUndefined();
  expect(rest('offset')).toBe(`[${(mixed.offset as number[]).join(', ')}]`);
  expect(rest('color')).toBe(`[${(mixed.color as unknown as number[]).join(', ')}]`);
});

it('rejects weight source that only parses in sloppy mode', () => {
  const flow = flowOf(comp([voice({ weight: { code: 'function (s, s) { return 1; }' } })]));
  expect(flow.nodes.find((n) => n.id === 'expr:voice:v:weight')?.faulted).toBe(true);
  expect(flow.code.has('expr:voice:v:weight')).toBe(false);
});

it('does not offer a signal fragment whose outer binding shares an inner name', () => {
  const code =
    '(() => { const x = 0.5; return lag(() => x + (() => { const x = 0; return x; })()); })()';
  const flow = flowOf(comp([voice({ weight: { code } })]));
  expect(flow.nodes.some((n) => n.kind === 'signal')).toBe(true);
  expect([...flow.code.keys()].some((id) => id.startsWith('sig:'))).toBe(false);
});

it('does not treat a callback-local helper as a composition signal', () => {
  const code = 'gate(() => { const level = () => 0.4; return level("gain"); }, 0.2)';
  const flow = flowOf(comp([voice({ weight: { code } })]));
  expect(flow.nodes.some((n) => n.id === 'level:gain')).toBe(false);
});

it('shows the level inside a weight’s arithmetic', () => {
  const flow = comp([voice({ weight: { code: '(s) => level("amount")(s) * 0.5' } })]);
  expect(edges(flow)).toContainEqual(['level:amount', 'expr:voice:v:weight', '']);
});

it('keeps the flow of parenthesized helper names and level arguments', () => {
  const code = '(lag)((level)(("speed")), 100)';
  const flow = comp([voice({ weight: { code } })]);
  expect(edges(flow)).toContainEqual(['level:speed', 'sig:voice:v:weight:0', '']);
  expect(flowOf(flow).code.get('sig:voice:v:weight:0')).toBe(code);
});

it('copies signals using standard globals but not a callback-local replacement', () => {
  const code = 'gate(level("gain"), Math.max(0.2, 0.4))';
  expect(flowOf(comp([voice({ weight: { code } })])).code.get('sig:voice:v:weight:0')).toBe(code);
  const local = '((Math) => gate(level("gain"), Math.max(0.2, 0.4)))({ max: () => 0.1 })';
  const flow = flowOf(comp([voice({ weight: { code: local } })]));
  expect([...flow.code.keys()].some((id) => id.startsWith('sig:'))).toBe(false);
});

it('keeps both weight edges when imported endpoints contain delimiters', () => {
  const c = comp([
    voice({ id: 'c', weight: { code: 'level("a->step:voice:b")' } }),
    voice({ id: 'b->step:voice:c', weight: { code: 'level("a")' } }),
  ]);
  expect(edges(c)).toContainEqual(['level:a->step:voice:b', 'step:voice:c:weight', '']);
  expect(edges(c)).toContainEqual(['level:a', 'step:voice:b->step:voice:c:weight', '']);
});

it('feeds the sampler, state, and step dependencies of a function patch into its fold', () => {
  const c = comp([
    voice({
      patch: {
        kind: 'fn',
        period: 1000,
        writes: ['glow'],
        at: '(phase, s, set) => ({ glow: level("amount")(s, set) })',
        state: '(s) => level("initial")(s)',
        step: '(state, dt, s) => state + level("speed")(s) * dt',
      },
    }),
  ]);
  const diagram = flowOf(c);
  const ancestors = foldOf(diagram, 'glow').nodes.map((n) => n.id);
  expect(ancestors).toEqual(
    expect.arrayContaining(['level:amount', 'level:initial', 'level:speed']),
  );
  for (const name of ['amount', 'initial', 'speed']) {
    expect(diagram.edges).toContainEqual(
      expect.objectContaining({ from: `level:${name}`, to: 'voice:v' }),
    );
  }
});

it("feeds what a motion patch's options read into its fold", () => {
  const opts = {
    to: { code: 's => [0, -60 * level("amount")(s)]' },
    from: { code: 's => [0, level("origin")(s)]' },
    ms: { code: 's => 100 + level("slow")(s)' },
  };
  const c = comp([voice({ patch: { kind: 'tween', channel: 'offset', opts } })]);
  const diagram = flowOf(c);
  const ancestors = foldOf(diagram, 'offset').nodes.map((n) => n.id);
  for (const level of ['level:amount', 'level:origin', 'level:slow']) {
    expect(diagram.edges).toContainEqual(expect.objectContaining({ from: level, to: 'voice:v' }));
    expect(ancestors).toContain(level);
  }
});

it('makes an input signal from a stagger available for reuse', () => {
  const code = 'input(s => s.index * 30)';
  const diagram = flowOf(comp([voice({ stagger: { code } })]));
  expect(diagram.code.get('sig:voice:v:stagger:0')).toBe(code);
});

it('includes a statically named template literal level in its channel fold', () => {
  const c = comp([voice({ weight: { code: 'level(`amount`)' } })]);
  expect(foldOf(flowOf(c), 'glow').nodes.map((n) => n.id)).toContain('level:amount');
});

it('shows a spread options expression in a signal label', () => {
  const c = comp([voice({ weight: { code: 'gate(level("amount"), {...{on: 0.8, off: 0.2}})' } })]);
  expect(node(c, 'sig:voice:v:weight:0')?.label).toContain('...{on: 0.8');
});

it('labels each blend step with its selector input and the stop for that member', () => {
  const c = {
    ...comp([voice({ id: 'a', role: 'cross' }), voice({ id: 'b', role: 'cross' })]),
    blends: { cross: { code: 'level("mix")' } },
  };
  const diagram = flowOf(c);
  for (const [id, stop] of [
    ['a', '0'],
    ['b', '1'],
  ]) {
    const to = `step:voice:${id}:blend`;
    expect(diagram.nodes.find((n) => n.id === to)).toMatchObject({
      inputs: ['selector'],
      params: [['stop', stop]],
    });
    expect(diagram.edges).toContainEqual(
      expect.objectContaining({ from: 'level:mix', to, port: 'selector' }),
    );
  }
});

it('withholds a signal fragment that captures its enclosing method receiver', () => {
  const code = '({ gain: 0.8, make() { return gate(() => this.gain, 0.5); } }).make()';
  const diagram = flowOf(comp([voice({ weight: { code } })]));
  expect(diagram.nodes.some((n) => n.kind === 'signal')).toBe(true);
  expect([...diagram.code.keys()].some((id) => id.startsWith('sig:'))).toBe(false);
  expect(diagram.code.get('expr:voice:v:weight')).toBe(code);
});

it('offers a self-contained signal with a class receiver in a field or static block', () => {
  for (const body of ['static delay = this.ms', 'static delay; static { this.delay = this.ms }']) {
    const code = `lag(level("a"), { riseMs: (class { static ms = 100; ${body} }).delay })`;
    expect(flowOf(comp([voice({ weight: { code } })])).code.get('sig:voice:v:weight:0')).toBe(code);
  }
});

it('withholds signal fragments that capture a private name from the enclosing class', () => {
  for (const callback of ['o => o.#gain', 'o => Number(#gain in o)']) {
    const code = `new (class { #gain = 0.8; make() { return gate(${callback}, 0.5); } })().make()`;
    const flow = flowOf(comp([voice({ weight: { code } })]));
    expect(flow.nodes.some((n) => n.kind === 'signal')).toBe(true);
    expect([...flow.code.keys()].some((id) => id.startsWith('sig:'))).toBe(false);
    expect(flow.code.get('expr:voice:v:weight')).toBe(code);
  }
});

it('draws the level edge for a name made by concatenating string literals', () => {
  const c = comp([voice({ weight: { code: 'level("master" + (` gain`))' } })]);
  expect(edges(c)).toContainEqual(['level:master gain', 'step:voice:v:weight', '']);
});

it.each([
  'gate(level("gain"), structuredClone({ on: 0.8, off: 0.2 }))',
  'gate(s => { console.debug(s.index); return 1; }, 0.5)',
  'input(() => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1))',
])('offers a signal that reads a global (%s)', (code) => {
  expect(flowOf(comp([voice({ weight: { code } })])).code.get('sig:voice:v:weight:0')).toBe(code);
});

it('offers a global by a name of its own, but not one the expression binds', () => {
  const sources = (code: string) =>
    [...flowOf(comp([voice({ weight: { code } })])).code.keys()].filter((id) =>
      id.startsWith('sig:'),
    );
  expect(sources('(s, set) => gate(() => console.now, 0.5)(s, set)')).toHaveLength(1);
  expect(sources('((console) => gate(() => console.now, 0.5))({ now: 1 })')).toEqual([]);
  expect(sources('((gain) => gate(() => gain, 0.5))(1)')).toEqual([]);
});

it('offers a whole weight drawn as a signal, whatever its fragments read', () => {
  const code = 'gate(() => (this === undefined ? 1 : 0), 0.5)';
  expect(flowOf(comp([voice({ weight: { code } })])).code.get('sig:voice:v:weight:0')).toBe(code);
});

it('preserves literal whitespace in a flow label', () => {
  const code = 's =>   level("lead  voice")(s)';
  const c = comp([voice({ weight: { code } })]);
  expect(node(c, 'expr:voice:v:weight')?.label).toBe('level("lead  voice")(s)');
});

it('offers no source of an expression the compile never reached', () => {
  const broken = {
    kind: 'fn' as const,
    period: 500,
    writes: ['glow' as const],
    at: '(p) => ({',
  };
  const signals = (c: Composition) =>
    [...flowOf(c).code.keys()].filter((id) => !id.startsWith('level:'));
  const blend = {
    ...comp([
      voice({ id: 'a', name: 'a', role: 'cross' }),
      voice({ id: 'b', name: 'b', role: 'cross', patch: broken }),
    ]),
    blends: { cross: { code: '0.5' } },
  };
  expect(signals(blend)).toEqual([]);
  const twice = comp([voice({ id: 'a' }), voice({ id: 'b', weight: { code: '0.5' } })]);
  expect(signals(twice)).toEqual([]);
  const works = { ...blend, voices: blend.voices.map((v) => ({ ...v, patch: voice({}).patch })) };
  expect(signals({ ...works, blends: { cross: { code: '() => 0.5' } } })).toEqual([
    'expr:blend:cross:weight',
  ]);
});

it.each(['0.5', 'async () => level("a")()', '(gate(level("a"), 0.5), 0.5)'])(
  'draws an invalid weight without offering its source for wiring (%s)',
  (code) => {
    const c = comp([voice({ weight: { code } })]);
    const flow = flowOf(c);
    expect(flow.nodes.find((n) => n.id === 'expr:voice:v:weight')?.faulted).toBe(true);
    expect([...flow.code.keys()].filter((id) => !id.startsWith('level:'))).toEqual([]);
  },
);

it('includes conservative level edges for a helper alias in weights and patch callbacks', () => {
  const c = comp(
    [
      voice({ weight: { code: 's => { const read = level; return read("amount")(s); }' } }),
      voice({
        id: 'patch',
        patch: {
          kind: 'fn',
          period: 1000,
          writes: ['glow'],
          at: '(p, s) => { const read = level; return { glow: read("amount")(s) }; }',
        },
      }),
    ],
    [
      { name: 'amount', min: 0, max: 1, value: 0.2 },
      { name: 'other', min: 0, max: 1, value: 0.9 },
    ],
  );
  expect(edges(c)).toEqual(
    expect.arrayContaining([
      ['level:amount', 'expr:voice:v:weight', ''],
      ['level:other', 'expr:voice:v:weight', ''],
      ['level:amount', 'voice:patch', ''],
      ['level:other', 'voice:patch', ''],
    ]),
  );
});

it('withholds a fragment that would freeze a live pointer radius', () => {
  const c = comp(
    [voice({ weight: { code: '(s, set) => around(2 + level("size")())(s, set)' } })],
    [{ name: 'size', value: 1, min: 0, max: 5 }],
  );
  const flow = flowOf(c);
  const around = flow.nodes.find((n) => n.kind === 'signal' && n.label.startsWith('around'));
  expect(around).toBeDefined();
  expect(flow.code.has(around?.id as string)).toBe(false);
  expect(flow.code.has('expr:voice:v:weight')).toBe(true);
});

it.each([
  ['share(around(2 + level("size")()), 1, 2)', false],
  ['gate(level("size"), level("size")())', false],
  ['lag(level("size"), { riseMs: 100 * level("size")() })', false],
  ['share(around(2 * Math.PI), 1, 2)', true],
  ['lag((x) => level("size")(x) * x.index, { riseMs: 50 + 50 })', true],
])(
  'offers a signal made in a callback only where a copy would read as it does (%s)',
  (call, offered) => {
    const sources = (code: string) => [
      ...flowOf(
        comp([voice({ weight: { code } })], [{ name: 'size', value: 1, min: 0, max: 5 }]),
      ).code.values(),
    ];
    expect(sources(`(s, set) => ${call}(s, set)`).includes(call)).toBe(offered);
    expect(sources(call)).toContain(call);
  },
);

it('keeps drawing when an expression is too deep to analyze', () => {
  const c = comp([voice({ weight: { code: `s => ${Array(7000).fill('s.col').join(' + ')}` } })]);
  const result = flowOf(c);
  expect(result.nodes.find((n) => n.id === 'expr:voice:v:weight')).toMatchObject({
    faulted: true,
  });
  expect(result.edges.some((e) => e.to === 'expr:voice:v:weight')).toBe(false);
});

it('does not count destructuring assignment keys as level reads', () => {
  const c = comp(
    [voice({ weight: { code: 's => { let local; ({ level: local } = s); return local; }' } })],
    [{ name: 'unused', value: 1, min: 0, max: 2 }],
  );
  expect(flowOf(c).edges.some((e) => e.from === 'level:unused')).toBe(false);
});
