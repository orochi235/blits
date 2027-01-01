import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { mix } from '../../../src/engine/mix/mixer.js';
import { spring, tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';
import { at, K, make, marksOf, type Pose, part, type Row, r } from '../../arc-fixtures.js';

describe('arc parts', () => {
  it('leaves no owner or child when a reused part has its own start anchor', () => {
    const m = make();
    const enter = { patch: part('a', 100), anchor: { start: 100 } };
    expect(() => m.arc({ name: 'refused', enter: enter as never })).toThrow(/part takes no anchor/);
    expect(m.voices()).toHaveLength(0);
  });

  it('treats an empty part list as a part the arc lacks', () => {
    const m = make();
    m.arc({
      enter: { patch: part('a', 100) },
      active: [],
      exit: { patch: part('c', 100) },
      hold: 300,
      blend: 40,
    });
    expect(at(m, 200)).toEqual([1, 0, 0]);
  });

  it('holds a durationless active open, and refuses a durationless enter or exit', () => {
    const m = make();
    const h = m.arc({ active: { patch: part('b', 0) } });
    expect(at(m, 500)).toEqual([0, 1, 0]);
    expect(h.state).not.toBe('done');
    expect(() => make().arc({ enter: { patch: part('a', 0) } })).toThrow(/enter has to end/);
    expect(() => make().arc({ exit: { patch: part('c', 0) } })).toThrow(/exit has to end/);
  });

  it('plays the active on through a fade begun in its hold, with no exit', () => {
    const m = make();
    const h = m.arc({
      active: { patch: part('b', 1000) },
      exit: { patch: part('c', 200) },
      hold: 200,
    });
    at(m, 150);
    h.fade({ over: 100 });
    expect(at(m, 225)).toEqual([0, 0.25, 0]);
  });

  it('leaves when a fade begun in its hold ends, not at the end its exit would have had', () => {
    const m = make();
    const h = m.arc({
      name: 'w',
      active: { patch: part('b', 1000) },
      exit: { patch: part('c', 100) },
      hold: 100,
    });
    at(m, 50);
    h.fade({ over: 300 });
    expect(marksOf(m, 'w').end).toBe(350);
    expect(at(m, 250)).toEqual([0, 0.333, 0]);
    expect(h.state).toBe('fading');
    at(m, 351);
    expect(h.state).toBe('done');
  });

  it('ends where a fade set for its exit takes it out before the exit ends', () => {
    const m = make();
    const h = m.arc({
      name: 'w',
      active: { patch: part('b', 1000) },
      exit: { patch: part('c', 200) },
      hold: 200,
    });
    at(m, 100);
    h.fade({ at: 250, over: 0 });
    expect(marksOf(m, 'w')).toMatchObject({ out: 200, end: 250 });
  });

  it('leaves at its own end under a fade begun in its exit, whichever frame notices', () => {
    for (const t of [210, 260]) {
      // History keeps its marks once it has left.
      const m = make({ history: { ms: 10_000, tape } });
      const h = m.arc({
        name: 'w',
        active: { patch: part('b', 1000) },
        exit: { patch: part('c', 100) },
        hold: 100,
      });
      at(m, 150);
      h.fade({ over: 100 });
      expect(marksOf(m, 'w').end).toBe(200);
      at(m, t);
      expect(h.state).toBe('done');
      expect(marksOf(m, 'w').end).toBe(200);
    }
  });

  it('settles played false when faded in its hold after its parts ran out', async () => {
    const m = make();
    const h = m.arc({ active: { patch: part('b', 100), loop: false }, hold: 1000 });
    at(m, 150);
    h.fade({ over: 0 });
    at(m, 250);
    await expect(h.played).resolves.toBe(false);
  });

  it('starts an open arc’s exit at its release, not at the first sync after its cue', () => {
    const m = make();
    const h = m.arc({
      active: { patch: part('b', 1000) },
      exit: { name: 'x', patch: part('c', 200) },
      hold: 'open',
    });
    at(m, 200);
    at(m, 300);
    h.release();
    expect(marksOf(m, 'x')).toMatchObject({ start: 300, coast: 500 });
  });

  it('cues none of an arc where one of its parts is refused', () => {
    const m = make();
    const stray = patch<Row, Pose>(100, () => ({}), { writes: ['zz' as keyof Pose] });
    expect(() =>
      m.arc({ enter: { patch: part('a', 100) }, active: { patch: stray }, hold: 'open' }),
    ).toThrow(/no channel zz/);
    expect(at(m, 50)).toEqual([0, 0, 0]);
    expect(m.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)).toEqual([]);
  });

  it('wakes its listeners once its parts are cued', () => {
    const m = make();
    let seen: (string | undefined)[] = [];
    m.onWake(() => {
      seen = m.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY).map((e) => e.name);
    });
    m.arc({ name: 'w', enter: { name: 'e', patch: part('a', 100) } });
    expect(seen).toContain('e');
  });

  it('gives a release its wake listener makes no blend lead once the listener reduces motion', () => {
    let still = false;
    const m = make({ reduce: () => still });
    const open = m.arc({
      active: { patch: part('b', 1000) },
      exit: { name: 'x', patch: part('c', 200) },
      hold: 'open',
      blend: 100,
    });
    at(m, 0);
    at(m, 300);
    m.onWake(() => {
      still = true;
      open.release();
    });
    m.arc({ enter: { patch: part('a', 100) } });
    const exit = m
      .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
      .find((e) => e.name === 'x' && e.mark === 'start');
    expect(exit?.timestamp).toBe(300);
  });

  it('plays an elapsed part again on a seek of its handle back under history', () => {
    const m = make({ history: { ms: 10_000, tape } });
    const h = m.arc({ enter: { patch: part('a', 100) }, active: { patch: part('b', 300) } });
    expect(at(m, 150)).toEqual([0, 1, 0]);
    at(m, 200);
    h.seek(50);
    expect(at(m, 200)).toEqual([1, 0, 0]);
    expect(at(m, 300)).toEqual([0, 1, 0]);
  });

  it('lists no mark a part would reach only after it leaves the arc', () => {
    const m = make();
    m.arc({
      enter: { name: 'e', patch: part('a', 300), duration: 100, marks: { early: 50, late: 200 } },
      active: { patch: part('b', 300) },
    });
    const e = marksOf(m, 'e');
    expect(e.early).toBe(50);
    expect(e.late).toBeUndefined();
    expect(e.coast).toBeUndefined();
  });
});

it('finishes fading the enter instead of switching to active', () => {
  const m = make();
  const h = m.arc({
    enter: { patch: part('a', 100) },
    active: { patch: part('b', 100) },
    hold: 'open',
  });
  at(m, 50);
  h.fade({ over: 200 });
  expect(at(m, 150)).toEqual([0.5, 0, 0]);
});

it('leaves a fading exit in place when the arc clock pauses', () => {
  const m = make({ history: { ms: 10_000, tape } });
  const h = m.arc({
    name: 'arc',
    active: { patch: part('b', 100) },
    exit: { patch: part('c', 100) },
    hold: 100,
  });
  at(m, 120);
  h.fade({ over: 100 });
  at(m, 130);
  h.rate = 0;
  expect(at(m, 150)).toEqual([0, 0, 0.7]);
  expect(marksOf(m, 'arc').coast).toBe(100);
});

it('restores a blended enter after reduced motion ends', () => {
  let reduced = false;
  const m = make({ reduce: () => reduced });
  m.arc({ enter: { patch: part('a', 100) }, active: { patch: part('b', 300) }, blend: 100 });
  reduced = true;
  expect(at(m, 105)).toEqual([0, 1, 0]);
  reduced = false;
  expect(at(m, 110)).toEqual([0.4, 0.6, 0]);
});

it.each([
  { at: 150, over: 50 },
  { at: 300, over: 0 },
])('settles played at the natural end before a later fade', async (fade) => {
  const m = make({ history: { ms: 10_000, tape } });
  const h = m.arc({
    name: 'arc',
    active: { patch: part('b', 100) },
    exit: { patch: part('c', 100) },
  });
  h.fade(fade);
  at(m, 350);
  await expect(h.played).resolves.toBe(true);
  expect(marksOf(m, 'arc').end).toBe(200);
});

it('omits an arc’s fade-in mark and pending transitions when it retires early', () => {
  const m = make({ history: { ms: 10_000, tape } });
  const owner = m.owns({});
  m.arc({ owner, name: 'arc', active: { patch: part('b', 300) }, fade: { in: 200 } });
  at(m, 100);
  owner.fade({ over: 0 });
  at(m, 110);
  expect(marksOf(m, 'arc')).toEqual({ start: 0, end: 100 });
});

it('lists the scheduled part end and excludes marks that the arc cuts off', () => {
  const m = make();
  m.arc({
    enter: { name: 'enter', patch: part('a', 100) },
    active: { name: 'active', patch: part('b', 300), marks: { late: 200 }, loop: false },
    hold: 100,
  });
  expect(marksOf(m, 'enter').end).toBe(100);
  expect(marksOf(m, 'active')).toMatchObject({ start: 100, end: 200 });
  expect(marksOf(m, 'active').late).toBeUndefined();
  expect(marksOf(m, 'active').coast).toBeUndefined();
});

it('finishes the enter at an anchored in mark', () => {
  const m = make();
  m.arc({ name: 'arc', rate: 2, enter: { patch: part('a', 100) }, anchor: { in: 500 } });
  expect(marksOf(m, 'arc')).toMatchObject({ start: 450, in: 500 });
});

it('accounts for the pending ramp when placing an arc at full in', () => {
  const m = make();
  const arc = m.arc({ name: 'arc', enter: { patch: part('a', 150) }, anchor: { in: 500 } });
  arc.ramp(2, 100);
  m.sync(1);
  expect(marksOf(m, 'arc')).toMatchObject({ start: 400, in: 500 });
});

it('leaves no arc after refusing a replacement on a sleeping or backward clock', () => {
  for (const sleeping of [true, false]) {
    const m = make({ history: { ms: 1000, tape } });
    const owner = sleeping ? undefined : m.owns({});
    if (owner !== undefined) m.cue({ owner, patch: part('a', 100), loop: true });
    m.sync(50);
    if (owner !== undefined) owner.rate = -1;
    else expect(m.inert).toBe(true);
    expect(() =>
      m.arc({
        owner,
        name: 'refused',
        enter: {
          patch: spring<Row, Pose>('a', { to: 1 }),
          replaces: 'earlier',
          subjects: [r],
          duration: 100,
        },
      }),
    ).toThrow(/replac/);
    expect(m.voices('refused')).toHaveLength(0);
  }
});

it('leaves no owner when a replacement enter is refused on a future arc', () => {
  const m = make();
  expect(() =>
    m.arc({
      name: 'arc',
      start: 300,
      enter: {
        patch: spring<Row, Pose>('a', { to: 1 }),
        replaces: 'earlier',
        subjects: [r],
        duration: 100,
      },
    }),
  ).toThrow(/starts at its cue/);
  expect(marksOf(m, 'arc')).toEqual({});
});

it.each([true, false])(
  'blends the initial incoming motion value before its cue, lanes %s',
  (lanes) => {
    const m = make({ lanes });
    m.arc({
      enter: { patch: part('a', 100) },
      active: { patch: spring<Row, Pose>('b', { from: 1, to: 3 }) },
      hold: 200,
      blend: 40,
    });
    expect(at(m, 90)).toEqual([0.75, 0.25, 0]);
    const [, active] = at(m, 110);
    expect(active).toBeGreaterThan(0.75);
  },
);

it('moves an already visited exit when released after a backward handle seek', () => {
  const m = make({ history: { ms: 10_000, tape } });
  const falling = patch<Row, Pose>(100, (u) => ({ c: 1 - u }), { writes: ['c'] });
  const h = m.arc({
    name: 'arc',
    active: { patch: part('b', 100) },
    hold: 500,
    exit: { patch: falling, name: 'exit' },
  });
  expect(at(m, 550)).toEqual([0, 0, 0.5]);
  h.seek(200);
  h.release();
  expect(marksOf(m, 'exit').start).toBe(550);
  expect(at(m, 600)).toEqual([0, 0, 0.5]);
});

it('refuses an arc as an ordinary cue owner', () => {
  const m = make();
  const arc = m.arc({ active: { patch: part('b', 100) }, hold: 'open' });
  // @ts-expect-error an arc's parts must be given through mix.arc
  expect(() => m.cue({ patch: part('c', 100), owner: arc })).toThrow(/only the parts/);
});

it('omits an exit start as soon as a fade is scheduled during the hold', () => {
  const m = make({ history: { ms: 1000, tape } });
  const arc = m.arc({
    active: { patch: part('b', 100) },
    exit: { patch: part('c', 100), name: 'exit child' },
  });
  expect(marksOf(m, 'exit child').start).toBe(100);
  arc.fade({ at: 50, over: 300 });
  expect(marksOf(m, 'exit child').start).toBeUndefined();
});

it('omits inner marks after the effective blend boundary in reduced motion', () => {
  const m = make({ reduce: true, history: { ms: 1000, tape } });
  m.arc({
    enter: { patch: part('a', 300), duration: 100, name: 'enter', marks: { inside: 115 } },
    active: { patch: part('b', 300) },
    blend: 40,
  });
  expect(marksOf(m, 'enter').inside).toBeUndefined();
});

it('clamps the end of an arc cued past its duration to its start', () => {
  const m = make({ history: { ms: 1000, tape } });
  m.sync(500);
  m.arc({ active: { patch: part('b', 100) }, name: 'skip', seek: 200 });
  expect(marksOf(m, 'skip').end).toBe(500);
  m.sync(510);
  expect(marksOf(m, 'skip').end).toBe(500);
});

it('keeps an arc’s reached in mark when its clock pauses', () => {
  const m = make();
  const arc = m.arc({
    name: 'pause',
    enter: { patch: part('a', 100) },
    active: { patch: part('b', 500) },
  });
  m.sync(150);
  expect(marksOf(m, 'pause').in).toBe(100);
  arc.rate = 0;
  expect(marksOf(m, 'pause').in).toBe(100);
});

it('retires a reversing arc where it returns to its start', async () => {
  const m = make({ history: { ms: 1000, tape } });
  const arc = m.arc({ name: 'back', active: { patch: part('b', 200) } });
  m.sync(50);
  arc.rate = -1;
  m.sync(120);
  expect(arc.state).toBe('done');
  expect(marksOf(m, 'back').end).toBe(100);
  await expect(arc.played).resolves.toBe(true);
});

it('does not list a child’s scheduled fade after its owner ends it', () => {
  const m = make({ history: { ms: 1000, tape } });
  const owner = m.owns({});
  const h = m.cue({ patch: part('b', 500), owner, name: 'child' });
  h.fade({ at: 400, over: 50 });
  m.sync(100);
  owner.fade({ over: 0 });
  expect(marksOf(m, 'child').end).toBe(100);
  expect(marksOf(m, 'child').out).toBe(100);
});

it('lists an inner mark a backward voice reaches after turning forward', () => {
  const m = make({ history: { ms: 1000, tape } });
  const h = m.cue({
    patch: part('b', 100),
    name: 'turn',
    rate: -1,
    seek: 80,
    marks: { inside: 50 },
  });
  m.sync(40);
  h.rate = 1;
  expect(marksOf(m, 'turn').inside).toBe(50);
  m.sync(60);
  expect(marksOf(m, 'turn').inside).toBe(50);
});

it('keeps the fading part and its planned marks across a scheduled fade', () => {
  for (const beforeHold of [true, false]) {
    const m = make();
    const playing = { name: 'part', patch: part('a', 300), marks: { hit: 125 }, loop: false };
    const h = m.arc({
      enter: beforeHold ? { ...playing, duration: 100 } : undefined,
      active: beforeHold ? { patch: part('b', 100) } : playing,
      exit: { patch: part('c', 100) },
      hold: 100,
    });
    h.fade({ at: 50, over: 200 });
    expect(marksOf(m, 'part')).toMatchObject({ hit: 125, out: 250, end: 250 });
    m.sync(75);
    expect(marksOf(m, 'part')).toMatchObject({ hit: 125, out: 250, end: 250 });
  }
});

it('retains a part handoff across owner retirement and hides an empty blended part', () => {
  const m = make({ history: { ms: 1000, tape } });
  m.arc({
    enter: { name: 'first', patch: part('a', 100) },
    active: { name: 'empty', patch: part('b', 200), marks: { hit: 10 } },
    exit: { patch: part('c', 200) },
    hold: 0,
    blend: 40,
  });
  expect(marksOf(m, 'first')).toMatchObject({ out: 120, end: 120 });
  expect(marksOf(m, 'empty')).toEqual({});
  m.sync(400);
  expect(marksOf(m, 'first')).toMatchObject({ out: 120, end: 120 });
});

it('classifies a backdated fade on the clock that ran then', () => {
  const m = make({ history: { ms: 1000, tape } });
  const h = m.arc({
    enter: { patch: part('a', 100) },
    active: { patch: part('b', 100) },
    hold: 'open',
  });
  m.sync(200);
  h.rate = 0;
  h.fade({ at: 50, over: 400 });
  expect(at(m, 250)).toEqual([0.5, 0, 0]);
});

it('keeps a reached exit boundary when paused', () => {
  const m = make({ history: { ms: 1000, tape } });
  const h = m.arc({
    name: 'arc',
    active: { patch: part('a', 100) },
    exit: { patch: part('c', 200) },
  });
  m.sync(150);
  h.rate = 0;
  expect(marksOf(m, 'arc')).toMatchObject({ coast: 100, out: 100 });
});

it('predicts retirement when an arc heads backward', () => {
  const m = make();
  const h = m.arc({ name: 'arc', active: { patch: part('a', 200) } });
  m.sync(50);
  h.rate = -1;
  expect(marksOf(m, 'arc').end).toBe(100);
});

it('retires an arc that crosses its forward end between frames before turning', () => {
  const m = make({ history: { ms: 1000, tape } });
  const h = m.arc({ name: 'arc', active: { patch: part('a', 100) } });
  m.sync(50);
  h.ramp(-1, 240);
  m.sync(290);
  expect(h.state).toBe('done');
  expect(marksOf(m, 'arc').end).toBeCloseTo(121.01, 2);
});

it('releases an inert arc on the wake frame', () => {
  const m = make({ history: { ms: 2000, tape } });
  const h = m.arc({ name: 'arc', active: { patch: part('a', 100), loop: false }, hold: 'open' });
  m.sync(200);
  expect(m.inert).toBe(true);
  h.release();
  expect(h.state).not.toBe('done');
  m.sync(1000);
  expect(marksOf(m, 'arc').end).toBe(1000);
});

it('keeps a passed handoff when a reversing arc will leave before its fade', () => {
  const m = make({ history: { ms: 1000, tape } });
  const h = m.arc({
    enter: { name: 'opening', patch: part('a', 100) },
    active: { patch: part('b', 400) },
    hold: 400,
  });
  at(m, 0);
  at(m, 150);
  h.rate = -1;
  h.fade({ at: 350, over: 50 });
  expect(marksOf(m, 'opening').end).toBe(100);
});

it('lets a scheduled fade release an enter before its clock stops', () => {
  const m = make();
  const arc = m.arc({
    enter: { tags: ['opening'], patch: part('a', 300), duration: 100 },
    hold: 300,
  });
  const [enter] = m.voices('opening');
  expect(enter).toBeDefined();
  arc.fade({ at: 50, over: 300 });
  if (enter !== undefined) expect(m.timing(enter).plays?.to).toBe(300);
});

it('lets the active part carry a fade near an empty exit', () => {
  const m = make();
  const h = m.arc({
    hold: 200,
    blend: 100,
    active: { patch: part('b', 200) },
    exit: { patch: part('c', 100), duration: 0 },
  });
  at(m, 0);
  at(m, 170);
  h.fade({ over: 200 });
  expect(at(m, 250)[1]).toBeGreaterThan(0);
  expect(h.state).toBe('fading');
});

it('leaves the donor alone when its replacement is an empty active part', () => {
  const m = make();
  const donor = m.cue({ patch: part('a', 500), subjects: [r], tags: ['donor'] });
  at(m, 0);
  m.arc({
    hold: 0,
    active: { patch: spring<Row, Pose>('a', { to: 1 }), subjects: [r], replaces: 'donor' },
    exit: { patch: part('c', 100) },
  });
  at(m, 20);
  expect(donor.weightOf(r)).toBe(1);
});

it('keeps the first forward crossing after a voice that opens backward turns twice more', () => {
  const m = make({ history: { ms: 1000, tape } });
  const h = m.cue({ name: 'back', patch: part('a', 100), rate: -1, seek: 80, marks: { hit: 50 } });
  at(m, 0);
  at(m, 40);
  h.rate = 1;
  at(m, 60);
  expect(marksOf(m, 'back').hit).toBe(50);
  h.rate = -1;
  expect(marksOf(m, 'back').hit).toBe(50);
  at(m, 80);
  h.rate = 1;
  at(m, 100);
  expect(marksOf(m, 'back').hit).toBe(50);
});

it('dates the first forward mark crossing after a backward owner turns', () => {
  const m = make({ history: { ms: 1000, tape } });
  const owner = m.owns({ rate: -1, seek: 100 });
  m.cue({ owner, start: 0, name: 'nested', patch: part('a', 300), seek: 80, marks: { hit: 150 } });
  at(m, 0);
  at(m, 60);
  owner.rate = 1;
  expect(marksOf(m, 'nested').hit).toBe(90);
});

it.each([undefined, { ms: 5000, tape }])(
  'keeps a landed active awake until its arc ends, history %s',
  async (history) => {
    const m = make({ history });
    const h = m.arc({
      hold: 1000,
      active: { patch: tween<Row, Pose>('b', { from: 0, to: 10, ms: 100 }) },
    });
    at(m, 0);
    expect(at(m, 200)).toEqual([0, 10, 0]);
    expect(m.inert).toBe(false);
    expect(at(m, 1000)).toEqual([0, 0, 0]);
    expect(await h.played).toBe(true);
    expect(m.inert).toBe(true);
  },
);

it('takes over an immediate arc enter before the first sync', () => {
  const m = mix<Row, Pose>(K);
  const donor = m.cue({ patch: part('a', 500), tags: ['donor'], subjects: [r] });
  m.arc({
    enter: {
      patch: spring<Row, Pose>('a', { to: 1 }),
      subjects: [r],
      replaces: 'donor',
      duration: 100,
    },
  });
  at(m, 0);
  expect(donor.weightOf(r)).toBe(0);
});

it.each([0, 40])('skips an enter takeover past its blend tail of %s', (blend) => {
  const m = make();
  const donor = m.cue({ patch: part('a', 500), tags: ['donor'], subjects: [r] });
  at(m, 0);
  m.arc({
    seek: 120,
    blend,
    enter: {
      patch: spring<Row, Pose>('a', { to: 1 }),
      subjects: [r],
      replaces: 'donor',
      duration: 100,
    },
    active: { patch: part('b', 300) },
  });
  at(m, 20);
  expect(donor.weightOf(r)).toBe(1);
});
it('lists a custom mark on the first forward run after a paused opening goes backward', () => {
  const m = make({ history: { ms: 1000, tape } });
  const voice = m.cue({
    name: 'paused',
    patch: part('a', 100),
    rate: 0,
    seek: 80,
    marks: { hit: 50 },
  });
  at(m, 10);
  voice.rate = -1;
  at(m, 50);
  voice.rate = 1;
  at(m, 70);
  expect(marksOf(m, 'paused').hit).toBe(60);
});

it('keeps the played exit start when seeking farther into a released arc', () => {
  const m = make({ history: { ms: 1000, tape } });
  const h = m.arc({
    hold: 'open',
    active: { patch: part('b', 100) },
    exit: { patch: part('c', 100), name: 'exit' },
  });
  m.sync(200);
  h.rate = -1;
  h.release();
  m.sync(220);
  h.rate = 1;
  m.sync(250);
  expect(marksOf(m, 'exit').start).toBe(240);
  h.seek(230);
  expect(marksOf(m, 'exit').start).toBe(240);
});

it('forecasts a coast across two locally backward clocks', () => {
  const m = make({ history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const arc = m.arc({
    owner,
    name: 'nested',
    active: { patch: part('a', 100) },
    exit: { patch: part('c', 25) },
  });
  m.sync(60);
  owner.rate = -0.5;
  arc.rate = -0.5;
  arc.seek(90);
  expect(marksOf(m, 'nested').coast).toBe(100);
  m.sync(110);
  expect(marksOf(m, 'nested').coast).toBe(100);
});
