import { describe, expect, it, vi } from 'vitest';
import { kit, last, sum, vec } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import type { Channel, Mix } from '../src/types.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  p?: number[];
}

/** Two voices on a rest-less array channel, each holding its one stop, so `merge` returns the stop. */
function twoOnLast(opts: { lanes?: boolean } = {}): { m: Mix<object, Pose>; stops: number[][] } {
  const stops = [
    [1, 2, 3],
    [4, 5, 6],
  ];
  const m = mix<object, Pose>(kit<Pose>({ p: last<number[]>() }), opts);
  for (const p of stops)
    m.cue({ patch: keys<object, Pose>(100, [{ at: 0, delta: { p } }]), loop: true });
  return { m, stops };
}

/** A channel with a rest whose `merge` and `scale` both hand back the contribution they were given. */
const replace: Channel<number[]> = {
  rest: [0, 0, 0],
  merge: (_a, b) => b,
  scale: (v) => v,
  lerp: (a, b, u) => (u < 0.5 ? a : b),
};

describe('a pose never holds a patch’s own array', () => {
  const subject = {};

  it('probe: editing the pose leaves the stops and the next frame alone', () => {
    const { m, stops } = twoOnLast();
    m.sync(0);
    const pose = m.probe(subject);
    expect(pose.p).toEqual([4, 5, 6]);
    (pose.p as number[])[0] = 99;
    expect(stops[1]).toEqual([4, 5, 6]);
    m.sync(10);
    expect(m.probe(subject).p).toEqual([4, 5, 6]);
  });

  it('probe into out: the same, and the stop is not what lands in out', () => {
    const { m, stops } = twoOnLast();
    const out = {} as Pose;
    m.sync(0);
    m.probe(subject, out);
    expect(out.p).not.toBe(stops[1]);
    (out.p as number[])[0] = 99;
    m.sync(10);
    expect(m.probe(subject, out).p).toEqual([4, 5, 6]);
  });

  it('with lanes off', () => {
    const { m, stops } = twoOnLast({ lanes: false });
    m.sync(0);
    const pose = m.probe(subject);
    (pose.p as number[])[0] = 99;
    expect(stops[1]).toEqual([4, 5, 6]);
  });

  it('a projection’s probe', () => {
    const { m, stops } = twoOnLast();
    m.sync(0);
    const pose = m.project(10).probe(subject);
    (pose.p as number[])[0] = 99;
    expect(stops[1]).toEqual([4, 5, 6]);
    expect(m.project(20).probe(subject).p).toEqual([4, 5, 6]);
  });

  it('a role folding two arrays by a lerp that hands back its second', () => {
    const stops = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    const m = mix<object, Pose>(kit<Pose>({ p: last<number[]>() }));
    m.cue({ patch: keys<object, Pose>(100, [{ at: 0, delta: { p: [7, 8, 9] } }]), loop: true });
    for (const p of stops)
      m.cue({ patch: keys<object, Pose>(100, [{ at: 0, delta: { p } }]), role: 'x', loop: true });
    m.sync(0);
    const pose = m.probe(subject);
    (pose.p as number[])[0] = 99;
    expect(stops).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
  });

  it('a custom channel with rest whose merge and scale hand back the contribution', () => {
    const stop = [4, 5, 6];
    const m = mix<object, Pose>(kit({ p: replace }));
    m.cue({ patch: keys<object, Pose>(100, [{ at: 0, delta: { p: stop } }]), loop: true });
    m.sync(0);
    const pose = m.probe(subject);
    (pose.p as number[])[0] = 99;
    expect(stop).toEqual([4, 5, 6]);
  });

  it('pull copies into columns, which hold nothing of a stop', () => {
    const stop = [4, 5, 6];
    const m = mix<object, Pose>(kit({ p: replace }));
    m.cue({ patch: keys<object, Pose>(100, [{ at: 0, delta: { p: stop } }]), loop: true });
    m.sync(0);
    const p = new Float64Array(3);
    m.pull([subject], { p });
    p[0] = 99;
    m.sync(10);
    m.pull([subject], { p });
    expect([...p]).toEqual([4, 5, 6]);
  });

  it('a stock vec channel writes into the array out already holds, and never into its rest', () => {
    for (const lanes of [true, false]) {
      const rest = vec(3, sum());
      const m = mix<{ k: number }, Pose>(kit({ p: rest }), { lanes });
      m.cue({
        patch: keys<{ k: number }, Pose>(100, [{ at: 0, delta: { p: [4, 5, 6] } }]),
        weight: (s) => s.k,
        loop: true,
      });
      const a = { k: 1 };
      const b = { k: 0.5 };
      const out = {} as Pose;
      m.sync(0);
      const first = m.probe(a, out).p;
      expect(first).toEqual([4, 5, 6]);
      expect(m.probe(b, out).p).toBe(first);
      expect(first).toEqual([2, 2.5, 3]);
      expect(m.probe(a).p).toEqual([4, 5, 6]);
      // The kit's own rest handed back as `out` is replaced, not written.
      const own = { p: rest.rest as number[] };
      expect(m.probe(a, own).p).not.toBe(rest.rest);
      expect(rest.rest).toEqual([0, 0, 0]);
    }
  });

  it('a stock vec channel, on lanes and off, still hands out arrays of its own', () => {
    for (const lanes of [true, false]) {
      const stop = [4, 5, 6];
      const m = mix<object, Pose>(kit({ p: vec(3, sum()) }), { lanes });
      m.cue({ patch: keys<object, Pose>(100, [{ at: 0, delta: { p: stop } }]), loop: true });
      m.sync(0);
      const pose = m.probe(subject);
      (pose.p as number[])[0] = 99;
      expect(stop).toEqual([4, 5, 6]);
    }
  });
});

it('does not reset patch input shared with a rest-less output field', () => {
  const m = mix<{ points: number[] }, { a: number[]; b?: number[] }>(
    kit<{ a: number[]; b?: number[] }>({ a: vec(2, sum()), b: last<number[]>() }),
    { lanes: false },
  );
  const cell = { points: [3, 4] };
  m.sync(0);
  m.cue({
    patch: patch<typeof cell, { a: number[]; b?: number[] }>(
      1000,
      (_phase, c) => ({ b: c.points }),
      { writes: ['b'] },
    ),
  });
  const probe = m.probe(cell, { a: cell.points, b: cell.points });
  expect(probe).toEqual({ a: [0, 0], b: [3, 4] });
  expect(cell.points).toEqual([3, 4]);
});

describe.each([true, false])('an output array two channels name, lanes %s', (lanes) => {
  type Shared = { point: number[]; payload: number | number[] };
  const any: Channel<number | number[]> = {
    rest: 0,
    merge: (_a, b) => b,
    scale: (v) => v,
    lerp: (a, b, u) => (u < 0.5 ? a : b),
  };
  const play = () => {
    const m = mix<string, Shared>(kit<Shared>({ point: vec(2, sum()), payload: any }), { lanes });
    m.cue({ patch: keys<string, Shared>(100, [{ at: 0, delta: { point: [1, 2] } }]), loop: true });
    m.sync(0);
    const old = [8, 9];
    expect(m.probe('a', { point: old, payload: old })).toEqual({ point: [1, 2], payload: 0 });
    expect(old).toEqual([8, 9]);
  };

  it('is not written for one, whatever the other rests at', play);

  it('nor where Function is refused', async () => {
    vi.resetModules();
    vi.stubGlobal('Function', function refuse() {
      throw new EvalError('refused');
    });
    try {
      const fresh = await import('../src/index.js');
      const m = fresh.mix<string, Shared>(
        fresh.kit<Shared>({ point: fresh.vec(2, fresh.sum()), payload: any }),
        { lanes },
      );
      m.cue({
        patch: fresh.keys<string, Shared>(100, [{ at: 0, delta: { point: [1, 2] } }]),
        loop: true,
      });
      m.sync(0);
      const old = [8, 9];
      expect(m.probe('a', { point: old, payload: old })).toEqual({ point: [1, 2], payload: 0 });
      expect(old).toEqual([8, 9]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
