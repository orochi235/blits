import type { FitStep, PatchSource, SpanSettings, Voice } from '@pg/blits/composition';
import { clipLabel, groupParams, levelParams, paramLine, voiceParams } from '@pg/blits/params';
import { describe, expect, it } from 'vitest';
import { group } from './helpers';

const voice = (over: Partial<Voice>): Voice => ({
  id: 'v',
  name: 'v',
  hue: 0,
  start: 0,
  rate: 1,
  loop: false,
  fade: {},
  weight: 1,
  patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
  ...over,
});

describe('voiceParams', () => {
  it('leaves out every default, keeping the patch', () => {
    expect(voiceParams(voice({}), false)).toEqual([
      ['period', '1000 ms'],
      ['stops', '1'],
    ]);
  });

  it('shows what a voice sets away from its default, the patch first', () => {
    const v = voice({
      loop: true,
      start: 200,
      rate: 0.5,
      weight: 0.25,
      fade: { in: 400 },
      freeze: 'after',
      role: 'r',
      tags: ['a', 'b'],
      marks: { peak: 300 },
      patch: {
        kind: 'wave',
        period: 800,
        shape: 'sine',
        cycles: 2,
        phase: 0,
        depth: { scale: 0.2 },
      },
    });
    expect(voiceParams(v, true)).toEqual([
      ['period', '800 ms'],
      ['shape', 'sine'],
      ['cycles', '2'],
      ['depth · scale', '0.2'],
      ['passes', '∞'],
      ['start', '200 ms'],
      ['rate', '0.5×'],
      ['fade in', '400 ms'],
      ['freeze', 'after'],
      ['role', 'r (blend)'],
      ['mark · peak', '300 ms'],
      ['tags', 'a, b'],
    ]);
    expect(voiceParams(v, false)).toContainEqual(['weight', '0.25']);
  });

  it("shows a fn patch's step beside its state", () => {
    const patch = {
      kind: 'fn' as const,
      period: 500,
      writes: ['glow' as const],
      at: '(p, s, st) => ({ glow: st })',
      state: '() => 0',
      step: '(st) => st + 1',
    };
    expect(voiceParams(voice({ patch }), false)).toContainEqual(['state step', '(st) => st + 1']);
  });

  it('shows an anchored start as anchored, not as its unused number', () => {
    const v = voice({ start: 500, anchor: { start: { after: 'x' } as never } });
    expect(voiceParams(v, false)).toContainEqual(['start', 'anchored']);
    expect(voiceParams(v, false)).not.toContainEqual(['start', '500 ms']);
  });

  it('leaves out the unused start of a voice or group an in anchor places', () => {
    const anchor = { in: { after: 'intro' } as never };
    expect(voiceParams(voice({ start: 500, anchor }), false)).not.toContainEqual([
      'start',
      '500 ms',
    ]);
    expect(groupParams(group({ id: 'g', start: 500, anchor }))).not.toContainEqual([
      'start',
      '500 ms',
    ]);
  });
});

describe('groupParams', () => {
  it("puts a span's own settings first", () => {
    const g = group({ id: 'g', kind: 'span', rate: 2, span: { duration: 2000, order: 'queue' } });
    expect(groupParams(g)).toEqual([
      ['duration', '2000 ms'],
      ['order', 'queue'],
      ['rate', '2×'],
    ]);
  });
});

describe('groupParams marks', () => {
  it('shows a mark placed on a group, as on a voice', () => {
    expect(groupParams(group({ id: 'g', marks: { chorus: 300 } }))).toContainEqual([
      'mark · chorus',
      '300 ms',
    ]);
  });
});

describe('levelParams and paramLine', () => {
  it('shows an emptied fit list as no fit, apart from the unset default', () => {
    const span = (fit?: FitStep[]) =>
      groupParams(group({ id: 's', kind: 'span', span: fit === undefined ? {} : { fit } }));
    expect(span([])).toContainEqual(['fit', 'none']);
    expect(span().find(([k]) => k === 'fit')).toBeUndefined();
    expect(span([{ kind: 'shed' }, { kind: 'overrun', cap: 1.1 }])).toContainEqual([
      'fit',
      'shed → overrun cap 1.1',
    ]);
  });

  it('gives a level its starting value and range, and a line of params', () => {
    const params = levelParams({ name: 'x', value: 0.5, min: 0, max: 1 });
    expect(params).toEqual([
      ['start', '0.5'],
      ['range', '0–1'],
    ]);
    expect(paramLine(params)).toBe('start 0.5 · range 0–1');
  });
});

it('previews the sampler of a function patch', () => {
  const patch = {
    kind: 'fn' as const,
    at: '() => ({ glow: 0.8 })',
    period: 10,
    writes: ['glow' as const],
  };
  expect(voiceParams(voice({ patch }), false)).toContainEqual(['at', patch.at]);
});

it('preserves vector boundaries in motion options', () => {
  const patch: PatchSource = {
    kind: 'glide',
    channel: 'offset',
    opts: {
      bounds: [
        [-100, -50],
        [100, 50],
      ],
    },
  };
  expect(voiceParams(voice({ patch }), false)).toContainEqual(['bounds', '[[-100,-50],[100,50]]']);
});

it('displays an explicitly immediate fade in', () => {
  expect(voiceParams(voice({ fade: { in: 0, out: 400 } }), false)).toContainEqual([
    'fade in',
    '0 ms',
  ]);
});

it('shows different bodies of custom fits with identical parameters', () => {
  const fit = (body: string) =>
    groupParams(
      group({
        id: 's',
        kind: 'span',
        span: { fit: [{ kind: 'code', code: `(span, kids, plan) => ${body}` }] },
      }),
    );
  expect(fit('plan')).toContainEqual(['fit', 'plan']);
  expect(fit('({ ...plan, share: 0.75 })')).toContainEqual(['fit', '({ ...plan, share: 0.75…']);
});

it('shows a keyframe easing override at its authored phase', () => {
  const patch = {
    kind: 'keys' as const,
    period: 1000,
    ease: 'linear' as const,
    stops: [{ at: 0.5, delta: { glow: 1 }, ease: 'ease-in' as const }],
  };
  expect(voiceParams(voice({ patch }), false)).toEqual(
    expect.arrayContaining([
      ['ease', 'linear'],
      ['ease · 50%', 'ease-in'],
    ]),
  );
});

it('previews a parenthesized fit body and preserves whitespace inside its strings', () => {
  const g = group({
    id: 's',
    kind: 'span',
    span: { fit: [{ kind: 'code', code: '((span, kids, plan) => level("a  b"))' }] },
  });
  expect(groupParams(g)).toContainEqual(['fit', 'level("a  b")']);
});

const fnPatch = {
  kind: 'fn' as const,
  period: 500,
  writes: ['glow' as const],
  at: '(p, s, st) => ({ glow: st })',
  state: '() => 0',
};
const stepped = { ...fnPatch, step: '(st) => st + 1' };

it('labels an explicit zero step as the frame gap', () => {
  const step = (stepMs: number) => voiceParams(voice({ patch: stepped, stepMs }), false);
  expect(step(0)).toContainEqual(['step', 'frame gap']);
  expect(step(16)).toContainEqual(['step', '16 ms']);
});

it('leaves out a saved setting that nothing reads', () => {
  const labels = (params: ReturnType<typeof voiceParams>) => params.map(([label]) => label);
  const v = { stepMs: 20, catchUp: 'fresh' as const };
  expect(labels(voiceParams(voice({ ...v, patch: stepped }), false))).toEqual(
    expect.arrayContaining(['step', 'catch-up']),
  );
  const idle = labels(voiceParams(voice({ ...v, patch: fnPatch }), false));
  expect(idle.filter((x) => x === 'step' || x === 'catch-up')).toEqual([]);
  const share = (span: SpanSettings) =>
    labels(groupParams(group({ id: 's', kind: 'span', span: { share: 0.75, ...span } })));
  expect(share({ order: 'stagger' })).toContain('share');
  expect(share({ order: 'queue' })).not.toContain('share');
  expect(share({})).not.toContain('share');
});

it('preserves spaces inside a string in the motion preview', () => {
  const patch: PatchSource = {
    kind: 'spring',
    channel: 'glow',
    opts: { from: { code: 's => level("a  b")(s)' } },
  };
  expect(voiceParams(voice({ patch }), false)).toContainEqual(['from', 's => level("a  b")(s)']);
});

it('clips a label between letters as a reader sees them, never inside one', () => {
  for (const letter of ['e\u0301', '👩‍👩‍👧'])
    expect(clipLabel(`${'a'.repeat(22)}${letter} and more`)).toBe(`${'a'.repeat(22)}${letter}…`);
  expect(clipLabel('e\u0301'.repeat(24))).toBe('e\u0301'.repeat(24));
});

it("tells a nested span's own priority from its claim in its parent", () => {
  const hints = { priority: 'weak' as const };
  const g = group({ id: 's', kind: 'span', span: { priority: 'strong' }, hints });
  const priorities = groupParams(g).filter(([label]) => label.includes('priority'));
  expect(priorities).toEqual([
    ['priority', 'strong'],
    ['parent priority', 'weak'],
  ]);
  expect(voiceParams(voice({ hints }), false)).toContainEqual(['priority', 'weak']);
});
