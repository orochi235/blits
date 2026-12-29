import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Row {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const hold = (ms: number) => patch<Row, Pose>(ms, () => ({ x: 1 }), { writes: ['x'] });
type M = ReturnType<typeof mix<Row, Pose>>;
const startOf = (m: M, id: number) =>
  (m as unknown as { cued: { id: number; start: number }[] }).cued.find((v) => v.id === id)?.start;

// docs/schema.html, Placement: "A voice whose anchor has no answer yet waits pending."
describe('an anchored voice whose target has no time now', () => {
  it('waits again where its query now picks a voice still unplaced', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: hold(100), name: 'beat', start: 500, loop: false });
    const f = m.cue({ patch: hold(100), loop: false, anchor: { start: { with: 'beat' } } });
    m.sync(100);
    m.cue({ patch: hold(100), name: 'beat', loop: false, anchor: { start: { with: 'reply' } } });
    m.sync(200);
    m.sync(600);
    expect(f.state).toBe('pending');
  });

  it('holds off its fade where its target pauses before reaching the mark', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const one = m.cue({ patch: hold(100), name: 'one', loop: false, start: 0 });
    const bed = m.cue({ patch: hold(100), loop: true, anchor: { out: { after: 'one' } } });
    m.sync(50);
    one.rate = 0;
    m.sync(60);
    m.sync(150);
    expect(bed.state).toBe('live');
  });

  it('waits again where its host-time start is one a ramp to rest never reaches', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const v = m.cue({ patch: hold(100), loop: false, anchor: { start: 150 } });
    m.sync(25);
    m.ramp(0, 100);
    m.sync(30);
    expect(startOf(m, v.id)).toBe(Number.POSITIVE_INFINITY);
  });

  it('discards a join answer learned only on the old branch', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const follower = m.cue({
      patch: hold(100),
      anchor: { start: { all: [{ with: 'A' }, { with: 'B' }] } },
    });
    m.sync(50);
    m.sync(100);
    m.cue({ patch: hold(100), name: 'A', start: 500 });
    m.sync(200);
    expect(startOf(m, follower.id)).toBe(Infinity);
    m.seek(50);
    m.announce('B', { at: 300 });
    m.sync(700);
    expect(follower.state).toBe('pending');
    expect(startOf(m, follower.id)).toBe(Infinity);
  });

  it('keeps an all join waiting on a member whose target is still there but unknown', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const a = m.cue({ patch: hold(100), name: 'A', loop: false, start: 0 });
    const b = m.cue({
      patch: hold(100),
      loop: false,
      anchor: { start: { all: [{ after: 'A' }, { with: 'go' }] } },
    });
    m.sync(50);
    a.rate = 0;
    m.announce('go', { at: 80 });
    m.sync(90);
    m.sync(120);
    expect(b.state).toBe('pending');
  });
});

// docs/schema.html, MixOptions.reduce: under reduced motion fades snap, so a voice is in at its start.
describe('an anchor on a gone voice under reduced motion', () => {
  it('reads its in mark under the setting now, as a fresh anchor does', () => {
    let reduced = false;
    const m = mix<Row, Pose>(K, { history: { ms: 10_000, tape }, reduce: () => reduced });
    m.sync(0);
    m.cue({ patch: hold(200), name: 'lead', score: 's', fade: { in: 100 }, start: 0, loop: false });
    m.sync(300);
    const follow = () =>
      m.cue({
        patch: hold(100),
        score: 's',
        loop: false,
        anchor: { start: { of: 'lead', mark: 'in', by: 10_000 } },
      });
    const f1 = follow();
    m.sync(310);
    expect(startOf(m, f1.id)).toBe(10_100);
    reduced = true;
    const f2 = follow();
    m.sync(320);
    expect([startOf(m, f1.id), startOf(m, f2.id)]).toEqual([10_000, 10_000]);
  });
});

// docs/schema.html, Score: a query naming a score looks in every mix on the transport.
describe('a query naming a score across mixes', () => {
  it('still finds a forgotten voice after a query for another name found none', () => {
    const t = transport();
    const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
    const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
    t.sync(0);
    a.cue({ patch: hold(100), name: 'intro', score: 'show', start: 0, loop: false });
    t.sync(150);
    t.sync(160);
    b.cue({
      patch: hold(100),
      loop: false,
      anchor: { start: { with: { score: 'show', name: 'missing' } } },
    });
    t.sync(170);
    const y = b.cue({
      patch: hold(1000),
      loop: false,
      anchor: { start: { after: { score: 'show', name: 'intro' } } },
    });
    t.sync(180);
    expect(y.state).toBe('live');
  });

  it('places a follower against a source another mix repins for a rate change in the same sync', () => {
    const t = transport();
    const a = mix<Row, Pose>(K, { transport: t, name: 'a' });
    const b = mix<Row, Pose>(K, { transport: t, name: 'b' });
    t.sync(0);
    const src = b.cue({ patch: hold(1000), name: 'src', score: 'show', start: 50, loop: false });
    const f = a.cue({
      patch: hold(1000),
      loop: false,
      anchor: { start: { with: { score: 'show', name: 'src' } } },
    });
    t.rate = 2;
    t.sync(30);
    expect([src.state, f.state]).toEqual(['pending', 'pending']);
    t.sync(50);
    expect([src.state, f.state]).toEqual(['live', 'live']);
  });
});

// types/place.ts, Query: `next` picks "the earliest whose mark is still to come".
describe('a next anchor', () => {
  it('keeps a picked beat when its offset start is still ahead', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.announce('beat', { at: 100 });
    m.announce('beat', { at: 400 });
    const v = m.cue({
      patch: hold(1000),
      anchor: { start: { with: { name: 'beat', resolver: 'next' }, by: 100 } },
    });
    m.sync(150);
    m.sync(201);
    expect([v.state, startOf(m, v.id)]).toEqual(['live', 200]);
  });

  it('restores the next pick inside a joined child start after seeking back', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
    m.sync(0);
    const owner = m.owns({ rate: 2 });
    m.announce('ready', { at: 80, score: 's' });
    m.announce('beat', { at: 100, score: 's' });
    m.announce('beat', { at: 400, score: 's' });
    const v = m.cue({
      owner,
      patch: hold(1000),
      anchor: {
        start: {
          all: [
            { with: { name: 'ready', score: 's' } },
            { with: { name: 'beat', score: 's', resolver: 'next' }, by: 100 },
          ],
        },
      },
    });
    m.sync(120);
    expect(v.state).toBe('pending');
    m.sync(160);
    expect([v.state, startOf(m, v.id)]).toEqual(['live', 300]);
    m.seek(120);
    expect(v.state).toBe('pending');
    m.sync(200);
    expect([v.state, startOf(m, v.id)]).toEqual(['live', 300]);
  });

  it('starts from the mark it waited for when a frame passes it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.announce('beat', { at: 100 });
    m.announce('beat', { at: 200 });
    const v = m.cue({
      patch: hold(1000),
      loop: false,
      anchor: { start: { with: { name: 'beat', resolver: 'next' } } },
    });
    m.sync(110);
    expect([v.state, startOf(m, v.id)]).toEqual(['live', 100]);
  });
});

const nextBeat = { name: 'beat', resolver: 'next' as const };
const scoredBeat = { ...nextBeat, score: 's' };

it('uses a next announcement crossed by the first sync after it was announced', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const v = m.cue({ patch: hold(1000), anchor: { start: { with: nextBeat } } });
  m.announce('beat', { at: 100 });
  m.sync(110);
  expect([v.state, startOf(m, v.id)]).toEqual(['live', 100]);
});

it('skips an external next mark before the owner opens', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.announce('beat', { at: 100, score: 's' });
  m.announce('beat', { at: 300, score: 's' });
  const owner = m.owns({ start: 200 });
  const v = m.cue({ owner, patch: hold(1000), anchor: { start: { with: scoredBeat } } });
  m.sync(310);
  expect([v.state, startOf(m, v.id)]).toEqual(['live', 100]);
});

it('redates the selected next announcement when the mix changes rate', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.announce('beat', { at: 100 });
  m.announce('beat', { at: 400 });
  const v = m.cue({ patch: hold(1000), anchor: { start: { with: nextBeat } } });
  m.sync(50);
  m.rate = 0.5;
  m.sync(110);
  expect([v.state, startOf(m, v.id)]).toEqual(['live', 75]);
});

it('keeps an offset next end after the selected voice departs', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.cue({ patch: hold(100), name: 'beat', start: 0 });
  m.cue({ patch: hold(100), name: 'beat', start: 500 });
  const v = m.cue({ patch: hold(1000), anchor: { start: { after: nextBeat, by: 200 } } });
  m.sync(125);
  m.sync(310);
  expect([v.state, startOf(m, v.id)]).toEqual(['live', 300]);
});

it('keeps the picked next beat while a playing voice waits to fade', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.announce('beat', { at: 100 });
  m.announce('beat', { at: 400 });
  const v = m.cue({
    patch: hold(1000),
    loop: true,
    fade: { out: 100 },
    anchor: { out: { with: nextBeat, by: 100 } },
  });
  m.sync(110);
  m.sync(210);
  expect(v.state).toBe('fading');
});
