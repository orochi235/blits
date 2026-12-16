import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../../../src/engine/mix/mixer.js';
import { noteSent, sift } from '../../../src/engine/mix/sent-frames.js';
import { kit, mix, patch, sum } from '../../../src/index.js';

describe('the frames events were sent in', () => {
  it('keeps one entry for all a frame sends', () => {
    interface P {
      x: number;
    }
    const m = mix<{ i: number }, P>(kit<P>({ x: sum() }), {
      stepMs: 5,
      history: { ms: 1000, tape: createHistory },
    });
    m.cue({
      patch: patch<{ i: number }, P, { n: number }>(0, (_p, _s, st) => ({ x: st.state.n }), {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (st, _dt, _s, setting) => setting.send(++st.n),
      }),
      loop: true,
    });
    const subjects = Array.from({ length: 50 }, (_, i) => ({ i }));
    for (const t of [0, 20, 40]) {
      m.sync(t);
      for (const s of subjects) m.probe(s);
    }
    const { sent, sentIn } = m as unknown as Mixer<{ i: number }, P>;
    expect(sent.length).toBeGreaterThanOrEqual(400);
    // An index and a frame for each run.
    expect(sentIn.length).toBeLessThanOrEqual(6);
  });

  it('keeps and lets go of events as a frame beside each one would', () => {
    let a = 7;
    const r = (n: number) => {
      a = (Math.imul(a, 1103515245) + 12345) >>> 0;
      return (a >>> 8) % n;
    };
    for (let trial = 0; trial < 300; trial++) {
      const sent: number[] = [];
      const runs: number[] = [];
      let want: [number, number][] = [];
      for (let op = 0; op < 12; op++) {
        for (let k = r(6); k > 0; k--) {
          const frame = r(3) * (1 + op);
          noteSent(runs, sent.length, frame);
          sent.push(op * 10 + k);
          want.push([op * 10 + k, frame]);
        }
        const keep = r(2) === 0 ? (_e: number, f: number) => f <= op : (e: number) => e % 3 !== 0;
        const gone: number[] = [];
        sift(sent, runs, (e, f) => {
          const kept = keep(e, f);
          if (!kept) gone.push(e);
          return kept;
        });
        expect(gone).toEqual(want.filter(([e, f]) => !keep(e, f)).map(([e]) => e));
        want = want.filter(([e, f]) => keep(e, f));
        const seen: [number, number][] = [];
        sift(sent, runs, (e, f) => seen.push([e, f]) > 0);
        expect(seen).toEqual(want);
      }
    }
  });
});
