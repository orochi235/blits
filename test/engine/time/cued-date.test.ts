import { expect, it } from 'vitest';
import { kit, mix, patch, sum } from '../../../src/index.js';

it('a child cued at what its owner reads counts from its cue, however that time rounds', () => {
  const late: string[] = [];
  for (const rate of [0.5, 1, 2, 3])
    for (const step of [16.7, 33.4, 0.1]) {
      const m = mix<object, { y: number }>(kit<{ y: number }>({ y: sum() }));
      const subject = {};
      m.sync(0);
      const owner = m.owns({});
      owner.rate = rate;
      let t = 0;
      for (let i = 0; i < 40; i++) {
        t += step;
        m.sync(t);
        m.cue({
          patch: patch<object, { y: number }, { n: number }>(
            0,
            (_u, _s, { state }) => ({ y: state.n }),
            {
              writes: ['y'],
              state: () => ({ n: 0 }),
              step: (s, dt) => {
                s.n += dt;
              },
            },
          ),
          owner,
        });
        // Each was probed in its own frame, so a child's ms is the time since its cue.
        let since = 0;
        for (let k = 0; k <= i; k++) since += (i - k) * step;
        const { y } = m.probe(subject);
        if (Math.abs(y - since) > 1e-3) late.push(`rate ${rate}, step ${step}, cue ${i}: ${y}`);
      }
    }
  expect(late).toEqual([]);
});

it('a child cued under an owner that stopped fades in, however the time it stopped at rounds', () => {
  let seed = 7;
  const among = (xs: readonly number[]) => {
    seed = (seed * 48271) % 2147483647;
    return xs[Math.floor((seed / 2147483647) * xs.length)] as number;
  };
  const missing: string[] = [];
  for (let scene = 0; scene < 300; scene++) {
    const m = mix<object, { y: number }>(kit<{ y: number }>({ y: sum() }));
    m.sync(0);
    const outer = m.owns({});
    let t = 5.3;
    m.sync(t);
    const inner = m.owns({ owner: outer });
    const [slow, fast] = [among([0.5, 2, 3]), among([1, 2, 3])];
    for (let i = 0; i < 20; i++) {
      t += among([1, 8, 16.7, 33, 120]);
      m.sync(t);
      if (i === 3) outer.rate = slow;
      if (i === 9) inner.rate = fast;
      if (i === 15) outer.rate = 0;
    }
    m.cue({
      owner: inner,
      patch: patch(0, () => ({ y: 1 }), { writes: ['y'] }),
      fade: { in: 5 },
    });
    m.sync(t + 10);
    if (m.probe({}).y !== 1) missing.push(`scene ${scene}: rates ${slow} and ${fast}`);
  }
  expect(missing).toEqual([]);
});
