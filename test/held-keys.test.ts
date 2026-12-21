import { describe, expect, it } from 'vitest';
import { kit, mix, patch, sum } from '../src/index.js';
import { memoryStore } from './store.js';

// What a voice holds for a subject under a store, when the host's `keyOf` fails.

interface P {
  x: number;
}
interface Dot {
  id?: string;
}

describe('a subject met under a store', () => {
  it('records nothing for a rejected subject whose key lookup throws, so a retry asks again', () => {
    let asked = 0;
    let reaches = false;
    const m = mix<Dot, P>(kit<P>({ x: sum() }), {
      history: { ms: 1000, store: memoryStore() },
      keyOf: (d) => {
        if (d.id === undefined) throw new Error('not registered yet');
        return d.id;
      },
    });
    m.cue({
      patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }),
      target: () => {
        asked++;
        return reaches;
      },
    });
    m.sync(0);
    const dot: Dot = {};
    expect(() => m.probe(dot)).toThrow(/not registered/);
    dot.id = 'a';
    reaches = true;
    expect(m.probe(dot).x).toBe(1);
    expect(asked).toBe(2);
  });
});
