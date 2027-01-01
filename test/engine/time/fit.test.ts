import { describe, expect, it } from 'vitest';
import {
  type Claim,
  conclude,
  condense,
  defaultFit,
  lax,
  layout,
  overrun,
  pipe,
  plain,
  rescale,
  type SpanClaim,
  settle,
  shed,
} from '../../../src/engine/time/fit.js';

const kid = (natural: number, hints: Partial<Claim> = {}): Claim => ({
  natural,
  state: 'pending',
  faster: 1,
  slower: 1,
  overlap: false,
  ballast: false,
  priority: 'weak',
  ...hints,
});

const span = (left: number, more: Partial<SpanClaim> = {}): SpanClaim => ({
  left,
  budget: left,
  priority: 'strong',
  order: 'queue',
  share: 0.5,
  ...more,
});

const length = (s: SpanClaim, kids: Claim[], fit = defaultFit) =>
  layout(s, kids, fit(s, kids, plain(s, kids))).length;

describe('layout', () => {
  it('reaches a finite tight fit alongside a child that already fills the budget', () => {
    const s = span(100, { order: 'together' });
    for (const floor of [99.9995, 99.9999999]) {
      const kids = [kid(100), kid(1000, { floor, faster: Infinity })];
      const { plan, fell } = settle(s, kids, defaultFit, 'instant');
      expect(fell).toBe(false);
      expect(plan.skip[1]).toBe(false);
    }
  });

  it('finds a fitting slowdown with a huge finite or infinite hint', () => {
    const s = span(200);
    for (const slower of [Number.MAX_VALUE, Infinity]) {
      const kids = [kid(100, { slower })];
      const { plan, fell } = settle(s, kids, defaultFit, 'instant');
      expect(fell).toBe(false);
      expect(plan.rate[0]).toBeCloseTo(0.5);
    }
  });

  it('passes only skippable children to the next fit as skipped', () => {
    const s = span(100);
    const kids = [kid(200, { canSkip: false }), kid(100)];
    const fit = pipe(conclude(), (_span, _kids, plan) => {
      expect(plan.skip).toEqual([false, true]);
      return plan;
    });
    expect(fit(s, kids, plain(s, kids)).skip).toEqual([false, true]);
  });

  it('retimes large batches without passing the children as arguments', () => {
    const kids = Array<Claim>(150_000).fill(kid(100, { faster: 2, slower: 2 }));
    for (const budget of [50, 200]) {
      const s = span(budget, { order: 'together' });
      expect(rescale(s, kids, plain(s, kids)).rate[0]).toBeCloseTo(100 / budget);
    }
  });

  it('does not spill until there is a claim to place', () => {
    const s = span(-50);
    expect(settle(s, [], plain, 'instant').fell).toBe(false);
    expect(settle(s, [kid(100)], plain, 'instant').fell).toBe(true);
  });

  it('jumps to a past floor under conclude and instant spill', () => {
    const s = span(10);
    const kids = [kid(100, { floor: -20 })];
    for (const fit of [conclude(), plain]) {
      const { plan } = settle(s, kids, fit, 'instant');
      expect(layout(s, kids, plan)).toEqual({ at: [-20], length: 0 });
    }
  });

  it('places together children by their own floors', () => {
    const s = span(1000, { order: 'together' });
    const kids = [kid(100, { floor: 200 }), kid(100), kid(100, { floor: -20 })];
    expect(layout(s, kids, plain(s, kids)).at).toEqual([200, 0, -20]);
  });

  it('queues, staggers and runs together', () => {
    const kids = [kid(100), kid(100), kid(100)];
    expect(layout(span(1000), kids, plain(span(1000), kids)).at).toEqual([0, 100, 200]);
    const st = span(1000, { order: 'stagger' });
    expect(layout(st, kids, plain(st, kids)).at).toEqual([0, 50, 100]);
    const tg = span(1000, { order: 'together' });
    expect(layout(tg, kids, plain(tg, kids)).length).toBe(100);
  });

  it('keeps a playing child at the front and queues the rest after what is left of it', () => {
    const kids = [kid(40, { state: 'playing' }), kid(100)];
    expect(layout(span(1000), kids, plain(span(1000), kids)).at).toEqual([0, 40]);
  });
});

describe('strategies', () => {
  it('retimes faster evenly, each child no faster than it allows', () => {
    const s = span(200);
    const kids = [kid(200, { faster: 4 }), kid(200, { faster: 4 })];
    expect(layout(s, kids, rescale(s, kids, plain(s, kids))).length).toBeCloseTo(200);
    const capped = [kid(200, { faster: 4 }), kid(200, { faster: 1.25 })];
    const p = rescale(s, capped, plain(s, capped));
    expect(p.rate[1]).toBe(1.25);
    expect(layout(s, capped, p).length).toBeGreaterThan(200);
  });

  it('overlaps only the children that allow it', () => {
    const s = span(150);
    const kids = [kid(100), kid(100, { overlap: true })];
    expect(length(s, kids, condense())).toBeCloseTo(150);
    const stiff = [kid(100), kid(100)];
    expect(length(s, stiff, condense())).toBe(200);
  });

  it('skips the latest children that allow it, until the rest fit', () => {
    const s = span(250);
    const kids = [
      kid(100, { ballast: true }),
      kid(100, { ballast: true }),
      kid(100, { ballast: true }),
    ];
    const p = shed()(s, kids, plain(s, kids));
    expect(p.skip).toEqual([false, false, true]);
  });

  it('collapses every child to an instant', () => {
    const s = span(250);
    const kids = [kid(100), kid(100)];
    expect(length(s, kids, conclude())).toBe(0);
  });

  it('retimes slower to fill the budget, each child no slower than it allows', () => {
    const s = span(400);
    const kids = [kid(100, { slower: 4 }), kid(100, { slower: 4 })];
    expect(layout(s, kids, rescale(s, kids, plain(s, kids))).length).toBeCloseTo(400, 3);
    const some = [kid(100, { slower: 1.5 }), kid(100)];
    expect(layout(s, some, rescale(s, some, plain(s, some))).length).toBeCloseTo(250, 3);
    const stiff = [kid(100), kid(100)];
    expect(rescale(s, stiff, plain(s, stiff)).rate).toEqual([1, 1]);
  });

  it('retimes before any fit, so a chain with room still fills the budget', () => {
    const s = span(400);
    const kids = [kid(100, { slower: 4, ballast: true }), kid(100, { slower: 4, ballast: true })];
    const { plan } = settle(s, kids, defaultFit, 'instant');
    expect(plan.skip).toEqual([false, false]);
    expect(layout(s, kids, plan).length).toBeCloseTo(400, 3);
  });

  it('overruns up to a cap, or without one', () => {
    const s = span(100);
    const kids = [kid(300)];
    expect(overrun({ cap: 1.5 })(s, kids, plain(s, kids)).allow).toBe(50);
    expect(overrun()(s, kids, plain(s, kids)).allow).toBe(Number.POSITIVE_INFINITY);
  });

  it('chains strategies, stopping once the children fit', () => {
    const s = span(100);
    const kids = [kid(100, { faster: 2, ballast: true }), kid(100, { faster: 2, ballast: true })];
    const p = pipe(condense(), shed())(s, kids, rescale(s, kids, plain(s, kids)));
    expect(p.skip).toEqual([false, false]);
    expect(layout(s, kids, p).length).toBeCloseTo(100);
  });

  it('lenient gives every way before it overruns', () => {
    const s = span(100);
    const kids = [kid(400, { faster: 2 })];
    const p = lax({ cap: 2 })(s, kids, rescale(s, kids, plain(s, kids)));
    expect(p.rate[0]).toBe(2);
    expect(p.allow).toBe(100);
  });
});

describe('settle', () => {
  it('fits an unbounded faster hint to a sub-millisecond budget', () => {
    const s = span(0.5);
    const kids = [kid(100, { faster: Infinity })];
    const { plan, fell } = settle(s, kids, defaultFit, 'instant');
    expect(fell).toBe(false);
    expect(plan.rate[0]).toBeCloseTo(200);
    expect(plan.skip).toEqual([false]);
  });

  it.each([
    ['together', [kid(100), kid(200, { faster: Infinity })], 2],
    ['together', [kid(100), kid(200, { faster: Infinity }), kid(5000, { faster: Infinity })], 50],
    ['stagger', [kid(200, { faster: Infinity }), kid(75, { floor: 25 })], 4],
  ] as const)(
    'speeds up just enough beside a child that fills the budget alone, %s',
    (order, kids, rate) => {
      const { plan, fell } = settle(span(100, { order }), kids, defaultFit, 'instant');
      expect(fell).toBe(false);
      expect(Math.max(...plan.rate)).toBeCloseTo(rate, 6);
    },
  );

  it('keeps a modest rate where a queue meets its budget only at an endless one', () => {
    const kids = [kid(100), kid(100, { faster: Infinity })];
    const { plan, fell } = settle(span(100), kids, defaultFit, 'overrun');
    expect(fell).toBe(true);
    expect(plan.rate[1]).toBeLessThan(1000);
  });

  it('allows a paused predecessor and a finite child to start together', () => {
    const s = span(Infinity, { order: 'together' });
    const kids = [kid(Infinity), kid(100)];
    const { plan } = settle(s, kids, defaultFit, 'instant');
    expect(layout(s, kids, plan)).toEqual({ at: [0, 0], length: Infinity });
  });

  it('allows cap 1 without a budget and cap Infinity with a zero budget', () => {
    const kids = [kid(100)];
    expect(settle(span(Infinity), kids, overrun({ cap: 1 }), 'instant').fell).toBe(false);
    expect(settle(span(0), kids, overrun({ cap: Infinity }), 'instant').fell).toBe(false);
  });

  it('collapses the children weaker than the span when nothing else fits', () => {
    const s = span(100);
    const kids = [kid(300), kid(300, { priority: 'required' })];
    const { plan, fell } = settle(s, kids, defaultFit, 'instant');
    expect(fell).toBe(true);
    expect(plan.skip).toEqual([true, false]);
  });

  it('runs long instead under overrun, or for a weak span, saying so only for the first', () => {
    const kids = [kid(300)];
    expect(settle(span(100), kids, defaultFit, 'overrun')).toMatchObject({
      fell: true,
      plan: { skip: [false] },
    });
    expect(settle(span(100, { priority: 'weak' }), kids, defaultFit, 'instant')).toMatchObject({
      fell: false,
      plan: { skip: [false] },
    });
  });

  it('leaves children that fit alone', () => {
    expect(settle(span(500), [kid(100), kid(100)], defaultFit, 'instant').fell).toBe(false);
  });
});

describe('a child with no time left, free to play slower without end', () => {
  it('keeps its rate while the others slow to fill the budget', () => {
    const s = span(1000, { priority: 'weak', share: 0 });
    const kids = [kid(0, { slower: Number.POSITIVE_INFINITY }), kid(100, { slower: 4 })];
    const plan = rescale(s, kids, plain(s, kids));
    expect(plan.rate[0]).toBe(1);
    expect(plan.rate[1]).toBeCloseTo(0.25, 9);
    const laid = layout(s, kids, plan);
    expect(laid.at.every(Number.isFinite)).toBe(true);
    expect(laid.length).toBeCloseTo(400, 6);
  });
});

describe('children free to play faster without end, in a span nothing fits', () => {
  it('play as fast as still shortens it, at a finite rate', () => {
    const s = span(500, { priority: 'weak', order: 'queue', share: 0 });
    const inf = Number.POSITIVE_INFINITY;
    const kids = [kid(300, { faster: inf }), kid(300, { faster: inf, floor: 800 })];
    const plan = rescale(s, kids, plain(s, kids));
    expect(plan.rate.every(Number.isFinite)).toBe(true);
    const fastest = layout(s, kids, { ...plan, rate: [inf, inf] }).length;
    expect(layout(s, kids, plan).length).toBeLessThanOrEqual(fastest + 1);
  });

  it.each([
    ['fits only as the rate grows without end', 500, { floor: 500 }],
    ['has no budget', 0, {}],
  ])('play within 1 ms of the shortest layout where the span %s', (_, left, more) => {
    const s = span(left, { priority: 'weak', share: 0 });
    const kids = [kid(300, { faster: Number.POSITIVE_INFINITY, ...more })];
    const plan = rescale(s, kids, plain(s, kids));
    const fastest = layout(s, kids, { ...plan, rate: [Number.POSITIVE_INFINITY] }).length;
    expect(layout(s, kids, plan).length).toBeLessThanOrEqual(fastest + 1);
    expect(plan.rate[0]).toBeLessThan(1000);
  });
});

it('waits for a paused stagger predecessor only until it has reached the share', () => {
  const s = span(Infinity, { order: 'stagger' });
  for (const [played, start] of [
    [0, Infinity],
    [25, Infinity],
    [50, 0],
    [60, 0],
  ] as const) {
    const kids = [kid(100 - played, { played, state: 'playing' }), kid(100)];
    expect(layout(s, kids, { ...plain(s, kids), rate: [0, 1] }).at).toEqual([0, start]);
  }
  const kids = [kid(100), kid(100)];
  expect(layout(s, kids, { ...plain(s, kids), rate: [0, 1] }).at).toEqual([0, Infinity]);
});

it('uses enough finite speed for condensation to avoid a spill', () => {
  for (const order of ['queue', 'stagger'] as const) {
    const s = span(200, { order });
    const kids = [
      kid(200, { faster: Infinity }),
      kid(100, { floor: 100 }),
      kid(100, { overlap: true }),
    ];
    const { plan, fell } = settle(s, kids, defaultFit, 'instant');
    expect(fell).toBe(false);
    expect(plan.skip).toEqual([false, false, false]);
    expect(Number.isFinite(plan.rate[0])).toBe(true);
  }
});

it('sheds eligible ballast in latest start order with later claims breaking ties', () => {
  const s = span(100, { order: 'together' });
  for (const [floors, expected] of [
    [
      [80, 20],
      [true, false, false],
    ],
    [
      [80, 80],
      [true, true, false],
    ],
  ] as const) {
    const kids = [
      ...floors.map((floor) => kid(40, { ballast: true, floor })),
      kid(110, { ballast: true, canSkip: false }),
    ];
    expect(shed()(s, kids.slice(0, 2), plain(s, kids.slice(0, 2))).skip).toEqual(
      expected.slice(0, 2),
    );
    expect(shed()(s, kids, plain(s, kids)).skip[2]).toBe(false);
  }
  const tied = [
    kid(40, { floor: 80 }),
    kid(40, { floor: 80, ballast: true }),
    kid(40, { floor: 80, ballast: true }),
  ];
  const roomy = span(120, { order: 'together' });
  // The later of two equal starts sheds first when that is enough to fit.
  tied[0] = kid(20, { floor: 80 });
  tied[1] = kid(40, { floor: 80, ballast: true });
  tied[2] = kid(50, { floor: 80, ballast: true });
  expect(shed()(roomy, tied, plain(roomy, tied)).skip).toEqual([false, false, true]);
});

it('sheds a dense batch without redoing the layout for every child', () => {
  const s = span(50, { order: 'together' });
  const kids = Array.from({ length: 150_000 }, () => kid(100, { ballast: true }));
  expect(shed()(s, kids, plain(s, kids)).skip.every(Boolean)).toBe(true);
});

it('keeps an immediate jump when instant spill also skips the child', () => {
  const s = span(100, { order: 'together' });
  const kids = [kid(40, { floor: 80 }), kid(200, { priority: 'required' })];
  const { plan } = settle(
    s,
    kids,
    (_s, _kids, plan) => ({ ...plan, skip: [true, false], jump: ['now'] }),
    'instant',
  );
  expect(layout(s, kids, plan).at[0]).toBe(0);
});
