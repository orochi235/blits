import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { kit, last, sum, vec } from '../../../../src/engine/fold/channels.js';
import { type Column, overlaps } from '../../../../src/engine/lanes/pull/layout.js';
import { Probes, Trail } from '../../../../src/engine/lanes/pull/trail.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import type { Subject } from '../../../../src/engine/subject/subject.js';
import type { Channel, Mix } from '../../../../src/types.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

type Part = { id: number };
const parts = [{ id: 0 }, { id: 1 }, { id: 2 }];
const scalar = kit({ x: sum() });
const moving = keys<Part, { x: number }>(100, [
  { at: 0, delta: { x: 0 } },
  { at: 1, delta: { x: 100 } },
]);

it('reads a live pose if an iterator syncs the mix before yielding', () => {
  const m = mix<Part, { x: number }>(scalar);
  m.cue({ patch: moving });
  function* reads() {
    m.sync(0);
    m.sync(50);
    yield parts[0] as Part;
  }
  const x = new Float64Array(1);
  m.pull(reads(), { x });
  expect(x[0]).toBe(50);
});

it('respects a custom array iterator and checks capacity against its yields', () => {
  const m = mix<Part, { x: number }>(scalar);
  m.cue({ patch: moving, stagger: (s) => s.id * 10 });
  m.sync(50);
  const selected = [...parts];
  Object.defineProperty(selected, Symbol.iterator, {
    value: function* () {
      yield selected[2];
      yield selected[0];
    },
  });
  const x = new Float64Array(2);
  m.pull(selected, { x });
  expect([...x]).toEqual([30, 50]);
});

it.each([false, true])('keeps output buffers call-local, lanes %s', (lanes) => {
  const m = mix<Part, { x: number }>(scalar, { lanes });
  m.cue({ patch: moving });
  m.sync(0);
  m.sync(50);
  const inner = new Float64Array(1);
  const outer = new Float64Array(1);
  function* reads() {
    m.pull(parts.slice(0, 1), { x: inner });
    inner[0] = -1;
    yield parts[0] as Part;
  }
  m.pull(reads(), { x: outer });
  expect([inner[0], outer[0]]).toEqual([-1, 50]);
});

it('leaves no completed caller buffers in its column cache or lane queue', () => {
  const m = mix<Part, { x: number }>(scalar, { lanes: true }) as Mixer<Part, { x: number }>;
  m.cue({ patch: moving });
  m.sync(50);
  const out = new Float64Array(3);
  m.pull(parts, { x: out });
  expect(m.pullColumns?.get('x')).not.toHaveProperty('out');
  expect(m.lanes?.queuedFor).toBeNull();
  expect(m.lanes?.queueFrom).toBeNull();
});

it.each([false, true])('refuses a patch that cues a voice for a later row, lanes %s', (lanes) => {
  const host = { armed: false };
  const m = mix<Part, { x: number }, typeof host>(scalar, { lanes, host });
  const [a, b] = parts as [Part, Part, Part];
  m.cue({
    patch: patch<Part, { x: number }, void, typeof host>(
      100,
      (_phase, subject, setting) => {
        if (subject === a && setting.host.armed) {
          setting.host.armed = false;
          m.cue({ patch: keys(100, [{ at: 0, delta: { x: 30 } }]), subjects: [b] });
        }
        return { x: 1 };
      },
      { writes: ['x'], reads: ['armed'] },
    ),
  });
  const x = new Float64Array(2);
  m.sync(0);
  m.pull([a, b], { x });
  m.sync(16);
  host.armed = true;
  expect(() => m.pull([a, b], { x })).toThrow('blits: cannot cue inside a patch, easing or signal');
});

function column(key: string, values: number[], axes = 1): Column {
  return {
    key,
    slot: 0,
    axes,
    out: new Float64Array(values),
    array: axes > 1,
    rest: new Float64Array(axes),
    bounds: undefined,
  };
}

it('replaces identical pulls without erasing a newer order or other channels', () => {
  const trail = new Trail<Part>();
  const [a, b] = parts as [Part, Part, Part];
  for (let x = 0; x < 8; x++) {
    trail.record(16, [a, b], [column('x', [x, 2])]);
    trail.record(16, [a], [column('x', [3]), column('y', [4])]);
  }
  trail.record(16, [a, b], [column('x', [9, 2])]);
  const internals = trail as unknown as { now: { count: number } };
  expect(internals.now.count).toBe(2);
  expect(trail.frames(a)).toEqual([{ at: 16, pose: { x: 9, y: 4 } }]);
});

it('clears recycled entries’ references when their frames expire', () => {
  const trail = new Trail<Part>();
  const [a, b] = parts as [Part, Part, Part];
  trail.record(0, [a], [column('x', [1])]);
  trail.record(0, [b], [column('x', [2])]);
  trail.frames(b);
  trail.record(16, [a], [column('x', [3])]);
  trail.record(32, [a], [column('x', [4])]);
  const internals = trail as unknown as {
    now: { pulls: { list: Part[]; index: Map<Part, number> | null }[] };
  };
  expect(internals.now.pulls[1]?.list ?? []).toEqual([]);
  expect(internals.now.pulls[1]?.index ?? null).toBeNull();
});

it('reads own names and lets a rest-less channel be cleared within a frame', () => {
  const trail = new Trail<Part>();
  const a = parts[0] as Part;
  trail.record(0, [a], [column('constructor', [8]), column('x', [12])]);
  trail.record(0, [a], [column('x', [Number.NaN])]);
  const pose = trail.frames(a)[0]?.pose;
  expect(pose).toHaveProperty('constructor', 8);
  expect(pose).not.toHaveProperty('x');
});

it('forgets a dropped subject’s trail and keeps its later pulls', () => {
  const m = mix<Part, { x: number }>(scalar) as Mixer<Part, { x: number }>;
  const a = parts[0] as Part;
  m.sync(0);
  m.pull([a, a], { x: new Float64Array(2) });
  m.sync(16);
  m.pull([a], { x: new Float64Array(1) });
  expect(m.pullTrail?.frames(a)).toHaveLength(2);
  m.drop(a);
  expect(m.pullTrail?.frames(a)).toEqual([]);
  m.pull([a], { x: new Float64Array(1) });
  expect(m.pullTrail?.frames(a)).toHaveLength(1);
});

it('reconstructs width-one vectors as arrays in pull history', () => {
  const m = mix(kit({ x: vec(1, sum()) })) as Mixer<Part, { x: [number] }>;
  const a = parts[0] as Part;
  m.cue({ patch: keys(100, [{ at: 0, delta: { x: [12] } }]) });
  m.sync(10);
  m.pull([a], { x: new Float64Array(1) });
  expect(m.pullTrail?.frames(a)[0]?.pose.x).toEqual([12]);
});

it.each([true, false])('preserves mixed probe tuples with generated noter %s', (generated) => {
  const stub = generated
    ? undefined
    : vi.spyOn(globalThis, 'Function').mockImplementation(() => {
        throw new Error('CSP');
      });
  try {
    const probes = new Probes(
      ['x'],
      [{ ...last<[number, string]>(), rest: [0, 'idle'] } as Channel<unknown>],
    );
    const head = { probeEpoch: -1, probeRow: -1, probeOther: null } as Subject<unknown>;
    probes.note(head, { x: [5, 'active'] }, { sampled: 10 });
    const samples: Parameters<Probes['samples']>[1] = [];
    probes.samples(head, samples);
    expect(samples[0]?.pose.x).toEqual([5, 'active']);
  } finally {
    stub?.mockRestore();
  }
});

it('releases copied nonnumeric probe values on both drop and clear', () => {
  const probes = new Probes(['x'], [last<string>() as Channel<unknown>]);
  const a = { probeEpoch: -1, probeRow: -1, probeOther: null } as Subject<unknown>;
  const b = { probeEpoch: -1, probeRow: -1, probeOther: null } as Subject<unknown>;
  probes.note(a, { x: 'a' }, { sampled: 10 });
  probes.note(b, { x: 'b' }, { sampled: 10 });
  probes.release(a);
  expect(a.probeOther).toBeNull();
  expect(b.probeOther).toContain('b');
  const moved = { probeEpoch: -1, probeRow: -1, probeOther: null } as Subject<unknown>;
  probes.note(a, { x: 'a' }, { sampled: 10 });
  probes.move(a, moved);
  expect(moved.probeOther).toContain('a');
  // The heads stay, as a seek carries them over, and nothing need probe them again.
  probes.clear();
  expect(b.probeOther).not.toContain('b');
  expect(moved.probeOther).not.toContain('a');
});

it('keeps no object subject alive through a probed value that refers back to it', async () => {
  // A class instance holding a function, which `copySample` keeps by identity.
  class Model {
    constructor(readonly id: number) {}
    readonly name = () => `model ${this.id}`;
  }
  type Pose = { x: number; model?: Model };
  const model = (id: number) => new Model(id);
  const m = mix<Model, Pose>(kit<Pose>({ x: sum(), model: last<Model>() }), {
    retargets: true,
  });
  m.cue({ patch: patch<Model, Pose>(100, (_p, s) => ({ model: s }), { writes: ['model'] }) });
  const ref = (() => {
    const s = model(9);
    for (const t of [0, 16, 32]) {
      m.sync(t);
      m.probe(s, { x: 0, model: undefined });
    }
    return new WeakRef(s);
  })();
  // Another subject's reads take over what the mix holds of the last call.
  const other = model(1);
  for (const t of [48, 64]) {
    m.sync(t);
    m.probe(other, { x: 0, model: undefined });
  }
  setFlagsFromString('--expose_gc');
  const gc = runInNewContext('gc') as () => void;
  for (let i = 0; i < 40 && ref.deref() !== undefined; i++) {
    await new Promise((r) => setTimeout(r, 0));
    gc();
  }
  expect(ref.deref()).toBeUndefined();
});

it('keeps queued contiguous rows intact when their slots are reassigned', () => {
  const list = Array.from({ length: 21 }, (_, id) => ({ id }));
  const m = mix<Part, { x: number }>(scalar, { lanes: true });
  m.cue({ patch: moving, stagger: (s) => s.id });
  m.sync(50);
  m.pull(list, { x: new Float64Array(list.length) });
  const run = list.slice(4, 20);
  m.pull(run, { x: new Float64Array(run.length) });
  m.drop(list[2] as Part);
  const reordered = [...run, ...[1, 4, 3, 20].map((i) => list[i] as Part)];
  const x = new Float64Array(reordered.length);
  m.pull(reordered, { x });
  expect([...x]).toEqual(reordered.map((s) => 50 - s.id));
});

it('recycles collected probe rows only within their own epoch', () => {
  type Row = { row: number; epoch: number };
  const held: Row[] = [];
  const unregistered: object[] = [];
  let collect: ((row: Row) => void) | undefined;
  vi.stubGlobal(
    'FinalizationRegistry',
    class {
      constructor(cb: (row: Row) => void) {
        collect = cb;
      }
      register(_head: object, row: Row) {
        held.push(row);
      }
      unregister(head: object) {
        unregistered.push(head);
      }
    },
  );
  try {
    const probes = new Probes(['x'], [last<string>() as Channel<unknown>]);
    const head = () => ({ probeEpoch: -1, probeRow: -1, probeOther: null }) as Subject<unknown>;
    const a = head();
    probes.note(a, { x: 'first' }, { sampled: 1 });
    const first = held[0] as Row;
    collect?.(first);
    const b = head();
    probes.note(b, { x: 'reused' }, { sampled: 2 });
    expect(b.probeRow).toBe(a.probeRow);
    const moved = head();
    probes.move(b, moved);
    expect(unregistered).toContain(b);
    expect(moved.probeRow).toBe(a.probeRow);
    expect(b.probeRow).toBe(-1);
    probes.clear();
    const c = head();
    probes.note(c, { x: 'new epoch' }, { sampled: 3 });
    collect?.(held[2] as Row);
    const d = head();
    probes.note(d, { x: 'another' }, { sampled: 4 });
    expect(d.probeRow).not.toBe(c.probeRow);
    const samples: Parameters<Probes['samples']>[1] = [];
    probes.samples(c, samples);
    expect(samples[0]?.pose.x).toBe('new epoch');
  } finally {
    vi.unstubAllGlobals();
  }
});

it('uses the latest same-time pull for each sampled retarget channel', () => {
  const m = mix<Part, { x: number; y: number }>(kit({ x: sum(), y: sum() }), { lanes: false });
  let w = 0.2;
  const a = parts[0] as Part;
  const h = m.cue({
    patch: keys(100, [{ at: 0, delta: { x: 10, y: 20 } }]),
    weight: () => w,
  });
  m.sync(0);
  expect(m.probe(a)).toMatchObject({ x: 2, y: 4 });
  w = 0.7;
  const x = new Float64Array(1);
  m.pull([a], { x });
  expect(x[0]).toBe(7);
  h.weight = 0;
  m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 100, y: 100 } }]) });
  m.sync(0);
  expect(m.probe(a)).toMatchObject({ x: 7, y: 4 });
});

it('keeps a repeated subject read after its earlier rows were forgotten', () => {
  const trail = new Trail<Part>();
  const [a, b] = parts as [Part, Part, Part];
  trail.begin();
  trail.readThrough(1);
  trail.forget(a);
  trail.readThrough(3);
  trail.record(0, [a, b, a], [column('x', [1, 2, 3])]);
  trail.end();
  expect(trail.frames(a)[0]?.pose.x).toBe(3);
});

it('keeps scalar channels and no zero-width vector in pull history', () => {
  type Pose = { p?: number[]; x: number };
  const m = mix<Part, Pose>(kit<Pose>({ p: vec(0, last<number>()), x: sum() })) as Mixer<
    Part,
    Pose
  >;
  const a = parts[0] as Part;
  m.sync(0);
  m.pull([a], { p: new Float64Array(0), x: new Float64Array(1) });
  const pose = m.pullTrail?.frames(a)[0]?.pose;
  expect(pose).toMatchObject({ x: 0 });
  expect(pose).not.toHaveProperty('p');
});

it.each([false, true])(
  'takes a retarget from the last pull that read a number, retargets %s',
  (retargets) => {
    type Pose = { p?: number[]; x: number };
    const m = mix<Part, Pose>(kit<Pose>({ p: vec(0, last<number>()), x: sum() }), { retargets });
    const a = parts[0] as Part;
    m.cue({ patch: patch<Part, Pose>(1000, (p) => ({ x: p * 100 }), { writes: ['x'] }) });
    for (const t of [0, 100, 200]) {
      m.sync(t);
      m.pull([a], { x: new Float64Array(1) });
    }
    m.sync(300);
    m.pull([a], {});
    m.pull([a], { p: new Float64Array(0) });
    m.pull([], { x: new Float64Array(1) });
    const frames = (m as Mixer<Part, Pose>).pullTrail?.frames(a);
    expect(frames?.map((f) => [f.at, f.pose.x])).toEqual([
      [200, 20],
      [100, 10],
    ]);
  },
);

it.each([false, true])(
  'retargets from the last pose pulled, not one whose pull threw, lanes %s',
  (lanes) => {
    type Pose = { x: number; list?: number[] };
    const m = mix<Part, Pose>(kit<Pose>({ x: sum(), list: last<number[]>() }), {
      retargets: true,
      lanes,
    });
    const a = parts[0] as Part;
    const h = m.cue({
      patch: patch<Part, Pose>(1000, (p) => ({ x: p * 100, list: [1, 2] }), {
        writes: ['x', 'list'],
      }),
    });
    m.sync(100);
    m.pull([a], { x: new Float64Array(1) });
    m.sync(500);
    expect(() => m.pull([a], { x: new Float64Array(1), list: new Float64Array(2) })).toThrow(
      /width/,
    );
    h.weight = 0;
    m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 100 } }]) });
    m.sync(500);
    expect(m.probe(a).x).toBe(10);
  },
);

it('takes an empty column inside the buffer of another as overlapping nothing', () => {
  const x = column('x', [0, 0]);
  const p = { ...column('p', [], 0), out: new Float64Array(x.out.buffer, 8, 0) };
  expect(overlaps([x, p], 2)).toBe(false);
  expect(overlaps([x, { ...column('y', [0]), out: x.out.subarray(1) }], 2)).toBe(true);
});

it.each([
  [false, 1],
  [true, 1],
  [false, 0],
])(
  'retargets from pulls into aliased columns as from separate ones, lanes %s, rate %s',
  (lanes, rate) => {
    type Pose = { x: number; y: number };
    const a = parts[0] as Part;
    const run = (aliased: boolean) => {
      const m = mix<Part, Pose>(kit<Pose>({ x: sum(), y: sum() }), { lanes });
      m.cue({
        patch: keys<Part, Pose>(100, [
          { at: 0, delta: { x: 0, y: 0 } },
          { at: 1, delta: { x: 100, y: -50 } },
        ]),
      });
      m.sync(0);
      m.sync(30);
      m.rate = rate;
      for (const t of [30, 46]) {
        m.sync(t);
        const out = new Float64Array(2);
        m.pull([a], aliased ? { x: out, y: out } : { x: out, y: out.subarray(1) });
      }
      m.cue({ from: 'current', patch: keys<Part, Pose>(100, [{ at: 1, delta: { x: 0, y: 0 } }]) });
      m.rate = 1;
      m.sync(70);
      return m.probe(a);
    };
    expect(run(true)).toEqual(run(false));
  },
);

it('holds no more dropped subjects for a pull than it read', () => {
  const trail = new Trail<Part>();
  const [a, b] = parts as [Part, Part, Part];
  trail.record(0, [a], [column('x', [1])]);
  trail.record(16, [a, b], [column('x', [2, 3])]);
  for (let id = 10; id < 1010; id++) trail.forget({ id });
  trail.forget(b);
  const internals = trail as unknown as {
    now: { pulls: { forgotten: Set<Part> | null }[] };
    before: { pulls: { forgotten: Set<Part> | null }[] };
  };
  for (const f of [internals.now, internals.before])
    expect(f.pulls[0]?.forgotten?.size ?? 0).toBeLessThanOrEqual(2);
  expect(trail.frames(a).map((f) => f.pose.x)).toEqual([2, 1]);
  expect(trail.frames(b)).toEqual([]);
});

it.each(
  [false, true].flatMap((lanes) =>
    [false, true].flatMap((retargets) => [false, true].map((a) => [lanes, retargets, a] as const)),
  ),
)(
  'retargets a row read before a later one threw from that pull, lanes %s, retargets %s, aliased %s',
  (lanes, retargets, aliased) => {
    type Pose = { x: number; y: number };
    const [a, b] = parts as [Part, Part, Part];
    let broken = false;
    const m = mix<Part, Pose>(kit<Pose>({ x: sum(), y: sum() }), { lanes, retargets });
    const ramp = m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 1000 } },
      ]),
    });
    // A patch that steps plays off lanes, so its row is folded as it is read.
    m.cue({
      patch: patch<Part, Pose, object>(
        1000,
        () => {
          if (broken) throw new Error('row');
          return { y: 0 };
        },
        { writes: ['y'], state: () => ({}), step: () => {} },
      ),
      subjects: [b],
      loop: true,
    });
    const pull = () => {
      const x = new Float64Array(2);
      m.pull([a, b], aliased ? { y: x, x } : { y: new Float64Array(2), x });
    };
    for (const t of [0, 10, 20]) {
      m.sync(t);
      pull();
    }
    broken = true;
    m.sync(30);
    expect(pull).toThrow('row');
    broken = false;
    ramp.weight = 0;
    m.cue({ from: 'current', patch: keys<Part, Pose>(100, [{ at: 1, delta: { x: 0 } }]) });
    m.sync(30);
    expect(m.probe(a).x).toBeCloseTo(30, 9);
    expect(m.probe(b).x).toBeCloseTo(20, 9);
    // It leaves at the speed it had, 1 a ms, before the keys turn it back.
    m.sync(31);
    expect(m.probe(a).x).toBeGreaterThan(30);
  },
);

describe.each(
  [false, true].flatMap((lanes) =>
    [false, true].flatMap((retargets) => [false, true].map((s) => [lanes, retargets, s] as const)),
  ),
)('a retarget after pulls, lanes %s, retargets %s, second %s', (lanes, retargets, second) => {
  type Pose = { x: number; y: number };
  const a = parts[0] as Part;
  const start = () => {
    const m = mix<Part, Pose>(kit<Pose>({ x: sum(), y: sum() }), { lanes, retargets });
    const moves = m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { x: 0, y: 0 } },
        { at: 1, delta: { x: 100, y: 200 } },
      ]),
    });
    // Once one voice retargets, the mix keeps what each read gives rather than the last two pulls.
    if (second) m.cue({ from: 'current', patch: keys(1, [{ at: 1, delta: { x: 0 } }]), weight: 0 });
    return { m, moves };
  };
  const pullX = (m: Mix<Part, Pose>) => m.pull([a], { x: new Float64Array(1) });

  it('leaves a channel the pulls did not write from this frame, and one they did from the pull', () => {
    const { m, moves } = start();
    for (const t of [0, 100, 200, 300]) {
      m.sync(t);
      pullX(m);
    }
    moves.weight = 0;
    m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 0, y: 50 } }]) });
    m.sync(300);
    expect(m.probe(a).x).toBeCloseTo(30, 9);
    expect(m.probe(a).y).toBe(0);
  });

  it('leaves from the last pull that wrote a channel, not one that wrote none', () => {
    const { m, moves } = start();
    for (const t of [100, 200]) {
      m.sync(t);
      pullX(m);
    }
    m.sync(300);
    m.pull([a], {});
    moves.weight = 0;
    m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 0 } }]) });
    m.sync(300);
    expect(m.probe(a).x).toBeCloseTo(20, 9);
  });

  it('takes from a pull only its own channels over a probe of the same frame', () => {
    const { m, moves } = start();
    m.sync(100);
    m.probe(a);
    m.sync(200);
    m.probe(a);
    moves.weight = 0.5;
    pullX(m);
    moves.weight = 0;
    m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 0, y: 0 } }]) });
    m.sync(200);
    expect(m.probe(a).x).toBeCloseTo(10, 9);
    expect(m.probe(a).y).toBeCloseTo(40, 9);
  });

  it('takes a whole probe over a pull made before it in the same frame', () => {
    const { m, moves } = start();
    m.sync(200);
    pullX(m);
    moves.weight = 0.5;
    m.probe(a);
    moves.weight = 0;
    m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 0, y: 0 } }]) });
    m.sync(200);
    expect(m.probe(a).x).toBeCloseTo(10, 9);
    expect(m.probe(a).y).toBeCloseTo(20, 9);
  });
});

it.each([
  [false, false],
  [true, false],
  [false, true],
  [true, true],
])(
  'requires the channel and subject in the latest pull (tracking=%s, empty=%s)',
  (retargets, empty) => {
    type Pose = { x: number };
    const [a, b] = parts as [Part, Part, ...Part[]];
    const m = mix<Part, Pose>(kit<Pose>({ x: sum() }), { retargets });
    const ramp = m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 1000 } },
      ]),
    });
    if (retargets)
      m.cue({ from: 'current', patch: keys(1, [{ at: 1, delta: { x: 0 } }]), weight: 0 });
    const x = new Float64Array(1);
    for (const t of [10, 20, 30]) {
      m.sync(t);
      if (empty && t === 30) m.pull([a], {});
      else m.pull([t === 30 ? b : a], { x });
    }
    ramp.weight = 0;
    m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 0 } }]) });
    expect(m.probe(a).x).toBeCloseTo(20, 9);
    m.sync(31);
    expect(m.probe(a).x).toBeLessThan(20);
  },
);

it.each([
  ['pulled in both frames', ['pull', 'pull']],
  ['pulled, then pulled and probed after', ['pull', 'pull probe']],
  ['probed and pulled after, then pulled and probed after', ['probe pull', 'pull probe']],
  ['probed and pulled after, then only probed', ['probe pull', 'probe']],
])('leaves at the speed the subject was read moving at: %s', (_name, reads) => {
  type Pose = { x: number };
  const [a] = parts as [Part, ...Part[]];
  const m = mix<Part, Pose>(kit<Pose>({ x: sum() }));
  const ramp = m.cue({
    patch: keys<Part, Pose>(1000, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 1000 } },
    ]),
  });
  // One cued before, so the mix keeps what it reads.
  m.cue({ from: 'current', patch: keys(1, [{ at: 1, delta: { x: 0 } }]), weight: 0 });
  const x = new Float64Array(1);
  for (const [i, t] of [10, 20].entries()) {
    m.sync(t);
    for (const read of (reads[i] as string).split(' '))
      if (read === 'pull') m.pull([a], { x });
      else m.probe(a);
  }
  ramp.weight = 0;
  m.cue({ from: 'current', patch: keys(100, [{ at: 1, delta: { x: 0 } }]) });
  expect(m.probe(a).x).toBeCloseTo(20, 9);
  m.sync(21);
  expect(m.probe(a).x).toBeGreaterThan(20);
});

it('keeps a pull-only channel out of the speed from a whole probe with no value there', () => {
  type Pose = { x?: number };
  const [a, b] = parts as [Part, Part, ...Part[]];
  const m = mix<Part, Pose>(
    kit<Pose>({ x: last<number>({ lerp: (from, to, u) => from + (to - from) * u }) }),
    { retargets: true, lanes: false },
  );
  m.sync(0);
  const ramp = m.cue({
    patch: patch<Part, Pose>(100, (_p, _s, setting) => ({ x: setting.timestamp }), {
      writes: ['x'],
    }),
  });
  m.cue({ from: 'current', patch: keys<Part, Pose>(1, [{ at: 1, delta: { x: 0 } }]), weight: 0 });
  const x = new Float64Array(1);
  m.sync(10);
  expect(m.probe(a).x).toBe(10);
  m.sync(20);
  ramp.weight = 0;
  expect(m.probe(a).x).toBeUndefined();
  ramp.weight = 1;
  m.pull([a], { x });
  expect(x[0]).toBe(20);
  m.sync(30);
  m.pull([b], { x });
  ramp.weight = 0;
  m.cue({ from: 'current', patch: keys<Part, Pose>(100, [{ at: 1, delta: { x: 0 } }]) });
  expect(m.probe(a).x).toBeCloseTo(20, 9);
  m.sync(31);
  expect(m.probe(a).x).toBeLessThan(20);
});
