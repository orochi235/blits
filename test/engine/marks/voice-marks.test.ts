import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { playedReading } from '../../../src/engine/marks/readings.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { conclude } from '../../../src/engine/time/fit.js';
import type { Handle, Mix } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const still = patch<Part, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });

describe('marks placed inside a voice', () => {
  it('lists one inside a patch that lasts for good', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const endless = patch<Part, Pose>(Number.POSITIVE_INFINITY, () => ({}), { writes: [] });
    const h = m.cue({ patch: endless, marks: { hit: 100 } });
    expect(m.marks(-1, 1e9).find((k) => k.voice === h.id && k.mark === 'hit')?.timestamp).toBe(100);
  });
});

describe('marks a fade moves', () => {
  /** The voice's marks by name, as `[mark, timestamp]`. */
  const own = (m: Mix<Part, Pose>, h: Handle<Part>) =>
    Object.fromEntries(
      m
        .marks(-1, 1e9)
        .filter((k) => k.voice === h.id)
        .map((k) => [k.mark, k.timestamp]),
    );

  it('keeps a voice’s own end where a fade is set for after it runs out', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }) });
    h.fade({ at: 300 });
    expect(own(m, h)).toMatchObject({ coast: 100, out: 100, end: 100 });
  });

  it('lists no in for a voice set to fade out before its fade in is over', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: still, fade: { in: 100 } });
    h.fade({ at: 25, over: 0 });
    expect(own(m, h)).toEqual({ start: 0, out: 25, end: 25 });
  });
});

describe('marks an owner reads from its children', () => {
  it.each(['own', 'owner'])(
    'keeps a mark reached before the clock turned back, and none past the turn (%s)',
    (whose) => {
      const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
      m.sync(0);
      const o = m.owns({});
      const c = m.cue({ owner: o, patch: still, marks: { hit: 50, far: 90 } });
      const inner = () =>
        m
          .marks(-1, 1e9)
          .filter((k) => k.voice === c.id && (k.mark === 'hit' || k.mark === 'far'))
          .map((k) => [k.mark, k.timestamp]);
      const both = [
        ['hit', 50],
        ['far', 90],
      ];
      expect(inner()).toEqual(both);
      m.sync(80);
      const turns = whose === 'own' ? c : o;
      turns.rate = -1;
      expect(inner()).toEqual([['hit', 50]]);
      m.sync(120);
      expect(inner()).toEqual([['hit', 50]]);
      turns.rate = 1;
      expect(inner()).toEqual([
        ['hit', 50],
        ['far', 170],
      ]);
    },
  );

  it('lists no mark for a voice cued running back from it', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: still, rate: -1, seek: 100, marks: { hit: 50, on: 100 } });
    expect(
      m.marks(-1, 1e9).filter((k) => k.voice === h.id && (k.mark === 'hit' || k.mark === 'on')),
    ).toEqual([]);
  });

  it('moves an owner’s end when a child is cued under it', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({ name: 'o' });
    m.cue({ owner: o, patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }) });
    expect(m.marks(-1, 1e9).find((k) => k.name === 'o' && k.mark === 'end')?.timestamp).toBe(100);
    m.cue({ owner: o, patch: patch<Part, Pose>(200, () => ({ x: 1 }), { writes: ['x'] }) });
    expect(m.marks(-1, 1e9).find((k) => k.name === 'o' && k.mark === 'end')?.timestamp).toBe(200);
  });

  it('moves a child’s marks when its owner’s rate changes', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({});
    m.cue({ owner: o, name: 'k', start: 100, patch: still });
    expect(m.marks(-1, 1e9).find((k) => k.name === 'k' && k.mark === 'start')?.timestamp).toBe(100);
    o.rate = 2;
    expect(m.marks(-1, 1e9).find((k) => k.name === 'k' && k.mark === 'start')?.timestamp).toBe(50);
  });
});

it('omits full fade-in after a natural fade and shifts it when a fade reverses', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const short = m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    fade: { in: 200, out: 200 },
  });
  const long = m.cue({ patch: still, fade: { in: 100 } });
  const inAt = (h: Handle<Part>) =>
    m.marks(-1, 1000).find((k) => k.voice === h.id && k.mark === 'in')?.timestamp;
  expect(inAt(short)).toBeUndefined();
  m.sync(30);
  long.fade({ over: 100 });
  m.sync(50);
  long.rise();
  expect(inAt(long)).toBe(120);
});

it('keeps a reached inner mark on the clock segment that crossed it', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: still, marks: { early: 40, late: 60 } });
  m.sync(100);
  h.rate = 0.5;
  const hits = m.marks(0, 400).filter((k) => k.voice === h.id);
  expect(hits.find((k) => k.mark === 'early')?.timestamp).toBe(40);
  expect(hits.find((k) => k.mark === 'late')?.timestamp).toBe(60);
});

it('finds an inner mark when both the voice and its owner run backward', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ rate: -1, seek: 200 });
  const h = m.cue({ owner, patch: still, start: 200, rate: -1, seek: 100, marks: { hit: 150 } });
  expect(m.marks(0, 400).find((k) => k.voice === h.id && k.mark === 'hit')?.timestamp).toBe(50);
});

it('omits the start of a pending voice canceled before its cue', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const h = m.cue({ patch: still, start: 100, loop: true });
  h.fade({ at: 50, over: 0 });
  m.sync(50);
  const marks = m.marks(-1, 1000).filter((k) => k.voice === h.id);
  expect(marks.find((k) => k.mark === 'start')).toBeUndefined();
  expect(marks.find((k) => k.mark === 'end')?.timestamp).toBe(50);
});

it('keeps reached marks after another rate write', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    rate: -1,
    seek: 80,
    marks: { hit: 50 },
    freeze: 'after',
  });
  const read = (name: string) =>
    m.marks(-1, 1000).find((k) => k.voice === h.id && k.mark === name)?.timestamp;
  m.sync(40);
  h.rate = 1;
  m.sync(60);
  expect(read('hit')).toBe(50);
  h.rate = 2;
  expect(read('hit')).toBe(50);
  m.sync(130);
  h.rate = 0;
  expect(read('coast')).toBe(80);
});

it('lists when a voice no anchor had placed was canceled, and no start', () => {
  for (const history of [{ ms: 1000, tape }, undefined]) {
    const m = mix<Part, Pose>(K, { history });
    m.cue({ name: 'open', patch: still, loop: true });
    const read = (h: Handle<Part>) =>
      m
        .marks(-1, 1000)
        .filter((k) => k.voice === h.id)
        .map((k) => [k.mark, k.timestamp]);
    const early = m.cue({ patch: still, anchor: { start: { of: 'open', mark: 'out' } } });
    early.fade({ over: 0 });
    expect(read(early)).toEqual([]);
    m.sync(0);
    const h = m.cue({ name: 'h', patch: still, anchor: { start: { of: 'open', mark: 'out' } } });
    const after = m.cue({
      name: 'after',
      patch: still,
      anchor: { start: { of: 'h', mark: 'end' } },
    });
    m.sync(50);
    h.fade({ over: 0 });
    m.sync(60);
    if (history !== undefined)
      expect(read(h)).toEqual([
        ['out', 50],
        ['end', 50],
      ]);
    m.sync(70);
    expect(read(after)[0]).toEqual(['start', 50]);
  }
});

describe('a voice no anchor has placed, set to fade', () => {
  const cues = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.cue({ name: 'open', patch: still, loop: true });
    m.sync(0);
    const h = m.cue({ name: 'h', patch: still, anchor: { start: { of: 'open', mark: 'out' } } });
    const after = m.cue({ patch: still, anchor: { start: { of: 'h', mark: 'end' } } });
    const read = (of: Handle<Part>) =>
      m
        .marks(-1, 1000)
        .filter((k) => k.voice === of.id)
        .map((k) => [k.mark, k.timestamp]);
    return { m, h, after, read };
  };

  it('lists its out and end from when the fade is set, and the same once it has left', () => {
    for (const at of [50, 100]) {
      const { m, h, after, read } = cues();
      m.sync(50);
      h.fade(at === 50 ? { over: 40 } : { over: 40, at });
      const marks = [
        ['out', at],
        ['end', at + 40],
      ];
      expect(read(h)).toEqual(marks);
      m.sync(60);
      expect(read(after)[0]).toEqual(['start', at + 40]);
      for (const t of [100, 120, 200]) {
        m.sync(t);
        expect(read(h)).toEqual(marks);
      }
      expect(read(after)[0]).toEqual(['start', at + 40]);
    }
  });

  it('takes them back when it rises before it has left', () => {
    const { m, h, read } = cues();
    m.sync(50);
    h.fade({ over: 40, at: 100 });
    h.rise();
    expect(read(h)).toEqual([]);
  });
});

describe('marks under an owner that leaves first', () => {
  const child = (m: Mix<Part, Pose>, h: Handle<Part>) =>
    Object.fromEntries(
      m
        .marks(-1, 1e9)
        .filter((k) => k.voice === h.id)
        .map((k) => [k.mark, k.timestamp]),
    );

  it('lists nothing past an owner’s fade, as it is set, moved and taken back', () => {
    for (const nested of [false, true]) {
      const m = mix<Part, Pose>(K);
      m.sync(0);
      const top = m.owns({});
      const owner = nested ? m.owns({ owner: top }) : top;
      const own = { owner, patch: still, fade: { in: 150, out: 20 } };
      const h = m.cue({ ...own, marks: { early: 60, late: 200 } });
      const late = m.cue({ owner, patch: still, start: 300 });
      const all = { start: 0, early: 60, in: 150, late: 200, coast: 400, out: 400, end: 420 };
      expect(child(m, h)).toEqual(all);
      top.fade({ at: 100, over: 0 });
      expect(child(m, h)).toEqual({ start: 0, early: 60, out: 100, end: 100 });
      expect(child(m, late)).toEqual({ out: 100, end: 100 });
      top.rise();
      expect(child(m, h)).toEqual(all);
      expect(child(m, late).start).toBe(300);
      m.sync(50);
      top.fade({ over: 120 });
      expect(child(m, h)).toMatchObject({ in: 150, out: 170, end: 170 });
      expect(child(m, h).late).toBeUndefined();
    }
  });

  it('ends an arc where its owner is set to take it', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const owner = m.owns({});
    const arc = m.arc({ owner, enter: { patch: still, duration: 50 }, hold: 'open' });
    owner.fade({ at: 100, over: 30 });
    expect(child(m, arc)).toEqual({ start: 0, in: 50, end: 130 });
  });
});

it.each([
  [1, -1, 400, 109],
  [-1, 1, 400, 109],
  [1, -1, 40, 140],
])('lists the exit reached on a ramp from %i to %i over %i', (from, to, over, expected) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const p = patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] });
  const h = m.cue({ patch: p, name: 'turning', rate: from, fade: { out: 40 } });
  m.sync(50);
  h.ramp(to, over);
  const exit = m.marks(50, 500).find((mark) => mark.voice === h.id && mark.mark === 'out');
  const end = m.marks(50, 500).find((mark) => mark.voice === h.id && mark.mark === 'end');
  expect(Math.round(exit?.timestamp ?? NaN)).toBe(expected);
  expect(Math.round(end?.timestamp ?? NaN)).toBe(expected + 40);
  m.sync(expected + 1);
  expect(h.state).toBe('fading');
  m.close();
});

it('finds a custom mark on a negative pass after a beginless loop turns forward', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    loop: true,
    rate: -1,
    marks: { beat: 40 },
  });
  m.sync(180);
  h.rate = 1;
  expect(m.marks(0, 500).find((k) => k.voice === h.id && k.mark === 'beat')?.timestamp).toBe(200);
});

it('anchors a sibling from the reading of a seek that lands on a custom mark', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: still, name: 'target', marks: { hit: 250 } });
  m.sync(200);
  owner.seek(250);
  const h = m.cue({
    owner,
    patch: still,
    anchor: { start: { of: 'target', mark: 'hit', by: 100 } },
  });
  expect(m.marks(0, 500).find((k) => k.voice === h.id && k.mark === 'start')?.timestamp).toBe(300);
});

it('omits start and in when an owner removes a pending child at its opening', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const h = m.cue({ owner, start: 100, patch: still });
  owner.fade({ at: 100, over: 0 });
  const opens = () =>
    m.marks(0, 500).filter((k) => k.voice === h.id && (k.mark === 'start' || k.mark === 'in'));
  expect(opens()).toEqual([]);
  m.sync(100);
  expect(opens()).toEqual([]);
});

it('keeps the start of a child placed where its span plays to its end, unless a fade ends there', () => {
  for (const fades of [false, true]) {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.sync(0);
    const owner = m.span({ fit: conclude() });
    const h = m.cue({ owner, earliest: 200, patch: still });
    if (fades) owner.fade({ at: 200, over: 0 });
    const start = () =>
      m.marks(0, 500).find((k) => k.voice === h.id && k.mark === 'start')?.timestamp;
    const want = fades ? undefined : 200;
    expect(start()).toBe(want);
    m.sync(250);
    expect(start()).toBe(want);
  }
});

it.each([false, true])('keeps coast after reversing a completed voice (frozen=%s)', (frozen) => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    freeze: frozen ? 'both' : undefined,
    fade: { out: 200 },
  });
  const coast = () =>
    m.marks(0, 500).find((k) => k.voice === h.id && k.mark === 'coast')?.timestamp;
  m.sync(110);
  expect(coast()).toBe(100);
  h.rate = -1;
  expect(coast()).toBe(100);
});

it('dates a mark where a paused voice first moves forward through it', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: still, rate: 0, seek: 50, marks: { hit: 50 } });
  const hit = () => m.marks(0, 500).find((k) => k.voice === h.id && k.mark === 'hit')?.timestamp;
  expect(hit()).toBeUndefined();
  m.sync(40);
  h.rate = 1;
  expect(hit()).toBe(40);
});

it('keeps the played mark when both its voice and owner reverse', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const h = m.cue({ owner, patch: still, marks: { hit: 50 } });
  m.sync(80);
  h.rate = -2;
  owner.rate = -1;
  expect(m.marks(0, 500).find((k) => k.voice === h.id && k.mark === 'hit')?.timestamp).toBe(50);
});

it('keeps a mark crossed after a reverse opening when an owner seeks past it', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({ seek: 300, rate: -1 });
  const h = m.cue({ owner, patch: still, start: 100, freeze: 'both', marks: { hit: 250 } });
  m.sync(250);
  owner.rate = 1;
  m.sync(600);
  const hit = () => m.marks(0, 1000).find((k) => k.voice === h.id && k.mark === 'hit')?.timestamp;
  expect(hit()).toBe(550);
  owner.seek(500);
  expect(hit()).toBe(550);
});

it.each([false, true])(
  'reads an authored fade on its side of a same-frame seek (after=%s)',
  (after) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const owner = m.owns({});
    m.cue({ owner, patch: still, loop: true });
    const child = m.cue({ owner, patch: still, name: 'child' });
    m.sync(100);
    if (after) owner.seek(400);
    child.fade({ at: 100, over: 0 });
    if (!after) owner.seek(400);
    m.cue({
      owner,
      patch: still,
      name: 'following',
      anchor: { start: { of: 'child', mark: 'out', by: 320 } },
    });
    expect(
      m.marks(0, 500).find((k) => k.name === 'following' && k.mark === 'start')?.timestamp,
    ).toBe(after ? 420 : 120);
  },
);

it('reads a running fade on the clock that placed its anchor', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: still, loop: true, name: 'target', marks: { hit: 250 } });
  m.cue({
    owner,
    patch: still,
    loop: true,
    name: 'child',
    fade: { out: 200 },
    anchor: { out: { of: 'target', mark: 'hit' } },
  });
  m.sync(200);
  owner.seek(300);
  m.sync(200);
  m.cue({ owner, patch: still, loop: true, start: 200, name: 'target', marks: { hit: 250 } });
  m.cue({
    owner,
    patch: still,
    name: 'following',
    anchor: { start: { of: 'child', mark: 'out', by: 200 } },
  });
  expect(m.marks(0, 500).find((k) => k.name === 'following' && k.mark === 'start')?.timestamp).toBe(
    350,
  );
});

it('reads an owner emptied by a seek at the end reading of its last child', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer, name: 'inner' });
  m.cue({ owner: outer, patch: still, loop: true });
  m.cue({
    owner: inner,
    patch: patch<Part, Pose>(250, () => ({ x: 1 }), { writes: ['x'] }),
  });
  m.sync(200);
  outer.seek(300);
  m.sync(200);
  m.cue({
    owner: outer,
    patch: still,
    name: 'following',
    anchor: { start: { of: 'inner', mark: 'end', by: 100 } },
  });
  expect(m.marks(0, 500).find((k) => k.name === 'following' && k.mark === 'start')?.timestamp).toBe(
    250,
  );
});

it.each([false, true])(
  'keeps the owner reading of a natural fade through reversal (history=%s)',
  (history) => {
    const m = mix<Part, Pose>(K, { history: history ? { ms: 1000, tape } : undefined });
    m.sync(0);
    const owner = m.owns({});
    m.cue({ owner, patch: still, loop: true });
    const child = m.cue({
      owner,
      fade: { out: 200 },
      patch: patch<Part, Pose>(150, () => ({ x: 1 }), { writes: ['x'] }),
    });
    m.sync(100);
    owner.seek(180);
    m.sync(100);
    owner.rate = -1;
    const mixer = m as Mixer<Part, Pose>;
    const voice = mixer.cued.find((v) => v.id === child.id);
    expect(voice).toBeDefined();
    if (voice !== undefined) {
      const out = m.marks(0, 500).find((k) => k.voice === child.id && k.mark === 'out');
      expect(playedReading(mixer, voice, 'out', out?.timestamp)).toBe(150);
    }
  },
);

it('inverts a locally backward clock through a backward owner', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({});
  const handle = m.cue({ owner, patch: still, start: 0 });
  m.sync(50);
  owner.rate = -1;
  handle.rate = -1;
  const voice = m.cued.find(({ id }) => id === handle.id);
  expect(voice?.timeAt(75)).toBe(75);
  expect(voice?.timeAt(25)).toBe(Infinity);
});

it('does not extrapolate a backward clock to an unreached fit end', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const handle = m.cue({ patch: still });
  m.sync(150);
  handle.rate = -1;
  const voice = m.cued.find(({ id }) => id === handle.id);
  expect(voice?.timeAt(100)).toBe(200);
  expect(voice?.timeAt(300)).toBe(Infinity);
});

it.each(['before', 'after', undefined] as const)(
  'forecasts the return leg of an owner ramp with freeze %s',
  (freeze) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const owner = m.owns({ seek: 50 });
    const child = m.cue({
      owner,
      start: 0,
      patch: patch<Part, Pose>(200, () => ({ x: 1 }), { writes: ['x'] }),
      fade: { out: 40 },
      ...(freeze === undefined ? {} : { freeze }),
    });
    owner.ramp(-1, 100);
    const mark = (name: string) =>
      m.marks(0, 500).find((mark) => mark.voice === child.id && mark.mark === name)?.timestamp;
    expect(mark('coast')).toBeCloseTo(150);
    expect(mark('out')).toBe(freeze === 'before' ? undefined : 150);
    expect(mark('end')).toBe(freeze === 'before' ? undefined : 190);
    m.sync(151);
    expect(child.state).toBe(freeze === 'before' ? 'frozen' : 'fading');
  },
);
