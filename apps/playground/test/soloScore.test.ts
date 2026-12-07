import { compile } from '@pg/blits/compile';
import { FRAME } from '@pg/blits/frame';
import { describe, expect, it } from 'vitest';
import { comp, subjects, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };

describe('solo mixes', () => {
  it('answer a query naming a score from their own voices, not the full mix’s or another solo’s', () => {
    const c = comp([
      voice({ id: 'hit', patch: keys, loop: false, score: 'drums' }),
      voice({
        id: 'x',
        patch: keys,
        anchor: { start: { after: { name: 'hit', score: 'drums' } } },
      }),
    ]);
    const built = compile(c, subjects, { solos: true });
    built.transport.sync(0);
    built.handles.get('hit')?.fade({ over: 50 });
    for (let t = FRAME; t <= 300; t += FRAME) built.transport.sync(t);
    expect(built.handles.get('x')?.state).toBe('live');
    expect(built.soloVoices.get('x')?.handles.get('x')?.state).toBe('pending');
  });
});
