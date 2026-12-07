import { describe, expect, it } from 'vitest';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import { K, type Pose, part, type Row } from '../../arc-fixtures.js';

describe('a score anchor across mixes', () => {
  it('finds a departed voice after another query on its score found nothing', () => {
    const t = transport();
    const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
    const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
    t.sync(0);
    a.cue({ patch: part('a', 100), name: 'hit', score: 'S' });
    t.sync(300);
    b.cue({
      patch: part('b', 100),
      score: 'T',
      anchor: { start: { after: { score: 'S', name: 'other' } } },
    });
    t.sync(310);
    b.cue({
      patch: part('b', 100),
      name: 'next',
      loop: true,
      score: 'T',
      anchor: { start: { after: { score: 'S', name: 'hit' } } },
    });
    t.sync(320);
    expect(b.marks(-1, 1e9).find((k) => k.name === 'next' && k.mark === 'start')?.timestamp).toBe(
      100,
    );
  });
});
