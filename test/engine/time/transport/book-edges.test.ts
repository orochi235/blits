import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { BookedHit, BookOptions, Marked, MixOptions } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { messages, thrownLater } from '../../../later.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const still = patch<Part, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });

interface Took {
  name: string;
  when: number;
  lateBy: number;
  canceled: boolean;
}

/** What an item is called in a test: a hit's event, a mark's name and mark. */
function nameOf(item: Marked | BookedHit): string {
  if ('hit' in item) return `${String(item.event)}#${item.pass}`;
  return item.mark === undefined ? (item.name ?? '') : `${item.mark}`;
}

/**
 * A mix with a booker on an outside clock that reads host time plus 1000, and what it took. A take
 * of an item named in `throwing` returns a cancel that throws the first time.
 */
function booked(
  opts: Partial<BookOptions> = {},
  mixOpts: MixOptions = {},
  throwing: string[] = [],
) {
  const m = mix<Part, Pose>(K, mixOpts);
  let host = 0;
  const clock = { skew: 1000 };
  const took: Took[] = [];
  const booker = m.book({
    clock: () => host + clock.skew,
    ahead: 100,
    late: 40,
    take(item, when, lateBy) {
      const name = nameOf(item);
      const t: Took = { name, when, lateBy, canceled: false };
      took.push(t);
      let threw = !throwing.includes(name);
      return {
        cancel: () => {
          if (!threw) {
            threw = true;
            throw new Error(`cancel ${name}`);
          }
          t.canceled = true;
        },
      };
    },
    ...opts,
  });
  const sync = (t: number) => {
    host = t;
    m.sync(t);
  };
  /** What it took of hits, not marks. */
  const hits = () => took.filter((t) => t.name.includes('#'));
  return { m, booker, clock, took, hits, sync };
}

describe('a booker whose cancel throws', () => {
  it('cancels the rest and lets go of the mix', () => {
    const { m, booker, took, sync } = booked({}, {}, ['whoosh#0']);
    m.cue({
      patch: still,
      loop: false,
      hits: [
        { at: 50, event: 'whoosh' },
        { at: 60, event: 'clunk' },
      ],
    });
    sync(0);
    const errors = thrownLater(() => booker.cancel());
    expect(messages(errors)).toEqual(['cancel whoosh#0']);
    expect(took.find((t) => t.name === 'clunk#0')?.canceled).toBe(true);
    const n = took.length;
    sync(16);
    expect(took).toHaveLength(n);
  });

  it('finishes the sync whose retraction threw, and takes nothing twice', () => {
    const { m, took, sync } = booked({}, {}, ['clunk#0']);
    const h = m.cue({ patch: still, loop: false, hits: [{ at: 200, event: 'clunk' }] });
    sync(0);
    sync(112);
    m.announce('x', { at: 150 });
    h.rate = 2;
    const errors = thrownLater(() => {
      sync(128);
      sync(144);
    });
    expect(messages(errors)).toEqual(['cancel clunk#0']);
    expect(took.filter((t) => t.name === 'x')).toHaveLength(1);
  });

  it('finishes the sync whose mark retraction threw, and takes nothing twice', () => {
    const { m, took, sync } = booked({ ahead: 500 }, {}, ['coast']);
    const h = m.cue({ patch: still, loop: false });
    sync(0);
    m.announce('a', { at: 30 });
    h.rate = 2;
    const errors = thrownLater(() => {
      sync(10);
      sync(20);
    });
    expect(messages(errors)).toEqual(['cancel coast']);
    expect(took.filter((t) => t.name === 'a')).toHaveLength(1);
  });
});

describe('a take that ends its batch', () => {
  it('cancels what it booked ahead when it cancels its booker', () => {
    const m = mix<Part, Pose>(K);
    const canceled: string[] = [];
    const booker = m.book({
      clock: () => 0,
      ahead: 100,
      late: 40,
      take(item) {
        if (!('hit' in item)) return undefined;
        booker.cancel();
        return { cancel: () => canceled.push(nameOf(item)) };
      },
    });
    m.cue({ patch: still, loop: false, hits: [{ at: 50, event: 'whoosh' }] });
    m.sync(0);
    expect(canceled).toEqual(['whoosh#0']);
  });

  it('cancels what it booked ahead and takes no more of the batch when it seeks the mix', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
    const taken: string[] = [];
    const canceled: string[] = [];
    let seeks = 1;
    m.book({
      clock: () => 0,
      ahead: 100,
      late: 40,
      take(item) {
        const name = nameOf(item);
        taken.push(name);
        if (seeks-- > 0) m.seek(50);
        return { cancel: () => canceled.push(name) };
      },
    });
    for (const t of [0, 50]) m.sync(t);
    m.announce('a', { at: 150 });
    m.announce('b', { at: 160 });
    m.sync(100);
    expect(taken).toEqual(['a']);
    expect(canceled).toEqual(['a']);
  });
});

describe('a booking handed over at the outside clock’s now', () => {
  it('is never taken again when the smoothed prediction moves', () => {
    const { m, clock, hits, sync } = booked();
    m.cue({ patch: still, loop: false, hits: [{ at: 120, event: 'clunk' }] });
    clock.skew = 0;
    sync(0);
    clock.skew = 40;
    sync(100);
    sync(110);
    expect(hits()).toEqual([{ name: 'clunk#0', when: 140, lateBy: 0, canceled: false }]);
  });
});

describe('a booking come due at its old time', () => {
  it('is taken again where a rate change since put it after now', () => {
    const { m, hits, sync } = booked({ ahead: 25 });
    const h = m.cue({ patch: still, loop: false, hits: [{ at: 20, event: 'clunk' }] });
    sync(0);
    h.rate = 0.5;
    sync(20);
    expect(hits()).toEqual([
      { name: 'clunk#0', when: 1020, lateBy: 0, canceled: true },
      { name: 'clunk#0', when: 1040, lateBy: 0, canceled: false },
    ]);
  });
});

describe('a patch with no end', () => {
  it('books its hits', () => {
    const { m, hits, sync } = booked();
    const endless = patch<Part, Pose>(Number.POSITIVE_INFINITY, () => ({ x: 1 }), {
      writes: ['x'],
    });
    m.cue({ patch: endless, hits: [{ at: 50, event: 'tick' }] });
    sync(0);
    expect(hits().map((t) => [t.name, t.when])).toEqual([['tick#0', 1050]]);
  });
});

describe('a seek before the host clock restarts', () => {
  it('lets the marks after the restart be booked', () => {
    const { m, took, sync } = booked({}, { history: { ms: 20000, tape } });
    for (let t = 0; t <= 10000; t += 1000) sync(t);
    m.seek(9000);
    sync(0);
    m.announce('x', { at: 100 });
    sync(50);
    expect(took.map((t) => t.name)).toContain('x');
  });
});

describe('a mark made at the moment of a seek', () => {
  it.each([
    ['back', 50],
    ['ahead', 150],
  ])('is taken where it was made after a seek %s, and not where it was made before', (_, to) => {
    const { m, took, sync } = booked({ ahead: 10 }, { history: { ms: 5000, tape } });
    sync(0);
    sync(100);
    m.announce('before');
    m.seek(to);
    m.announce('after');
    m.cue({ patch: still, loop: false });
    sync(116);
    sync(132);
    const names = took.filter((t) => !t.canceled).map((t) => t.name);
    expect(names).toEqual(['after', 'start', 'in']);
  });
});

describe('a voice whose ramp turns it back', () => {
  it('books a hit it crosses before it turns', () => {
    const { m, hits, sync } = booked();
    sync(0);
    const h = m.cue({ patch: still, loop: false, hits: [{ at: 20, event: 'x' }] });
    h.ramp(-1, 100);
    for (let t = 16; t <= 112; t += 16) sync(t);
    expect(hits().map((t) => t.name)).toEqual(['x#0']);
  });
});

describe('a frame that stalls past an item', () => {
  it('takes a hit late from a voice that ended in the gap', () => {
    const { m, hits, sync } = booked({ ahead: 50, late: 150 });
    const short = patch<Part, Pose>(200, () => ({ x: 1 }), { writes: ['x'] });
    m.cue({ patch: short, loop: false, hits: [{ at: 150, event: 'clunk' }] });
    sync(0);
    sync(210);
    expect(hits()).toEqual([{ name: 'clunk#0', when: 1210, lateBy: 60, canceled: false }]);
  });

  it('takes an announced mark late without history', () => {
    const { m, took, sync } = booked({ ahead: 10, late: 30 });
    sync(0);
    m.announce('x', { at: 100 });
    sync(80);
    sync(110);
    expect(took.filter((t) => t.name === 'x')).toEqual([
      { name: 'x', when: 1110, lateBy: 10, canceled: false },
    ]);
  });
});

it('books a child hit where two backward clocks make it play forward', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const parent = m.owns({});
  m.cue({
    owner: parent,
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    rate: -1,
    hits: [{ at: 70, event: 'crossing' }],
  });
  m.sync(60);
  parent.rate = -1;
  const took: number[] = [];
  m.book({
    clock: () => 60,
    ahead: 35,
    late: 0,
    take: (item, when) => {
      if ('hit' in item) took.push(when);
      return undefined;
    },
  });
  m.sync(60);
  expect(took).toEqual([90]);
});

it('books a late hit crossed just before a ramp reversed', () => {
  const { m, hits, sync } = booked({ ahead: 20, late: 100 });
  sync(0);
  const h = m.cue({ patch: still, loop: false, hits: [{ at: 49, event: 'rise' }] });
  h.ramp(-1, 200);
  sync(0);
  expect(hits()).toHaveLength(0);
  sync(120);
  expect(hits().map(({ name }) => name)).toEqual(['rise#0']);
  expect(hits()[0]?.lateBy).toBeCloseTo(20 + Math.sqrt(200));
  sync(130);
  expect(hits()).toHaveLength(1);
});

it('takes a hit at the very turn of a ramp once, whether the turn is as late as may be or at the last sync', () => {
  const turning = (late: number, frames: number[]) => {
    const { m, hits, sync } = booked({ ahead: 20, late });
    sync(0);
    const h = m.cue({ patch: still, loop: false, hits: [{ at: 50, event: 'top' }] });
    h.ramp(-1, 200);
    for (const t of frames) sync(t);
    return hits().map((t) => [t.when, t.lateBy]);
  };
  expect(turning(20, [0, 120, 136])).toEqual([[1120, 20]]);
  expect(turning(100, [0, 100, 210, 226])).toEqual([[1100, 0]]);
});

describe('a hit where an owner’s turn is the furthest its voice reads', () => {
  /** Voices whose last one reads 100 at 0, runs up to 125 as the first turns at 50, and back. */
  const nested = {
    'one owner': [-1, -1],
    'two owners, the nearer running on': [-1, 1, -1],
    'two owners, both running back': [-1, -1, 1],
  };
  const over = (rates: number[], opts: Partial<BookOptions>) => {
    const b = booked(opts);
    b.sync(0);
    const top = b.m.owns({ rate: rates[0] as number, seek: 100 });
    top.ramp(1, 100);
    let owner = top;
    if (rates.length === 3) {
      const rate = rates[1] as number;
      owner = b.m.owns({ owner, start: 0, rate, seek: rate < 0 ? 200 : 0 });
    }
    const rate = rates.at(-1) as number;
    const hits = [{ at: 120, event: 'top' }];
    b.m.cue({ owner, start: 0, patch: still, loop: false, rate, seek: rate < 0 ? 200 : 0, hits });
    return b;
  };
  // The first owner reads 80 there: 100 - t + t² / 100.
  const crossed = 50 * (1 - Math.sqrt(0.2));

  it.each(Object.entries(nested))('is booked ahead under %s', (_, rates) => {
    const { hits, sync } = over(rates, { ahead: 100 });
    for (let t = 0; t <= 200; t += 16) sync(t);
    expect(hits()).toHaveLength(1);
    expect(hits()[0]).toMatchObject({ lateBy: 0, canceled: false });
    expect(hits()[0]?.when).toBeCloseTo(1000 + crossed, 6);
  });

  it.each(Object.entries(nested))('is taken late under %s', (_, rates) => {
    const { hits, sync } = over(rates, { ahead: 0, late: 100 });
    for (const t of [0, 100, 116]) sync(t);
    expect(hits()).toHaveLength(1);
    expect(hits()[0]?.lateBy).toBeCloseTo(100 - crossed, 6);
  });
});

it('books a hit as its voice comes up to it, not as it runs back through it before a turn', () => {
  const { m, hits, sync } = booked();
  sync(0);
  const h = m.cue({
    patch: still,
    loop: false,
    rate: -1,
    seek: 100,
    hits: [{ at: 90, event: 'up' }],
  });
  h.ramp(1, 100);
  for (let t = 0; t <= 160; t += 16) sync(t);
  expect(hits()).toHaveLength(1);
  expect(hits()[0]?.when).toBeCloseTo(1050 + Math.sqrt(1500), 6);
});

it('finishes the outer hit batch when a take catches a refused sync', () => {
  const m = mix<Part, Pose>(K);
  const takes: unknown[] = [];
  m.book({
    clock: () => 0,
    ahead: 100,
    late: 40,
    take(item) {
      if ('hit' in item) {
        takes.push(item.event);
        if (takes.length === 1) expect(() => m.sync(0)).toThrow(/booking/);
      }
      return undefined;
    },
  });
  m.cue({
    patch: still,
    hits: [
      { at: 50, event: 'first' },
      { at: 60, event: 'second' },
    ],
  });
  m.sync(0);
  expect(takes).toEqual(['first', 'second']);
});

it('stops the batch if a mark retraction cancels its booker', () => {
  const takes: string[] = [];
  const { m, booker, sync } = booked({
    take(item) {
      takes.push(nameOf(item));
      if (!('hit' in item) && item.mark === 'coast') return { cancel: () => booker.cancel() };
      return undefined;
    },
  });
  const h = m.cue({ patch: still, loop: false });
  sync(0);
  sync(320);
  expect(takes).toContain('coast');
  m.announce('new mark', { at: 350 });
  m.cue({ patch: still, hits: [{ at: 30, event: 'hit' }] });
  h.rate = 0.5;
  takes.length = 0;
  sync(330);
  expect(takes).toEqual([]);
});

it('retracts only once when a hit cancels its own booker during retraction', () => {
  let canceled = 0;
  let takes = 0;
  const { m, booker, sync } = booked({
    take(item) {
      if (!('hit' in item)) return undefined;
      takes++;
      return {
        cancel() {
          canceled++;
          booker.cancel();
        },
      };
    },
  });
  const h = m.cue({ patch: still, hits: [{ at: 80, event: 'hit' }] });
  sync(0);
  h.rate = 2;
  sync(10);
  expect(takes).toBe(1);
  expect(canceled).toBe(1);
});

it.each([0, 1])('cancels a take at the outside clock reading after %i ms', (advance) => {
  let outside = 0;
  let canceled = 0;
  const takes: number[] = [];
  const { m, booker, sync } = booked({
    ahead: 50,
    clock: () => outside,
    take(item, when) {
      if (!('hit' in item)) return undefined;
      takes.push(when);
      outside += advance;
      booker.cancel();
      return { cancel: () => canceled++ };
    },
  });
  m.cue({ patch: still, hits: [{ at: 120, event: 'hit' }] });
  sync(0);
  outside = 140;
  sync(100);
  expect(takes).toEqual([140]);
  expect(canceled).toBe(advance === 0 ? 1 : 0);
});

it('does not retrigger an outside clock hit already played when host time restarts', () => {
  const { m, clock, hits, sync } = booked();
  clock.skew = 0;
  sync(1000);
  m.cue({ patch: still, hits: [{ at: 50, event: 'hit' }] });
  sync(1000);
  clock.skew = 1100;
  sync(0);
  expect(hits()).toEqual([{ name: 'hit#0', when: 1050, lateBy: 0, canceled: false }]);
});

it('applies the booker’s tag filter to voices that retire after a seek', () => {
  const { m, hits, sync } = booked({ tag: 'drums', late: 100 }, { history: { ms: 1000, tape } });
  const short = patch<Part, Pose>(200, () => ({ x: 1 }), { writes: ['x'] });
  m.cue({ patch: short, loop: false, hits: [{ at: 150, event: 'untagged' }] });
  sync(0);
  sync(120);
  m.seek(100);
  sync(240);
  expect(hits()).toEqual([]);
});

it('leaves past bookings alone when canceled between syncs', () => {
  let outside = 0;
  const canceled: number[] = [];
  const { m, booker, sync } = booked({
    ahead: 250,
    clock: () => outside,
    take: (item, at) => ('hit' in item ? { cancel: () => canceled.push(at) } : undefined),
  });
  m.cue({
    patch: still,
    hits: [
      { at: 100, event: 'first' },
      { at: 200, event: 'second' },
    ],
  });
  sync(0);
  outside = 120;
  booker.cancel();
  expect(canceled).toEqual([200]);
});

describe('an outside clock left behind the host’s', () => {
  /** A booking of each kind at host 100, with host time past it and the outside clock at 1080. */
  const behind = (late: number) => {
    const kept = booked({ late }, { history: { ms: 1000, tape } });
    const { m, clock, sync } = kept;
    sync(0);
    const short = patch<Part, Pose>(110, () => ({ x: 1 }), { writes: ['x'] });
    m.cue({ patch: short, loop: false, hits: [{ at: 100, event: 'hit' }], marks: { mid: 100 } });
    m.announce('said', { at: 100 });
    sync(50);
    clock.skew = 970;
    sync(110);
    clock.skew = 960;
    sync(120);
    return kept;
  };
  const at100 = (took: Took[]) =>
    took.filter((t) => t.when === 1100).map((t) => [t.name, t.canceled]);

  for (const late of [0, 50]) {
    it(`has a cancel take back what it has yet to play, ${late} ms late`, () => {
      const { booker, took } = behind(late);
      const names = ['mid', 'said', 'hit#0'];
      expect(
        at100(took)
          .map(([n]) => n)
          .sort(),
      ).toEqual([...names].sort());
      expect(at100(took).every(([, canceled]) => canceled === false)).toBe(true);
      booker.cancel();
      expect(at100(took).every(([, canceled]) => canceled)).toBe(true);
    });

    it(`has a seek back take back what it has yet to play, ${late} ms late`, () => {
      const { m, took } = behind(late);
      m.seek(60);
      expect(at100(took)).toHaveLength(3);
      expect(at100(took).every(([, canceled]) => canceled)).toBe(true);
    });
  }

  it('leaves alone what it has played since', () => {
    const { booker, clock, took, sync } = behind(50);
    clock.skew = 1000;
    sync(130);
    booker.cancel();
    expect(at100(took).every(([, canceled]) => canceled === false)).toBe(true);
  });
});

describe('an item whose take threw', () => {
  /** A voice with a hit and a mark at 150, every take of which throws, and what was asked for. */
  const failing = () => {
    const asked: string[] = [];
    const kept = booked(
      {
        take(item) {
          const name = nameOf(item);
          if (name !== 'mid' && name !== 'clunk#0') return;
          asked.push(name);
          throw new Error(name);
        },
      },
      { history: { ms: 1000, tape } },
    );
    const h = kept.m.cue({
      patch: still,
      loop: false,
      hits: [{ at: 150, event: 'clunk' }],
      marks: { mid: 150 },
    });
    return { ...kept, h, asked: () => [...asked].sort() };
  };

  for (const [moves, rate] of [
    ['within the window', 0.8],
    ['past the window and back', 0.2],
    ['to no time at all and back', 0],
  ] as const)
    it(`is not taken again when it moves ${moves}`, () => {
      const { h, asked, sync } = failing();
      thrownLater(() => {
        sync(0);
        sync(60);
        expect(asked()).toEqual(['clunk#0', 'mid']);
        h.rate = rate;
        for (const t of [70, 80, 90]) sync(t);
        h.rate = 1;
        for (let t = 100; t < 400; t += 10) sync(t);
      });
      expect(asked()).toEqual(['clunk#0', 'mid']);
    });

  it('is taken again once a seek has the mix play it again', () => {
    const { m, asked, sync } = failing();
    thrownLater(() => {
      for (const t of [0, 60, 200, 260]) sync(t);
      m.seek(60);
      sync(270);
    });
    expect(asked()).toEqual(['clunk#0', 'clunk#0', 'mid', 'mid']);
  });
});

describe('an outside clock apart from host time', () => {
  /**
   * A booker on a clock set by hand, told only of a hit and an announced mark, both at 100 and named
   * `hit#0` and `mark`, and what it took: when, how late, and whether canceled.
   */
  function apart(opts: Partial<BookOptions> = {}, mixOpts: MixOptions = {}) {
    const clock = { at: 0 };
    const b = booked({ clock: () => clock.at, ahead: 150, ...opts }, mixOpts);
    const voice = b.m.cue({ patch: still, loop: false, hits: [{ at: 100, event: 'hit' }] });
    b.m.announce('mark', { at: 100 });
    const sync = (host: number, outside: number) => {
      clock.at = outside;
      b.m.sync(host);
    };
    const both = () =>
      ['hit#0', 'mark'].map((name) =>
        b.took
          .filter((t) => t.name === name)
          .map((t) => [t.when, t.lateBy, t.canceled ? 'canceled' : 'kept']),
      );
    return { ...b, voice, clock, sync, both };
  }
  const twice = <T>(x: T) => [x, x];

  it('takes nothing again that the outside clock jumped past', () => {
    const { m, sync, both } = apart();
    sync(0, 0);
    sync(16, 120);
    m.rate = 0.5;
    for (let t = 32; t <= 300; t += 16) sync(t, t + 104);
    expect(both()).toEqual(twice([[100, 0, 'kept']]));
  });

  it('takes a queued item again, late, once the mix passes it with the outside clock suspended', () => {
    const { sync, both } = apart();
    sync(0, 0);
    sync(120, 0);
    sync(136, 16);
    expect(both()).toEqual(
      twice([
        [100, 0, 'canceled'],
        [0, 20, 'kept'],
      ]),
    );
  });

  it('cancels what the outside clock has yet to play, though host time passed it', () => {
    const { booker, sync, both } = apart();
    sync(0, 0);
    sync(80, 80);
    sync(105, 80);
    booker.cancel();
    // The 25 ms it fell behind is jitter, not a jump, so what is queued is not taken again.
    expect(both()).toEqual(twice([[100, 0, 'canceled']]));
  });

  it('leaves alone what the outside clock played before a seek between syncs', () => {
    const { m, clock, sync, both } = apart({}, { history: { ms: 5000, tape } });
    sync(0, 0);
    sync(16, 16);
    clock.at = 120;
    m.seek(10);
    expect(both()).toEqual(twice([[100, 0, 'kept']]));
  });

  it.each([
    ['without history', {}],
    ['under history', { history: { ms: 5000, tape } }],
  ])(
    'keeps what is queued as a voice ends just before the outside clock gets there, %s',
    (_, o) => {
      const { m, sync, booker, took } = apart({ late: 0 }, o);
      const short = patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
      m.cue({ patch: short, loop: false, name: 'short', hits: [{ at: 99, event: 'tail' }] });
      sync(0, 0);
      sync(98, 90);
      for (const t of [106, 107]) sync(t, t - 8);
      expect(took.filter((t) => t.canceled)).toEqual([]);
      // Still queued, so a cancel reaches them.
      booker.cancel();
      const canceled = took.filter((t) => t.canceled).map((t) => t.name);
      expect(canceled).toEqual(expect.arrayContaining(['tail#0', 'hit#0', 'mark', 'coast', 'end']));
    },
  );

  it('books by the outside clock’s own reading when host time starts again', () => {
    const { sync, both } = apart({ ahead: 100 });
    sync(0, 1000);
    sync(-10, 1016);
    expect(both()).toEqual(
      twice([
        [1100, 0, 'canceled'],
        [1116, 0, 'kept'],
      ]),
    );
  });

  it('cancels an item first taken at the outside clock’s very reading', () => {
    const { booker, sync, both } = apart({ ahead: 0 });
    sync(0, 0);
    sync(100, 100);
    booker.cancel();
    expect(both()).toEqual(twice([[100, 0, 'canceled']]));
  });

  it('takes a queued item again at the time it moved to, though it moved too little to be retimed', () => {
    const items: { timestamp: number; lateBy: number }[] = [];
    const take: BookOptions['take'] = (item, _, lateBy) => {
      if ('hit' in item || item.mark === 'mid') items.push({ timestamp: item.timestamp, lateBy });
    };
    const { m, sync } = apart({ take, late: 19.75 });
    const h = m.cue({
      patch: still,
      loop: false,
      hits: [{ at: 100, event: 'mid' }],
      marks: { mid: 100 },
    });
    items.length = 0;
    sync(0, 0);
    h.rate = 100 / 100.5;
    sync(120, 0);
    const again = items.filter((i) => i.lateBy > 0);
    expect(again).toHaveLength(2);
    for (const i of again) {
      expect(i.timestamp).toBeCloseTo(100.5);
      expect(i.lateBy).toBeCloseTo(19.5);
    }
  });

  it('cancels what a voice cut short never reached, though host time passed it', () => {
    const { voice, sync, took } = apart({ ahead: 500, late: 0 });
    sync(0, 0);
    sync(80, 75);
    voice.fade({ over: 0 });
    sync(500, 98);
    const canceled = took.filter((t) => t.canceled).map((t) => t.name);
    expect(canceled).toEqual(expect.arrayContaining(['hit#0', 'coast', 'out', 'end']));
    expect(canceled).not.toContain('mark');
  });

  describe('reading exactly the time of what it was handed', () => {
    const due = () => {
      const b = apart({}, { history: { ms: 5000, tape } });
      b.sync(0, 0);
      b.m.announce('now', { at: 20 });
      b.sync(20, 20);
      return { ...b, now: () => b.took.filter((t) => t.name === 'now') };
    };
    const stops: [string, (b: ReturnType<typeof due>) => void][] = [
      ['a cancel', ({ booker }) => booker.cancel()],
      ['a seek', ({ m }) => m.seek(10)],
    ];

    it.each(stops)('has %s take it back', (_, stop) => {
      const b = due();
      stop(b);
      expect(b.now()).toEqual([{ name: 'now', when: 20, lateBy: 0, canceled: true }]);
    });

    it.each(stops)('has %s leave it once the clock is past it', (_, stop) => {
      const b = due();
      b.clock.at = 21;
      stop(b);
      expect(b.now()).toEqual([{ name: 'now', when: 20, lateBy: 0, canceled: false }]);
    });

    it('keeps it queued while suspended, and takes it back on a cancel', () => {
      const b = due();
      for (const t of [30, 40, 50]) b.sync(t, 20);
      expect(b.now()).toEqual([{ name: 'now', when: 20, lateBy: 0, canceled: false }]);
      b.booker.cancel();
      expect(b.now()).toEqual([{ name: 'now', when: 20, lateBy: 0, canceled: true }]);
    });
  });
});

it('cancels a late mark before the outside clock passes the time given to take', () => {
  const taken: number[] = [];
  let canceled = 0;
  const { m, booker, sync } = booked({
    late: 40,
    take(_item, when) {
      taken.push(when);
      return { cancel: () => canceled++ };
    },
  });
  sync(0);
  m.announce('late', { at: 100 });
  sync(120);
  expect(taken).toEqual([1120]);
  booker.cancel();
  expect(canceled).toBe(1);
});

it('leaves a future hit available when a reverse drive turns forward', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  m.cue({ patch: still, hits: [{ at: 200, event: 'future' }] });
  m.sync(100);
  const taken: number[] = [];
  m.book({
    clock: () => 100,
    ahead: 150,
    late: 0,
    take(item) {
      taken.push(item.timestamp);
    },
  });
  m.rate = -1;
  m.sync(100);
  expect(taken).toEqual([]);
  m.rate = 1;
  m.sync(100);
  expect(taken).toEqual([200]);
});

it.each([0, 80, 150])(
  'keeps a due mark and hit only if the seek to %i leaves them behind',
  (elapsed) => {
    let outside = 0;
    const { m, took, sync } = booked({ ahead: 40, clock: () => outside });
    sync(0);
    const h = m.cue({
      patch: still,
      hits: [{ at: 100, event: 'mid' }],
      marks: { mid: 100 },
    });
    outside = 80;
    sync(80);
    outside = 90;
    sync(105);
    sync(110);
    h.seek(elapsed);
    sync(115);
    const original = took.filter(
      (item) => item.when === 100 && ['mid', 'mid#0'].includes(item.name),
    );
    expect(original).toHaveLength(2);
    expect(original.map((item) => item.canceled)).toEqual([elapsed < 100, elapsed < 100]);
  },
);

it('takes a hit once when a preceding take seeks it to a new crossing', () => {
  const taken: number[] = [];
  let outside = 20;
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: still, hits: [{ at: 60, event: 'hit' }] });
  m.announce('seek', { at: 40 });
  m.book({
    ahead: 100,
    late: 40,
    clock: () => outside,
    take(item) {
      if ('hit' in item) taken.push(item.timestamp);
      else if (item.name === 'seek') h.seek(10);
    },
  });
  m.sync(20);
  expect(taken).toEqual([70]);
  outside = 80;
  m.sync(80);
  expect(taken).toEqual([70]);
});

it('takes retimed hits in timestamp order', () => {
  const taken: number[] = [];
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const moved = m.cue({ patch: still, hits: [{ at: 40, event: 'moves' }] });
  m.cue({ patch: still, hits: [{ at: 60, event: 'stands' }] });
  m.announce('slow');
  m.book({
    clock: () => 0,
    ahead: 100,
    late: 0,
    take(item) {
      if ('hit' in item) taken.push(item.timestamp);
      else if (item.name === 'slow') moved.rate = 0.5;
    },
  });
  m.sync(0);
  expect(taken).toEqual([60, 80]);
});

it.each([false, true])('rechecks a hit due now after an earlier take, late mark %s', (mark) => {
  const taken: unknown[] = [];
  const m = mix<Part, Pose>(K);
  m.sync(0);
  if (!mark) m.cue({ patch: still, hits: [{ at: 100, event: 'first' }] });
  const moved = m.cue({ patch: still, hits: [{ at: 100, event: 'moved' }] });
  if (mark) m.announce('first', { at: 90 });
  m.book({
    clock: () => 100,
    ahead: 0,
    late: mark ? 30 : 0,
    take(item) {
      if ('hit' in item && item.event === 'moved') taken.push(item.event);
      if (('hit' in item ? item.event : item.name) === 'first') moved.seek(50);
    },
  });
  m.sync(100);
  expect(taken).toEqual([]);
});

it('rechecks the first queued mark after a retraction callback', () => {
  const taken: string[] = [];
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const first = m.cue({ patch: still, hits: [{ at: 40, event: 'first' }] });
  const marked = m.cue({ patch: still, marks: { mid: 70 } });
  let host = 0;
  m.book({
    clock: () => host,
    ahead: 50,
    late: 0,
    take(item) {
      if ('hit' in item) return { cancel: () => marked.fade({ over: 0 }) };
      if (item.mark === 'mid') taken.push(item.mark);
    },
  });
  m.sync(0);
  first.rate = 0.5;
  host = 25;
  m.sync(host);
  expect(taken).toEqual([]);
});

it.each([
  ['instant reversal', 0, 100, 120, -1, 40],
  ['replaced trough', 100, 80, 90, 2, 90],
] as const)('finds a late hit across a %s', (_, elapsed, hit, end, rate, late) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: still, tags: ['hit'], hits: [{ at: hit, event: 'hit' }] });
  if (elapsed > 0) {
    h.seek(elapsed);
    h.rate = -1;
    h.ramp(1, 100);
  }
  let host = 0;
  m.book({
    tag: 'switch',
    clock: () => host,
    ahead: 0,
    late: 0,
    take: () => {
      h.rate = rate;
    },
  });
  const took: number[] = [];
  m.book({
    tag: 'hit',
    clock: () => host,
    ahead: rate < 0 ? 50 : 0,
    late,
    take(item) {
      if ('hit' in item) took.push(item.timestamp);
    },
  });
  m.announce('switch', { at: end, tags: ['switch'] });
  m.sync(0);
  host = end;
  m.sync(host);
  expect(took).toHaveLength(1);
  expect(took[0]).toBeLessThan(end);
});

it('finds a late hit before a turn on a booker’s first scan', () => {
  const { m, sync } = booked();
  sync(0);
  const h = m.cue({ patch: still, hits: [{ at: 49, event: 'before turn' }] });
  h.ramp(-1, 200);
  const took: number[] = [];
  m.book({
    clock: () => 120,
    ahead: 0,
    late: 100,
    take(item) {
      if ('hit' in item) took.push(item.timestamp);
    },
  });
  sync(120);
  expect(took[0]).toBeCloseTo(100 - Math.sqrt(200));
});

it('remembers the forward crossing when a mix seeks into an instant reversal', () => {
  const { m, hits, sync } = booked({ ahead: 0, late: 100 }, { history: { ms: 1000, tape } });
  sync(0);
  const h = m.cue({ patch: still, hits: [{ at: 130, event: 'hit' }] });
  sync(150);
  h.rate = -1;
  sync(200);
  m.seek(185);
  h.rate = 1;
  sync(220);
  expect(hits()).toHaveLength(1);
});

it('looks for a forward crossing after a seek resets a reversing voice', () => {
  const { m, hits, sync } = booked({ ahead: 0, late: 140 });
  sync(0);
  const h = m.cue({ patch: still, hits: [{ at: 90, event: 'hit' }] });
  h.seek(60);
  h.ramp(-1, 200);
  sync(140);
  h.seek(100);
  h.rate = -1;
  h.ramp(1, 100);
  sync(141);
  sync(240);
  expect(hits()).toHaveLength(2);
});
