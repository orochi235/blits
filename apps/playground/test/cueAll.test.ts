import { compile } from '@pg/blits/compile';
import type { Composition, PatchSource } from '@pg/blits/composition';
import { FRAME } from '@pg/blits/frame';
import { describe, expect, it } from 'vitest';
import { comp, subjects, voice } from './helpers';

const blip = {
  kind: 'keys',
  period: 300,
  stops: [
    { at: 0, delta: { glow: 0 } },
    { at: 1, delta: { glow: 1 } },
  ],
} as PatchSource;

const play = (c: Composition, ms: number) => {
  const b = compile(c, subjects, { solos: true, listed: false });
  for (let t = 0; t <= ms; t += FRAME) b.transport.sync(t);
  return b;
};

describe('a blank score', () => {
  it('is kept, so a voice anchored on it finds the voice it names', () => {
    const b = play(
      comp([
        voice({ id: 'first', score: '', loop: false, patch: blip }),
        voice({
          id: 'second',
          score: '',
          loop: false,
          patch: blip,
          anchor: { start: { after: { name: 'first', score: '' } } },
        }),
      ]),
      500,
    );
    expect(b.errors).toEqual([]);
    expect(b.handles.get('second')?.state).not.toBe('pending');
  });
});
