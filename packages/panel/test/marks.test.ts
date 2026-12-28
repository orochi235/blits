import { HistoryMiss, kit, mix, patch, sum, watched } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { marksOf } from '../src/marks.js';
import { lanesOf } from '../src/ui/lanes.js';

const still = patch<unknown, { x: number }>(100, () => ({ x: 1 }), { writes: ['x'] });

function clock(kept = true) {
  const history = kept ? { ms: 20_000, tape } : undefined;
  const m = mix<unknown, { x: number }>(kit({ x: sum() }), { name: 'test-marks', history });
  const e = watched()
    .entries()
    .find((entry) => entry.mix === m);
  if (e === undefined) throw new Error('mix was not registered');
  return { m, e };
}

it('keeps history on the plot in order with upcoming reverse marks', () => {
  const { m, e } = clock();
  try {
    m.sync(0);
    m.announce('before', { at: 500 });
    m.announce('recent', { at: 900 });
    m.sync(1000);
    m.rate = -1;
    m.announce('near', { at: 1010 });
    m.announce('far', { at: 1020 });
    expect(marksOf(e, 1000).map(({ name, at }) => [name, at])).toEqual([
      ['before', 500],
      ['recent', 900],
      ['far', 980],
      ['near', 990],
    ]);
  } finally {
    m.close();
  }
});

it('shows late host marks reached by a slow ramp to a pause', () => {
  const { m, e } = clock();
  try {
    m.rate = 0.1;
    m.sync(0);
    m.ramp(0, 100_000);
    m.announce('while moving', { at: 40_000 });
    m.announce('at the stop', { at: 100_000 });
    m.announce('after stopping', { at: 110_000 });
    const marks = marksOf(e, 1000);
    expect(marks.map(({ name }) => name)).toEqual(['while moving', 'at the stop']);
    expect(marks[0]?.at).toBeCloseTo(3200, 8);
  } finally {
    m.close();
  }
});

describe('a cue canceled before it begins', () => {
  /** Each voice's stretch of the plan, by name. */
  const spans = (e: Parameters<typeof marksOf>[0], backMs: number) =>
    Object.fromEntries(
      lanesOf(marksOf(e, backMs), []).lanes.flatMap((l) =>
        l.spans.map((s) => [s.label, [s.from, s.to]]),
      ),
    );

  it('has no stretch of the plan, while a voice that began before the window keeps its own', () => {
    const { m, e } = clock();
    try {
      m.sync(0);
      const real = m.cue({ patch: still, start: 0, loop: true, name: 'real' });
      const cut = m.cue({ patch: still, start: 1900, loop: true, name: 'cut' });
      cut.fade({ at: 1850, over: 0 });
      // Starts past what the plan lists, and is canceled within it.
      const far = m.cue({ patch: still, start: 60_000, loop: true, name: 'far' });
      far.fade({ at: 5000, over: 0 });
      m.sync(1700);
      // Its cancellation still ahead: it will never start, so the mix lists no start for it.
      expect(spans(e, 1000).cut).toEqual([1850, 1850]);
      real.fade({ over: 100 });
      m.sync(1860);
      const after = {
        real: [Number.NEGATIVE_INFINITY, 1800],
        cut: [1850, 1850],
        far: [5000, 5000],
      };
      expect(spans(e, 1000)).toEqual(after);
      expect(marksOf(e, 1000).filter((k) => k.voice === cut.id && k.mark === 'end')).toHaveLength(
        1,
      );
      m.rate = -1;
      m.sync(1865);
      expect(spans(e, 1000)).toMatchObject({ real: after.real, cut: after.cut });
    } finally {
      m.close();
    }
  });

  it('is not told apart where the marks before the window are paged out', () => {
    const { m, e } = clock();
    try {
      m.sync(0);
      m.cue({ patch: still, start: 100, loop: true, name: 'cut' }).fade({ at: 50, over: 0 });
      m.sync(60);
      const marks = m.marks.bind(m);
      vi.spyOn(m, 'marks').mockImplementation((from, to) => {
        if (from === Number.NEGATIVE_INFINITY) throw new HistoryMiss('', 'mark', 0);
        return marks(from, to);
      });
      expect(spans(e, 1000)).toEqual({ cut: [Number.NEGATIVE_INFINITY, 50] });
    } finally {
      m.close();
    }
  });

  it('draws nothing of its own on a mix without history, before or after', () => {
    const { m, e } = clock(false);
    try {
      m.sync(0);
      m.cue({ patch: still, start: 100, loop: true, name: 'cut' }).fade({ at: 50, over: 0 });
      expect(spans(e, 1000)).toEqual({ cut: [50, 50] });
      m.sync(60);
      expect(spans(e, 1000)).toEqual({});
    } finally {
      m.close();
    }
  });
});

it('shows the marks a turned clock passes both ways, and every one it already played', () => {
  const { m, e } = clock();
  try {
    m.sync(0);
    m.ramp(-1, 1000);
    m.announce('back', { at: 750 });
    expect(marksOf(e, 1000).map(({ name, at }) => [name, at])).toEqual([['back', 187.5]]);
  } finally {
    m.close();
  }
});

it('lists the marks of a copy of blits that does not place them itself', () => {
  const { m, e } = clock();
  const old = Object.create(e, { marks: { value: undefined } }) as typeof e;
  try {
    m.sync(0);
    m.rate = 2;
    m.announce('played', { at: 40 });
    m.sync(100);
    m.announce('ahead', { at: 150 });
    const names = () => marksOf(old, 1000).map(({ name, at }) => [name, at]);
    expect(names()).toEqual([
      ['played', 80],
      ['ahead', 300],
    ]);
    m.rate = 0;
    expect(names()).toEqual([['played', 80]]);
  } finally {
    m.close();
  }
});

describe('a copy of blits that does not place marks itself lists what one that does lists', () => {
  const cases: Record<string, (m: ReturnType<typeof clock>['m']) => void> = {
    'on a ramp to a stop': (m) => {
      m.ramp(0, 2000);
      m.announce('ahead', { at: 1500 });
      m.announce('never', { at: 9000 });
    },
    'running back': (m) => {
      m.rate = -1;
      m.announce('ahead', { at: 1010 });
    },
    'on a ramp through 0': (m) => {
      m.ramp(-1, 1000);
      m.announce('out', { at: 1200 });
      m.announce('back', { at: 1900 });
    },
    paused: (m) => {
      m.rate = 0;
      m.announce('never', { at: 1010 });
    },
  };
  it.each(Object.entries(cases))('%s', (_, turn) => {
    const { m, e } = clock();
    const old = Object.create(e, { marks: { value: undefined } }) as typeof e;
    try {
      m.sync(0);
      m.cue({ patch: still, start: 300, name: 'v' });
      m.announce('early', { at: 500 });
      m.announce('late', { at: 900 });
      m.sync(1000);
      turn(m);
      const listed = marksOf(old, 1000).map(({ name, mark, at }) => [name, mark, at]);
      const placed = marksOf(e, 1000).map(({ name, mark, at }) => [name, mark, at]);
      expect(listed).toEqual(placed);
      expect(placed.length).toBeGreaterThan(3);
    } finally {
      m.close();
    }
  });
});
