import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import type { MixOptions } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
  y: number;
}
const K = kit<Pose>({ x: sum(), y: sum() });
interface Part {
  id: string;
}
const watched = { id: 'watched' };
const late = { id: 'late' };

/** Writes the number of steps it has taken to `key`, and logs each step's gap and timestamp. */
function counting(key: 'x' | 'y', log: { dt: number; at: number; id: string }[]) {
  return patch<Part, Pose, { n: number }>(
    0,
    (_p, _s, st) => ({ [key]: st.state.n }) as Partial<Pose>,
    {
      writes: [key],
      state: () => ({ n: 0 }),
      step: (s, dt, subject, setting) => {
        s.n++;
        log.push({ dt, at: setting.timestamp, id: subject.id });
      },
    },
  );
}

// Integrates toward 50, so a subject caught up from its origin reads near 50 and one met fresh 0.
const drift = (key: 'x' | 'y') =>
  patch<Part, Pose, { v: number }>(0, (_p, _s, st) => ({ [key]: st.state.v }) as Partial<Pose>, {
    writes: [key],
    state: () => ({ v: 0 }),
    step: (s, dt) => {
      s.v += (50 - s.v) * Math.min(1, dt / 200);
    },
  });

function run(opts: MixOptions, frames: number[], meetAt: number) {
  const exact: { dt: number; at: number; id: string }[] = [];
  const fresh: { dt: number; at: number; id: string }[] = [];
  const m = mix<Part, Pose>(K, opts);
  m.cue({ patch: counting('x', exact) });
  m.cue({ patch: counting('y', fresh), catchUp: 'fresh' });
  const poses = new Map<number, { watched: Pose; late?: Pose }>();
  for (const t of frames) {
    m.sync(t);
    const p = { watched: { ...m.probe(watched) }, late: undefined as Pose | undefined };
    if (t >= meetAt) p.late = { ...m.probe(late) };
    poses.set(t, p);
  }
  const of = (log: typeof exact, id: string) => log.filter((e) => e.id === id);
  return { m, poses, exact: (id: string) => of(exact, id), fresh: (id: string) => of(fresh, id) };
}

describe("catchUp: 'fresh'", () => {
  it('starts a subject met late stepping from first sight, while an exact voice beside it catches up', () => {
    const r = run({}, [0, 16, 32, 48, 64], 48);
    expect(r.exact('late').map((e) => e.dt)).toEqual([48, 16]);
    expect(r.fresh('late').map((e) => e.dt)).toEqual([16]);
    expect(r.poses.get(48)?.late).toEqual({ x: 1, y: 0 });
    expect(r.poses.get(64)?.late).toEqual({ x: 2, y: 1 });
  });

  it('plays a subject met on time exactly as an exact voice does', () => {
    const r = run({}, [0, 16, 32, 48, 64], 48);
    expect(r.fresh('watched').map((e) => e.dt)).toEqual(r.exact('watched').map((e) => e.dt));
    for (const p of r.poses.values()) expect(p.watched.y).toBe(p.watched.x);
  });

  it('keeps the stepMs grid from the origin, running none of the intervals before first sight', () => {
    const r = run({ stepMs: 4 }, [0, 16, 32, 50, 64], 50);
    // Met at 50, 12 intervals had passed; the exact voice runs them, the fresh one starts after.
    expect(r.exact('late').filter((e) => e.at <= 50)).toHaveLength(12);
    expect(r.fresh('late').filter((e) => e.at <= 50)).toHaveLength(0);
    expect(r.fresh('late').map((e) => e.at)).toEqual([52, 56, 60, 64]);
    expect(r.exact('late').filter((e) => e.at > 50)).toEqual(r.fresh('late'));
  });

  it('meets a stateful subject with fresh state, where exact catch-up has it near where it settled', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: drift('x') });
    m.cue({ patch: drift('y'), catchUp: 'fresh' });
    for (let t = 0; t <= 800; t += 16) {
      m.sync(t);
      m.probe(watched);
    }
    const p = m.probe(late);
    expect(p.x).toBe(50);
    expect(p.y).toBe(0);
    expect(m.probe(watched).y).toBe(m.probe(watched).x);
  });

  it('still rebuilds from the voice start on a handle seek', () => {
    const log: { dt: number; at: number; id: string }[] = [];
    const m = mix<Part, Pose>(K, { stepMs: 4 });
    const h = m.cue({ patch: counting('y', log), catchUp: 'fresh' });
    m.sync(0);
    m.probe(watched);
    m.sync(16);
    m.probe(watched);
    h.seek(100);
    m.probe(watched);
    expect(m.probe(watched).y).toBe(25);
  });

  it('says a read ahead cannot know the state of a subject it meets late', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: drift('x') });
    m.cue({ patch: drift('y'), catchUp: 'fresh' });
    m.sync(0);
    m.probe(watched);
    const ahead = m.project(400);
    expect(ahead.assess(late)).toEqual({ x: 'stepped', y: 'held' });
    expect(ahead.assess(watched)).toEqual({ x: 'stepped', y: 'stepped' });
  });

  it('seeks back and plays on as it played, under history', () => {
    const frames = Array.from({ length: 41 }, (_, i) => i * 16);
    const opts = (): MixOptions => ({ history: { ms: 10_000, every: 50, tape }, stepMs: 4 });
    const ref = run(opts(), frames, 160);
    const again = run(opts(), frames, 160);
    again.m.seek(320);
    const last = frames[frames.length - 1] as number;
    for (const t of frames.filter((t) => t > 320)) {
      again.m.sync(last + (t - 320));
      expect(again.m.probe(watched)).toEqual(ref.poses.get(t)?.watched);
      expect(again.m.probe(late)).toEqual(ref.poses.get(t)?.late);
    }
  });

  it('refuses a catchUp that is neither exact nor fresh', () => {
    const m = mix<Part, Pose>(K);
    expect(() => m.cue({ patch: drift('x'), catchUp: 'soon' as 'fresh' })).toThrow(/catchUp/);
  });
});

it('sets each fixed step’s own elapsed time and pass during a catch-up', () => {
  const run = (frames: number[]) => {
    const m = mix<Part, Pose>(K, { stepMs: 25 });
    const ticks: [number, number, number][] = [];
    m.cue({
      patch: patch<Part, Pose, object>(100, () => ({}), {
        writes: [],
        state: () => ({}),
        step: (_state, _dt, _subject, s) => ticks.push([s.timestamp, s.elapsed, s.pass]),
      }),
      loop: true,
    });
    for (const frame of frames) {
      m.sync(frame);
      m.probe(watched);
    }
    return ticks;
  };
  expect(run([0, 125])).toEqual(run([0, 25, 50, 75, 100, 125]));
  expect(run([0, 125])).toEqual([
    [25, 25, 0],
    [50, 50, 0],
    [75, 75, 0],
    [100, 100, 1],
    [125, 125, 1],
  ]);
});

it('gives a spread of a step’s setting its elapsed time and pass', () => {
  const m = mix<Part, Pose>(K, { stepMs: 25 });
  const copies: { elapsed: number; pass: number }[] = [];
  m.cue({
    patch: patch<Part, Pose, object>(100, () => ({}), {
      writes: [],
      state: () => ({}),
      step: (_state, _dt, _subject, s) => copies.push({ ...s }),
    }),
    loop: true,
  });
  m.sync(0);
  m.probe(watched);
  m.sync(125);
  m.probe(watched);
  expect(copies.map(({ elapsed, pass }) => [elapsed, pass])).toEqual([
    [25, 0],
    [50, 0],
    [75, 0],
    [100, 1],
    [125, 1],
  ]);
});

it('replays kept state along with declared state after a fixed-step seek', () => {
  const m = mix<Part, Pose>(K, { stepMs: 10, history: { ms: 1000, every: 50, tape } });
  const owner = {};
  m.cue({
    patch: patch<Part, Pose, { count: number }>(
      0,
      (_phase, _subject, s) => ({
        x: s.state.count,
        y: s.keep(owner, () => ({ count: 0 })).count,
      }),
      {
        writes: ['x', 'y'],
        state: () => ({ count: 0 }),
        step: (state, _dt, _subject, s) => {
          state.count++;
          s.keep(owner, () => ({ count: 0 })).count++;
        },
      },
    ),
  });
  for (let t = 0; t <= 100; t += 10) {
    m.sync(t);
    m.probe(watched);
  }
  m.seek(50);
  m.sync(160);
  expect(m.probe(watched)).toEqual({ x: 11, y: 11 });
});

it('calls a fixed step on its own patch, as a step each frame is', () => {
  const base = patch<Part, Pose, { n: number }>(1000, (_p, _s, st) => ({ x: st.state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
  });
  const p = {
    ...base,
    step(this: typeof base, s: { n: number }) {
      s.n += this.duration;
    },
  };
  for (const stepMs of [10, undefined]) {
    const m = mix<Part, Pose>(K, { stepMs });
    m.cue({ patch: p });
    m.sync(0);
    m.probe(watched);
    m.sync(10);
    expect(m.probe(watched).x).toBeGreaterThan(0);
  }
});

it('weighs a stepped contribution with the same catch-up gap on both probes', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  m.cue({
    patch: patch(0, () => ({ x: 4 }), { writes: ['x'], step: () => {} }),
    weight: (_subject, setting) => (setting.dt > 0 ? 1 : 0),
  });
  m.sync(0);
  m.probe(watched);
  m.sync(16);
  expect(m.probe(watched).x).toBe(4);
  expect(m.probe(watched).x).toBe(4);
});

it('resumes fixed steps after the time reached under reduced motion', () => {
  let reduce = false;
  const m = mix<Part, Pose>(K, { stepMs: 10, lanes: false, reduce: () => reduce });
  const log: { dt: number; at: number; id: string }[] = [];
  m.cue({ patch: counting('x', log) });
  for (const t of [0, 10]) {
    m.sync(t);
    m.probe(watched);
  }
  reduce = true;
  m.sync(30);
  m.probe(watched);
  reduce = false;
  m.sync(40);
  m.probe(watched);
  expect(log.map(({ at, dt }) => [at, dt])).toEqual([
    [10, 10],
    [30, Infinity],
    [40, 10],
  ]);
});

it('keeps only reachable rebuild markers while scrubbing a paused fixed-step voice', () => {
  const m = mix<Part, Pose>(K, {
    history: { ms: 20, tape },
    stepMs: 10,
    lanes: false,
  }) as Mixer<Part, Pose>;
  const h = m.cue({ patch: counting('x', []) });
  m.sync(0);
  m.probe(watched);
  m.rate = 0;
  for (let t = 10; t <= 3000; t += 10) {
    m.sync(t);
    h.seek(t % 100);
    m.probe(watched);
  }
  const held = m.cued[0]?.subjects.get(watched);
  expect(held).toBeDefined();
  if (held === undefined) throw new Error('missing subject record');
  const log = m.sends?.get(held) ?? [];
  expect(log.length).toBeGreaterThan(0);
  expect(log.length / 3).toBeLessThan(40);
});
