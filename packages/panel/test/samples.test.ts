import {
  kit,
  type Mix,
  mix,
  patch,
  type Resting,
  sum,
  type Watched,
  type WatchedFrame,
  watched,
} from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { afterEach, describe, expect, it } from 'vitest';
import { backfill, sampleOf } from '../src/samples.js';

interface Pose {
  x: number;
  y: number;
}
const K = kit<Pose>({ x: sum() as Resting<number>, y: sum() as Resting<number> });
const s = 's';

const closing: (() => void)[] = [];
afterEach(() => {
  for (const close of closing.splice(0)) close();
});

function made(opts: Parameters<typeof mix<string, Pose>>[1] = {}) {
  const m = mix<string, Pose>(K, opts);
  closing.push(() => m.close());
  const e = watched()
    .entries()
    .find((entry) => entry.mix === (m as unknown)) as Watched;
  return { m, e };
}

/** What the panel plots for `s` in each frame a host read by `read`, as `x`, `y` and `read`. */
function plotted(reads: ((m: Mix<string, Pose>, set: (v: number) => void) => void)[]) {
  const { m, e } = made();
  let value = 1;
  const set = (v: number) => {
    value = v;
  };
  m.cue({
    patch: patch<string, Pose>(1000, () => ({ x: value, y: value * 10 }), { writes: ['x', 'y'] }),
    role: 'arm',
  });
  m.cue({
    patch: patch<string, Pose>(1000, () => ({ x: 100, y: 100 }), { writes: ['x', 'y'] }),
    role: 'leg',
  });
  const out: (number | boolean | undefined)[][] = [];
  e.watch(
    (frame) => {
      const sample = sampleOf(e, frame as WatchedFrame<unknown, unknown>, s);
      out.push([sample?.values.x, sample?.values.y, sample?.read]);
    },
    { picked: { subject: s } },
  );
  m.sync(0);
  for (const read of reads) {
    read(m, set);
    m.sync(10);
  }
  return out;
}

const pullX = (m: Mix<string, Pose>) => m.pull([s], { x: new Float64Array(1) });

describe('the reads of one frame', () => {
  it('plots a pull made after a probe, over the channels it wrote', () => {
    const read = (m: Mix<string, Pose>, set: (v: number) => void) => {
      m.probe(s);
      set(2);
      m.touch(s);
      pullX(m);
    };
    expect(plotted([read])).toEqual([[102, 110, false]]);
  });

  it('plots a newer pull without channels from a probe at an older grid time', () => {
    const { m, e } = made({ grid: 100 });
    m.cue({
      patch: patch<string, Pose>(1000, (p) => ({ x: p * 1000, y: 1 }), {
        writes: ['x', 'y'],
      }),
      start: 0,
    });
    const samples: ReturnType<typeof sampleOf>[] = [];
    e.watch((frame) => samples.push(sampleOf(e, frame, s)));
    m.sync(0);
    m.sync(130);
    m.probe(s);
    m.grid = 25;
    pullX(m);
    m.sync(160);
    expect(samples[0]?.now).toBe(130);
    expect(samples[0]?.values.x).toBeCloseTo(130);
    expect(samples[0]?.values.y).toBeUndefined();
  });

  it('plots a probe made after a pull whole', () => {
    const read = (m: Mix<string, Pose>, set: (v: number) => void) => {
      pullX(m);
      set(2);
      m.touch(s);
      m.probe(s);
    };
    expect(plotted([read])).toEqual([[102, 120, false]]);
  });

  it('leaves out a probe of one role', () => {
    const role = (m: Mix<string, Pose>) => m.probe(s, undefined, { role: 'arm' });
    expect(
      plotted([
        (m) => {
          m.probe(s);
          role(m);
        },
        role,
      ]),
    ).toEqual([
      [101, 110, false],
      [101, 110, true],
    ]);
  });

  it('goes by the last read of each frame while the clock stands still', () => {
    const { m, e } = made();
    let value = 1;
    m.cue({
      patch: patch<string, Pose>(1000, () => ({ x: value, y: 0 }), { writes: ['x', 'y'] }),
    });
    const seen: [number, number | undefined][] = [];
    e.watch((frame) => {
      const sample = sampleOf(e, frame, s);
      seen.push([frame.now, sample?.values.x]);
    });
    m.sync(0);
    m.rate = 0;
    for (const t of [10, 20, 30]) {
      m.sync(t);
      m.probe(s);
      value++;
      m.touch(s);
      pullX(m);
    }
    m.sync(40);
    expect(seen).toEqual([
      [0, 2],
      [0, 3],
      [0, 4],
    ]);
  });

  it('keeps the probe of a copy of blits that numbers no read', () => {
    const { e } = made();
    const frame = {
      now: 0,
      probed: [{ subject: s, pose: { x: 1, y: 2 } }],
      pulled: [{ subjects: [s], columns: { x: new Float64Array([9]) }, axes: { x: 1 } }],
      voices: [],
    } as unknown as WatchedFrame<unknown, unknown>;
    expect(sampleOf(e, frame, s)?.values).toEqual({ x: 1, y: 2 });
  });
});

describe('a frame heard after another watcher moved the mix on', () => {
  /** The first frame's sample, where a watcher before the panel's syncs once on hearing it. */
  const late = (history: boolean, read: (m: Mix<string, Pose>) => void) => {
    const { m, e } = made(history ? { history: { ms: 10_000, tape } } : {});
    m.cue({
      patch: patch<string, Pose>(1000, (p) => ({ x: p * 1000, y: p * 1000 }), {
        writes: ['x', 'y'],
      }),
    });
    let moved = false;
    e.watch(() => {
      if (moved) return;
      moved = true;
      m.sync(500);
      m.probe(s);
    });
    const out: ReturnType<typeof sampleOf>[] = [];
    e.watch((frame) => out.push(sampleOf(e, frame, s)), { picked: { subject: s } });
    m.sync(0);
    m.sync(100);
    read(m);
    m.sync(200);
    return out[0];
  };

  it('fills the channels the host did not pull from that frame, not the mix as it stands', () => {
    const sample = late(true, pullX);
    expect(sample?.now).toBe(100);
    expect(sample?.values.x).toBeCloseTo(100, 6);
    expect(sample?.values.y).toBeCloseTo(100, 6);
    expect(Object.values(sample?.weights ?? {})).toEqual([1]);
  });

  it('captures missing channels before the watcher runs even without history', () => {
    expect(late(false, pullX)?.values.y).toBeCloseTo(100, 6);
  });
});

describe('the history a pick is plotted from', () => {
  const stage = (grid: number, ms = 10_000) => {
    const { m, e } = made({ history: { ms, tape }, grid });
    m.cue({
      patch: patch<string, Pose>(10_000, (p) => ({ x: p * 10_000, y: 0 }), { writes: ['x', 'y'] }),
      start: 0,
    });
    return { m, e };
  };
  /** Each sample's time and its x, which is the time it was read at. */
  const filled = (e: Watched) => backfill(e, s).map((p) => [p.now, p.values.x]);
  const at = (...times: number[]) => times.map((t) => [t, expect.closeTo(t, 6)]);

  it('has one sample for each cell of a grid coarser than its step', () => {
    const { m, e } = stage(250);
    m.sync(0);
    m.sync(950);
    expect(filled(e)).toEqual(at(0, 250, 500, 750));
  });

  it('stamps each step with the cell a finer grid puts it in', () => {
    const { m, e } = stage(30);
    m.sync(0);
    m.sync(400);
    expect(filled(e)).toEqual(at(0, 90, 180, 300));
  });

  it('follows a grid changed partway, and set off a multiple of itself', () => {
    const { m, e } = stage(250);
    m.sync(0);
    m.sync(430);
    m.grid = 200;
    m.sync(1000);
    const times = backfill(e, s).map((p) => p.now);
    expect(times).toEqual([...new Set(times)].sort((a, b) => a - b));
    for (const p of backfill(e, s)) {
      expect(p.now).toBe(e.sampledAt?.(p.now));
      expect(p.values.x).toBeCloseTo(p.now, 6);
    }
    expect(times.slice(0, 2)).toEqual([0, 250]);
    expect(times.at(-1)).toBeLessThanOrEqual(e.sampled ?? Number.NaN);
    expect(times.length).toBeGreaterThan(3);
  });

  it('starts no earlier than its window, on a grid that rounds its first step back', () => {
    const { m, e } = stage(1000, 20_000);
    m.sync(0);
    m.sync(10_650);
    expect(backfill(e, s).map((p) => p.now)[0]).toBe(1000);
  });

  it('fills the first eligible grid cell in a history shorter than the backfill stride', () => {
    const { m, e } = stage(16, 60);
    m.sync(0);
    m.sync(130);
    expect(filled(e)).toEqual(at(80));
  });

  it('keeps the time asked for from a copy of blits that does not say', () => {
    const { m, e } = stage(0);
    m.sync(0);
    m.sync(250);
    const old = Object.create(e, { sampledAt: { value: undefined } }) as Watched;
    expect(backfill(old, s).map((p) => p.now)).toEqual([0, 100, 200]);
  });
});

it.each(['touch', 'paused visit', 'held visit'] as const)(
  'fills partial pulls before an earlier watcher makes a %s',
  (kind) => {
    const { m, e } = made();
    let value = 1;
    m.cue({
      patch: patch<string, Pose>(1000, () => ({ x: value, y: value * 10 }), {
        writes: ['x', 'y'],
      }),
      subjects: [s],
    });
    m.sync(0);
    if (kind === 'paused visit') m.rate = 0;
    const hold = kind === 'held visit' ? e.hold() : undefined;
    let changed = false;
    e.watch(() => {
      if (changed) return;
      changed = true;
      if (kind !== 'touch') m.sync(100);
      value = 2;
      m.touch(s);
    });
    const samples: ReturnType<typeof sampleOf>[] = [];
    e.watch((frame) => samples.push(sampleOf(e, frame, s)), { picked: { subject: s } });
    try {
      pullX(m);
      m.sync(10);
      expect(samples[0]?.values).toEqual({ x: 1, y: 10 });
    } finally {
      hold?.free();
    }
  },
);

it('keeps the weights from the host probe despite another watcher probing at a new weight', () => {
  const { m, e } = made({ lanes: false });
  const h = m.cue({
    patch: patch<string, Pose>(1000, () => ({ x: 4 }), { writes: ['x'] }),
    subjects: [s],
  });
  m.sync(0);
  e.watch(() => {
    h.weight = 0.25;
    m.probe(s);
  });
  const samples: ReturnType<typeof sampleOf>[] = [];
  e.watch((frame) => samples.push(sampleOf(e, frame, s)), { picked: { subject: s } });
  m.probe(s);
  m.sync(10);
  expect(samples[0]?.values.x).toBe(4);
  expect(samples[0]?.weights[h.id]).toBe(1);
});

it('takes the panel-only pose and weights from the same projected fold', () => {
  const { m, e } = made({ lanes: false });
  const h = m.cue({
    patch: patch<string, Pose>(1000, () => ({ x: 4 }), { writes: ['x'] }),
    subjects: [s, 'host'],
  });
  const samples: ReturnType<typeof sampleOf>[] = [];
  e.watch((frame) => samples.push(sampleOf(e, frame, s)), { picked: { subject: s } });
  m.sync(0);
  m.probe('host');
  m.sync(10);
  expect(samples[0]?.values.x).toBe(4);
  expect(samples[0]?.weights[h.id]).toBe(1);
});

it('omits the untimed visit recorded by a probe before the first sync', () => {
  const { m, e } = made();
  const samples: ReturnType<typeof sampleOf>[] = [];
  e.watch((frame) => samples.push(sampleOf(e, frame, s)), { picked: { subject: s } });
  m.probe(s);
  m.sync(0);
  expect(samples).toEqual([null]);
});

it.each(['pull', 'probe'] as const)(
  'keeps earlier columns across a %s at a different time',
  (kind) => {
    const { e } = made();
    const pull = (name: 'x' | 'y', value: number, order: number, sampled: number) => ({
      subjects: [s],
      columns: { [name]: new Float64Array([value]) },
      axes: { [name]: 1 },
      arrays: { [name]: false },
      order,
      sampled,
    });
    const frame = {
      now: 100,
      timestamp: 130,
      seq: 1,
      sent: [],
      voices: [],
      pulled: [
        pull('x', 1, 0, 100),
        ...(kind === 'pull' ? [pull('y', 9, 1, 130)] : []),
        pull('y', 2, 2, 100),
      ],
      probed:
        kind === 'probe' ? [{ subject: s, pose: { x: 9, y: 9 }, order: 1, sampled: 130 }] : [],
    };
    expect(sampleOf(e, frame, s)?.values).toEqual({ x: 1, y: 2 });
  },
);

it('fills missing channels from a capture at the last pull time', () => {
  const { e } = made();
  expect(
    sampleOf(
      e,
      {
        now: 130,
        timestamp: 130,
        seq: 1,
        sent: [],
        voices: [],
        probed: [{ subject: s, pose: { x: 9, y: 9 }, order: 0, sampled: 130 }],
        pulled: [
          {
            subjects: [s],
            columns: { x: new Float64Array([1]) },
            axes: { x: 1 },
            arrays: { x: false },
            order: 1,
            sampled: 100,
          },
        ],
        observed: new Map([[s, { sampled: 100, pose: { x: 0, y: 2 }, weights: {} }]]),
      },
      s,
    ),
  ).toMatchObject({ now: 100, values: { x: 1, y: 2 }, readKeys: ['y'] });
});
