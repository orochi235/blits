import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import anchors from '@pg/blits/presets/anchors';
import marksHits from '@pg/blits/presets/marks-hits';
import spanFit from '@pg/blits/presets/span-fit';
import { subjectsOf } from '@pg/blits/stage';
import { timingOf } from '@pg/blits/timing';
import { lit, liveOf } from '@pg/blits/timingLive';
import { describe, expect, it } from 'vitest';
import { comp, group, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };
const edges = (c: Composition) =>
  timingOf(c).edges.map((e) => [e.from, e.to, e.label ?? ''] as const);

describe('timingOf', () => {
  it('draws a named anchor from the voice it waits on, saying which mark it sets', () => {
    const c = comp([
      voice({ id: 'a', patch: keys }),
      voice({ id: 'b', patch: keys, anchor: { start: { after: 'a', by: 200 } } }),
      voice({ id: 'c', patch: keys, anchor: { out: { with: 'a' } } }),
      voice({ id: 'd', patch: keys, anchor: { in: { of: 'a', mark: 'coast', by: -50 } } }),
      voice({ id: 'e', patch: keys, anchor: { start: { before: 'a', by: 100 } } }),
    ]);
    expect(edges(c)).toEqual([
      ['voice:a', 'voice:b', 'start after +200 ms'],
      ['voice:a', 'voice:c', 'out with'],
      ['voice:a', 'voice:d', 'in its coast −50 ms'],
      ['voice:a', 'voice:e', 'start 100 ms before'],
    ]);
  });

  it('says where an unanchored voice starts, and each fixed time a placement gives', () => {
    const c = comp([
      voice({ id: 'a', patch: keys, start: 300, role: 'x' }),
      voice({ id: 'b', patch: keys, anchor: { start: 1000, end: 3000 } }),
    ]);
    const detail = (id: string) => timingOf(c).nodes.find((n) => n.id === id)?.detail;
    expect(detail('voice:a')).toBe('at 300 ms · role x');
    expect(detail('voice:b')).toBe('at 1000 ms · gone by 3000 ms');
  });

  it('says the same of a group, on its node or its box', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, owner: 'held' })],
      [
        group({ id: 'bare', anchor: { start: 1000 } }),
        group({ id: 'held', start: 200, anchor: { end: 3000 } }),
      ],
    );
    const t = timingOf(c);
    expect(t.nodes.find((n) => n.id === 'group:bare')?.detail).toBe('owner · at 1000 ms');
    expect(t.boxes.find((b) => b.id === 'group:held')).toMatchObject({
      label: 'held',
      detail: 'owner · at 200 ms · gone by 3000 ms',
    });
  });

  it('draws a name no voice has as a mark', () => {
    const t = timingOf(marksHits);
    expect(t.nodes.find((n) => n.id === 'mark::beat')).toMatchObject({
      kind: 'mark',
      detail: 'announced at 3000 ms',
    });
    expect(edges(marksHits)).toContainEqual(['mark::beat', 'voice:on-beat', 'start with']);
  });

  it("draws a name only from a sibling on the asker's score, as blits finds it, else a mark it can hear", () => {
    const c = comp(
      [
        voice({ id: 'b', patch: keys }),
        voice({ id: 'a', patch: keys, owner: 'g', anchor: { start: { after: 'b' } } }),
        voice({ id: 'c', patch: keys, score: 's', anchor: { start: { after: 'b' } } }),
        voice({ id: 'd', patch: keys, owner: 'g', anchor: { start: { after: { name: 'b' } } } }),
        voice({ id: 'e', patch: keys, owner: 'g', anchor: { start: { after: 'h' } } }),
        voice({ id: 'f', patch: keys, owner: 'g', anchor: { start: { after: 'k' } } }),
        voice({
          id: 'm',
          patch: keys,
          owner: 'g',
          anchor: { start: { after: { name: 'z', score: 's' } } },
        }),
      ],
      [group({ id: 'g' }), group({ id: 'h', score: 's' }), group({ id: 'k' })],
    );
    const from = (to: string) => edges(c).find(([, t]) => t === `voice:${to}`)?.[0];
    // A voice a group holds hears the host only through a query naming a score.
    expect(from('a')).toBe('query:a:start');
    expect(timingOf(c).nodes.find((n) => n.id === 'query:a:start')?.detail).toBe('no voice yet');
    expect(from('c')).toBe('mark:s:b');
    expect(from('d')).toBe('query:d:start');
    expect(from('e')).toBe('query:e:start');
    expect(from('f')).toBe('query:f:start');
    expect(from('m')).toBe('mark:s:z');
    expect(
      edges(
        comp(
          [voice({ id: 'x', patch: keys, anchor: { start: { after: 'k' } } })],
          [group({ id: 'k' })],
        ),
      ),
    ).toContainEqual(['group:k', 'voice:x', 'start after']);
  });

  it('draws a query as a node fed by every voice it could pick', () => {
    const t = timingOf(marksHits);
    const q = t.nodes.find((n) => n.kind === 'query');
    expect(q?.label).toBe('last tagged lead');
    expect(edges(marksHits)).toEqual(
      expect.arrayContaining([
        ['voice:lead', q?.id, ''],
        [q?.id, 'voice:reply', 'start its coast +100 ms'],
      ]),
    );
  });

  it('feeds a query from a group it could pick, as blits can', () => {
    const c = comp(
      [voice({ id: 'x', patch: keys, anchor: { start: { after: { tag: 'lead' } } } })],
      [group({ id: 'g', tags: ['lead'] })],
    );
    expect(edges(c)).toContainEqual(['group:g', 'query:x:start', '']);
  });

  it('feeds a query from an announcement it matches, where blits hears the host', () => {
    const c: Composition = {
      ...comp(
        [
          voice({ id: 'x', patch: keys, anchor: { start: { with: { tag: 'rhythm' } } } }),
          voice({
            id: 'y',
            patch: keys,
            owner: 'g',
            anchor: { start: { with: { tag: 'rhythm' } } },
          }),
        ],
        [group({ id: 'g' })],
      ),
      announced: [{ name: 'Beat', at: 500, tags: ['rhythm'] }],
    };
    expect(edges(c)).toContainEqual(['mark::Beat', 'query:x:start', '']);
    expect(timingOf(c).nodes.find((n) => n.id === 'query:x:start')).not.toHaveProperty('detail');
    expect(edges(c).filter(([, to]) => to === 'query:y:start')).toEqual([]);
  });

  it('draws a join as a node its anchors feed', () => {
    expect(edges(anchors)).toEqual(
      expect.arrayContaining([
        ['voice:intro', 'join:both:start', 'after'],
        ['mark::beat', 'join:both:start', 'with'],
        ['join:both:start', 'voice:both', 'start'],
        ['voice:both', 'group:pair', 'start after'],
        ['group:pair', 'voice:outro', 'start its end +200 ms'],
      ]),
    );
  });

  it('boxes a group around what it holds, and nests a group in its owner', () => {
    const c = comp(
      [voice({ id: 'a', patch: keys, owner: 'in' }), voice({ id: 'b', patch: keys, owner: 'out' })],
      [group({ id: 'out' }), group({ id: 'in', owner: 'out' }), group({ id: 'bare' })],
    );
    const t = timingOf(c);
    expect(t.boxes.map((b) => [b.id, b.members])).toEqual([
      ['group:out', ['group:in', 'voice:b']],
      ['group:in', ['voice:a']],
    ]);
    expect(t.nodes.find((n) => n.id === 'group:bare')).toMatchObject({ kind: 'group' });
  });

  it("chains a queue span's children, and leaves a together span's alone", () => {
    expect(edges(spanFit)).toEqual([
      ['voice:grow', 'voice:spin', 'then · may spill'],
      ['voice:spin', 'voice:flash', 'then · may overlap · may spill'],
      ['voice:flash', 'voice:tint', 'then · may spill'],
    ]);
    const span = spanFit.groups?.[0];
    if (span?.kind !== 'span') throw new Error('no span');
    const together = {
      ...spanFit,
      groups: [{ ...span, span: { ...span.span, order: 'together' as const } }],
    };
    expect(edges(together)).toEqual([]);
  });

  it("draws a child that may overlap under a budget from the last one's start", () => {
    const c = comp(
      [
        voice({ id: 'a', patch: keys, loop: 2, owner: 's' }),
        voice({ id: 'b', patch: keys, loop: 2, owner: 's', hints: { overlap: true } }),
      ],
      [group({ id: 's', kind: 'span', span: { duration: 1500, spill: 'overrun' } })],
    );
    expect(timingOf(c).edges).toContainEqual(
      expect.objectContaining({
        from: 'voice:a',
        to: 'voice:b',
        label: 'then · may overlap',
        mark: 'start',
        sets: 'turn',
      }),
    );
  });
});

describe('lit', () => {
  const subjects = subjectsOf(anchors.stage);
  const at = (ms: number) => {
    const p = new Player(() => compile(anchors, subjects), subjects, { levels: anchors.levels });
    p.seek(ms);
    return lit(timingOf(anchors), liveOf(p.built, p.built.transport.timestamp));
  };
  const tone = (ms: number, id: string) => {
    const f = at(ms);
    return (f.nodes.find((n) => n.id === id) ?? f.boxes?.find((b) => b.id === id))?.tone;
  };
  const met = (ms: number, from: string, to: string) =>
    at(ms).edges.find((e) => e.from === from && e.to === to)?.met;

  it('tones a voice by its state', () => {
    expect(tone(100, 'voice:intro')).toBe('waiting');
    expect(tone(600, 'voice:intro')).toBe('playing');
    expect(tone(1500, 'voice:intro')).toBe('done');
  });

  it('meets an all only once every anchor in it has passed', () => {
    expect(met(1500, 'voice:intro', 'join:both:start')).toBe(true);
    expect(met(1500, 'mark::beat', 'join:both:start')).toBe(false);
    expect(met(1500, 'join:both:start', 'voice:both')).toBe(false);
    expect(tone(1500, 'voice:both')).toBe('waiting');
    expect(met(2100, 'mark::beat', 'join:both:start')).toBe(true);
    expect(met(2100, 'join:both:start', 'voice:both')).toBe(true);
  });

  it('meets an any on its first anchor', () => {
    expect(tone(700, 'voice:either')).toBe('waiting');
    expect(tone(900, 'voice:either')).toBe('playing');
    expect(met(900, 'voice:intro', 'join:either:start')).toBe(false);
  });

  it('meets a mark placed inside a voice once the voice has reached it', () => {
    const c = comp([
      voice({ id: 'a', patch: keys, loop: false, marks: { drop: 300 } }),
      voice({ id: 'b', patch: keys, anchor: { start: { all: [{ of: 'a', mark: 'drop' }] } } }),
    ]);
    const subs = subjectsOf(c.stage);
    const drop = (ms: number) => {
      const p = new Player(() => compile(c, subs), subs, { levels: c.levels });
      p.seek(ms);
      const f = lit(timingOf(c), liveOf(p.built, p.built.transport.timestamp));
      return f.edges.find((e) => e.from === 'voice:a' && e.to === 'join:b:start');
    };
    expect(drop(200)?.label).toBe('its drop');
    expect(drop(200)?.met).toBe(false);
    expect(drop(400)?.met).toBe(true);
  });

  it('keeps an announcement on each score apart, with its own time', () => {
    const c: Composition = {
      ...comp([
        voice({ id: 'x', patch: keys, score: 'A', anchor: { start: { all: [{ with: 'beat' }] } } }),
        voice({ id: 'y', patch: keys, score: 'B', anchor: { start: { all: [{ with: 'beat' }] } } }),
      ]),
      announced: [
        { name: 'beat', at: 100, score: 'A' },
        { name: 'beat', at: 500, score: 'B' },
      ],
    };
    const subs = subjectsOf(c.stage);
    const p = new Player(() => compile(c, subs), subs, { levels: c.levels });
    p.seek(300);
    const t = timingOf(c);
    expect(t.nodes.find((n) => n.id === 'mark:B:beat')?.detail).toBe('announced at 500 ms on B');
    const f = lit(t, liveOf(p.built, p.built.transport.timestamp));
    const met = (from: string) => f.edges.find((e) => e.from === from)?.met;
    expect(met('mark:A:beat')).toBe(true);
    expect(met('mark:B:beat')).toBe(false);
  });

  const litAt = (c: Composition, ms: number) => {
    const subs = subjectsOf(c.stage);
    const p = new Player(() => compile(c, subs), subs, { levels: c.levels });
    p.seek(ms);
    return lit(timingOf(c), liveOf(p.built, p.built.transport.timestamp));
  };
  const metAt = (c: Composition, ms: number, from: string, to: string) =>
    litAt(c, ms).edges.find((e) => e.from === from && e.to === to)?.met;

  it('meets a voice’s in when its fade in is done, not when it starts', () => {
    const c: Composition = {
      ...comp([
        voice({ id: 'b', patch: keys, fade: { in: 400 }, anchor: { in: { with: 'beat' } } }),
        voice({ id: 'c', patch: keys, anchor: { start: { all: [{ of: 'b', mark: 'in' }] } } }),
      ]),
      announced: [{ name: 'beat', at: 1000 }],
    };
    expect(metAt(c, 800, 'mark::beat', 'voice:b')).toBe(false);
    expect(metAt(c, 800, 'voice:b', 'join:c:start')).toBe(false);
    expect(metAt(c, 1100, 'mark::beat', 'voice:b')).toBe(true);
    expect(metAt(c, 1100, 'voice:b', 'join:c:start')).toBe(true);
  });

  it('meets a coast when the last pass ends, and never for a voice cut before it', () => {
    const long = { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };
    const waits = voice({
      id: 'x',
      patch: keys,
      anchor: { start: { all: [{ of: 'a', mark: 'coast' }] } },
    });
    const tail = comp([voice({ id: 'a', patch: keys, loop: false, anchor: { out: 1000 } }), waits]);
    expect(metAt(tail, 700, 'voice:a', 'join:x:start')).toBe(true);
    const cut = comp([voice({ id: 'a', patch: long, loop: false, anchor: { out: 200 } }), waits]);
    expect(metAt(cut, 1500, 'voice:a', 'join:x:start')).toBe(false);
  });

  it('meets a query in a join as its resolver picks', () => {
    const lead = (id: string, period: number) =>
      voice({
        id,
        patch: { kind: 'keys', period, stops: [{ at: 0, delta: { glow: 1 } }] },
        loop: false,
        tags: ['lead'],
      });
    const by = (resolver: 'latest' | 'earliest' | 'first' | 'last') =>
      comp([
        lead('slow', 900),
        lead('quick', 300),
        voice({
          id: 'x',
          patch: keys,
          anchor: { start: { all: [{ after: { tag: 'lead', resolver } }] } },
        }),
      ]);
    const met = (resolver: Parameters<typeof by>[0], ms: number) =>
      metAt(by(resolver), ms, 'query:x:start.0', 'join:x:start');
    expect(met('latest', 500)).toBe(false);
    expect(met('latest', 1000)).toBe(true);
    expect(met('earliest', 500)).toBe(true);
    expect(met('first', 500)).toBe(false);
    expect(met('last', 500)).toBe(true);
  });

  it("tones a span's box, and meets each child's turn as it starts", () => {
    expect(tone(2500, 'group:pair')).toBe('waiting');
    expect(tone(3000, 'group:pair')).toBe('playing');
    expect(met(3000, 'voice:one', 'voice:two')).toBe(false);
    expect(met(3500, 'voice:one', 'voice:two')).toBe(true);
  });
});

it('draws a plain name anchor from the last cue with that name', () => {
  const c = comp(
    [
      voice({ id: 'first', name: 'lead', patch: keys }),
      voice({ id: 'follower', patch: keys, anchor: { start: { with: 'lead' } } }),
    ],
    [group({ id: 'last', name: 'lead' })],
  );
  expect(edges(c)).toContainEqual(['group:last', 'voice:follower', 'start with']);
});

it('excludes inherited names from the marks a latest query waits on', () => {
  const c = comp([
    voice({ id: 'a', patch: keys, tags: ['lead'], marks: { constructor: 150 } }),
    voice({ id: 'b', patch: keys, tags: ['lead'], marks: { peak: 300 } }),
    voice({
      id: 'c',
      patch: keys,
      anchor: { start: { of: { tag: 'lead', resolver: 'latest' }, mark: 'constructor' } },
    }),
  ]);
  const timing = timingOf(c);
  expect(timing.picks['query:c:start']?.from).toEqual(['voice:a']);
  expect(
    timing.edges.filter((edge) => edge.to === 'query:c:start').map((edge) => edge.from),
  ).toEqual(['voice:a']);
});

it('keeps join edges for different marks with the same display label', () => {
  const c = comp([
    voice({ id: 'lead', patch: keys, marks: { 'peak +100 ms': 50, peak: 250 } }),
    voice({
      id: 'follower',
      patch: keys,
      anchor: {
        start: {
          all: [
            { of: 'lead', mark: 'peak +100 ms' },
            { of: 'lead', mark: 'peak', by: 100 },
          ],
        },
      },
    }),
  ]);
  const leaves = timingOf(c).edges.filter((e) => e.to === 'join:follower:start');
  expect(leaves.map((e) => [e.mark, e.by])).toEqual([
    ['peak +100 ms', undefined],
    ['peak', 100],
  ]);
});

it('computes the lead with more edges than fit in a call argument list', () => {
  const leads = Array.from({ length: 63 }, (_, i) =>
    voice({ id: `lead${i}`, patch: keys, tags: ['lead'] }),
  );
  const all = Array.from({ length: 2300 }, (_, i) => ({ with: { tag: 'lead' }, by: -i }));
  const c = comp([...leads, voice({ id: 'follower', patch: keys, anchor: { start: { all } } })]);
  expect(timingOf(c).lead).toBe(2299);
});
