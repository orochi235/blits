import type { Marked } from '@msb235/blits';
import { eventText, marksNear, newest, tagIn } from '@pg/app/EventsPanel';
import { tagsOf } from '@pg/app/MarksFields';
import {
  mergePlacement,
  PLACEMENTS,
  parsePlacement,
  placementFault,
  placesStart,
  presetFault,
  SPAN_PLACES_START,
} from '@pg/blits/anchor';
import { compile } from '@pg/blits/compile';
import type { Composition, PatchSource } from '@pg/blits/composition';
import { JUMP } from '@pg/blits/events';
import { load } from '@pg/blits/load';
import { placedOf } from '@pg/blits/placed';
import { Player } from '@pg/blits/player';
import { PRESETS } from '@pg/blits/presets';
import { clipsOf } from '@pg/blits/score';
import { subjectsOf } from '@pg/blits/stage';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';
import { describe, expect, it } from 'vitest';
import { comp, group, play as playTo, scoreOf, subjects, voice } from './helpers';

const KEYS: PatchSource = {
  kind: 'keys',
  period: 400,
  stops: [
    { at: 0, delta: { scale: 1 } },
    { at: 1, delta: { scale: 2 } },
  ],
};
const once = (id: string, over = {}) => voice({ id, patch: KEYS, loop: false, ...over });

describe('the event tables', () => {
  it('formats arbitrary event payloads without losing non-JSON values', () => {
    const shared = { count: 7n, tag: Symbol('beat'), missing: undefined };
    const payload = { left: shared, right: shared, self: {} };
    payload.self = payload;
    expect(JSON.parse(eventText(payload))).toEqual({
      left: { count: '7n', tag: 'Symbol(beat)', missing: 'undefined' },
      right: { count: '7n', tag: 'Symbol(beat)', missing: 'undefined' },
      self: '[Circular]',
    });
    expect(eventText(7n)).toBe('7n');
    expect(eventText(undefined)).toBe('undefined');
    expect(eventText(Symbol('beat'))).toBe('Symbol(beat)');
    expect(
      eventText({
        toJSON() {
          throw new Error('opaque');
        },
      }),
    ).toBe('[Unserializable]');
  });

  it('formats every field of a payload, whatever keys and types it uses', () => {
    class Beat {
      pass = 1;
      valueOf = 'beat';
    }
    expect(eventText(new Beat())).toBe('{"pass":1,"valueOf":"beat"}');
    expect(eventText({ beat: 3, count: Object(7n) })).toBe('{"beat":3,"count":"7n"}');
    expect(eventText({ [Symbol.for('beat')]: 3 })).toBe('{"Symbol(beat)":3}');
    expect(eventText(Object.assign(new Error('late'), { pass: 2 }))).toBe(
      '{"Error":"Error: late","pass":2}',
    );
    class LateError extends Error {
      override name = 'LateError';
    }
    expect(eventText(new LateError('by 2'))).toBe('LateError: by 2');
    const partly = {
      beat: 3,
      get late() {
        throw new Error('not yet');
      },
      to: { x: 1 },
    };
    expect(eventText(partly)).toBe('{"beat":3,"late":"[Unserializable]","to":{"x":1}}');
  });

  it('formats what JSON would draw empty by its contents, or by its name', () => {
    expect(eventText(new Map([['beat', 3]]))).toBe('{"Map":[["beat",3]]}');
    expect(eventText({ on: new Set([1, new Map([[{ at: 2 }, 'x']])]) })).toBe(
      '{"on":{"Set":[1,{"Map":[[{"at":2},"x"]]}]}}',
    );
    const self = new Map<string, unknown>();
    self.set('self', self);
    expect(eventText(self)).toBe('{"Map":[["self","[Circular]"]]}');
    expect(eventText({ error: new TypeError('late'), match: /b.at/g, level: Number.NaN })).toBe(
      '{"error":"TypeError: late","match":"/b.at/g","level":"NaN"}',
    );
    expect(eventText(new ArrayBuffer(8))).toBe('[ArrayBuffer]');
    expect(eventText({ none: {}, list: [] })).toBe('{"none":{},"list":[]}');
    expect(eventText(new Date(0))).toBe('1970-01-01T00:00:00.000Z');
  });

  it('keeps a just-announced mark visible beside a crowded future score', () => {
    const mark = (timestamp: number): Marked => ({
      timestamp,
      mark: undefined,
      voice: undefined,
      score: undefined,
      name: 'beat',
      tags: [],
      track: undefined,
      mix: undefined,
    });
    const live = mark(10);
    const future = Array.from({ length: 150 }, (_, i) => mark(100 + i));
    const shown = marksNear([live, ...future], 10);
    expect(shown).toHaveLength(120);
    expect(shown[0]).toBe(live);
    expect(shown[1]).toBe(future[0]);
    expect(shown.at(-1)).toBe(future[118]);
  });

  it('draw the newest rows of an earliest-first list, newest first', () => {
    const list = Array.from({ length: 200 }, (_, i) => i);
    expect(newest(list, 3)).toEqual([199, 198, 197]);
    expect(newest(list)).toHaveLength(60);
    expect(newest([1, 2], 5)).toEqual([2, 1]);
    expect(newest([1, 2], 0)).toEqual([]);
  });
});

it('books the tag typed exactly where something carries it, or else the trimmed one that is', () => {
  const tagged = (...tags: string[]) => comp([once('a', { tags })]);
  expect(tagIn(tagged('sound'), 'sound ')).toBe('sound');
  expect(tagIn(tagged(' sound '), ' sound ')).toBe(' sound ');
  expect(tagIn(tagged('sound', ' sound '), ' sound ')).toBe(' sound ');
  expect(tagIn(tagged('sound', ' sound '), 'sound')).toBe('sound');
  expect(tagIn(tagged('lead'), 'sound ')).toBe('sound ');
  expect(tagIn(comp([], [group({ id: 'g', tags: ['sound'] })]), ' sound')).toBe('sound');
  const announced = [{ name: 'beat', at: 0, tags: ['sound'] }];
  expect(tagIn({ ...comp([]), announced }, ' sound')).toBe('sound');
});

describe('a placement typed as JSON', () => {
  /** A voice a preset suggests, with every mark one names. */
  const suggested = { name: 'a', marks: { peak: 100 } };
  it('takes every anchor blits has', () => {
    for (const { make } of Object.values(PLACEMENTS)) expect(placementFault(make('a'))).toBeNull();
    expect(parsePlacement('')).toEqual({});
    expect(
      parsePlacement('{"in": {"of": {"tag": "x", "resolver": "next"}, "mark": "coast"}}'),
    ).toEqual({ placement: { in: { of: { tag: 'x', resolver: 'next' }, mark: 'coast' } } });
    expect(placementFault({ start: { of: 'a', mark: 'drop' } })).toBeNull();
    let nested: unknown = { after: 'a' };
    for (let i = 0; i < 5; i++) nested = { [i % 2 ? 'any' : 'all']: [nested, { with: 'b' }] };
    expect(placementFault({ start: nested })).toBeNull();
  });

  it('offers the "beat" presets only to an item that hears an unscored mark', () => {
    const beat = PLACEMENTS['start with the mark "beat"'];
    const after = PLACEMENTS['start after it ends'];
    if (!beat || !after) throw new Error('presets renamed');
    expect(presetFault({}, beat, suggested)).toBeNull();
    expect(presetFault({ owner: 'g' }, beat, suggested)).not.toBeNull();
    expect(presetFault({ score: 'song' }, beat, suggested)).not.toBeNull();
    expect(presetFault({ owner: 'g' }, after, suggested)).toBeNull();
  });

  it('keeps independent presets available without a voice to wait on', () => {
    const beat = PLACEMENTS['start with the mark "beat"'];
    const fixed = PLACEMENTS['start at 1 s, be gone by 3 s'];
    const withIt = PLACEMENTS['start with it'];
    if (!beat || !fixed || !withIt) throw new Error('presets renamed');
    expect(presetFault({}, beat, undefined)).toBeNull();
    expect(presetFault({}, fixed, undefined)).toBeNull();
    expect(presetFault({}, withIt, undefined)).toBe('no voice to wait on');
  });

  it('offers a wait on a mark placed inside the voice only where the voice places it', () => {
    const peak = PLACEMENTS['start at the mark "peak" it places inside itself'];
    if (!peak) throw new Error('presets renamed');
    expect(presetFault({}, peak, { name: 'intro' })).toBe('intro places no mark "peak"');
    expect(presetFault({}, peak, suggested)).toBeNull();
  });

  it('replaces one edge while preserving the placement on the other', () => {
    expect(
      mergePlacement({ start: { after: 'intro' }, end: 1500 }, { out: { with: 'c' } }),
    ).toEqual({ start: { after: 'intro' }, out: { with: 'c' } });
    expect(mergePlacement({ in: 100, out: 900 }, { start: 200 })).toEqual({ start: 200, out: 900 });
  });

  it('offers what a span holds only the presets that leave its start to the span', () => {
    for (const [name, preset] of Object.entries(PLACEMENTS)) {
      const fault = presetFault({ owner: 's' }, preset, suggested, true);
      expect(fault === SPAN_PLACES_START, name).toBe(placesStart(preset.make('a')));
    }
    const out = PLACEMENTS['fade out when it starts'];
    if (!out) throw new Error('presets renamed');
    expect(presetFault({ owner: 's' }, out, suggested, true)).toBeNull();
  });

  it.each([
    ['{"start": 1, "in": 2}', 'one of start and in'],
    ['{"begin": 1}', '"begin"'],
    ['{"start": {"of": "a", "mark": ""}}', 'mark is one of'],
    ['{"start": {"after": "a", "with": "b"}}', 'takes one of'],
    ['{"start": {"after": {"tagged": "x"}}}', '"tagged"'],
    ['{"start": {"all": []}}', 'a list of anchors'],
    ['{"start": {"after": "a", "by": "soon"}}', 'by is a number'],
    ['{start: 1}', 'JSON'],
  ])('refuses %s', (text, why) => {
    const r = parsePlacement(text);
    expect('error' in r && r.error).toContain(why);
  });

  it.each(['', { name: '' }])('accepts an exact empty-name selector %j', (withQuery) => {
    const placement = { start: { with: withQuery } };
    expect(parsePlacement(JSON.stringify(placement))).toEqual({ placement });
  });
});

describe('marks, tags, and announced marks', () => {
  it('places a voice by a tag query, a mark, and an announced mark', () => {
    const c: Composition = {
      ...comp([
        once('a', { start: 100, tags: ['lead'] }),
        once('b', { anchor: { start: { of: { tag: 'lead' }, mark: 'coast', by: 50 } } }),
        once('c', { anchor: { start: { with: 'beat' } } }),
        once('d', { anchor: { start: { all: [{ after: 'a' }, { with: 'beat' }] } } }),
      ]),
      announced: [{ name: 'beat', at: 900 }],
    };
    const built = compile(c, subjects);
    expect(built.errors).toEqual([]);
    const placed = placedOf(built);
    expect(placed.get('b')?.start).toBe(550);
    expect(placed.get('c')?.start).toBe(900);
    expect(placed.get('d')?.start).toBe(900);
    const marks = built.mix.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
    expect(marks.find((m) => m.name === 'beat' && m.voice === undefined)?.timestamp).toBe(900);
    expect(scoreOf(c, subjects).marks).toEqual([{ at: 900, label: 'beat' }]);
  });

  it('keeps a voice in its own score from a bare name in another', () => {
    const c = comp([
      once('a', { score: 'one' }),
      once('b', { score: 'two', anchor: { start: { after: 'a' } } }),
      once('c', { score: 'two', anchor: { start: { after: { score: 'one', name: 'a' } } } }),
    ]);
    const built = compile(c, subjects);
    expect(built.handles.get('b')?.state).toBe('pending');
    expect(placedOf(built).get('b')).toBeUndefined();
    expect(placedOf(built).get('c')?.start).toBe(400);
  });

  it('places a voice by a mark placed inside another, and draws both on the score', () => {
    const c = comp([
      once('a', { start: 100, marks: { drop: 120 } }),
      once('b', { anchor: { start: { of: 'a', mark: 'drop', by: 30 } } }),
    ]);
    const built = compile(c, subjects);
    expect(built.errors).toEqual([]);
    expect(placedOf(built).get('b')?.start).toBe(250);
    const score = clipsOf(c, subjects, { built });
    expect(score.clips.find((x) => x.id === 'a')?.inner).toEqual([{ at: 220, label: 'drop' }]);
    expect(score.links).toContainEqual({
      from: { clip: 'b', edge: 'start' },
      to: { clip: 'a', edge: 'end', mark: 'drop' },
    });
    expect(load(c)).not.toBeNull();
    expect(load({ ...c, voices: [{ ...c.voices[0], marks: { drop: -1 } }] })).toBeNull();
  });

  it('reads tags from text', () => {
    expect(tagsOf(' lead, sound,,lead ')).toEqual(['lead', 'sound']);
    expect(tagsOf(' , ')).toBeUndefined();
  });
});

describe('the event log', () => {
  const marksHits = PRESETS.find((x) => x.name === 'marks and hits')?.comp as Composition;
  const play = (tag?: string) => {
    const subs = subjectsOf(marksHits.stage);
    const p = new Player(() => compile(marksHits, subs, { solos: true }), subs, {
      levels: marksHits.levels,
    });
    if (tag) {
      p.events.tag = tag;
      p.rebuild();
    }
    playTo(p, 2600);
    return p;
  };

  it('cancels the bookings still ahead when the player is done with', () => {
    const subs = subjectsOf(marksHits.stage);
    const p = new Player(() => compile(marksHits, subs, { solos: true }), subs, {
      levels: marksHits.levels,
    });
    playTo(p, 150);
    const ahead = p.events.booked.filter((b) => b.when > 150);
    expect(ahead.length).toBeGreaterThan(0);
    p.list(false);
    expect(ahead.every((b) => b.canceled)).toBe(true);
  });

  it('books each hit once a pass, and the marks, ahead of time', () => {
    const p = play();
    const hits = p.events.booked.filter((b) => 'hit' in b.item && !b.canceled);
    expect(hits.map((b) => 'hit' in b.item && [b.item.event, b.item.pass])).toEqual([
      ['tick', 0],
      ['tock', 0],
      ['tick', 1],
      ['tock', 1],
    ]);
    expect(hits.map((b) => Math.round(b.when))).toEqual([200, 600, 1000, 1400]);
    expect(p.events.booked.some((b) => !('hit' in b.item) && b.item.mark === 'coast')).toBe(true);
    expect(p.built.errors).toEqual([]);
  });

  it('books on a clock of its own, which a jump moves on', () => {
    const own = { ...marksHits, book: { clock: { rate: 1 } } };
    const subs = subjectsOf(own.stage);
    const p = new Player(() => compile(own, subs, { listed: false }), subs, {
      levels: own.levels,
    });
    playTo(p, 300);
    p.events.jump();
    playTo(p, 1200);
    const hits = p.events.booked.filter((b) => 'hit' in b.item && !b.canceled);
    expect(hits.map((b) => Math.round(b.when))).toEqual([200, 600 + JUMP, 1000 + JUMP]);
  });

  it.each([0.5, 2, 4])('books ahead in clock units at %sx', (rate) => {
    const own = { ...marksHits, book: { clock: { rate } } };
    const subs = subjectsOf(own.stage);
    const p = new Player(() => compile(own, subs, { listed: false }), subs);
    playTo(p, 300);
    expect(p.events.booked.filter((b) => 'hit' in b.item).map((b) => b.when)).toEqual([200 * rate]);
    p.events.jump();
    playTo(p, 1200);
    const hits = p.events.booked.filter((b) => 'hit' in b.item && !b.canceled);
    expect(hits.map((b) => Math.round(b.when))).toEqual([
      200 * rate,
      600 * rate + JUMP,
      1000 * rate + JUMP,
    ]);
  });

  it('keeps the clock jump when a player is replaced', () => {
    const own = { ...marksHits, book: { clock: { rate: 1 } } };
    const subs = subjectsOf(own.stage);
    const build = () => compile(own, subs, { listed: false });
    const p = new Player(build, subs);
    p.events.jump();
    const next = new Player(build, subs, { from: p, levels: own.levels });
    playTo(next, 300);
    expect(next.events.booked.find((b) => 'hit' in b.item)?.when).toBeCloseTo(200 + JUMP);
  });

  it('keeps matching sent events on retag and when clearing the tag', () => {
    const p = play();
    const sent = [...p.events.sent];
    expect(sent.length).toBeGreaterThan(0);
    p.setTag('count');
    expect(p.events.sent).toEqual(sent);
    p.setTag(undefined);
    expect(p.events.sent).toEqual(sent);
    p.list(false);
  });

  it('drains what a patch sent, and by tag only that tag', () => {
    const p = play();
    expect(p.events.sent.map((e) => e.event)).toEqual([{ pass: 0 }, { pass: 1 }, { pass: 2 }]);
    expect(p.events.sent.every((e) => e.tags.includes('count'))).toBe(true);
    const sound = play('sound');
    expect(sound.events.sent).toEqual([]);
    expect(sound.events.booked.every((b) => b.item.tags.includes('sound'))).toBe(true);
    expect(sound.events.booked.length).toBeGreaterThan(0);
  });

  it('rebooks an exact tag without replacing live handles or changes', () => {
    const tagged = {
      ...marksHits,
      voices: marksHits.voices.map((voice) => ({
        ...voice,
        tags: voice.tags?.map((tag) => (tag === 'sound' ? ' sound ' : tag)),
      })),
    };
    const subs = subjectsOf(tagged.stage);
    const p = new Player(() => compile(tagged, subs, { solos: true }), subs);
    const id = tagged.voices.find((voice) => voice.tags?.includes(' sound '))?.id;
    if (id === undefined) throw new Error('missing sound voice');
    try {
      playTo(p, 150);
      const build = p.built;
      const handle = p.handleOf(id);
      p.live(id, (h) => {
        h.weight = 0.25;
      });
      const before = p.events.booked.filter((b) => b.when > 150);
      expect(before.length).toBeGreaterThan(0);
      p.setTag(' sound ');
      expect(p.built).toBe(build);
      expect(p.handleOf(id)).toBe(handle);
      expect(handle?.weight).toBe(0.25);
      expect(before.every((b) => b.canceled)).toBe(true);
      playTo(p, 1600);
      expect(p.events.booked.length).toBeGreaterThan(0);
      expect(p.events.booked.every((b) => b.item.tags.includes(' sound '))).toBe(true);
      expect(p.events.sent).toEqual([]);
    } finally {
      p.list(false);
    }
  });

  it('keeps its tag filter across a player that replaces it', () => {
    const old = play('sound');
    const subs = subjectsOf(marksHits.stage);
    const next = new Player(() => compile(marksHits, subs, { solos: true }), subs, {
      levels: marksHits.levels,
      from: old,
    });
    expect(next.events.tag).toBe('sound');
    expect(next.events.booked.length).toBeGreaterThan(0);
    expect(next.events.booked.every((b) => b.item.tags.includes('sound'))).toBe(true);
  });

  it('starts over on a scrub back by replay', () => {
    const p = play();
    p.seekBy = 'replay';
    p.seek(100);
    expect(p.events.sent.map((e) => e.event)).toEqual([{ pass: 0 }]);
  });
});

describe('hits and marks elsewhere', () => {
  it('draws a tick per hit per pass', () => {
    const c = comp([
      voice({ id: 'a', patch: KEYS, loop: 2, rate: 2, hits: [{ at: 100, event: 'x' }] }),
    ]);
    const [clip] = scoreOf(c, subjects).clips;
    expect(clip?.ticks).toEqual([50]);
    expect(clip && tickTimes(clip, 2000)).toEqual([50, 250]);
  });

  it('loads them, and refuses a placement blits would not take', () => {
    const c: Composition = {
      ...comp([once('a', { tags: ['x'], score: 's', hits: [{ at: 0, event: 'e' }] })]),
      announced: [{ name: 'beat', at: 10 }],
    };
    expect(load(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(load({ ...c, announced: [{ name: 'beat' }] })).toBeNull();
    expect(load(comp([once('a', { anchor: { start: { sometime: 'a' } } as never })]))).toBeNull();
    expect(load(comp([once('a', { hits: [{ at: -1, event: 'e' }] })]))).toBeNull();
  });
});

it('books authored scored marks once when solo mixes make private copies', () => {
  const c = {
    ...comp([voice({ id: 'a', patch: KEYS, score: 'intro' })]),
    announced: [
      { name: 'beat', score: 'intro', at: 40 },
      { name: 'beat', score: 'intro · solo a', at: 50 },
    ],
  };
  const player = new Player((listed) => compile(c, subjects, { solos: true, listed }), subjects);
  try {
    playTo(player, 80);
    expect(
      player.events.booked.flatMap(({ item }) =>
        'score' in item && item.name === 'beat' ? [item.score] : [],
      ),
    ).toEqual(['intro', 'intro · solo a']);
  } finally {
    player.list(false);
  }
});
