import { createHistory as tape } from '@weasel-js/history';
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

  it('finds a departed voice of a mix a seek brought back from its drop', () => {
    const t = transport({ history: { ms: 1000, tape } });
    const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
    const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
    t.sync(0);
    a.cue({ patch: part('a', 100), name: 'hit', score: 'S' });
    // Long enough that history lets the voice go, which keeps only its marks.
    for (let x = 100; x <= 2000; x += 100) t.sync(x);
    t.drop(a);
    t.sync(2100);
    t.seek(1950);
    b.cue({
      patch: part('b', 100),
      name: 'next',
      loop: true,
      score: 'T',
      anchor: { start: { after: { score: 'S', name: 'hit' } } },
    });
    t.sync(2110);
    // Mix time 100: the seek left the mix clock 150 ms behind the host's.
    expect(b.marks(-1, 1e9).find((k) => k.name === 'next' && k.mark === 'start')?.timestamp).toBe(
      250,
    );
  });
});

it('omits a dropped sibling’s score announcements', () => {
  const t = transport();
  const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
  const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
  t.sync(0);
  a.announce('beat', { score: 'S', at: 400 });
  expect(b.marks(400, 400).map(({ name }) => name)).toEqual(['beat']);
  t.drop(a);
  expect(b.marks(400, 400)).toEqual([]);
  expect(t.marks(400, 400)).toEqual([]);
});
