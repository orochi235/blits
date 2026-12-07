import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Handle, Mix } from '../../../../src/types.js';
import { spring } from '../../../../src/values/motion/motion.js';
import { memoryStore } from '../../../store.js';

interface P {
  x: number;
}
const K = kit<P>({ x: sum() });

type Scene<S> = (m: Mix<S, P>, t: number, h: Handle<S>) => void;

/**
 * Plays a spring on `subject` through `scene` to 1200 with 100 ms of memory and a store, then seeks
 * back to `t`: what the seek shows, and what play showed then.
 */
async function back<S extends string | number>(
  subject: S,
  scene: Scene<S>,
  t: number,
  opts: { rate?: number } = {},
): Promise<[number, number | undefined]> {
  const m = mix<S, P>(K, {
    history: { ms: 100, every: 50, tape, store: memoryStore() },
    keyOf: (s: S) => s,
  });
  const seen = new Map<number, number>();
  let h: Handle<S> | undefined;
  for (let f = 0; f <= 1200; f += 16) {
    m.sync(f);
    if (f === 0)
      h = m.cue({ patch: spring<S, P>('x', { from: 1, to: 2 }), subjects: [subject], ...opts });
    seen.set(f, m.probe(subject).x);
    scene(m, f, h as Handle<S>);
  }
  await m.prepare(t);
  m.seek(t);
  return [m.probe(subject).x, seen.get(t)];
}

describe('a motion subject sought back past memory', () => {
  it('keeps both lives of a subject dropped twice in one frame', async () => {
    const [shown, played] = await back(
      'a',
      (m, t, h) => {
        if (t === 16) h.set('a', 5);
        if (t === 48) {
          m.drop('a');
          h.set('a', 9);
          m.drop('a');
        }
        if (t === 160) m.drop('a');
      },
      32,
    );
    expect(shown).toBe(played);
  });
});
