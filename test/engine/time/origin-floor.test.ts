import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { crossing, openedAt, originOf } from '../../../src/engine/time/map.js';
import { ownerReading, ownerReadingAt } from '../../../src/engine/time/origin.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { mixerOf } from '../../../src/gpu/engine.js';
import { kit, type Mix, mix, patch, sum, transport } from '../../../src/index.js';

interface Pose {
  x: number;
}
type M = Mix<object, Pose>;
const K = kit<Pose>({ x: sum() });
const subject = {};
const counted = () =>
  patch<object, Pose, { n: number }>(0, (_u, _s, { state }) => ({ x: state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
    step: (s, dt) => {
      s.n += dt;
    },
  });
const still = () => patch<object, Pose>(1000, () => ({ x: 0 }), { writes: ['x'] });
const voiceOf = (m: M, name: string) =>
  mixerOf(m).cued.find((v) => v.spec.name === name) as unknown as Voice<object, Pose>;

/** An owner whose clock stands at 100 from mix time 100, stopped by its rate or held by its remap. */
const stops = {
  'its rate': (m: M, sync = (at: number) => m.sync(at)) => {
    const owner = m.owns({ name: 'outer' });
    sync(0);
    sync(100);
    owner.rate = 0;
    return owner;
  },
  'its remap': (m: M, sync = (at: number) => m.sync(at)) => {
    const curve = (u: number) => (u < 0.1 ? u : u < 0.9 ? 0.1 : 9 * u - 8);
    const owner = m.owns({ name: 'outer', remap: { window: [0, 1000], length: 1000, curve } });
    sync(0);
    // On past the edge, where its speed is still that of either side.
    sync(110);
    return owner;
  },
};

describe.each(Object.entries(stops))(
  'a voice an anchor holds to mix time 300 on a clock %s stopped at 100',
  (_, stop) => {
    const scene = () => {
      const m: M = mix(K, { history: { ms: 5000, tape } });
      const outer = stop(m);
      m.cue({ patch: still(), start: 300, name: 'bell', score: 's' });
      return { m, outer, anchor: { start: { with: { name: 'bell', score: 's' } } } } as const;
    };

    it.each([
      ['out', 300],
      ['end', 280],
    ] as const)('keeps an anchored %s at its absolute time', (edge, at) => {
      const m: M = mix(K, { history: { ms: 5000, tape } });
      const outer = stop(m);
      const announcer = m.owns({ start: 0 });
      m.cue({ owner: announcer, patch: still(), start: 300, name: 'bell', score: 's' });
      const child = m.cue({
        owner: outer,
        patch: still(),
        fade: { out: 20 },
        anchor: { [edge]: { with: { name: 'bell', score: 's' } } },
      });
      m.sync(250);
      expect(child.state).toBe('live');
      expect(
        m.marks(0, 500).find((mark) => mark.voice === child.id && mark.mark === 'out')?.timestamp,
      ).toBe(at);
      m.sync(at + 1);
      expect(child.state).toBe('fading');
      m.seek(250);
      const hostOffset = at + 1 - 250;
      expect(
        m.marks(0, 500).find((mark) => mark.voice === child.id && mark.mark === 'out')?.timestamp,
      ).toBe(at + hostOffset);
    });

    it('keeps the absolute time of a sibling’s anchored start', () => {
      const { m, outer, anchor } = scene();
      m.cue({ owner: outer, patch: still(), name: 'kid', anchor });
      const follower = m.cue({
        owner: outer,
        patch: still(),
        anchor: { start: { with: 'kid' } },
      });
      m.sync(250);
      expect(follower.state).toBe('pending');
      m.sync(310);
      expect(follower.state).toBe('live');
      m.seek(250);
      expect(follower.state).toBe('pending');
    });

    it('remembers a join member’s absolute time after its announcing mix drops', () => {
      const t = transport({ history: { ms: 5000, tape } });
      const m = mix<object, Pose>(K, { transport: t });
      const other = mix<object, Pose>(K, { transport: t });
      const outer = stop(m, (at) => t.sync(at));
      other.announce('bell', { at: 300, score: 's' });
      const child = m.cue({
        owner: outer,
        patch: still(),
        anchor: {
          start: {
            all: [{ with: { name: 'bell', score: 's' } }, { with: { name: 'ready', score: 's' } }],
          },
        },
      });
      t.drop(other);
      m.announce('ready', { at: 150, score: 's' });
      t.sync(250);
      expect(child.state).toBe('pending');
      t.sync(310);
      expect(child.state).toBe('live');
    });

    it.each([
      [0, 300],
      [50, 250],
    ])('is dated from then, cued %i in', (seek, origin) => {
      const { m, outer, anchor } = scene();
      m.cue({ patch: counted(), owner: outer, anchor, name: 'kid', seek });
      const run = (from: number) => {
        m.sync(from + 250);
        m.sync(from + 340);
        const date = originOf(voiceOf(m, 'kid'), 0, true);
        return [date, m.probe(subject).x];
      };
      const live = run(0);
      expect(live).toEqual([origin, 340 - origin]);
      m.seek(200);
      expect(run(140)).toEqual(live);
    });

    it('crosses the first reading at the owner’s absolute opening floor', () => {
      const { m, outer, anchor } = scene();
      const inner = m.owns({ owner: outer, anchor, seek: 0 });
      m.cue({ patch: still(), owner: inner, start: 0, name: 'crossing' });
      m.sync(310);
      const child = voiceOf(m, 'crossing');
      expect(crossing(child, 0, -Infinity, 250, 1)).toBe(-Infinity);
      expect(crossing(child, 0, -Infinity, 310, 1)).toBe(300);
      m.seek(200);
      expect(crossing(voiceOf(m, 'crossing'), 0, -Infinity, 250, 1)).toBe(-Infinity);
    });

    it.each([
      [0, 300],
      [50, 250],
    ])('reads nothing to what it holds till then, cued %i in', (seek, origin) => {
      const { m, outer, anchor } = scene();
      const inner = m.owns({ owner: outer, anchor, name: 'inner', seek });
      m.cue({ patch: counted(), owner: inner, start: 0, name: 'kid' });
      const read = () => {
        const group = voiceOf(m, 'inner');
        return [200, 299, 300, 310].map((t) => ownerReadingAt(group, t));
      };
      const waits = Number.NEGATIVE_INFINITY;
      m.sync(200);
      expect(ownerReading(voiceOf(m, 'inner'), 200)).toBe(waits);
      m.sync(310);
      expect(read()).toEqual([waits, waits, seek, seek]);
      expect(originOf(voiceOf(m, 'kid'), 0, true)).toBe(origin);
      const live = m.probe(subject).x;
      expect(live).toBe(310 - origin);
      m.seek(200);
      expect(ownerReading(voiceOf(m, 'inner'), 200)).toBe(waits);
      m.sync(420);
      expect(read()).toEqual([waits, waits, seek, seek]);
      expect(m.probe(subject).x).toBe(live);
    });
  },
);

it('keeps a child hidden when it fades before its anchored start floor', () => {
  const m: M = mix(K);
  m.sync(0);
  const owner = m.owns({ rate: 0 });
  m.cue({ patch: still(), start: 500, name: 'bell', score: 's' });
  m.sync(50);
  const child = m.cue({
    owner,
    patch: patch<object, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    anchor: { start: { with: { name: 'bell', score: 's' } } },
  });
  expect(child.state).toBe('pending');
  child.fade({ over: 100 });
  m.sync(75);
  expect(m.probe(subject).x).toBe(0);
  m.close();
});

it('places a taped child again before deciding whether its anchored cue starts', () => {
  const m: M = mix(K, { history: { ms: 5000, tape } });
  m.sync(0);
  const owner = m.owns({ rate: 0 });
  m.cue({ patch: still(), start: 500, name: 'bell', score: 's' });
  m.sync(50);
  const child = m.cue({
    owner,
    patch: still(),
    anchor: { start: { with: { name: 'bell', score: 's' } } },
  });
  m.sync(100);
  expect(child.state).toBe('pending');
  m.seek(0);
  m.sync(200);
  expect(m.now).toBe(100);
  expect(child.state).toBe('pending');
  m.sync(600);
  expect(child.state).toBe('live');
  m.close();
});

it('keeps an anchored end open until a paused owner can reach the child’s start', () => {
  const m: M = mix(K, { history: { ms: 5000, tape } });
  const owner = stops['its rate'](m);
  m.announce('bell', { at: 300, score: 's' });
  const child = m.cue({
    owner,
    patch: still(),
    anchor: { start: 200, end: { with: { name: 'bell', score: 's' } } },
  });
  m.sync(350);
  expect(child.state).toBe('pending');
  owner.rate = 1;
  m.sync(449);
  expect(child.state).toBe('pending');
  m.sync(451);
  expect(child.state).toBe('done');
});

it('dates a descendant start no earlier than its owner’s anchor floor', () => {
  const m: M = mix(K);
  m.sync(0);
  const outer = m.owns({ rate: 0 });
  m.announce('bell', { at: 200, score: 's' });
  const inner = m.owns({
    owner: outer,
    anchor: { start: { with: { name: 'bell', score: 's' } } },
  });
  const child = m.cue({ owner: inner, start: 0, patch: still() });
  expect(
    m.marks(0, 300).find((mark) => mark.voice === child.id && mark.mark === 'start')?.timestamp,
  ).toBe(200);
});

it('normalizes an anchor without losing a class spec’s rate', () => {
  class Spec {
    #rate = 2;
    patch = counted();
    anchor = { end: 500 };
    get rate() {
      return this.#rate;
    }
  }
  const m: M = mix(K);
  m.sync(0);
  expect(m.cue(new Spec()).rate).toBe(2);
});

const onBell = (name: string) => ({ with: { name, score: 's' } });

it('dates a backdated out through the clock in force at its mark', () => {
  const m: M = mix(K, { history: { ms: 5000, tape } });
  const owner = m.owns({});
  m.sync(0);
  m.cue({
    owner,
    patch: still(),
    loop: true,
    name: 'kid',
    fade: { out: 500 },
    anchor: { out: onBell('bell') },
  });
  m.sync(200);
  owner.rate = 2;
  m.announce('bell', { at: 150, score: 's' });
  m.sync(201);
  expect(voiceOf(m, 'kid').outAt).toBe(150);
});

it.each([
  ['all', 140],
  ['any', 120],
] as const)('orders a %s join in mix time while the owner reverses', (join, at) => {
  const m: M = mix(K);
  const owner = m.owns({});
  const members = [onBell('first'), onBell('second')];
  m.sync(0);
  m.cue({
    owner,
    patch: still(),
    loop: true,
    name: 'kid',
    fade: { out: 500 },
    anchor: {
      out: join === 'all' ? { all: members } : { any: members },
    },
  });
  m.sync(100);
  owner.rate = -1;
  m.announce('first', { at: 120, score: 's' });
  m.announce('second', { at: 140, score: 's' });
  m.sync(110);
  expect(voiceOf(m, 'kid').outAt).toBe(at);
});

it.each([0, -1])(
  'keeps the chronological lower bound of an unknown member at owner rate %s',
  (rate) => {
    const m: M = mix(K);
    const owner = m.owns({});
    m.sync(0);
    m.cue({
      owner,
      patch: still(),
      loop: true,
      name: 'kid',
      fade: { out: 500 },
      anchor: {
        out: { any: [onBell('later'), onBell('earlier')] },
      },
    });
    m.sync(100);
    owner.rate = rate;
    m.announce('later', { at: 160, score: 's' });
    m.sync(125);
    expect(voiceOf(m, 'kid').outAt).toBe(Infinity);
    m.sync(165);
    expect(voiceOf(m, 'kid').outAt).toBe(160);
  },
);

it('keeps the date of a mark after a ramp stops its owner', () => {
  const m: M = mix(K);
  const owner = m.owns({});
  m.sync(0);
  owner.ramp(0, 100);
  m.announce('bell', { at: 300, score: 's' });
  const child = m.cue({ owner, patch: still(), anchor: { start: onBell('bell') } });
  expect(
    m.marks(0, 400).find((mark) => mark.voice === child.id && mark.mark === 'start')?.timestamp,
  ).toBe(300);
});

it('keeps the date of a sibling’s in mark while their owner is stopped', () => {
  const m: M = mix(K);
  const owner = stops['its rate'](m);
  m.announce('bell', { at: 300, score: 's' });
  m.cue({
    owner,
    patch: still(),
    name: 'kid',
    fade: { in: 20 },
    anchor: { start: onBell('bell') },
  });
  const follower = m.cue({ owner, patch: still(), anchor: { start: { of: 'kid', mark: 'in' } } });
  expect(
    m.marks(0, 400).find((mark) => mark.voice === follower.id && mark.mark === 'start')?.timestamp,
  ).toBe(320);
});

it('orders a shifted join member after mapping its offset on the reversing owner’s clock', () => {
  const m: M = mix(K);
  const owner = m.owns({});
  m.sync(0);
  m.cue({
    owner,
    patch: still(),
    loop: true,
    name: 'kid',
    fade: { out: 500 },
    anchor: { out: { all: [{ ...onBell('shifted'), by: 10 }, onBell('plain')] } },
  });
  m.sync(100);
  owner.rate = -1;
  m.announce('shifted', { at: 140, score: 's' });
  m.announce('plain', { at: 135, score: 's' });
  m.sync(110);
  expect(voiceOf(m, 'kid').outAt).toBe(135);
});

it('waits for an unknown earlier in mark before starting a long fade on a stopped owner', () => {
  const m: M = mix(K);
  const owner = stops['its rate'](m);
  m.announce('later', { at: 500, score: 's' });
  const child = m.cue({
    owner,
    patch: still(),
    name: 'kid',
    fade: { in: 250 },
    anchor: { in: { any: [onBell('later'), onBell('earlier')] } },
  });
  m.sync(275);
  expect(child.state).toBe('pending');
  m.announce('earlier', { at: 300, score: 's' });
  m.sync(305);
  expect(child.state).toBe('live');
  expect(voiceOf(m, 'kid').startFloor).toBe(50);
});

it('goes out on the way back past its start where its owner turned just short of the out', () => {
  const m: M = mix(K);
  const owner = m.owns({});
  m.sync(0);
  m.cue({ owner, patch: still(), loop: true, start: 20, name: 'kid', anchor: { out: 150 } });
  m.sync(100);
  owner.rate = -1;
  m.sync(120);
  // Run backward from 100, the clock's line crosses 150 at 50, when it read 50.
  expect(voiceOf(m, 'kid').outAt).toBe(180);
  expect(voiceOf(m, 'kid').state).toBe('live');
});

describe('a spec with no anchor', () => {
  it('keeps what a class gives by a getter', () => {
    class Spec {
      patch = counted();
      get rate() {
        return 2;
      }
    }
    const m: M = mix(K);
    m.sync(0);
    expect(m.cue(new Spec()).rate).toBe(2);
  });

  it('keeps a field that is not enumerable', () => {
    const m: M = mix(K);
    m.sync(0);
    const spec = Object.defineProperty({ patch: counted() }, 'rate', { value: 2 });
    expect(m.cue(spec).rate).toBe(2);
  });

  it('keeps one where `Object.prototype` holds an enumerable field too', () => {
    const shared = Object.prototype as unknown as Record<string, unknown>;
    shared.polluted = 1;
    try {
      const m: M = mix(K);
      m.sync(0);
      const spec = Object.defineProperty({ patch: counted() }, 'rate', { value: 2 });
      expect(m.cue(spec).rate).toBe(2);
    } finally {
      delete shared.polluted;
    }
  });

  it('is copied, so the host can use its object again', () => {
    const m: M = mix(K);
    m.sync(0);
    const spec = { patch: counted(), name: 'first' };
    m.cue(spec);
    spec.name = 'second';
    expect(voiceOf(m, 'first')).toBeDefined();
  });
});

it.each([
  [50, 25],
  [80, 50],
])('dates a child when its owner reopens reading %i past start %i', (seek, start) => {
  const m: M = mix(K, { history: { ms: 5000, tape } });
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer, start: 100, seek });
  m.cue({ owner: outer, patch: still() });
  m.cue({ owner: inner, patch: still() });
  m.sync(150);
  outer.rate = -1;
  m.sync(225);
  const child = m.cue({ owner: inner, patch: still(), name: 'returning', start });
  outer.rate = 1;
  expect(openedAt(voiceOf(m, 'returning'))).toBe(250);
  m.sync(251);
  expect(child.state).toBe('live');
});

it('dates a child from the return to its start when its owner opens moving backward', () => {
  const m: M = mix(K, { history: { ms: 5000, tape } });
  m.sync(0);
  const owner = m.owns({ start: 100, seek: 100, rate: -1 });
  owner.ramp(1, 100);
  const child = m.cue({ owner, patch: still(), start: 100, name: 'returning' });
  expect(openedAt(voiceOf(m, 'returning'))).toBe(200);
  m.sync(100);
  expect(child.state).toBe('pending');
  m.sync(201);
  expect(child.state).toBe('live');
});
