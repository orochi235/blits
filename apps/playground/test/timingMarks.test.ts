import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { markId, markOf } from '@pg/blits/markNode';
import { placedAnnouncements } from '@pg/blits/placed';
import { Player } from '@pg/blits/player';
import { subjectsOf } from '@pg/blits/stage';
import { timingOf } from '@pg/blits/timing';
import { announcementDetail } from '@pg/blits/timingBuilder';
import { lit, liveOf } from '@pg/blits/timingLive';
import { describe, expect, it } from 'vitest';
import { comp, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };

describe('mark nodes', () => {
  it('keeps a mark on the empty score apart from one on no score, as blits does', () => {
    const c: Composition = {
      ...comp([
        voice({ id: 'a', patch: keys, anchor: { start: { with: 'beat' } } }),
        voice({ id: 'b', patch: keys, anchor: { start: { with: { name: 'beat', score: '' } } } }),
      ]),
      announced: [
        { name: 'beat', at: 100 },
        { name: 'beat', at: 1000, score: '' },
      ],
    };
    const from = (id: string) => timingOf(c).edges.find((e) => e.to === `voice:${id}`)?.from;
    expect(from('a')).not.toBe(from('b'));
    expect(markOf(from('a') ?? '')).toEqual({ name: 'beat' });
    expect(markOf(from('b') ?? '')).toEqual({ score: '', name: 'beat' });
  });

  it('reads back any score from its node', () => {
    for (const score of ['s', 'a:b', '%', '%3A', '50% off'])
      expect(markOf(markId(score, 'x:y'))).toEqual({ score, name: 'x:y' });
  });
});

describe('repeated announcements', () => {
  const twice = (first: number, second: number): Composition => ({
    ...comp([
      voice({ id: 'x', patch: keys, anchor: { start: { all: [{ with: 'beat' }] } } }),
      voice({
        id: 'y',
        patch: keys,
        anchor: { start: { all: [{ with: { name: 'beat', resolver: 'first' } }] } },
      }),
    ]),
    announced: [
      { name: 'beat', at: first },
      { name: 'beat', at: second },
    ],
  });
  const metAt = (c: Composition, ms: number, to: string) => {
    const subs = subjectsOf(c.stage);
    const p = new Player(() => compile(c, subs), subs, { levels: c.levels });
    p.seek(ms);
    const f = lit(timingOf(c), liveOf(p.built, p.built.transport.timestamp));
    return f.edges.filter((e) => e.to === to).map((e) => [e.from, e.met]);
  };

  it('gives each its own node, and a name alone the last one', () => {
    const t = timingOf(twice(100, 1000));
    const detail = (id: string) => t.nodes.find((n) => n.id === id)?.detail;
    expect(detail(markId(undefined, 'beat'))).toBe('announced at 100 ms');
    expect(detail(markId(undefined, 'beat', 1))).toBe('announced at 1000 ms');
    expect(t.edges.find((e) => e.to === 'join:x:start')?.from).toBe(markId(undefined, 'beat', 1));
  });

  it('lights each at its own time', () => {
    const c = twice(100, 1000);
    expect(metAt(c, 500, 'join:x:start')).toEqual([[markId(undefined, 'beat', 1), false]]);
    expect(metAt(c, 1100, 'join:x:start')).toEqual([[markId(undefined, 'beat', 1), true]]);
    expect(metAt(c, 500, 'join:y:start')).toEqual([['query:y:start.0', true]]);
  });

  it('lights each at its own time where they are announced out of time order', () => {
    const c = twice(1000, 100);
    expect(metAt(c, 500, 'join:x:start')).toEqual([[markId(undefined, 'beat', 1), true]]);
    expect(metAt(c, 500, 'join:y:start')).toEqual([['query:y:start.0', false]]);
  });
});

it('projects the authored host announcement at the live playback rate', () => {
  const beat = { name: 'beat', at: 1000, score: 'intro' };
  const c = {
    ...comp([
      voice({
        id: 'a',
        patch: keys,
        anchor: { start: { with: { name: 'beat', score: 'intro' } } },
      }),
    ]),
    announced: [beat],
  };
  const built = compile(c, subjectsOf(c.stage), { listed: false });
  built.transport.sync(0);
  built.transport.rate = 2;
  built.mix.announce('beat', { at: 200, score: 'intro' });
  expect(placedAnnouncements(built).get(beat)).toEqual({ host: 1000, at: 2000 });
  const graph = lit(timingOf(c), liveOf(built, 0));
  expect(graph.nodes.find((node) => node.id === markId('intro', 'beat'))?.detail).toBe(
    'announced at 2000 ms on intro',
  );
  built.mix.close();
});

it('says when a mark was announced to a tenth, whatever rounding the clock left', () => {
  const beat = { name: 'beat', at: 2000 };
  expect(announcementDetail(beat, 1999.9951171875005)).toBe('announced at 2000 ms');
  expect(announcementDetail(beat, 1234.56)).toBe('announced at 1234.6 ms');
});
