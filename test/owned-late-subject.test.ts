import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { mix, type Patch, sum } from '../src/index.js';

const on = (duration: number, x = 1): Patch<number, { x: number }> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  at: () => ({ x }),
});
const FRAMES = Array.from({ length: 50 }, (_, i) => i * 20);

describe.each(['span', 'owner'] as const)(
  'a child of a %s past its passes as it starts',
  (kind) => {
    const play = (history: boolean, at: readonly number[] = FRAMES) => {
      const m = mix<number, { x: number }>(
        { x: sum() },
        history ? { history: { ms: 1e5, tape: createHistory } } : {},
      );
      const owner = kind === 'span' ? m.span({ duration: 1000 }) : m.owns({});
      // Sought past its one pass, with subjects staggered past that which it doesn't name.
      const h = m.cue({ owner, patch: on(200), seek: 250, stagger: (s) => s * 200 });
      m.cue({ owner, patch: on(900, 0) });
      const seen = at.map((t) => {
        m.sync(t);
        return [0, 1, 2].map((s) => m.probe(s).x).join('');
      });
      return { m, h, seen };
    };

    it('shows nobody, under history or not', () => {
      const none = FRAMES.map(() => '000');
      expect(play(false).seen).toEqual(none);
      expect(play(true).seen).toEqual(none);
    });

    it('still comes back under history where a seek takes it into its passes', () => {
      const { m, h } = play(true, [0, 20, 40]);
      h.seek(100);
      m.sync(60);
      expect([0, 1, 2].map((s) => m.probe(s).x)).toEqual([1, 0, 0]);
      m.sync(260);
      // Awake again, it plays on for everyone it has met.
      expect([0, 1, 2].map((s) => m.probe(s).x)).toEqual([1, 1, 0]);
    });
  },
);
