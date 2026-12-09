import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { scored, scoredGone } from '../../../src/engine/marks/scored.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { type Transport, transport } from '../../../src/engine/time/transport/transport.js';
import { K, type Pose, part, type Row } from '../../arc-fixtures.js';

describe('a score anchor across mixes', () => {
  it('only hears announcements across mixes when the query explicitly names the score', () => {
    const t = transport();
    const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
    const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
    t.sync(0);
    b.announce('ready', { score: 'scene', at: 30 });
    const local = a.cue({
      patch: part('a', 100),
      score: 'scene',
      anchor: { start: { with: 'ready' } },
    });
    const shared = a.cue({
      patch: part('b', 100),
      score: 'scene',
      anchor: { start: { with: { score: 'scene', name: 'ready' } } },
    });
    t.sync(40);
    expect(local.state).toBe('pending');
    expect(shared.state).toBe('live');
    a.announce('ready', { score: 'scene', at: 60 });
    t.sync(70);
    expect(local.state).toBe('live');
  });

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

it('releases score membership when rewind parks the last voice, and restores it on replay', () => {
  const t = transport({ history: { ms: 1000, tape } }) as Transport;
  const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
  t.sync(0);
  a.cue({ patch: part('a', 100), score: 'kept' });
  t.sync(100);
  a.cue({ patch: part('b', 100), score: 'later' });
  t.sync(300);
  expect(t.holders.get('later')).toEqual([a]);
  t.seek(50);
  expect(t.holders.has('later')).toBe(false);
  expect(t.holders.get('kept')).toEqual([a]);
  t.seek(300);
  expect(t.holders.get('later')).toEqual([a]);
});

it('releases old score indexes after a rewind while departures keep the score', () => {
  const t = transport({ history: { ms: 1000, tape } }) as Transport;
  const a = mix<Row, Pose>(K, { transport: t }) as Mixer<Row, Pose>;
  t.sync(0);
  a.cue({ patch: part('first', 100), name: 'first', score: 'scene' });
  for (let tm = 100; tm <= 2000; tm += 100) t.sync(tm);
  a.cue({ patch: part('later', 10), name: 'later', score: 'scene' });
  a.cue({ patch: part('live', 100), name: 'live', score: 'scene', loop: true });
  t.sync(2100);
  expect(a.departed.hasScore('scene')).toBe(true);
  expect(scored(a, 'scene').size).toBe(1);
  expect(scoredGone(a, 'scene')).toHaveLength(1);
  t.seek(1950);
  expect(t.holders.get('scene')).toEqual([a]);
  expect(a.scored.by.has('scene')).toBe(false);
  expect(a.scored.goneBy.has('scene')).toBe(false);
});
