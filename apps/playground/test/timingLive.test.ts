import type { Anchor } from '@msb235/blits';
import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import { subjectsOf } from '@pg/blits/stage';
import { timingOf } from '@pg/blits/timing';
import { lit, liveOf } from '@pg/blits/timingLive';
import { describe, expect, it } from 'vitest';
import { comp, group, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };

/** Edge `from` to `to` met or not, with `c` seeked to `ms`. */
const metAt = (c: Composition, ms: number, from: string, to: string) => {
  const subs = subjectsOf(c.stage);
  const p = new Player(() => compile(c, subs), subs, { levels: c.levels });
  p.seek(ms);
  const t = timingOf(c);
  return lit(t, liveOf(p.built, p.built.transport.timestamp)).edges.find(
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
  it('meets a latest query among the candidates that actually have a mark', () => {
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
  it('meets it on the first occurrence after the asker asked, which it keeps while it waits', () => {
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
    expect(metAt(c, 50, 'query:x:start.0', 'join:x:start')).toBe(false);
    expect(metAt(c, 500, 'query:x:start.0', 'join:x:start')).toBe(true);
    // So the voice starts with the gate, not on the beat after it.
    expect(metAt(c, 1400, 'join:x:start', 'voice:x')).toBe(false);
    expect(metAt(c, 1600, 'join:x:start', 'voice:x')).toBe(true);
  });
});

it('waits for a join member’s offset instead of lighting on the source mark', () => {
  const c = {
    ...comp([
      voice({ id: 'x', patch: keys, anchor: { start: { all: [{ with: 'beat', by: 500 }] } } }),
    ]),
    announced: [{ name: 'beat', at: 100 }],
  };
  expect(metAt(c, 300, 'mark::beat', 'join:x:start')).toBe(false);
  expect(metAt(c, 700, 'mark::beat', 'join:x:start')).toBe(true);
});

it('keeps an any join dark while an unknown nested member can still win', () => {
  const c = {
    ...comp([
      voice({
        id: 'x',
        patch: keys,
        anchor: {
          start: { all: [{ any: [{ with: 'beat' }, { all: [{ with: 'never', by: -500 }] }] }] },
        },
      }),
    ]),
    announced: [{ name: 'beat', at: 1000 }],
  };
  expect(metAt(c, 1100, 'join:x:start.0', 'join:x:start')).toBe(false);
  expect(metAt(c, 1500, 'join:x:start.0', 'join:x:start')).toBe(true);
});

it('takes the latest known end even if another candidate never starts', () => {
  const c = comp([
    voice({ id: 'known', patch: keys, loop: false, tags: ['lead'] }),
    voice({
      id: 'unknown',
      patch: keys,
      loop: false,
      tags: ['lead'],
      anchor: { start: { with: 'never' } },
    }),
    voice({
      id: 'follower',
      patch: keys,
      anchor: { start: { all: [{ after: { tag: 'lead', resolver: 'latest' } }] } },
    }),
  ]);
  expect(metAt(c, 600, 'query:follower:start.0', 'join:follower:start')).toBe(true);
});

it('keeps the beat a running out query picked, while its join waits on another', () => {
  const c = {
    ...comp([
      voice({
        id: 'x',
        patch: keys,
        anchor: { out: { all: [{ with: { tag: 'beat', resolver: 'next' } }, { with: 'never' }] } },
      }),
    ]),
    announced: [{ name: 'beat', at: 500, tags: ['beat'] }],
  };
  expect(metAt(c, 400, 'query:x:out.0', 'join:x:out')).toBe(false);
  expect(metAt(c, 800, 'query:x:out.0', 'join:x:out')).toBe(true);
  expect(metAt(c, 800, 'join:x:out', 'voice:x')).toBe(false);
});

it('leaves the edge for an unresolved end anchor dark after the natural end', () => {
  const c = comp([
    voice({
      id: 'x',
      patch: keys,
      loop: false,
      anchor: { end: { with: 'never' } },
    }),
  ]);
  expect(metAt(c, 800, 'mark::never', 'voice:x')).toBe(false);
});

it('measures offsets on the owner clock and reads farther ahead at a slow transport rate', () => {
  const c = comp(
    [
      voice({ id: 'a', patch: keys, owner: 'o', start: 500 }),
      voice({
        id: 'x',
        patch: keys,
        owner: 'o',
        anchor: { start: { all: [{ all: [{ with: 'a', by: 500 }] }] } },
      }),
      voice({
        id: 'preview',
        patch: keys,
        anchor: { start: { all: [{ with: 'beat', by: -500 }] } },
      }),
    ],
    [group({ id: 'o', rate: 2 })],
  );
  c.announced = [{ name: 'beat', at: 800 }];
  expect(metAt(c, 490, 'join:x:start.0', 'join:x:start')).toBe(false);
  expect(metAt(c, 510, 'join:x:start.0', 'join:x:start')).toBe(true);
  const b = compile(c, subjectsOf(c.stage));
  b.transport.rate = 0.5;
  b.transport.sync(800);
  const timing = timingOf(c);
  const edge = lit(timing, liveOf(b, 800)).edges.find((e) => e.to === 'join:preview:start');
  expect(edge?.met).toBe(true);
});

it.each([false, true])(
  'meets a 200 ms owner offset at host time 1400 under a half-speed chain (nested=%s)',
  (nested) => {
    const owners = nested
      ? [group({ id: 'outer', rate: 0.25 }), group({ id: 'slow', owner: 'outer', rate: 2 })]
      : [group({ id: 'slow', rate: 0.5 })];
    const c = comp(
      [
        voice({ id: 'lead', patch: keys, owner: 'slow', start: 500 }),
        voice({
          id: 'reply',
          patch: keys,
          owner: 'slow',
          anchor: { start: { all: [{ all: [{ with: 'lead', by: 200 }] }] } },
        }),
      ],
      owners,
    );
    expect(metAt(c, 1200, 'join:reply:start.0', 'join:reply:start')).toBe(false);
    expect(metAt(c, 1399, 'join:reply:start.0', 'join:reply:start')).toBe(false);
    expect(metAt(c, 1400, 'join:reply:start.0', 'join:reply:start')).toBe(true);
  },
);

it('resolves a latest query even when a backward candidate never reaches its mark', () => {
  const c = comp([
    voice({ id: 'forward', patch: keys, tags: ['peak'], marks: { peak: 100 } }),
    voice({
      id: 'backward',
      patch: keys,
      tags: ['peak'],
      marks: { peak: 100 },
      rate: -1,
      seek: 0,
      loop: false,
    }),
    voice({
      id: 'reply',
      patch: keys,
      anchor: { start: { all: [{ of: { tag: 'peak', resolver: 'latest' }, mark: 'peak' }] } },
    }),
  ]);
  expect(metAt(c, 99, 'query:reply:start.0', 'join:reply:start')).toBe(false);
  expect(metAt(c, 100, 'query:reply:start.0', 'join:reply:start')).toBe(true);
});

it('integrates a live owner ramp before lighting a join member', () => {
  const c = comp(
    [
      voice({ id: 'cue', patch: { ...keys, period: 2000 }, owner: 'g', marks: { beat: 750 } }),
      voice({
        id: 'x',
        patch: keys,
        owner: 'g',
        anchor: { start: { all: [{ of: 'cue', mark: 'beat', by: 400 }] } },
      }),
    ],
    [group({ id: 'g' })],
  );
  const subs = subjectsOf(c.stage);
  const p = new Player(() => compile(c, subs), subs, { levels: c.levels });
  p.liveRate('g', 3, 1000);
  const t = timingOf(c);
  const met = () =>
    lit(t, liveOf(p.built, p.built.transport.timestamp)).edges.find(
      (edge) => edge.from === 'voice:cue' && edge.to === 'join:x:start',
    )?.met;
  p.built.transport.sync(680);
  expect(liveOf(p.built, 680).waits('x')?.start?.at).toBeCloseTo(683.2159566);
  expect(met()).toBe(false);
  p.built.transport.sync(700);
  expect(met()).toBe(true);
});

it('keeps a next exit dependency met after the selected beat passes', () => {
  const c: Composition = {
    ...comp([
      voice({
        id: 'x',
        patch: { ...keys, period: 2000 },
        loop: false,
        anchor: { end: { of: { name: 'beat', resolver: 'next' }, mark: 'start' } },
      }),
    ]),
    announced: [{ name: 'beat', at: 1000 }],
  };
  expect(metAt(c, 1100, 'query:x:end', 'voice:x')).toBe(true);
});

it('does not light a pre-opening scored end on an owned voice', () => {
  const c = comp(
    [
      voice({ id: 'cue', patch: keys, score: 'other', loop: false }),
      voice({
        id: 'x',
        patch: keys,
        owner: 'g',
        loop: false,
        anchor: { end: { after: { name: 'cue', score: 'other' } } },
      }),
    ],
    [group({ id: 'g', start: 1000 })],
  );
  expect(metAt(c, 1590, 'voice:cue', 'voice:x')).toBe(false);
});

it('starts a waiting owner’s live ramp at its cue', () => {
  const c = comp(
    [
      voice({ id: 'lead', patch: keys, owner: 'g' }),
      voice({ id: 'x', patch: keys, owner: 'g', anchor: { start: { with: 'lead', by: 150 } } }),
    ],
    [group({ id: 'g', start: 200 })],
  );
  const subs = subjectsOf(c.stage);
  const p = new Player(() => compile(c, subs), subs);
  p.liveRate('g', 2, 100);
  expect(liveOf(p.built, 0).waits('x')?.start?.at).toBeCloseTo(300);
  p.list(false);
});
