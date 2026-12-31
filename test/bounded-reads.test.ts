import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type MixOptions, mix, type Patch, patch, type Signal, slew, sum } from '../src/index.js';

interface Spot {
  i: number;
}
interface Pose {
  x: number;
}
const taped = { history: { ms: 1e6, tape: createHistory } };
const one = (): Patch<Spot, Pose> => ({
  form: 'fn',
  duration: Number.POSITIVE_INFINITY,
  writes: ['x'],
  at: () => ({ x: 1 }),
});

/** Four subjects at x = 0, 4, 8 and 12, under a ball of radius 5. */
const placed = (opts: MixOptions) => {
  const m = mix<Spot, Pose>({ x: sum() }, opts);
  const spots = Array.from({ length: 4 }, (_, i): Spot => ({ i }));
  for (const s of spots) {
    m.place(s);
    m.put(s, s.i * 4, 0);
  }
  return { m, spots, ball: { x: 0, y: 0, r: 5 } };
};
const modes: [string, MixOptions][] = [
  ['lanes', {}],
  ['no lanes', { lanes: false } as MixOptions],
  ['history', taped],
  ['history, no lanes', { ...taped, lanes: false } as MixOptions],
];

describe.each(modes)('state a fill first keeps for a subject no probe read, %s', (_, opts) => {
  const run = (bounded: boolean) => {
    const { m, spots, ball } = placed(opts);
    const level = slew<Spot>(() => 1, { riseMs: 900, fallMs: 700, from: 0 });
    const weight: Signal<Spot> = (s, set) => (Math.abs(s.i * 4 - ball.x) < 5 ? level(s, set) : 0);
    m.cue({ patch: one(), weight, ...(bounded && { within: ball }) });
    const at = (t: number, x: number, read: number[]) => {
      ball.x = x;
      m.sync(t);
      for (const i of read) m.probe(spots[i] as Spot);
    };
    at(30, 15, [2]);
    at(62, 15, [0, 1, 2]);
    at(87, 7, [0]);
    return { m, spots };
  };
  it.each([false, true])('is not in a read ahead: bounded %s', (bounded) => {
    const { m, spots } = run(bounded);
    expect(spots.map((s) => m.project(128).probe(s).x)).toEqual([0, 0, 0, 0]);
  });
  if ('history' in opts)
    it.each([false, true])('is not put back by a seek: bounded %s', (bounded) => {
      const { m, spots } = run(bounded);
      m.sync(100);
      m.seek(90);
      expect(spots.map((s) => m.probe(s).x)).toEqual([0, 0, 0, 0]);
    });
});

/** A small repeatable random source. */
const dice = (seed: number) => {
  let x = seed * 7919 + 1;
  return () => {
    x = (x * 48271) % 2147483647;
    return x / 2147483647;
  };
};

describe.each([
  ['', {}],
  [', with history', taped],
] as [string, MixOptions][])('a bounded blend member%s', (_, opts) => {
  it('is handed the same dt with lanes on and off', () => {
    const played = (seed: number, lanes: boolean) => {
      const roll = dice(seed);
      const { m, spots, ball } = placed({ ...opts, lanes } as MixOptions);
      const member = (): Patch<Spot, Pose> => ({
        ...one(),
        at: (_p, _s, set) => ({ x: (set as { dt: number }).dt }),
      });
      m.sync(0);
      m.blend([member(), member()], m.around(ball));
      const out: number[] = [];
      let t = 0;
      for (let f = 0; f < 12; f++) {
        m.sync(t);
        for (const s of spots) if (roll() < 0.8) out.push(m.probe(s).x);
        t += 5 + Math.floor(roll() * 30);
        ball.x = Math.floor(roll() * 16);
      }
      return out.map((x) => x.toFixed(6)).join();
    };
    const wrong: number[] = [];
    for (let seed = 1; seed <= 100; seed++)
      if (played(seed, true) !== played(seed, false)) wrong.push(seed);
    expect(wrong).toEqual([]);
  });
});

describe.each(modes.slice(2))('a finished voice a seek brings back, %s', (_, opts) => {
  it('has its ball taken at a frame’s first read', () => {
    const { m, spots, ball } = placed(opts);
    const [a, b] = spots as [Spot, Spot];
    ball.x = 4;
    ball.r = 3;
    m.cue({
      patch: patch<Spot, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
      weight: () => 1,
      within: ball,
      subjects: [b],
    });
    for (const t of [0, 30, 60]) {
      m.sync(t);
      m.probe(b);
    }
    for (const t of [200, 220]) {
      m.sync(t);
      m.probe(a);
    }
    m.seek(40);
    m.probe(a);
    ball.x = 500;
    expect(m.probe(b).x).toBe(1);
  });
});

it('drops a parked voice’s ball once the tape is cut, and takes it again where the voice comes back', () => {
  const m = mix<Spot, Pose>({ x: sum() }, taped);
  const s: Spot = { i: 0 };
  m.place(s);
  m.put(s, 0, 0);
  const still = m.cue({ patch: one(), weight: 0 });
  for (const t of [0, 50, 100]) {
    m.sync(t);
    m.probe(s);
  }
  let reads = 0;
  const cueBall = () =>
    m.cue({
      patch: one(),
      weight: () => 1,
      within: {
        get x() {
          reads++;
          return 0;
        },
        y: 0,
        r: 5,
      },
    });
  const frame = (t: number) => {
    m.sync(t);
    reads = 0;
    const { x } = m.probe(s);
    return { x, reads };
  };
  cueBall();
  const each = frame(150);
  expect(each.x).toBe(1);
  // Parked, it is not asked; sought forward to where it was cued, it is.
  m.seek(60);
  reads = 0;
  expect(m.probe(s).x).toBe(0);
  expect(reads).toBe(0);
  m.seek(150);
  expect(m.probe(s).x).toBe(1);
  // Parked and cut off the tape, none of them is asked again.
  for (let i = 0; i < 5; i++) {
    m.seek(60);
    still.weight = (i + 1) / 1e9;
    m.rebase();
    m.sync(1000 * (i + 1));
    m.sync(1000 * (i + 1) + 50);
    cueBall();
    expect(frame(1000 * (i + 1) + 100).x).toBeCloseTo(1, 6);
  }
  m.seek(60);
  still.weight = 0.5;
  still.weight = 0;
  m.rebase();
  const after = frame(9000);
  expect(after).toEqual({ x: 0, reads: 0 });
});

it.each(modes)(
  'at rate 0, a probe of an earlier frame is no read of a later fill, %s',
  (_, opts) => {
    const m = mix<Spot, Pose>({ x: sum() }, opts);
    const spots = [0, 1, 2].map((i): Spot => ({ i }));
    let near = false;
    const level = slew<Spot>(() => 1, { riseMs: 1000, fallMs: 1000, from: 0 });
    m.cue({ patch: one(), weight: (s, set) => (near ? level(s, set) : 0) });
    const all = () => spots.map((s) => m.probe(s).x);
    m.sync(0);
    all();
    m.sync(100);
    all();
    m.rate = 0;
    near = true;
    m.sync(200);
    m.probe(spots[2] as Spot);
    m.rate = 1;
    expect(m.project(200).probe(spots[0] as Spot).x).toBe(0);
    m.sync(300);
    expect(m.probe(spots[0] as Spot).x).toBe(0);
  },
);
