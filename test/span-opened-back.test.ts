import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { mix, type Patch, sum } from '../src/index.js';

type Pose = { x: number; y: number };
const on = (channel: keyof Pose, duration: number): Patch<number, Pose> => ({
  form: 'fn',
  duration,
  writes: [channel],
  at: () => ({ [channel]: 1 }),
});

/** When each child of an owner from `start` 100, 400 ms then 300, shows, under one that opens at `seek` running back. */
function shown(kind: 'span' | 'owner', history: boolean, seek: number, budget: number | undefined) {
  const m = mix<number, Pose>(
    { x: sum(), y: sum() },
    history ? { history: { ms: 1e5, tape: createHistory } } : {},
  );
  const outer = m.owns({ rate: -1, seek });
  const at = { owner: outer, start: 100 };
  const inner = kind === 'span' ? m.span({ ...at, duration: budget }) : m.owns(at);
  m.cue({ owner: inner, patch: on('x', 400) });
  m.cue({ owner: inner, patch: on('y', 300), ...(kind === 'span' ? {} : { start: 400 }) });
  const out: Record<keyof Pose, number[]> = { x: [], y: [] };
  for (let t = 0; t <= 2000; t += 10) {
    m.sync(t);
    const pose = m.probe(0);
    for (const k of ['x', 'y'] as const) if (pose[k] !== 0) out[k].push(t);
  }
  return [out.x[0], out.x.at(-1), out.y[0], out.y.at(-1)];
}

describe.each([false, true])('a span opened by an owner running back (history %s)', (history) => {
  // Its clock opens inside the second child's passes, at its budget, and past it.
  it.each([600, 750, 800, 900, 1500])(
    'from %s plays its children as a plain owner does',
    (seek) => {
      const plain = shown('owner', history, seek, undefined);
      expect(plain.every((t) => t !== undefined)).toBe(true);
      expect(shown('span', history, seek, 700)).toEqual(plain);
      expect(shown('span', history, seek, undefined)).toEqual(plain);
    },
  );

  it('never plays a child its fit skipped', () => {
    const m = mix<number, Pose>(
      { x: sum(), y: sum() },
      history ? { history: { ms: 1e5, tape: createHistory } } : {},
    );
    const owner = m.span({ owner: m.owns({ rate: -1, seek: 1000 }), start: 100, duration: 500 });
    m.cue({ owner, patch: on('x', 400) });
    const shed = m.cue({ owner, patch: on('y', 300), ballast: true });
    expect(m.timing(shed).skipped).toBe(true);
    for (let t = 0; t <= 1500; t += 10) {
      m.sync(t);
      expect(m.probe(0)).toEqual({ x: t >= 500 && t < 900 ? 1 : 0, y: 0 });
    }
  });

  it.each([
    ['opened by an owner running back', undefined],
    ['turned back by its owner', 'outer'],
    ['turned back itself', 'span'],
  ] as const)('%s never pulls in a child it has yet to come to', (_, turned) => {
    for (const duration of [undefined, 900]) {
      const m = mix<number, Pose>(
        { x: sum(), y: sum() },
        history ? { history: { ms: 1e5, tape: createHistory } } : {},
      );
      const outer = m.owns(turned === undefined ? { rate: -1, seek: 350 } : {});
      const owner = m.span({ owner: outer, duration });
      m.cue({ owner, patch: on('x', 200) });
      // Staggered, it leaves a gap before the last, which starts at 450.
      m.cue({ owner, patch: on('x', 200), subjects: [0], stagger: () => 50 });
      m.cue({ owner, patch: on('y', 200) });
      for (let t = 0; t <= 1500; t += 5) {
        if (t === 350 && turned !== undefined) (turned === 'span' ? owner : outer).rate = -1;
        m.sync(t);
        expect(m.probe(0).y, `at ${t}, budget ${duration}`).toBe(0);
      }
    }
  });
});
