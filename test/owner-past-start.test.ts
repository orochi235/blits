import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { mix, type Patch, sum } from '../src/index.js';

const on = (duration = 400): Patch<number, { x: number }> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  at: () => ({ x: 1 }),
});

describe.each([false, true])('an endless voice cued backward (history %s)', (history) => {
  // The outer owner runs back past the inner one's start at 400, behind which nothing it holds reads a time.
  const under = (rate: number) => {
    const m = mix<number, { x: number }>(
      { x: sum() },
      history ? { history: { ms: 1e5, tape: createHistory } } : {},
    );
    const outer = m.owns({ rate: -1, seek: 600 });
    const inner = m.owns({ owner: outer, start: 200, rate, seek: 1000 });
    m.cue({ owner: outer, patch: { ...on(0), at: () => ({ x: 0 }) }, start: -5000 });
    const h = m.cue({ owner: inner, patch: on(), rate: -1, loop: true });
    const seen = [0, 200, 390, 410, 600].map((t) => {
      m.sync(t);
      return m.probe(0).x;
    });
    return { m, h, inner, outer, seen };
  };

  it('shows nothing once its owner’s owner runs back past that owner’s start', () => {
    expect(under(1).seen).toEqual([1, 1, 1, 0, 0]);
    expect(under(-1).seen).toEqual([1, 1, 1, 0, 0]);
  });

  it('shows again once that owner’s clock is past its start again', () => {
    const { m, outer } = under(1);
    outer.rate = 1;
    m.sync(700);
    expect(m.probe(0).x).toBe(0);
    m.sync(1100);
    expect(m.probe(0).x).toBe(1);
  });

  it('leaves where its own clock runs back, as one with a first pass does', () => {
    const { h } = under(-1);
    if (!history) expect(h.state).toBe('done');
  });
});
