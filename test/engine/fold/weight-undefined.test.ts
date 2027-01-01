import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import type { Signal } from '../../../src/index.js';
import { input, kit, level, mix, patch, sum } from '../../../src/index.js';

// Plain JavaScript can return nothing from a weight, which is a weight of 0 and not a read to make again.
const one = patch<string, { g: number }>(100, () => ({ g: 1 }), { writes: ['g'] });
const scene = (lanes = true) => {
  const m = mix<string, { g: number }>(kit({ g: sum() }), {
    lanes,
    history: { ms: 1e5, tape: createHistory, inputs: true },
  });
  m.place('a');
  m.put('a', 0, 0);
  return m;
};

it('reads a recorded weight that returned nothing as it was, not from the inputs now', () => {
  const m = scene();
  const on = level(0);
  const near = m.around({ x: 0, y: 0, r: 4 });
  const weight = ((s, x) => (on(s, x) * near(s, x) > 0.5 ? 1 : undefined)) as Signal<string>;
  m.cue({ patch: one, loop: true, weight: input(weight, [near, on]) });
  for (const t of [0, 10]) {
    m.sync(t);
    m.probe('a');
  }
  m.sync(20);
  on.set(1);
  expect(m.probe('a').g).toBe(1);
  expect(m.project(0).probe('a').g).toBe(0);
});

it.each([
  [undefined, true],
  [undefined, false],
  [null, true],
  [null, false],
])('calls a recorded weight that returns %s once a read, lanes %s', (nothing, lanes) => {
  const m = scene(lanes);
  const near = m.around({ x: 0, y: 0, r: 4 });
  const on = level(0);
  let calls = 0;
  const weight = ((s, x) => {
    on(s, x);
    near(s, x);
    calls++;
    return nothing as unknown as number;
  }) satisfies Signal<string>;
  m.cue({ patch: one, loop: true, weight: input(weight, [near, on]) });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    const before = calls;
    expect(m.probe('a').g).toBe(0);
    expect(calls - before).toBe(1);
  }
});
