import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { transport } from '../src/engine/time/transport/transport.js';
import type { Mix, MixOptions, Transport } from '../src/types.js';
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

  it('refuses a catchUp that names no way to', () => {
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

it.each([false, true])(
  'keeps the fresh fixed grid through a reduced first read (voice grid: %s)',
  (voiceGrid) => {
    let reduce = true;
    const m = mix<Part, Pose>(K, {
      stepMs: voiceGrid ? 20 : 10,
      lanes: false,
      reduce: () => reduce,
    });
    const log: { dt: number; at: number; id: string }[] = [];
    m.sync(0);
    m.cue({ patch: counting('x', log), catchUp: 'fresh', ...(voiceGrid ? { stepMs: 10 } : {}) });
    m.sync(100);
    expect(m.probe(late).x).toBe(0);
    reduce = false;
    m.sync(110);
    expect(m.probe(late).x).toBe(1);
    expect(log.map(({ at }) => at)).toEqual([110]);
  },
);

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

describe("catchUp: 'frames'", () => {
  // Uneven, so a leap, and steps of one size, both read another state than play's.
  const FRAMES = [0, 16, 33, 48, 70, 81, 100, 116, 140, 160];
  const keeps = (more: Partial<MixOptions> = {}): MixOptions => ({
    history: { ms: 10_000, every: 30, tape },
    catchUp: 'frames',
    ...more,
  });
  /** `drift` and a step's own times, which a leap gets wrong. */
  const traced = (log: number[][]) =>
    patch<Part, Pose, { v: number }>(1000, (_p, _s, st) => ({ x: st.state.v }), {
      writes: ['x'],
      state: () => ({ v: 0 }),
      step: (s, dt, _subject, setting) => {
        s.v += (50 - s.v) * Math.min(1, dt / 200);
        log.push([setting.timestamp, setting.elapsed, dt]);
      },
    });
  const played = (opts: MixOptions, read: (t: number) => boolean, start = 0) => {
    const log: number[][] = [];
    const m = mix<Part, Pose>(K, opts);
    m.cue({ patch: traced(log), start });
    const poses = new Map<number, number>();
    for (const t of FRAMES) {
      m.sync(t);
      if (read(t)) poses.set(t, m.probe(late).x);
    }
    return { m, log, poses };
  };
  const last = FRAMES[FRAMES.length - 1] as number;

  it.each([
    ['by the frame', {}, 0],
    ['by the frame, capped', { maxDt: 12 }, 0],
    ['by the frame, from a start between frames', {}, 40],
    ['on a grid', { grid: 25 }, 0],
    ['on a fixed step', { stepMs: 7 }, 0],
    ['on a fixed step, capped', { stepMs: 3, maxDt: 12 }, 0],
  ] as [string, Partial<MixOptions>, number][])(
    'reads a subject met late as one read in every frame, %s',
    (_, more, start) => {
      const every = played(keeps(more), () => true, start);
      const once = played(keeps(more), (t) => t === last, start);
      expect(once.poses.get(last)).toBe(every.poses.get(last));
      expect(once.log).toEqual(every.log);
    },
  );

  it('reads one read now and then as one read in every frame', () => {
    const every = played(keeps(), () => true);
    const some = played(keeps(), (t) => t % 20 === 0);
    for (const [t, x] of some.poses) expect(x).toBe(every.poses.get(t));
    expect(some.log).toEqual(every.log);
  });

  it('leaps for a mix that does not ask for it', () => {
    const every = played(keeps({ catchUp: 'exact' }), () => true);
    const once = played(keeps({ catchUp: 'exact' }), (t) => t === last);
    expect(once.poses.get(last)).not.toBe(every.poses.get(last));
  });

  it('gives `at` the gap since the frame before, met late or not', () => {
    const dts = (read: (t: number) => boolean) => {
      const seen: number[] = [];
      const m = mix<Part, Pose>(K, keeps());
      m.cue({
        patch: patch<Part, Pose, object>(0, (_p, _s, st) => ({ x: seen.push(st.dt) }), {
          writes: ['x'],
          state: () => ({}),
          step: () => {},
        }),
      });
      for (const t of FRAMES) {
        m.sync(t);
        if (read(t)) m.probe(late);
      }
      return seen.at(-1);
    };
    expect(dts((t) => t === last)).toBe(dts(() => true));
    expect(dts((t) => t === last)).toBe(20);
  });

  it('is said by the voice over its mix, and the mix over its transport', () => {
    const read = (on: 'transport' | 'mix' | 'voice', off?: 'mix' | 'voice') => {
      const t = transport({
        history: { ms: 10_000, tape },
        ...(on === 'transport' ? { catchUp: 'frames' } : {}),
      });
      const by = (at: string) =>
        on === at
          ? { catchUp: 'frames' as const }
          : off === at
            ? { catchUp: 'exact' as const }
            : {};
      const m = mix<Part, Pose>(K, { transport: t, ...by('mix') });
      m.cue({ patch: drift('x'), ...by('voice') });
      for (const at of FRAMES) t.sync(at);
      return m.probe(late).x;
    };
    const stepped = played(keeps(), () => true).poses.get(last);
    expect(read('transport')).toBe(stepped);
    expect(read('mix')).toBe(stepped);
    expect(read('voice')).toBe(stepped);
    expect(read('transport', 'mix')).not.toBe(stepped);
    expect(read('transport', 'voice')).not.toBe(stepped);
    expect(read('mix', 'voice')).not.toBe(stepped);
  });

  it.each([['met before'], ['never met']])(
    'reads back, and is sought back to, what play showed, for a subject %s',
    (which) => {
      const every = played(keeps(), () => true);
      const { m } = played(keeps(), (t) => which === 'met before' && t === last);
      for (const t of FRAMES) {
        const then = m.project(t);
        expect(then.probe(late).x).toBe(every.poses.get(t));
        expect(then.assess(late).x).toBe('exact');
      }
      m.seek(81);
      expect(m.probe(late).x).toBe(every.poses.get(81));
      // Between two frames play read at neither, so how far it steps is a guess.
      expect(m.project(75).assess(late).x).toBe('stepped');
    },
  );

  it('steps on through the frames of the branch a seek back began', () => {
    const { m } = played(keeps(), (t) => t === last);
    m.seek(48);
    const ref = mix<Part, Pose>(K, keeps());
    ref.cue({ patch: drift('x') });
    for (const t of [0, 16, 33, 48]) {
      ref.sync(t);
      ref.probe(late);
    }
    for (const step of [9, 21, 40]) {
      m.sync(last + step);
      ref.sync(48 + step);
      ref.probe(late);
    }
    expect(m.probe(late).x).toBe(ref.probe(late).x);
  });

  it.each([
    ['a jump', (t: Transport) => t.seek(15)],
    [
      'a cue',
      (t: Transport, m: Mix<Part, Pose>) => {
        t.sync(15);
        m.cue({ patch: drift('y') });
      },
    ],
  ])('steps over the frame of %s the tape plays again inside one sync', (_, ahead) => {
    const run = (every: boolean) => {
      const t = transport({ ...keeps(), seek: 'jump' });
      const m = mix<Part, Pose>(K, { transport: t });
      const log: number[][] = [];
      m.cue({ patch: traced(log) });
      t.sync(0);
      ahead(t, m);
      t.seek(0);
      t.ramp(1, 0);
      const start = t.now;
      const host = 15;
      for (const step of [10, 20, 30]) {
        t.sync(host + step);
        if (every) m.probe(late);
      }
      m.probe(late);
      return { start, now: t.now, dts: log.map((l) => l[2]) };
    };
    for (const every of [true, false]) {
      const { start, now, dts } = run(every);
      expect(start).toBe(0);
      const total = dts.reduce<number>((a, b) => a + (b as number), 0);
      expect(total).toBeCloseTo(now);
      expect(dts).toHaveLength(3);
    }
    expect(run(false)).toEqual(run(true));
  });

  it.each([true, false])(
    'sends in each frame it steps and repeats only undelivered frames after seeking, stateful %s',
    (stateful) => {
      const run = (read: (t: number) => boolean) => {
        const m = mix<Part, Pose>(K, keeps());
        const step = (
          _s: unknown,
          _dt: number,
          _subject: Part,
          setting: { send(event: string): void },
        ) => setting.send('step');
        m.cue({
          patch: stateful
            ? patch<Part, Pose, object>(0, () => ({}), { writes: [], state: () => ({}), step })
            : patch<Part, Pose>(0, () => ({}), { writes: [], step }),
        });
        for (const t of FRAMES) {
          m.sync(t);
          if (read(t)) m.probe(late);
        }
        const at = () => {
          m.probe(late);
          return m.drain().map((e) => e.timestamp);
        };
        const first = m.drain().map((e) => e.timestamp);
        m.seek(81);
        const sought = at();
        m.sync(last + 10);
        return { first, sought, on: at() };
      };
      const sent = FRAMES.slice(1);
      expect(run(() => true)).toEqual({ first: sent, sought: [], on: [91] });
      // First read after the moment sought, so by then it had sent none of them.
      expect(run((t) => t === last)).toEqual({
        first: sent,
        sought: [16, 33, 48, 70, 81],
        on: [91],
      });
      expect(run((t) => t === 0 || t === last)).toEqual({
        first: sent,
        sought: [16, 33, 48, 70, 81],
        on: [91],
      });
      expect(run((t) => t === 0 || t === 48 || t === last)).toEqual({
        first: sent,
        sought: [70, 81],
        on: [91],
      });
    },
  );

  it('takes mix time older than its history as one step, and says so', () => {
    const m = mix<Part, Pose>(K, keeps({ history: { ms: 50, tape } }));
    const log: number[][] = [];
    m.cue({ patch: traced(log), start: 0 });
    for (const t of FRAMES) m.sync(t);
    m.probe(late);
    // The last frame at or before 110 is the oldest history holds.
    expect(log.map(([at]) => at)).toEqual([100, 116, 140, 160]);
    expect(m.project(140).assess(late).x).toBe('stepped');
  });

  it('needs history, whose frames it takes', () => {
    expect(() => mix<Part, Pose>(K, { catchUp: 'frames' })).toThrow(/history/);
    expect(() => transport({ catchUp: 'frames' })).toThrow(/history/);
    const m = mix<Part, Pose>(K);
    expect(() => m.cue({ patch: drift('x'), catchUp: 'frames' })).toThrow(/history/);
  });
});

it.each(['frame', 'fixed', 'frames'] as const)(
  'reads in-progress step state without stepping it again (%s)',
  (kind) => {
    const m = mix<Part, Pose>(K, {
      lanes: false,
      stepMs: kind === 'fixed' ? 10 : undefined,
      history: { ms: 1000, tape },
    });
    let entered = false;
    let fail = true;
    const nested: number[] = [];
    m.sync(0);
    m.cue({
      catchUp: kind === 'frames' ? 'frames' : 'exact',
      patch: patch<Part, Pose, { n: number }>(0, (_p, _subject, s) => ({ x: s.state.n }), {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (state, _dt, subject) => {
          if (entered) throw new Error('reentered step');
          entered = true;
          try {
            const value = m.probe(subject).x;
            if (fail) {
              fail = false;
              throw new Error('failed step');
            }
            state.n++;
            nested.push(m.probe(subject).x);
            expect(value).toBe(state.n - 1);
          } finally {
            entered = false;
          }
        },
      }),
    });
    expect(m.probe(watched).x).toBe(0);
    m.sync(10);
    m.sync(20);
    expect(() => m.probe(watched)).toThrow('failed step');
    const count = kind === 'frame' ? 1 : 2;
    expect(m.probe(watched).x).toBe(count);
    expect(nested).toEqual(kind === 'frame' ? [1] : [1, 2]);
  },
);

it.each([
  [undefined, true],
  [undefined, false],
  [10, true],
  [10, false],
] as const)(
  'uses each missed frame’s reduction, stepMs %s, ends reduced %s',
  (stepMs, endReduced) => {
    const run = (every: boolean) => {
      let reduced = false;
      const log: [number, number][] = [];
      const m = mix<Part, Pose>(K, {
        lanes: false,
        stepMs,
        catchUp: 'frames',
        history: { ms: 5000, tape },
        reduce: () => reduced,
      });
      m.cue({
        patch: patch<Part, Pose>(1000, () => ({}), {
          writes: [],
          step: (_state, dt, _subject, setting) => {
            log.push([setting.timestamp, dt]);
          },
        }),
      });
      for (const [at, reduce] of [
        [0, false],
        [10, false],
        [20, false],
        [30, true],
        [40, true],
        [50, endReduced],
      ] as const) {
        reduced = reduce;
        m.sync(at);
        if (every || at === 0 || at === 50) m.probe(late);
      }
      return log;
    };
    expect(run(false)).toEqual(run(true));
  },
);

it.each([
  [undefined, false],
  [undefined, true],
  [10, false],
  [10, true],
] as const)(
  'steps once to a missed frozen edge before playing back, stepMs %s, owned %s',
  (stepMs, owned) => {
    const run = (every: boolean) => {
      const log: [number, number][] = [];
      const m = mix<Part, Pose>(K, {
        lanes: false,
        stepMs,
        catchUp: 'frames',
        history: { ms: 5000, tape },
      });
      const owner = owned ? m.owns({}) : undefined;
      const hold = m.cue({
        owner,
        freeze: 'after',
        patch: patch<Part, Pose>(35, () => ({}), {
          writes: [],
          step: (_state, dt, _subject, setting) => {
            log.push([setting.timestamp, dt]);
          },
        }),
      });
      for (const at of [0, 20, 40, 50, 60, 90]) {
        m.sync(at);
        if (every || at === 0 || at === 20 || at === 90) m.probe(late);
        if (at === 60) (owner ?? hold).rate = -1;
      }
      return log;
    };
    expect(run(false)).toEqual(run(true));
  },
);
