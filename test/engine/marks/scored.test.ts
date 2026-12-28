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

describe('an anchor on a mark another mix announced', () => {
  const ready = { score: 'S', name: 'ready' };
  /** `a` announced a mark at 200, and is dropped at 100 unless `cueFirst` has `b` cue on it before. */
  function dropped(cueFirst: boolean) {
    const t = transport({ history: { ms: 1000, tape } });
    const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
    const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
    const cue = () =>
      b.cue({ patch: part('b', 100), name: 'on', anchor: { start: { with: ready } } });
    t.sync(0);
    a.announce('ready', { score: 'S', at: 200 });
    const early = cueFirst ? cue() : undefined;
    t.sync(50);
    t.sync(100);
    t.drop(a);
    return { t, b, cue, early };
  }
  const startOf = (b: Mixer<Row, Pose>) =>
    b.marks(-1, 1e9).find((k) => k.name === 'on' && k.mark === 'start')?.timestamp;

  it('waits when cued after that mix is dropped, until another mark answers', () => {
    const { t, b, cue } = dropped(false);
    const late = cue();
    expect(startOf(b as Mixer<Row, Pose>)).toBeUndefined();
    expect(b.project(250).probe({ id: 'r' })).toEqual(b.probe({ id: 'r' }));
    t.sync(250);
    expect(late.state).toBe('pending');
    t.announce('ready', { score: 'S', at: 300 });
    t.sync(310);
    expect(late.state).toBe('live');
  });

  it('keeps the time it had when placed before the drop', () => {
    const { t, b, early } = dropped(true);
    t.sync(150);
    expect(startOf(b as Mixer<Row, Pose>)).toBe(200);
    t.sync(210);
    expect(early?.state).toBe('live');
  });

  it('answers again on a seek back to before the drop', () => {
    const { t, b, cue } = dropped(false);
    t.sync(150);
    t.seek(50);
    cue();
    // The seek left the mix clock 100 ms behind the host's.
    expect(startOf(b as Mixer<Row, Pose>)).toBe(300);
    expect(b.project(250).probe({ id: 'r' })).not.toEqual(b.probe({ id: 'r' }));
  });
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
  a.cue({ patch: part('a', 100), name: 'first', score: 'scene' });
  for (let tm = 100; tm <= 2000; tm += 100) t.sync(tm);
  a.cue({ patch: part('a', 10), name: 'later', score: 'scene' });
  a.cue({ patch: part('a', 100), name: 'live', score: 'scene', loop: true });
  t.sync(2100);
  expect(a.departed.hasScore('scene')).toBe(true);
  expect(scored(a, 'scene').size).toBe(1);
  expect(scoredGone(a, 'scene')).toHaveLength(1);
  t.seek(1950);
  expect(t.holders.get('scene')).toEqual([a]);
  expect(a.scored.by.has('scene')).toBe(false);
  expect(a.scored.goneBy.has('scene')).toBe(false);
});

it('holds a child of a paused owner until its absolute announcement', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ patch: part('a', 1000), owner, loop: true });
  m.sync(200);
  owner.rate = 0;
  m.announce('beat', { score: 'music', at: 400 });
  const child = m.cue({
    patch: part('b', 100),
    owner,
    name: 'child',
    anchor: { start: { with: { score: 'music', name: 'beat' } } },
  });
  m.sync(250);
  expect(child.state).toBe('pending');
  m.sync(400);
  expect(child.state).toBe('live');
  expect(m.marks(0, 1000).find((m) => m.name === 'child' && m.mark === 'start')?.timestamp).toBe(
    400,
  );
});

it('places a child fade on the extended clock before its owner opens', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const owner = m.owns({ start: 1000 });
  const child = m.cue({
    patch: part('a', 300),
    owner,
    fade: { in: 100 },
    anchor: { in: 50 },
  });
  m.sync(1010);
  expect(child.state).toBe('live');
});

it('keeps an unknown anchored start pending until its end can be clamped', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const child = m.cue({
    patch: part('a', 300),
    name: 'child',
    anchor: { start: { with: 'go' }, end: 200 },
  });
  m.sync(250);
  expect(child.state).toBe('pending');
  m.announce('go', { at: 400 });
  m.sync(399);
  expect(
    m
      .marks(0, 500)
      .filter((m) => m.name === 'child')
      .map((m) => m.timestamp),
  ).toContain(400);
  m.sync(400);
  expect(child.state).toBe('done');
});

it('uses the known member of an unresolved all branch to bound an any join', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.announce('first', { at: 100 });
  m.announce('late', { at: 1000 });
  m.cue({
    patch: part('a', 100),
    name: 'child',
    anchor: {
      start: {
        any: [{ with: 'first' }, { all: [{ with: 'late' }, { with: 'unknown' }] }],
      },
    },
  });
  expect(m.marks(0, 101).find((m) => m.name === 'child' && m.mark === 'start')?.timestamp).toBe(
    100,
  );
});

for (const reverse of [false, true]) {
  it(`places first-frame pins before followers, reversed members ${reverse}`, () => {
    const t = transport();
    const first = mix<Row, Pose>(K, { transport: t });
    const second = mix<Row, Pose>(K, { transport: t });
    const [a, b] = reverse ? [second, first] : [first, second];
    t.rate = 2;
    b.cue({ patch: part('a', 1000), name: 'source', score: 'S', start: 75 });
    const follower = a.cue({
      patch: part('b', 1000),
      anchor: { start: { of: { score: 'S', name: 'source' }, mark: 'start' } },
    });
    t.sync(100);
    expect(follower.elapsed).toBe(50);
  });

  it(`settles an anchor chain across mixes before any visit, reversed members ${reverse}`, () => {
    const t = transport({ history: { ms: 1000, tape } });
    const first = mix<Row, Pose>(K, { transport: t });
    const second = mix<Row, Pose>(K, { transport: t, grid: 10 });
    const [a, b] = reverse ? [second, first] : [first, second];
    t.sync(0);
    const cue = (m: typeof a, name: string, target: string, announced = false) =>
      m.cue({
        patch: part('a', 1000),
        name,
        score: 'S',
        anchor: {
          start: announced
            ? { with: { score: 'S', name: target } }
            : { of: { score: 'S', name: target }, mark: 'start' },
        },
      });
    const follower = cue(a, 'follower', 'middle');
    cue(b, 'middle', 'source');
    cue(a, 'source', 'ready', true);
    t.announce('ready', { score: 'S', at: 30 });
    expect(a.timing(follower).shows?.from).toBe(30);
    t.sync(40);
    expect(follower.elapsed).toBe(10);
    t.seek(0);
    t.seek(40);
    expect(follower.elapsed).toBe(10);
  });
}
