import {
  conclude,
  condense,
  type Fit,
  type FitResult,
  keys,
  mix,
  overrun,
  pipe,
  type SpanHints,
  shed,
} from '@msb235/blits';
import type { FitStep } from '@pg/blits/composition';
import { compileFit } from '@pg/blits/expr';
import { fitOf, sameFit } from '@pg/blits/fit';
import { FRAME } from '@pg/blits/frame';
import { KIT, type Mixed } from '@pg/blits/kit';
import type { Subject } from '@pg/blits/stage';
import { describe, expect, it } from 'vitest';

const HINTS: SpanHints[] = [{ overlap: true }, { ballast: true }, { faster: 2 }];
const stops = [
  { at: 0, delta: { scale: 1 } },
  { at: 1, delta: { scale: 2 } },
];

/** A 600 ms span holding three 400 ms keys voices, synced to 100 ms. */
function resultOf(fit: Fit | undefined): FitResult {
  const m = mix<Subject, Mixed>(KIT, { stepMs: FRAME });
  m.sync(0);
  const s = m.span({ duration: 600, ...(fit ? { fit } : {}) });
  for (const hints of HINTS) m.cue({ patch: keys(400, stops), loop: false, owner: s, ...hints });
  m.sync(100);
  return s.result;
}

function made(steps: FitStep[]): Fit {
  const fit = fitOf(steps, compileFit);
  if (fit === undefined || 'error' in fit) throw new Error('no fit');
  return fit;
}

const SPAN = { left: 1, budget: 1, priority: 'strong', order: 'queue', share: 0.5 } as const;
const PLAN = { rate: [1], skip: [false], share: 1, allow: 0 };
const KID = {
  natural: 2,
  state: 'pending',
  faster: 1,
  slower: 1,
  overlap: false,
  ballast: false,
  priority: 'weak',
} as const;

describe('fitOf', () => {
  it('matches stock steps by the fields read by the compiler', () => {
    const saved: FitStep[] = [{ ...{ kind: 'condense' as const, cap: 2 } }, { kind: 'shed' }];
    expect(sameFit(saved, [{ kind: 'condense' }, { kind: 'shed' }])).toBe(true);
    expect(sameFit([{ kind: 'overrun', cap: 2 }], [{ kind: 'overrun' }])).toBe(false);
  });

  it("is undefined, blits' default, for no steps", () => {
    expect(fitOf(undefined, compileFit)).toBeUndefined();
  });

  it('gives each step list the result its hand-written pipe gives', () => {
    const cases: [FitStep[], Fit][] = [
      [[{ kind: 'condense' }, { kind: 'shed' }], pipe(condense(), shed())],
      [
        [{ kind: 'condense' }, { kind: 'shed' }, { kind: 'overrun', cap: 1.5 }],
        pipe(condense(), shed(), overrun({ cap: 1.5 })),
      ],
      [[{ kind: 'conclude' }], pipe(conclude())],
      [
        [
          {
            kind: 'code',
            code: '(span, kids, plan) => ({ ...plan, rate: plan.rate.map(() => 2) })',
          },
        ],
        pipe((_s, _k, plan) => ({ ...plan, rate: plan.rate.map(() => 2) })),
      ],
    ];
    const results = cases.map(([steps, hand]) => {
      const got = resultOf(made(steps));
      expect(got).toEqual(resultOf(hand));
      return JSON.stringify(got);
    });
    expect(new Set(results).size).toBeGreaterThan(1);
  });

  it("names the code step that fails, on the author's line", () => {
    const steps: FitStep[] = [
      { kind: 'shed' },
      { kind: 'code', code: '(span, kids, plan) =>\n  )' },
    ];
    expect(fitOf(steps, compileFit)).toMatchObject({ step: 1, line: 2 });
  });
});

describe('compileFit', () => {
  it('reads plain and layout', () => {
    const c = compileFit(
      '(span, kids) => ({ ...plain(span, kids), allow: layout(span, kids, plain(span, kids)).length })',
    );
    if ('error' in c) throw new Error(c.error);
    expect(c.fn(SPAN, [KID], PLAN)).toEqual({ ...PLAN, allow: 2 });
    expect(c.faults.count).toBe(0);
  });

  it('hands back the plan it was given when it throws, and counts it', () => {
    const c = compileFit('() => { throw new Error("boom"); }');
    if ('error' in c) throw new Error(c.error);
    expect(c.fn(SPAN, [KID], PLAN)).toBe(PLAN);
    expect(c.faults).toEqual({ count: 1, first: 'boom' });
  });

  it('hands back the plan it was given when it returns no plan, and counts it', () => {
    const c = compileFit('(span, kids, plan) => { plan.allow = 100 }');
    if ('error' in c) throw new Error(c.error);
    const plan = { ...PLAN };
    expect(c.fn(SPAN, [KID], plan)).toBe(plan);
    expect(c.faults).toEqual({ count: 1, first: 'a fit returns a plan' });
  });
});

it('falls back when a custom fit returns a throwing plan getter', () => {
  const c = compileFit('(_s, _k, plan) => ({ ...plan, get rate() { throw Error("bad rate"); } })');
  if ('error' in c) throw new Error(c.error);
  expect(c.fn(SPAN, [KID], PLAN)).toBe(PLAN);
  expect(c.faults).toEqual({ count: 1, first: 'bad rate' });
});

it.each([
  'rate: []',
  'rate: [0]',
  'rate: [,]',
  'skip: [0]',
  'skip: []',
  'share: NaN',
  "jump: ['later']",
  'jump: []',
])('falls back for an invalid fit plan field (%s)', (fields) => {
  const c = compileFit(`(_s, _k, plan) => ({ ...plan, ${fields} })`);
  if ('error' in c) throw new Error(c.error);
  expect(c.fn(SPAN, [KID], PLAN)).toBe(PLAN);
  expect(c.faults).toEqual({ count: 1, first: 'a fit returns a plan' });
});

it('leaves the original fit plan intact when an in-place edit makes it invalid', () => {
  const c = compileFit('(_s, _k, plan) => { plan.rate.pop(); return plan; }');
  if ('error' in c) throw new Error(c.error);
  const plan = { ...PLAN, rate: [1] };
  expect(c.fn(SPAN, [KID], plan)).toBe(plan);
  expect(plan.rate).toEqual([1]);
  expect(c.faults).toEqual({ count: 1, first: 'a fit returns a plan' });
});

it('compiles a fit pipeline longer than a function argument list', () => {
  const steps = new Array<FitStep>(200_000).fill({ kind: 'condense' });
  expect(fitOf(steps, compileFit)).toBeTypeOf('function');
});

it('allows a custom fit to ask for unlimited overrun', () => {
  const c = compileFit('(_s, _k, plan) => ({ ...plan, allow: Infinity })');
  if ('error' in c) throw new Error(c.error);
  expect(c.fn(SPAN, [KID], PLAN)).toEqual({ ...PLAN, allow: Infinity });
  expect(c.faults.count).toBe(0);
});

it('isolates a fit that reorders and edits its claims before failing', () => {
  const c = compileFit('(span, kids) => { span.left = 0; kids.reverse(); kids[0].natural = 0; }');
  if ('error' in c) throw new Error(c.error);
  const span = { ...SPAN };
  const kids = [
    { ...KID, natural: 100 },
    { ...KID, natural: 200 },
  ];
  const plan = { ...PLAN, rate: [1, 1], skip: [false, false] };
  expect(c.fn(span, kids, plan)).toBe(plan);
  expect(span).toEqual(SPAN);
  expect(kids.map((kid) => kid.natural)).toEqual([100, 200]);
});

describe("a plan's jumps through a code step", () => {
  const kid = { ...KID, floor: 5 } as const;
  const KEEP = '(_s, _k, plan) => plan';

  it('reach the engine as the code returns them', () => {
    // The second of two queued voices, skipped: at its place in the queue, or at once.
    const stateAt100 = (jump: string) => {
      const code = `(_s, _k, plan) => ({ ...plan, skip: [false, true]${jump} })`;
      const m = mix<Subject, Mixed>(KIT, { stepMs: FRAME });
      m.sync(0);
      const owner = m.span({ duration: 600, fit: made([{ kind: 'code', code }]) });
      const patch = () => keys<Subject, Mixed>(400, stops);
      m.cue({ patch: patch(), loop: false, owner });
      const second = m.cue({ patch: patch(), loop: false, owner });
      m.sync(100);
      return second.state;
    };
    expect(stateAt100(", jump: [undefined, 'now']")).toBe('done');
    expect(stateAt100('')).toBe('pending');
  });

  it('stay as an earlier step set them when the code returns its plan', () => {
    const c = compileFit(KEEP);
    if ('error' in c) throw new Error(c.error);
    const concluded = conclude()(SPAN, [kid], PLAN);
    expect(concluded.jump).toEqual(['floor']);
    expect(c.fn(SPAN, [kid], concluded)).toEqual(concluded);
    expect(c.fn(SPAN, [kid], PLAN)).not.toHaveProperty('jump');
  });

  it('are not changed by code that edits them and then throws', () => {
    const c = compileFit("(_s, _k, plan) => { plan.jump[0] = 'now'; throw Error('no'); }");
    if ('error' in c) throw new Error(c.error);
    const plan: ReturnType<Fit> = { ...PLAN, skip: [true], jump: ['floor'] };
    expect(c.fn(SPAN, [kid], plan)).toBe(plan);
    expect(plan.jump).toEqual(['floor']);
  });
});
