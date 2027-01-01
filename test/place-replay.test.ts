// The index and position a placement has where the tape makes it again: on a seek forward, in a read
// ahead, and once another branch has been cut.
import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import { goneIndex } from '../src/engine/voice/gone/gone.js';
import { kit, type Mix, mix, mul, patch, transport } from '../src/index.js';
import type { TapeMaker } from '../src/types.js';

type Pose = { gain: number };
const K = kit<Pose>({ gain: mul() });
const glow = patch<string, Pose>(600, () => ({ gain: 2 }), { writes: ['gain'] });
const near = { x: 0, y: 0, r: 2 };

const taped = (ms = 100_000, make: TapeMaker = tape) =>
  mix<string, Pose>(K, { history: { ms, tape: make } });
/** Lights whatever is within the ball around the origin: gain 2 at its center, 1 outside. */
const light = (m: Mix<string, Pose>) => m.cue({ patch: glow, loop: true, weight: m.around(near) });

it('a placement replayed inside a call keeps the position its subject has since', () => {
  const m = taped();
  light(m);
  m.sync(0);
  m.sync(16);
  m.call('add a', () => {
    m.place('a');
  });
  m.put('a', 0, 0);
  m.sync(32);
  expect(m.probe('a').gain).toBe(2);
  for (let k = 0; k < 2; k++) {
    m.seek(0);
    expect(m.probe('a').gain).toBe(1);
    m.seek(32);
    expect(m.probe('a').gain).toBe(2);
  }
});

it('a call that places a subject twice is answered the same indices again', () => {
  const m = taped();
  m.sync(0);
  m.sync(16);
  const got: number[] = [];
  m.call('twice', () => {
    got.push(m.place('a'));
    m.drop('a');
    got.push(m.place('a'));
  });
  m.sync(32);
  expect(got).toEqual([0, 1]);
  for (let k = 0; k < 2; k++) {
    m.seek(0);
    got.length = 0;
    m.seek(32);
    expect(got).toEqual([0, 1]);
  }
});

/** Each subject's gain at 100 by a read ahead from 0, then by a seek there. */
function aheadAndThere(m: Mix<string, Pose>, subjects: string[]): [number[], number[]] {
  const p = m.project(100);
  const ahead = subjects.map((s) => p.probe(s).gain);
  m.seek(100);
  return [ahead, subjects.map((s) => m.probe(s).gain)];
}

for (const by of ['around', 'within'] as const) {
  const bound = (m: Mix<string, Pose>, at: number[]) =>
    by === 'around'
      ? light(m)
      : m.cue({
          patch: glow,
          loop: true,
          weight: () => 1,
          within: {
            find(out: Int32Array) {
              at.forEach((i, k) => {
                out[k] = i;
              });
              return at.length;
            },
          },
        });

  it(`a read ahead places a subject past one a new plot gave its index (${by})`, () => {
    const m = taped();
    m.plot([], new Float64Array(0));
    bound(m, [0]);
    m.sync(0);
    m.sync(16);
    expect(m.place('a')).toBe(0);
    m.sync(100);
    m.seek(0);
    m.plot(['b'], new Float64Array(8));
    expect(aheadAndThere(m, ['a', 'b'])).toEqual([
      [1, 2],
      [1, 2],
    ]);
  });

  it(`a read ahead gives placements in a row, and one after a drop, their own indices (${by})`, () => {
    const m = taped();
    m.plot(['x'], new Float64Array(2));
    bound(m, [0, 3]);
    m.sync(0);
    m.sync(16);
    m.place('a');
    m.sync(32);
    m.place('b');
    m.sync(48);
    m.drop('x');
    m.place('c');
    m.sync(100);
    m.seek(0);
    m.plot(['x', 'y', 'z'], new Float64Array(20));
    const all = ['a', 'b', 'c', 'x', 'y', 'z'];
    const [ahead, there] = aheadAndThere(m, all);
    expect(ahead).toEqual(there);
    expect(all.map((s) => m.place(s))).toEqual([4, 5, 3, 6, 1, 2]);
  });
}

it('a read ahead gives an index appended past a new plot no position from its spare room', () => {
  const m = taped();
  m.plot(['x'], new Float64Array([9, 9]));
  light(m);
  m.sync(0);
  m.sync(16);
  expect(m.place('a')).toBe(1);
  m.sync(100);
  m.seek(0);
  m.plot(['x'], new Float64Array([9, 9, 0, 0]));
  expect(aheadAndThere(m, ['a'])).toEqual([[1], [1]]);
});

it('a replay past a drop history had let go of reuses its index, as the first run did', () => {
  const m = taped(100);
  m.sync(0);
  m.place('x');
  m.sync(20);
  m.drop('x');
  m.sync(90);
  m.sync(130);
  expect(m.place('a')).toBe(0);
  m.put('a', 0, 0);
  light(m);
  m.sync(140);
  m.seek(90);
  expect(m.project(140).probe('a').gain).toBe(2);
  m.seek(140);
  expect(m.place('a')).toBe(0);
  expect(m.probe('a').gain).toBe(2);
});

for (const via of ['a seek back', 'a read back'] as const)
  it(`a grid coarser than history keeps a drop and a place for ${via}`, () => {
    const t = transport({ grid: 100, history: { ms: 50, tape } });
    const m = mix<string, Pose>(K, { transport: t });
    m.place('a');
    m.put('a', 0, 0);
    light(m);
    t.sync(0);
    t.sync(70);
    expect(m.probe('a').gain).toBe(2);
    t.sync(90);
    m.drop('a');
    expect(m.place('b')).toBe(1);
    m.put('b', 0, 0);
    t.sync(105);
    // Ages out nothing a frame in reach still shows.
    m.drop('unknown');
    if (via === 'a seek back') t.seek(70);
    const p = via === 'a seek back' ? m : t.project(70).of(m);
    expect([p.probe('a').gain, p.probe('b').gain]).toEqual([2, 1]);
  });

it('a grid lets go of the drops of paused frames no seek reaches', () => {
  const t = transport({ grid: 100, history: { ms: 50, tape } });
  const m = mix<string, Pose>(K, { transport: t });
  t.sync(0);
  t.sync(130);
  t.rate = 0;
  t.sync(140);
  expect(m.place('a')).toBe(0);
  m.drop('a');
  for (let u = 150; u < 2000; u += 10) {
    m.touch();
    t.sync(u);
  }
  expect(m.place('b')).toBe(0);
});

it('a tape that lets a call go for good hands its index out again', () => {
  const limited: TapeMaker = (adapter, opts) => tape(adapter, { ...opts, historyLimit: 2 });
  const m = taped(100_000, limited);
  m.sync(0);
  m.sync(16);
  const seen = new Set<number>();
  for (let k = 1; k < 40; k++) {
    seen.add(m.place(`branch ${k}`));
    m.sync(16 * (k + 1));
    m.seek({ frame: 1 });
  }
  expect(seen.size).toBeLessThan(6);
});

it.each(['a', 'b'])(
  'a branch picked back finds its index and position after placing %s',
  (subject) => {
    const m = taped();
    light(m);
    m.sync(0);
    m.sync(16);
    const a = m.place('a');
    m.put('a', 0, 0);
    m.sync(32);
    m.seek({ frame: 1 });
    const b = m.place(subject);
    expect(b).not.toBe(a);
    m.put(subject, 9, 9);
    m.sync(48);
    m.seek({ frame: 1 });
    const old = m.tape?.branches().find((x) => !x.current);
    m.tape?.switchBranch(old?.id as number);
    m.sync(80);
    expect(m.place('a')).toBe(a);
    expect(m.probe('a').gain).toBe(2);
    expect(m.place('c')).not.toBe(b);
  },
);

for (const grid of [undefined, 100]) {
  it(`reclaims a dropped index after idle paused frames expire, grid ${grid}`, () => {
    const t = transport({ grid, history: { ms: 50, tape } });
    const m = mix<string, Pose>(K, { transport: t });
    t.sync(0);
    t.sync(130);
    t.rate = 0;
    t.sync(140);
    m.place('a');
    t.sync(145);
    m.drop('a');
    for (let u = 150; u < 1500; u += 10) t.sync(u);
    expect(m.place('b')).toBe(0);
    m.put('b', 0, 0);
  });
}

it('expires gridded leavings in a pause while preserving a held frame before it', () => {
  const t = transport({ grid: 100, history: { ms: 50, tape } });
  const m = mix<string, Pose>(K, { transport: t }) as Mixer<string, Pose>;
  const h = m.cue({ patch: glow, loop: true });
  t.sync(0);
  t.sync(20);
  m.probe('before');
  m.drop('before');
  t.sync(30);
  const held = m.seq;
  t.sync(50);
  t.rate = 0;
  for (let u = 60; u < 1500; u += 10) {
    t.sync(u);
    const subject = String(u);
    m.probe(subject);
    m.drop(subject);
  }
  const left = m.cued.find((voice) => voice.id === h.id)?.left?.all() ?? [];
  expect(left.length).toBeLessThan(40);
  expect(left.some((entry) => entry.subject === 'before')).toBe(true);
  t.seek({ frame: held });
  expect(m.probe('before').gain).toBe(2);
});

for (const grouped of [false, true]) {
  it(`keeps superseded placements out of replay, grouped ${grouped}`, () => {
    const m = taped() as Mixer<string, Pose>;
    light(m);
    m.sync(0);
    m.sync(10);
    const place = () => {
      m.place('old');
      m.put('old', 0, 0);
    };
    if (grouped) m.call('place old subject', place);
    else place();
    m.plot(['new'], new Float64Array(8));
    m.sync(20);
    m.seek(0);
    expect(m.project(20).probe('old').gain).toBe(1);
    m.seek(20);
    expect(m.places?.at.has('old')).toBe(false);
    expect(m.places?.at.get('new')).toBe(0);
  });
}

it('preserves a placement visible in a retained frame from before a pause', () => {
  const t = transport({ history: { ms: 100, tape } });
  const m = mix<string, Pose>(K, { transport: t });
  m.plot(['a'], new Float64Array([0, 0]));
  light(m);
  for (const at of [0, 450]) t.sync(at);
  const kept = m.seq;
  t.sync(500);
  t.rate = 0;
  m.drop('a');
  m.place('b');
  for (let u = 510; u < 1500; u += 10) {
    m.touch();
    t.sync(u);
  }
  expect(t.project({ frame: kept }).of(m).probe('a').gain).toBe(2);
  t.seek({ frame: kept });
  expect(m.probe('a').gain).toBe(2);
});

it.each([false, true])(
  'keeps a replacement plot through replay of a superseded drop, grouped %s',
  (grouped) => {
    const m = taped();
    m.plot(['a'], new Float64Array([0, 0]));
    light(m);
    m.sync(0);
    m.sync(20);
    if (grouped) m.call('drop a', () => m.drop('a'));
    else m.drop('a');
    m.plot(['a'], new Float64Array([1, 1]));
    m.sync(40);
    const gain = m.probe('a').gain;
    expect(gain).toBeGreaterThan(1);
    m.seek(0);
    expect(m.project(40).probe('a').gain).toBe(gain);
    m.seek(40);
    expect(m.probe('a').gain).toBe(gain);
  },
);

it('replays a drop already undone when a replacement plot was made', () => {
  const m = taped();
  light(m);
  m.sync(0);
  m.sync(10);
  m.place('a');
  m.put('a', 0, 0);
  m.sync(20);
  m.drop('a');
  m.sync(30);
  m.seek(0);
  m.plot(['a'], new Float64Array(2));
  m.seek(30);
  expect(m.probe('a').gain).toBe(1);
});

it.each([0, 1])('keeps a replay reservation beyond a replacement plot of length %i', (size) => {
  const m = taped();
  light(m);
  m.sync(0);
  m.sync(16);
  const a = m.place('a');
  m.sync(32);
  m.seek(0);
  m.plot(size === 0 ? [] : ['plotted'], new Float64Array([0, 0, 0, 0]));
  m.sync(m.timestamp + 5);
  expect(m.place('b')).toBe(1);
  m.sync(m.timestamp + 5);
  m.seek(0);
  const old = m.tape?.branches().find((x) => !x.current);
  m.tape?.switchBranch(old?.id as number);
  m.seek(32);
  expect(m.place('a')).toBe(size === 0 ? a : 2);
  expect(m.probe('a').gain).toBe(1);
});

it.each([undefined, 100])(
  'keeps placement history for the anchor before the cutoff (grid %s)',
  (grid) => {
    const t = transport({ grid, history: { ms: 25, tape } });
    const m = mix<string, Pose>(K, { transport: t });
    light(m);
    m.plot(['a'], new Float64Array(4));
    t.sync(0);
    t.sync(440);
    t.sync(475);
    t.rate = 0;
    t.sync(485);
    m.drop('a');
    m.place('b');
    m.put('b', 0, 0);
    for (let u = 495; u < 1500; u += 10) t.sync(u);
    t.seek(460);
    expect(m.probe('a').gain).toBe(2);
    expect(m.probe('b').gain).toBe(1);
  },
);

it('keeps a leaving that a time seek can read from the retention anchor', () => {
  const m = taped(25) as Mixer<string, Pose>;
  const h = m.cue({ patch: glow, loop: true });
  m.sync(0);
  m.sync(440);
  m.probe('a');
  m.sync(475);
  m.rate = 0;
  m.sync(485);
  m.drop('a');
  for (let u = 495; u < 1500; u += 10) m.sync(u);
  expect(m.cued.find((voice) => voice.id === h.id)?.left?.of('a')).toHaveLength(1);
  m.seek(460);
  expect(m.probe('a').gain).toBe(2);
});

it('rolls a replayed placement back without losing an expired drop it reused', () => {
  let failing = false;
  let replayed = false;
  let replayedIndex: number | undefined;
  const m = mix<string, Pose>(K, {
    history: { ms: 500, tape },
    reduce: () => {
      if (failing && replayed) throw new Error('reduce failed');
      return false;
    },
  });
  light(m);
  m.sync(0);
  const a = m.place('a');
  m.put('a', 0, 0);
  m.sync(10);
  m.drop('a');
  m.sync(100);
  m.call('place b', () => {
    replayedIndex = m.place('b');
    replayed = true;
  });
  m.sync(120);
  m.seek(0);
  m.historyMs = 50;
  replayed = false;
  failing = true;
  expect(() => m.seek(120)).toThrow('reduce failed');
  expect(m.now).toBe(0);
  expect(m.probe('a').gain).toBe(2);
  expect(m.place('a')).toBe(a);
  failing = false;
  m.seek(120);
  expect(replayedIndex).toBeDefined();
});

it('replays a grouped plot and lookup without replacing or extending the host plot', () => {
  const m = taped() as Mixer<string, Pose>;
  const indices: number[] = [];
  m.sync(0);
  m.sync(10);
  m.call('plot and look up a', () => {
    m.plot(['a'], new Float64Array(4));
    indices.push(m.place('a'));
  });
  m.plot(['b'], new Float64Array(4));
  m.sync(20);
  for (let i = 0; i < 2; i++) {
    m.seek(0);
    m.seek(20);
    expect(m.places?.at.get('b')).toBe(0);
    expect(m.places?.at.has('a')).toBe(false);
  }
  expect(indices).toEqual([0, 0, 0]);
});

it('does not recreate a subject that a grouped place only looked up', () => {
  const m = taped() as Mixer<string, Pose>;
  const indices: number[] = [];
  m.plot(['a'], new Float64Array(4));
  m.sync(0);
  m.sync(10);
  m.call('look up a', () => indices.push(m.place('a')));
  m.plot(['b'], new Float64Array(4));
  m.sync(20);
  m.seek(0);
  m.seek(20);
  expect(m.places?.at.has('a')).toBe(false);
  expect(indices).toEqual([0, 0]);
});

it('answers a superseded place with its original index and leaves replacement coordinates alone', () => {
  const m = taped() as Mixer<string, Pose>;
  const indices: number[] = [];
  m.plot(['b'], new Float64Array(4));
  m.sync(0);
  m.sync(10);
  m.call('place and put a', () => {
    indices.push(m.place('a'));
    m.put('a', 0, 0);
  });
  const xy = Float64Array.of(9, 9, 8, 8);
  m.plot(['a', 'b'], xy);
  m.sync(20);
  m.seek(0);
  m.seek(20);
  expect({ indices, xy: [...xy] }).toEqual({ indices: [1, 1], xy: [9, 9, 8, 8] });
  expect(m.places?.at.get('a')).toBe(0);
});

it('uses the recorded grouped index when multiple plots remove its reservation', () => {
  const m = taped();
  const indices: number[] = [];
  m.plot(['x', 'y', 'z'], new Float64Array(8));
  m.sync(0);
  m.sync(10);
  m.call('place a', () => indices.push(m.place('a')));
  m.sync(20);
  m.seek(0);
  m.plot(['x'], new Float64Array(8));
  m.seek(20);
  expect(indices).toEqual([3, 3]);
  m.seek(0);
  m.plot(['x', 'y', 'z', 'w'], new Float64Array(8));
  m.plot(['x'], new Float64Array(8));
  m.seek(20);
  expect(indices).toEqual([3, 3, 3]);
});

it.each([2048, 4097])(
  'keeps a live gone voice with %i subjects intact through a projected drop',
  (size) => {
    const m = taped(200) as Mixer<string, Pose>;
    const subjects = Array.from({ length: size }, (_, i) => String(i));
    const subject = '0';
    const short = patch<string, Pose, { n: number }>(
      20,
      (_phase, _subject, setting) => ({ gain: setting.state.n }),
      {
        writes: ['gain'],
        state: () => ({ n: 1 }),
        step: (s) => {
          s.n++;
        },
      },
    );
    m.place(subject);
    m.sync(0);
    m.cue({ patch: short, subjects });
    m.sync(10);
    m.probe(subject);
    m.sync(30);
    const kept = m.seq;
    m.sync(60);
    m.drop(subject);
    m.sync(70);
    m.seek({ frame: kept });
    m.sync(80);
    const [left] = m.gone;
    if (left === undefined) throw new Error('missing gone voice');
    const deleteRecord = vi.spyOn(left.subjects, 'delete');
    const index = goneIndex(m).named;
    expect(index.get(subject)).toEqual([left]);
    m.project(70).probe(subject);
    expect.soft(deleteRecord).not.toHaveBeenCalled();
    deleteRecord.mockRestore();
    m.historyMs = 1;
    expect(m.gone).toHaveLength(0);
    expect(index.get(subject)).toBeUndefined();
  },
);
