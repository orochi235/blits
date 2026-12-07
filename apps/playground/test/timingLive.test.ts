import type { Anchor } from '@msb235/blits';
import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import { subjectsOf } from '@pg/blits/stage';
import { timingOf } from '@pg/blits/timing';
import { lit, liveOf } from '@pg/blits/timingLive';
import { describe, expect, it } from 'vitest';
import { comp, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };

/** Edge `from` to `to` met or not, with `c` seeked to `ms`. */
const metAt = (c: Composition, ms: number, from: string, to: string) => {
  const subs = subjectsOf(c.stage);
  const p = new Player(() => compile(c, subs), subs, { levels: c.levels });
  p.seek(ms);
  const t = timingOf(c);
  return lit(t, liveOf(p.built, p.built.transport.timestamp, t.lead)).edges.find(
    (e) => e.from === from && e.to === to,
  )?.met;
};

describe('lit on nested joins', () => {
  const nested = (inner: Anchor, at: number): Composition => ({
    ...comp([voice({ id: 'x', patch: keys, anchor: { start: { all: [{ all: [inner] }] } } })]),
    announced: [{ name: 'beat', at }],
  });

  it('meets a join once its members answer, offsets and all', () => {
    const c = nested({ with: 'beat', by: 500 }, 100);
    expect(metAt(c, 300, 'join:x:start.0', 'join:x:start')).toBe(false);
    expect(metAt(c, 700, 'join:x:start.0', 'join:x:start')).toBe(true);
  });

  it('meets a join whose member answers before its mark once that time has come', () => {
    const c = nested({ with: 'beat', by: -300 }, 1000);
    expect(metAt(c, 500, 'join:x:start.0', 'join:x:start')).toBe(false);
    expect(metAt(c, 800, 'join:x:start.0', 'join:x:start')).toBe(true);
  });
});

describe('lit on queries', () => {
  it('meets a latest query once every candidate with the mark has passed it', () => {
    const c = comp([
      voice({ id: 'a', patch: keys, loop: false, tags: ['lead'], marks: { peak: 100 } }),
      voice({ id: 'b', patch: keys, loop: false, tags: ['lead'] }),
      voice({
        id: 'x',
        patch: keys,
        anchor: { start: { all: [{ of: { tag: 'lead', resolver: 'latest' }, mark: 'peak' }] } },
      }),
    ]);
    expect(metAt(c, 50, 'query:x:start.0', 'join:x:start')).toBe(false);
    expect(metAt(c, 300, 'query:x:start.0', 'join:x:start')).toBe(true);
  });
});

describe('lit on a next query', () => {
  it('meets it only for an occurrence at or after the asker asked', () => {
    const c: Composition = {
      ...comp([
        voice({ id: 'gate', patch: keys, loop: false, anchor: { start: 1500 } }),
        voice({
          id: 'x',
          patch: keys,
          anchor: {
            start: { all: [{ with: { tag: 'beat', resolver: 'next' } }, { with: 'gate' }] },
          },
        }),
      ]),
      announced: [
        { name: 'one', at: 100, tags: ['beat'] },
        { name: 'two', at: 1000, tags: ['beat'] },
        { name: 'three', at: 1800, tags: ['beat'] },
      ],
    };
    expect(metAt(c, 500, 'query:x:start.0', 'join:x:start')).toBe(false);
    expect(metAt(c, 1600, 'query:x:start.0', 'join:x:start')).toBe(false);
    expect(metAt(c, 1900, 'query:x:start.0', 'join:x:start')).toBe(true);
  });
});
