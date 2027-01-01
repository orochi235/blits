import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import type { Mix, SpanSpec, VoiceSpec } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Row {
  id: string;
}
type M = Mix<Row, Pose>;

const write = (ms: number) => patch<Row, Pose>(ms, (phase) => ({ x: phase }), { writes: ['x'] });

const at = (m: M, name: string, mark: 'start' | 'end') =>
  m
    .marks(0, 100_000)
    .filter((e) => e.name === name && e.mark === mark)
    .map((e) => Math.round(e.timestamp * 1000) / 1000);

const ORB = { name: 'orb', score: 'orbs' } as const;

describe('a span child with an earliest start', () => {
  it('starts no sooner than a time on its span’s clock, and the queue follows it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(300), owner: s, name: 'a' });
    m.cue({ patch: write(200), owner: s, name: 'b', earliest: 500 });
    m.cue({ patch: write(100), owner: s, name: 'c' });
    expect(at(m, 'b', 'start')).toEqual([500]);
    expect(at(m, 'c', 'start')).toEqual([700]);
  });

  it('keeps its order’s start where that is later than its floor', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(300), owner: s, name: 'a' });
    m.cue({ patch: write(200), owner: s, name: 'b', earliest: 100 });
    expect(at(m, 'b', 'start')).toEqual([300]);
  });

  it('waits on a sibling that freezes and so never ends, though their span ends', () => {
    for (const nested of [false, true]) {
      const m = mix<Row, Pose>(K);
      m.sync(0);
      const top = m.span({ duration: 2000 });
      const s = nested ? m.span({ duration: 2000, owner: top }) : top;
      const own = { patch: write(300), owner: s };
      m.cue({ ...own, name: 'a', freeze: 'after' });
      m.cue({ ...own, name: 'b', earliest: { after: 'a' } });
      // Placed at the end of the span, it ran past the budget, and the fit skipped `a` to fit it.
      expect(at(m, 'a', 'end')).toEqual([2000]);
      expect(at(m, 'b', 'start')).toEqual([]);
      for (const t of [150, 200]) {
        m.sync(t);
        expect(m.probe({ id: 'r' }).x).toBeCloseTo(t / 300, 9);
      }
    }
  });

  it('waits on an anchor with no answer, with every child after it, then follows it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(300), owner: s, name: 'a' });
    m.cue({ patch: write(200), owner: s, name: 'b', earliest: { of: ORB, mark: 'end' } });
    m.cue({ patch: write(100), owner: s, name: 'c' });
    m.sync(100);
    expect(at(m, 'b', 'start')).toEqual([]);
    expect(at(m, 'c', 'start')).toEqual([]);
    m.cue({ patch: write(400), score: 'orbs', name: 'orb' });
    m.sync(116);
    expect(at(m, 'orb', 'end')).toEqual([500]);
    expect(at(m, 'b', 'start')).toEqual([500]);
    expect(at(m, 'c', 'start')).toEqual([700]);
    m.sync(750);
    expect(m.probe({ id: 'r' }).x).toBeCloseTo(0.5, 9);
  });

  it('places a follower outside the span in the same sync as its floor places the child', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    m.cue({
      patch: write(500),
      owner: s,
      name: 'kid',
      score: 'k',
      earliest: { with: { score: 'k', name: 'go' } },
    });
    const f = m.cue({
      patch: write(100),
      name: 'f',
      anchor: { start: { with: { score: 'k', name: 'kid' } } },
    });
    m.sync(50);
    m.announce('go', { at: 100, score: 'k' });
    m.sync(100);
    expect([at(m, 'kid', 'start'), f.state]).toEqual([[100], 'live']);
  });

  it('waits alone under together', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase', order: 'together' });
    m.cue({ patch: write(200), owner: s, name: 'a', earliest: { of: ORB, mark: 'end' } });
    m.cue({ patch: write(200), owner: s, name: 'b' });
    expect(at(m, 'a', 'start')).toEqual([]);
    expect(at(m, 'b', 'start')).toEqual([0]);
  });

  it('starts partway through where its floor has passed, and the queue follows it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    for (let t = 16; t <= 1008; t += 16) m.sync(t);
    m.cue({ patch: write(1000), owner: s, name: 'a', earliest: 608 });
    m.cue({ patch: write(100), owner: s, name: 'b', earliest: 0 });
    expect(at(m, 'a', 'start')).toEqual([608]);
    expect(at(m, 'b', 'start')).toEqual([1608]);
    m.sync(1024);
    expect(m.probe({ id: 'r' }).x).toBeCloseTo(0.416, 9);
  });

  it('waits on the one before it once cued, though its floor has passed since', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(100), owner: s, name: 'a', earliest: 100 });
    m.cue({ patch: write(100), owner: s, name: 'b', earliest: 100 });
    for (let t = 50; t <= 250; t += 50) m.sync(t);
    expect(at(m, 'b', 'start')).toEqual([200]);
    expect(m.probe({ id: 'r' }).x).toBeCloseTo(0.5, 9);
  });

  it('starts before its span began where its floor says', () => {
    const m = mix<Row, Pose>(K);
    for (let t = 0; t <= 1008; t += 16) m.sync(t);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(1000), owner: s, name: 'a', earliest: -400 });
    expect(at(m, 'a', 'start')).toEqual([608]);
    m.sync(1024);
    expect(m.probe({ id: 'r' }).x).toBeCloseTo(0.416, 9);
  });

  it('starts no sooner than now without a floor, after one placed in the past', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase', order: 'together' });
    for (let t = 16; t <= 1008; t += 16) m.sync(t);
    m.cue({ patch: write(1000), owner: s, name: 'a', earliest: 608 });
    m.cue({ patch: write(100), owner: s, name: 'b' });
    expect(at(m, 'b', 'start')).toEqual([1008]);
  });

  it('starts at once where its anchor passed before the span began', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    m.cue({ patch: write(1000), score: 'orbs', name: 'orb' });
    for (let t = 16; t <= 304; t += 16) m.sync(t);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(200), owner: s, name: 'a', earliest: { of: ORB, mark: 'start' } });
    expect(at(m, 'a', 'start')).toEqual([304]);
  });

  it('runs past the budget where its floor puts it, as the span’s spill says', () => {
    const cue = (spill: SpanSpec<Row>['spill']) => {
      const m = mix<Row, Pose>(K);
      m.sync(0);
      const s = m.span({ name: 'phase', duration: 500, spill, priority: 'strong' });
      m.cue({ patch: write(200), owner: s, name: 'a', earliest: 400 });
      return s.result;
    };
    expect(cue('overrun')).toMatchObject({ over: 100, skipped: 0 });
    expect(cue('instant')).toMatchObject({ skipped: 1, fell: true });
  });
});

describe('a span child’s rank', () => {
  it('lays out the children still to start by rank, ties as cued', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(100), owner: s, name: 'c', rank: 3 });
    m.cue({ patch: write(100), owner: s, name: 'a', rank: 1 });
    m.cue({ patch: write(100), owner: s, name: 'b1', rank: 2 });
    m.cue({ patch: write(100), owner: s, name: 'b2', rank: 2 });
    expect(['a', 'b1', 'b2', 'c'].map((n) => at(m, n, 'start')[0])).toEqual([0, 100, 200, 300]);
  });

  it('never goes ahead of a child already playing', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'phase' });
    m.cue({ patch: write(300), owner: s, name: 'x', rank: 5 });
    m.cue({ patch: write(100), owner: s, name: 'z', rank: 9 });
    m.sync(100);
    m.cue({ patch: write(100), owner: s, name: 'y', rank: 0 });
    expect(at(m, 'x', 'start')).toEqual([0]);
    expect(at(m, 'y', 'start')).toEqual([300]);
    expect(at(m, 'z', 'start')).toEqual([400]);
  });
});

/** astv's `scheduleMarks`, which a span child's `earliest` and `rank` replace. */
function scheduleMarks(
  marks: { line: number; at: number; run: number }[],
  order: 'queue' | 'stagger',
  share: number,
): Map<number, number> {
  const out = new Map<number, number>();
  let next = Number.NEGATIVE_INFINITY;
  for (const m of [...marks].sort((a, b) => a.line - b.line)) {
    const start = Math.max(m.at, next);
    out.set(m.line, start);
    next = start + m.run * (order === 'queue' ? 1 : share);
  }
  return out;
}

describe("astv's change order on a span", () => {
  for (const order of ['queue', 'stagger'] as const)
    for (const late of [false, true])
      it(`starts each change where scheduleMarks would, under ${order}${late ? ', cued late' : ''}`, () => {
        let seed = 7;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return seed / 2147483647;
        };
        const marks = Array.from({ length: 12 }, (_, i) => ({
          line: i * 3,
          at: Math.round(rand() * 2000),
          run: 100 + Math.round(rand() * 400),
        }));
        // Arriving in an order other than by line.
        const arrival = [...marks].sort((a, b) => a.at - b.at);
        const m = mix<Row, Pose>(K);
        m.sync(0);
        const s = m.span({ name: 'phase', order, share: 0.5 });
        // Cued late, as a host that made its mix afresh after a seek does: some have landed.
        if (late) for (let t = 16; t <= 1200; t += 16) m.sync(t);
        for (const k of arrival) {
          const spec: VoiceSpec<Row, Pose> = {
            patch: write(k.run),
            owner: s,
            name: `line ${k.line}`,
            rank: k.line,
            earliest: k.at,
          };
          m.cue(spec);
        }
        const want = scheduleMarks(marks, order, 0.5);
        for (const k of marks) expect(at(m, `line ${k.line}`, 'start')).toEqual([want.get(k.line)]);
      });
});

describe('an anchored earliest across a seek', () => {
  it('plays the same after seeking back past where its anchor answered', () => {
    const opts = { history: { ms: 10_000, tape } };
    const scene = (m: M, upTo: number) => {
      const s = m.span({ name: 'phase' });
      m.cue({ patch: write(300), owner: s, name: 'a' });
      m.cue({ patch: write(200), owner: s, name: 'b', earliest: { of: ORB, mark: 'end' } });
      const probes: number[] = [];
      for (let t = 0; t <= upTo; t += 50) {
        m.sync(t);
        if (t === 100) m.cue({ patch: write(400), score: 'orbs', name: 'orb' });
        probes.push(m.probe({ id: 'r' }).x);
      }
      return probes;
    };
    const live = mix<Row, Pose>(K, opts);
    live.sync(0);
    const straight = scene(live, 900);
    const m = mix<Row, Pose>(K, opts);
    m.sync(0);
    scene(m, 900);
    m.seek(50);
    const again: number[] = [];
    for (let t = 50; t <= 900; t += 50) {
      m.sync(900 + (t - 50));
      again.push(m.probe({ id: 'r' }).x);
    }
    expect(again.map((x) => x.toFixed(9))).toEqual(straight.slice(1).map((x) => x.toFixed(9)));
  });
});

it.each(['lead', { name: 'lead', score: 's' }])(
  'anchors a sibling to a start mark before their owner opens with %j',
  (query) => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const owner = m.owns({ name: 'span', start: 1000, seek: 500 });
    m.cue({ patch: write(700), owner, start: 0, name: 'lead', score: 's' });
    m.cue({
      patch: write(700),
      owner,
      name: 'follow',
      score: 's',
      anchor: { start: { with: query } },
    });
    expect(at(m, 'follow', 'start')).toEqual([500]);
    m.sync(1000);
    expect(m.probe({ id: 'subject' }).x).toBeCloseTo((2 * 500) / 700);
  },
);

it('keeps a child pending until its paused span’s earliest announcement', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const span = m.span({ order: 'together' });
  m.sync(100);
  span.rate = 0;
  m.announce('go', { at: 300, score: 'scene' });
  const child = m.cue({
    owner: span,
    patch: write(100),
    earliest: { with: { name: 'go', score: 'scene' } },
  });
  m.sync(250);
  expect(child.state).toBe('pending');
  m.sync(310);
  expect(child.state).toBe('live');
});

it('settles an earliest-anchor chain within the same sync', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ order: 'together' });
  m.cue({
    patch: write(100),
    owner: s,
    name: 'third',
    earliest: { with: { score: 'children', name: 'second' } },
  });
  m.cue({
    patch: write(100),
    owner: s,
    name: 'second',
    score: 'children',
    earliest: { with: { score: 'children', name: 'first' } },
  });
  m.cue({
    patch: write(100),
    owner: s,
    name: 'first',
    score: 'children',
    earliest: { any: [{ with: { score: 'children', name: 'go' } }, { with: 'unknown' }] },
  });
  m.announce('go', { score: 'children', at: 100 });
  m.sync(100);
  expect(at(m, 'first', 'start')).toEqual([100]);
  expect(at(m, 'second', 'start')).toEqual([100]);
  expect(at(m, 'third', 'start')).toEqual([100]);
});

describe('a child waiting on a mark announced in the frame a seek goes back to', () => {
  for (const order of ['queue', 'together'] as const)
    it(`is placed again where it was (${order})`, () => {
      const m = mix<Row, Pose>(K, { history: { ms: 5000, tape } });
      const r = { id: 'r' };
      m.sync(0);
      const span = m.span({ duration: 2000, score: 's', order });
      m.cue({ patch: write(100), owner: span });
      const bell = { name: 'bell', score: 's' };
      m.cue({ patch: write(300), owner: span, earliest: { after: bell, by: 30 } });
      const play = (host: number) => {
        m.sync(host);
        return m.probe(r).x;
      };
      play(200);
      m.announce('bell', { score: 's' });
      const live = [250, 300, 350, 400].map(play);
      expect(live[3]).toBeGreaterThan(0);
      m.seek(200);
      expect([450, 500, 550, 600].map(play)).toEqual(live);
    });
});

describe('a child whose anchor answers only after the budget', () => {
  const mark = { with: { score: 's', name: 'go' } } as const;
  const wait = (m: M, spec: Partial<SpanSpec<Row>>, before?: number) => {
    m.sync(0);
    const s = m.span({ duration: 100, spill: 'overrun', ...spec });
    if (before !== undefined) m.cue({ patch: write(before), owner: s });
    m.cue({ patch: write(50), owner: s, name: 'kid', earliest: mark });
    return s;
  };

  for (const history of [undefined, { ms: 5000, tape }])
    describe(history ? 'under history' : 'with no history', () => {
      it.each([
        ['overrun, alone', 'overrun', undefined],
        ['overrun, after one that ended in budget', 'overrun', 60],
        ['overrun, after one that ended past it', 'overrun', 120],
        ['instant', 'instant', undefined],
      ] as const)('is placed once it does, %s', (_, spill, before) => {
        const m = mix<Row, Pose>(K, { history });
        const s = wait(m, { spill }, before);
        m.cue({ patch: write(20), owner: s, name: 'after' });
        m.sync(100);
        m.sync(125);
        expect(s.state).not.toBe('done');
        m.announce('go', { at: 150, score: 's' });
        m.sync(130);
        // An instant spill jumps both to their ends as it answers, and the span leaves with them.
        expect(s.state === 'done').toBe(spill === 'instant');
        if (spill === 'instant') return;
        expect([at(m, 'kid', 'start'), at(m, 'after', 'start')]).toEqual([[150], [200]]);
        m.sync(175);
        expect(m.probe({ id: 'r' }).x).toBeCloseTo(0.5, 9);
        m.sync(400);
        expect(s.state).toBe('done');
      });

      it('is placed in a nested span', () => {
        const m = mix<Row, Pose>(K, { history });
        m.sync(0);
        const outer = m.span({ duration: 100, spill: 'overrun' });
        const s = m.span({ duration: 50, spill: 'overrun', owner: outer });
        m.cue({ patch: write(50), owner: s, name: 'kid', earliest: mark });
        m.sync(125);
        m.announce('go', { at: 150, score: 's' });
        m.sync(130);
        m.sync(175);
        expect(m.probe({ id: 'r' }).x).toBeCloseTo(0.5, 9);
      });

      it('leaves with an owner turned back', () => {
        const m = mix<Row, Pose>(K, { history });
        const s = wait(m, {});
        m.sync(80);
        s.rate = -1;
        m.sync(200);
        expect(s.state).toBe('done');
      });
    });
});

it.each(['queue', 'stagger'] as const)(
  'carries a paused start floor to a %s follower at the same time',
  (order) => {
    const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
    m.sync(0);
    const span = m.span({ order, share: 0 });
    m.sync(100);
    span.rate = 0;
    m.announce('go', { at: 300, score: 'scene' });
    const leadSpec = {
      owner: span,
      earliest: { with: { name: 'go', score: 'scene' } },
    };
    const lead =
      order === 'queue'
        ? m.span({ ...leadSpec, duration: 0 })
        : m.cue({ ...leadSpec, patch: write(100), loop: false });
    const follower = m.cue({ owner: span, patch: write(100), loop: false });
    m.sync(250);
    expect([lead.state, follower.state]).toEqual(['pending', 'pending']);
    m.sync(310);
    expect(follower.state).toBe('live');
    m.seek(250);
    expect(follower.state).toBe('pending');
  },
);

it.each([false, true])('holds a queue behind a nested unanswered anchor (deep: %s)', (deep) => {
  const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const parent = m.span({ order: 'queue' });
  const nested = m.span({ owner: parent, duration: 100, spill: 'overrun' });
  const owner = deep ? m.span({ owner: nested, duration: 100, spill: 'overrun' }) : nested;
  m.cue({
    owner,
    patch: write(50),
    earliest: { with: { name: 'go', score: 'scene' } },
  });
  const follower = m.cue({ owner: parent, patch: write(50), name: 'after' });
  m.sync(120);
  expect(follower.state).toBe('pending');
  m.announce('go', { at: 150, score: 'scene' });
  m.sync(130);
  m.sync(175);
  expect(follower.state).toBe('pending');
  m.sync(200);
  expect(follower.state).toBe('live');
  m.seek(120);
  expect(follower.state).toBe('pending');
});
