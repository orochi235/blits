import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { kit, last, sum, vec } from '../../../../src/engine/fold/channels.js';
import { seekTo } from '../../../../src/engine/history/seek/seek.js';
import { taps } from '../../../../src/engine/mix/debug/tap.js';

import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';
import type { Cloned, Mix, Resting, Watched, WatchedFrame } from '../../../../src/types.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const a: Part = { id: 'a' };
const b: Part = { id: 'b' };

/** x reads the voice's elapsed ms, for 100 s. */
const clock = patch<Part, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const entryOf = <I, O>(m: Mix<I, O>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched<I, O>;

describe('watching', () => {
  it('hands the watcher its pending frame after the mix leaves the transport', () => {
    const t = transport();
    const m = mix<Part, Pose>(K, { transport: t });
    const frames: WatchedFrame<Part, Pose>[] = [];
    const stop = entryOf(m).watch((frame) => frames.push(frame));
    t.sync(0);
    m.probe(a);
    t.drop(m);
    const stopped = m.seq;
    t.sync(16);
    t.sync(32);
    expect(frames).toHaveLength(1);
    expect(frames[0]?.probed.map((p) => p.subject)).toEqual([a]);
    expect(taps.get(m)?.seen.size).toBe(0);
    expect(taps.get(m)?.was.size).toBe(0);
    m.probe(b);
    t.sync(48);
    expect(m.seq).toBe(stopped);
    expect(frames).toHaveLength(1);

    stop();
    m.close();
  });

  it('keeps one watch going when another with the same callback stops', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const e = entryOf(m);
    const nows: number[] = [];
    const fn = (f: WatchedFrame<Part, Pose>) => nows.push(f.now);
    const first = e.watch(fn);
    const second = e.watch(fn);
    second();
    m.sync(0);
    m.probe(a);
    m.sync(100);
    expect(nows).toEqual([0]);
    first();
    m.close();
  });

  it('gives each watcher its own frame records', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const entry = entryOf(m);
    const frames: WatchedFrame<Part, Pose>[] = [];
    const stopFirst = entry.watch((frame) => {
      const probe = frame.probed.pop();
      if (probe) probe.pose.x = -1;
      const pull = frame.pulled[0];
      if (pull) {
        pull.subjects.pop();
        const column = pull.columns.x;
        if (column) column[0] = -1;
        if (pull.axes) pull.axes.x = 2;
        if (pull.arrays) pull.arrays.x = true;
      }
    });
    const stopSecond = entry.watch((frame) => frames.push(frame));

    try {
      m.sync(0);
      m.sync(10);
      m.probe(a);
      m.pull([b], { x: new Float64Array(1) });
      m.sync(20);

      expect(frames[0]?.probed).toEqual([{ subject: a, pose: { x: 10 }, order: 0, sampled: 10 }]);
      expect(frames[0]?.probed[0]?.subject).toBe(a);
      expect(frames[0]?.pulled).toEqual([
        {
          subjects: [b],
          columns: { x: new Float64Array([10]) },
          axes: { x: 1 },
          arrays: { x: false },
          order: 1,
          sampled: 10,
        },
      ]);
      expect(frames[0]?.pulled[0]?.subjects[0]).toBe(b);
    } finally {
      stopFirst();
      stopSecond();
      m.close();
    }
  });

  it('hands the watcher each event as drained, whatever the host does to its own record', () => {
    const m = mix<Part, Pose>(K);
    const pinger = patch<Part, Pose>(
      0,
      (_p, _s, st) => {
        st.send('ping');
        return { x: 1 };
      },
      { writes: ['x'] },
    );
    const tags = ['original'];
    m.cue({ patch: pinger, start: 0, tags });
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = entryOf(m).watch((f) => frames.push(f));
    m.sync(0);
    m.probe(a);
    const got = m.drain() as { event: unknown; timestamp: number }[];
    const at = got[0]?.timestamp;
    for (const e of got) {
      e.event = 'edited';
      e.timestamp = -1;
    }
    tags[0] = 'edited';
    m.sync(16);
    expect(frames[0]?.sent[0]?.tags).toEqual(['original']);
    expect(frames[0]?.sent.map((e) => [e.event, e.timestamp])).toEqual([['ping', at]]);
    off();
    m.close();
  });

  it('keeps a read a watcher makes while handed the last frame in the frame it began', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(100);
    const e = entryOf(m);
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = e.watch((f) => {
      frames.push(f);
      if (frames.length === 1) m.probe(b);
    });
    m.probe(a);
    seekTo((m as Mixer<Part, Pose>).transport, 50);
    m.probe(a);
    m.sync(200);
    expect(frames[1]?.probed.map((p) => p.subject)).toEqual([a, b]);
    off();
    m.close();
  });

  it('takes the sync off a transport once a watched mix dropped from it is collected', async () => {
    setFlagsFromString('--expose_gc');
    const gc = runInNewContext('gc') as () => void;
    const t = transport();
    const ref = (() => {
      const m = mix<Part, Pose>(K, { transport: t });
      m.cue({ patch: clock, start: 0 });
      entryOf(m).watch(() => {});
      t.sync(0);
      t.drop(m);
      return new WeakRef(m);
    })();
    const debugged = () => (t as Transport).debug !== null;
    expect(debugged()).toBe(true);
    for (let i = 0; i < 20 && debugged(); i++) {
      await new Promise((r) => setTimeout(r, 0));
      t.sync(16 * (i + 1));
      gc();
    }
    expect(ref.deref()).toBeUndefined();
    expect(debugged()).toBe(false);
  });
});

it('takes a watched output column getter only once', () => {
  const m = mix<Part, Pose>(K);
  m.cue({ patch: clock, start: 0 });
  const frames: WatchedFrame<Part, Pose>[] = [];
  entryOf(m).watch((f) => frames.push(f));
  m.sync(10);
  const writes: Float64Array[] = [];
  m.pull([a], {
    get x() {
      const data = new Float64Array(1);
      writes.push(data);
      return data;
    },
  });
  m.sync(20);
  expect(writes).toHaveLength(1);
  expect(frames[0]?.pulled[0]?.columns.x).toEqual(writes[0]);
  m.close();
});

it('copies typed-array columns without consulting their species', () => {
  class Column extends Float64Array {
    static get [Symbol.species](): Float64ArrayConstructor {
      throw new Error('species was called');
    }
  }
  const m = mix<Part, Pose>(K);
  m.cue({ patch: clock, start: 0 });
  const frames: WatchedFrame<Part, Pose>[] = [];
  entryOf(m).watch((f) => frames.push(f));
  m.sync(10);
  m.pull([a], { x: new Column(1) });
  m.sync(20);
  expect(frames[0]?.pulled[0]?.columns.x?.[0]).toBe(10);
  m.close();
});

it('attributes a pulled row to the subject read before the host list changed', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const list = [a];
  m.cue({
    patch: patch<Part, Pose>(
      0,
      () => {
        list[0] = b;
        return { x: 10 };
      },
      { writes: ['x'] },
    ),
  });
  const frames: WatchedFrame<Part, Pose>[] = [];
  entryOf(m).watch((f) => frames.push(f));
  m.sync(10);
  m.pull(list, { x: new Float64Array(1) });
  m.sync(20);
  expect(list).toEqual([b]);
  expect(frames[0]?.pulled[0]?.subjects).toEqual([a]);
  m.close();
});

it('retains the probe time if delivering the older frame moves the clock again', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.cue({ patch: clock, start: 0 });
  const samples: [number, number][] = [];
  entryOf(m).watch((f) => {
    for (const { pose } of f.probed) samples.push([f.now, pose.x]);
    if (f.now === 100) m.seek(75);
  });
  m.sync(0);
  m.sync(100);
  m.probe(a);
  m.seek(50);
  expect(m.probe(a).x).toBe(50);
  m.sync(200);
  expect(samples).toEqual([
    [100, 100],
    [50, 50],
  ]);
  m.close();
});

it('does not deliver the same frame again after a watcher probes reentrantly', () => {
  const m = mix<Part, Pose>(K);
  m.cue({ patch: clock, start: 0 });
  const read: number[] = [];
  entryOf(m).watch((f) => {
    read.push(f.now);
    if (read.length === 1) m.probe(a);
  });
  m.sync(0);
  m.probe(a);
  m.sync(100);
  m.sync(200);
  expect(read).toEqual([0]);
  m.close();
});

describe('a last watcher that stops and subscribes another as it is handed a frame', () => {
  /** Watches `m` with a watcher that on its first frame hands over to another, then calls `then`. */
  const replacing = (m: Mix<Part, Pose>, then: () => void) => {
    const e = entryOf(m);
    const first: number[] = [];
    const second: number[] = [];
    const order: string[] = [];
    const stop = e.watch((f) => {
      first.push(f.now);
      stop();
      e.watch((g) => {
        second.push(g.now);
        order.push(`second ${g.now}`);
      });
      then();
      order.push(`first ${f.now}`);
    });
    return { first, second, order };
  };

  it('hands the frame over once, and the next to the other', () => {
    const m = mix<Part, Pose>(K);
    const { first, second } = replacing(m, () => m.probe(a));
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    m.sync(200);
    m.sync(300);
    expect([first, second]).toEqual([[0], [100]]);
    m.close();
  });

  it('hands over a frame the callback begins, once and after its own', () => {
    const m = mix<Part, Pose>(K);
    const { second, order } = replacing(m, () => {
      m.sync(50);
      m.probe(a);
      m.sync(60);
      m.probe(a);
    });
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.sync(200);
    expect(order).toEqual(['first 0', 'second 50', 'second 60']);
    expect(second).toEqual([50, 60]);
    m.close();
  });

  it('goes on delivering after a callback that throws', async () => {
    const m = mix<Part, Pose>(K);
    const later: unknown[] = [];
    const queue = globalThis.queueMicrotask;
    globalThis.queueMicrotask = (fn) => {
      later.push(fn);
    };
    try {
      const { second } = replacing(m, () => {
        m.probe(a);
        throw new Error('watcher');
      });
      m.sync(0);
      m.probe(a);
      m.sync(100);
      m.probe(a);
      m.sync(200);
      expect(later).toHaveLength(1);
      expect(second).toEqual([100]);
    } finally {
      globalThis.queueMicrotask = queue;
    }
    m.close();
  });

  it('still hands over later frames of a paused hold, which share one mix time', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    const { first, second } = replacing(m, () => m.probe(a));
    m.sync(0);
    const h = entryOf(m).hold();
    m.probe(a);
    for (let i = 1; i <= 3; i++) {
      m.sync(i);
      m.probe(a);
    }
    m.sync(4);
    expect(first).toEqual([0]);
    expect(second).toEqual([0, 0, 0]);
    h.free();
    m.close();
  });

  it('records a mix watched again after the last watcher stopped in its own callback', () => {
    const m = mix<Part, Pose>(K);
    const e = entryOf(m);
    const stop = e.watch(() => stop());
    m.sync(0);
    m.probe(a);
    m.sync(100);
    const seen: number[] = [];
    e.watch((f) => seen.push(f.now));
    m.probe(a);
    m.sync(200);
    expect(seen).toEqual([100]);
    m.close();
  });
});

it('keeps symbol-keyed fields in a watched pose for one watcher and for two, as typed', () => {
  const tag: unique symbol = Symbol('tag');
  type Info = {
    info?: {
      x: number;
      nested: { y: number; [tag]: number };
      list: number[] & { [tag]: number };
      [tag]: number;
    };
  };
  const value = {
    x: 1,
    nested: { y: 2, [tag]: 3 },
    list: Object.assign([1], { [tag]: 5 }),
    [tag]: 4,
  };
  const m = mix<Part, Info>(kit<Info>({ info: last() }));
  m.cue({ patch: patch<Part, Info>(1000, () => ({ info: value }), { writes: ['info'] }) });
  const e = entryOf(m);
  const seen: unknown[] = [];
  const keys = (f: WatchedFrame<Part, Info>) => {
    const info = f.probed[0]?.pose.info;
    seen.push([info?.[tag].toFixed(), info?.nested[tag].toFixed(), info?.list[tag].toFixed()]);
  };
  e.watch(keys);
  m.sync(0);
  expect(m.probe(a).info).toEqual(value);
  expect(m.project(0).probe(a).info).toEqual(value);
  e.watch(keys);
  m.sync(16);
  m.probe(a);
  m.sync(32);
  const read = ['4', '3', '5'];
  expect(seen).toEqual([read, read, read, read]);
  m.close();
});

it('hands over the pending watched frame when the host seeks directly', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const read: number[] = [];
  const off = entryOf(m).watch((f) => read.push(f.now));
  m.sync(0);
  m.sync(100);
  m.probe(a);
  m.seek(50);
  off();
  expect(read).toEqual([100]);
  m.close();
});

it('forgets recently watched subjects from a frame a held seek discards', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const e = entryOf(m);
  const off = e.watch(() => {});
  m.sync(0);
  m.sync(50);
  m.sync(100);
  m.probe(a);
  expect(e.subjects()).toContain(a);
  const hold = e.hold();
  hold.seek(50);
  expect(e.subjects()).not.toContain(a);
  hold.free();
  off();
  m.close();
});

it('records only the part of a reused column a pull wrote', () => {
  const m = mix<Part, Pose>(K);
  m.cue({ patch: clock, start: 0 });
  const frames: WatchedFrame<Part, Pose>[] = [];
  entryOf(m).watch((f) => frames.push(f));
  const x = new Float64Array(3);
  m.sync(10);
  m.pull([a, b, { id: 'c' }], { x });
  m.sync(20);
  m.pull([b], { x });
  m.sync(30);
  expect(frames[0]?.pulled[0]?.columns.x).toEqual(new Float64Array([10, 10, 10]));
  expect(frames[1]?.pulled[0]?.columns.x).toEqual(new Float64Array([20]));
  m.close();
});

it('leaves out a column the host pulled no array for, and types it as possibly absent', () => {
  const m = mix<Part, { x: number; y: number }>(kit({ x: sum(), y: sum() }));
  const frames: WatchedFrame<Part, { x: number; y: number }>[] = [];
  entryOf(m).watch((f) => frames.push(f));
  m.sync(0);
  m.pull([a], { x: new Float64Array(1) });
  m.sync(10);
  const columns = frames[0]?.pulled[0]?.columns ?? {};
  // @ts-expect-error: y may be absent.
  const y: Float64Array = columns.y;
  expect(y).toBeUndefined();
  m.close();
});

it('reads a class instance in a pose with its class, live, projected, by role and on a retarget', () => {
  class Tint {
    constructor(readonly hue: number) {}
    shifted(by: number) {
      return new Tint(this.hue + by);
    }
  }
  type Painted = { tint?: Tint; paint: { tint: Tint; n: number } };
  const paint: Resting<Painted['paint']> = {
    rest: { tint: new Tint(1), n: 0 },
    merge: (_a, b) => b,
    scale: (v) => v,
    lerp: (a, b, u) => (u < 0.5 ? a : b),
  };
  const m = mix<Part, Painted>(kit<Painted>({ tint: last(), paint }), {
    history: { ms: 1000, tape },
  });
  const hues = (pose: Painted) => [pose.tint?.shifted(1).hue, pose.paint.tint.shifted(1).hue];
  expect(hues(m.probe(a))).toEqual([undefined, 2]);
  const painted = (hue: number) =>
    patch<Part, Painted>(
      1000,
      () => ({ tint: new Tint(hue), paint: { tint: new Tint(hue), n: 1 } }),
      {
        writes: ['tint', 'paint'],
      },
    );
  m.cue({ patch: painted(5), role: 'ink' });
  m.sync(0);
  m.sync(100);
  expect(hues(m.probe(a))).toEqual([6, 6]);
  expect(hues(m.project(m.now).probe(a))).toEqual([6, 6]);
  expect(hues(m.project(150).probe(a))).toEqual([6, 6]);
  expect(hues(m.project(50).probe(a))).toEqual([6, 6]);
  expect(hues(m.probe(a, undefined, { role: 'ink' }))).toEqual([6, 6]);
  const later = { tint: new Tint(8), paint: { tint: new Tint(8), n: 1 } };
  m.cue({ patch: keys<Part, Painted>(100, [{ at: 1, delta: later }]), from: 'current' });
  m.sync(110);
  expect(hues(m.probe(a))).toEqual([6, 6]);
  m.sync(190);
  expect(hues(m.probe(a))[1]).toBe(9);
  m.seek(100);
  expect(hues(m.probe(a))).toEqual([6, 6]);
});

it("types a method of a watched pose's channel value as possibly absent, as its copy loses it", () => {
  class Tint {
    constructor(readonly hue: number) {}
    shifted(by: number) {
      return new Tint(this.hue + by);
    }
  }
  type Painted = { tint: Tint };
  const probed: WatchedFrame<Part, Painted>['probed'][number] = {
    subject: a,
    pose: structuredClone({ tint: new Tint(10) }),
  };
  expect(probed.pose.tint.hue).toBe(10);
  // @ts-expect-error: the copy may have no methods.
  expect(() => probed.pose.tint.shifted(1)).toThrow(TypeError);
});

it('types the functions a watched pose keeps, in a channel and in a record', () => {
  const ease = (p: number) => p * 2;
  type Held = { ease?: (p: number) => number; made?: { by: (p: number) => number; n: number } };
  const m = mix<Part, Held>(kit<Held>({ ease: last(), made: last() }));
  const given = patch<Part, Held>(100, () => ({ ease, made: { by: ease, n: 1 } }), {
    writes: ['ease', 'made'],
  });
  m.cue({ patch: given, start: 0 });
  const frames: WatchedFrame<Part, Held>[] = [];
  entryOf(m).watch((f) => frames.push(f));
  m.sync(0);
  m.probe(a);
  m.sync(10);
  const pose = frames[0]?.probed[0]?.pose;
  expect(pose?.ease?.(2)).toBe(4);
  expect(pose?.made?.by?.(3)).toBe(6);
  expectTypeOf<Cloned<typeof ease>>().toEqualTypeOf<typeof ease>();
  expectTypeOf<Cloned<{ by: typeof ease }>['by']>().toEqualTypeOf<typeof ease | undefined>();
  m.close();
});

it('types a field that can hold a callback as possibly absent', () => {
  type Callback = () => void;
  type Fields = Cloned<{
    nullable: Callback | null;
    optional?: Callback;
    mixed: Callback | { run: Callback };
    dynamic: ReturnType<typeof JSON.parse>;
    opaque: unknown;
    count: number | null;
    list: [Callback | null];
  }>;
  expectTypeOf<Pick<Fields, 'nullable' | 'optional' | 'mixed'>>().toEqualTypeOf<{
    nullable?: Callback | null | undefined;
    optional?: Callback | undefined;
    mixed?: Callback | Cloned<{ run: Callback }> | undefined;
  }>();
  expectTypeOf<Pick<Fields, 'dynamic' | 'opaque' | 'count' | 'list'>>().toEqualTypeOf<{
    dynamic: ReturnType<typeof JSON.parse>;
    opaque: unknown;
    count: number | null;
    list: [Callback | null];
  }>();
});

it('types copied native objects as their base kinds', () => {
  class ClockDate extends Date {
    formatLocal() {
      return this.toString();
    }
  }
  class Pattern extends RegExp {
    readonly label = 'pattern';
  }
  class Buffer extends ArrayBuffer {
    readonly label = 'buffer';
  }
  class SharedBuffer extends SharedArrayBuffer {
    readonly label = 'shared';
  }
  expectTypeOf<Cloned<ClockDate>>().toEqualTypeOf<Date>();
  expectTypeOf<Cloned<Pattern>>().toEqualTypeOf<RegExp>();
  expectTypeOf<Cloned<Buffer>>().toEqualTypeOf<ArrayBuffer>();
  expectTypeOf<Cloned<SharedBuffer>>().toEqualTypeOf<SharedArrayBuffer>();
  expectTypeOf<Cloned<SharedArrayBuffer>>().toEqualTypeOf<SharedArrayBuffer>();
});

it('types the copy of a typed array the package has no name for as that array', () => {
  // As a later lib declares it: ES2022, which the package compiles with, has none.
  interface Float16 extends ArrayBufferView {
    readonly length: number;
    readonly [Symbol.toStringTag]: 'Float16Array';
  }
  class Samples extends Float32Array {
    readonly unit = 'ms';
  }
  expectTypeOf<Cloned<Float16>>().toEqualTypeOf<Float16>();
  expectTypeOf<Cloned<Samples>>().not.toHaveProperty('unit');
});

it('leaves a watched frame intact when a held clock cannot step', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.rate = 0;
  m.sync(100);
  const e = entryOf(m);
  const frames: WatchedFrame<Part, Pose>[] = [];
  const stop = e.watch((frame) => frames.push(frame));
  const h = e.hold();
  m.probe(a);
  expect(() => h.step(16)).toThrow(/stops before/);
  expect(frames).toHaveLength(0);
  m.probe(b);
  m.sync(120);
  expect(frames.map((f) => f.probed.map((p) => p.subject))).toEqual([[a, b]]);
  h.free();
  stop();
  m.close();
});

it('retains the new host timestamp when a booker throws after a sync advanced', () => {
  const m = mix<Part, Pose>(K);
  const frames: WatchedFrame<Part, Pose>[] = [];
  const stop = entryOf(m).watch((frame) => frames.push(frame));
  m.sync(100);
  let fail = true;
  m.book({
    ahead: 0,
    late: 0,
    clock: () => {
      if (fail) throw new Error('outside clock');
      return 100;
    },
    take: () => {},
  });
  expect(() => m.sync(200)).toThrow('outside clock');
  m.probe(a);
  fail = false;
  m.sync(216);
  expect(frames[0]).toMatchObject({ now: 200, timestamp: 200 });
  stop();
  m.close();
});

it('skips a stopped subscription in a reentrant frame backlog', () => {
  const m = mix<Part, Pose>(K);
  const e = entryOf(m);
  const seen: number[] = [];
  const stopA = e.watch((f) => {
    if (f.now !== 0) return;
    m.sync(16);
    m.probe(a);
    m.sync(32);
    stopB();
  });
  const stopB = e.watch((f) => seen.push(f.now));
  m.sync(0);
  m.probe(a);
  m.sync(8);
  expect(seen).not.toContain(16);
  stopA();
  m.close();
});

it('keeps only two watched host frames during a paused hold', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const e = entryOf(m);
  e.watch(() => {});
  m.sync(0);
  const h = e.hold();
  for (let i = 1; i <= 5; i++) {
    m.probe({ id: String(i) });
    m.sync(i);
  }
  expect(e.subjects()).toEqual([{ id: '5' }]);
  h.free();
  m.close();
});

it('expires watched reads across forward seeks without a sync', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const e = entryOf(m);
  e.watch(() => {});
  m.sync(0);
  m.probe(a);
  m.seek(10);
  expect(e.subjects()).toEqual([a]);
  m.seek(20);
  expect(e.subjects()).toEqual([]);
  expect(taps.get(m)?.seen.size).toBe(0);
  m.close();
});

it.each(['probe', 'pull'] as const)('forgets early %s for knows even with a watcher', (read) => {
  const m = mix<Part, Pose>(K);
  const e = entryOf(m);
  e.watch(() => {});
  if (read === 'probe') m.probe(a);
  else m.pull([a], { x: new Float64Array(1) });
  expect(e.knows?.(a)).toBe(true);
  m.sync(0);
  expect(e.knows?.(a)).toBe(false);
  expect(e.subjects()).toEqual([a]);
  m.close();
});

it('records the requested role pose and forwards role weights to the host', () => {
  const m = mix<Part, Pose>(K);
  m.cue({ patch: clock, role: 'arm' });
  m.cue({ patch: clock, role: 'leg' });
  m.sync(0);
  m.sync(10);
  const weights = new Map();
  const options = { role: 'arm', roleWeights: weights };
  const expected = m.probe(a, undefined, options);
  const expectedWeights = new Map(weights);
  weights.clear();
  const frames: WatchedFrame<Part, Pose>[] = [];
  entryOf(m).watch((frame) => frames.push(frame));
  expect(m.probe(a, undefined, options)).toEqual(expected);
  expect(weights).toEqual(expectedWeights);
  m.sync(20);
  expect(frames[0]?.probed[0]?.pose).toEqual(expected);
  expect(frames[0]?.probed[0]?.role).toBe('arm');
  m.close();
});

it('numbers probes and pulls together, in the order the host made them', () => {
  const m = mix<Part, Pose>(K);
  const frames: WatchedFrame<Part, Pose>[] = [];
  entryOf(m).watch((frame) => frames.push(frame));
  // The frame each but the last watcher gets is a copy, which keeps the numbers.
  entryOf(m).watch(() => {});
  m.sync(0);
  m.pull([a], { x: new Float64Array(1) });
  m.probe(a);
  m.pull([a], { x: new Float64Array(1) });
  m.sync(10);
  expect(frames[0]?.probed.map((p) => p.order)).toEqual([1]);
  expect(frames[0]?.pulled.map((p) => p.order)).toEqual([0, 2]);
  m.close();
});

it('omits nested probe and pull calls on the same or another watched mix', () => {
  const m = mix<Part, Pose>(K);
  const other = mix<Part, Pose>(K);
  const e = entryOf(m);
  const second = entryOf(other);
  const frames: WatchedFrame<Part, Pose>[] = [];
  e.watch((frame) => frames.push(frame));
  second.watch((frame) => frames.push(frame));
  m.cue({
    patch: patch<Part, Pose>(
      100,
      (_p, subject) => {
        if (subject === a) {
          m.probe(b);
          other.pull([b], { x: new Float64Array(1) });
        }
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  other.sync(0);
  m.probe(a);
  m.sync(10);
  other.sync(10);
  expect(frames.map((frame) => frame.probed.map((probe) => probe.subject))).toEqual([[a]]);
  expect(second.subjects()).toEqual([]);
  m.close();
  other.close();
});

describe('a watched pull into arrays that overlap', () => {
  interface Wide {
    x: number;
    y: number;
    at: readonly [number, number];
  }
  const wide = kit<Wide>({ x: sum(), y: sum(), at: vec(2, sum()) });
  const values = patch<Part, Wide>(100, () => ({ x: 1, y: 2, at: [3, 4] }), {
    writes: ['x', 'y', 'at'],
  });
  const pulled = (
    opts: Parameters<typeof mix<Part, Wide>>[1],
    into: () => Record<string, Float64Array>,
    read: (m: Mix<Part, Wide>) => void = (m) => m.pull([a, b], into()),
  ) => {
    const m = mix<Part, Wide>(wide, opts);
    const frames: WatchedFrame<Part, Wide>[] = [];
    entryOf(m).watch((frame) => frames.push(frame));
    m.cue({ patch: values });
    m.sync(0);
    read(m);
    m.sync(10);
    m.close();
    return frames[0]?.pulled[0]?.columns;
  };
  const same = () => {
    const out = new Float64Array(2);
    return { x: out, y: out };
  };

  it.each([undefined, { retargets: true }, { lanes: false }])(
    "keeps each channel's own values, with %o",
    (opts) => {
      expect(pulled(opts, same)).toEqual({
        x: new Float64Array([1, 1]),
        y: new Float64Array([2, 2]),
      });
    },
  );

  it('keeps them for a partial overlap and a vec channel', () => {
    const out = new Float64Array(5);
    const into = () => ({ x: out.subarray(0, 2), y: out.subarray(1, 3), at: out.subarray(1) });
    expect(pulled(undefined, into)).toEqual({
      x: new Float64Array([1, 1]),
      y: new Float64Array([2, 2]),
      at: new Float64Array([3, 4, 3, 4]),
    });
  });

  it('keeps them once a retarget has asked for poses', () => {
    const read = (m: Mix<Part, Wide>) => {
      (m as unknown as { wantsPose: boolean }).wantsPose = true;
      m.pull([a, b], same());
    };
    expect(pulled(undefined, same, read)).toEqual({
      x: new Float64Array([1, 1]),
      y: new Float64Array([2, 2]),
    });
  });
});

it('reports the host’s last sync for a frame a held step made, whenever the watch began', () => {
  for (const early of [true, false]) {
    const m = mix<Part, Pose>(K);
    const e = entryOf(m);
    const stamps: number[] = [];
    const watch = () => e.watch((f) => stamps.push(f.timestamp));
    if (early) watch();
    m.sync(100);
    const h = e.hold();
    h.step(50);
    if (!early) watch();
    m.probe(a);
    h.step(50);
    expect(stamps).toEqual([100]);
    expect(m.timestamp).toBe(200);
    h.free();
    m.close();
  }
});

it('reports the host’s last sync after the last watcher stopped itself during one', () => {
  const m = mix<Part, Pose>(K);
  const e = entryOf(m);
  const stamps: number[] = [];
  const stop = e.watch(() => stop());
  m.sync(0);
  m.probe(a);
  m.sync(100);
  m.sync(200);
  e.watch((f) => stamps.push(f.timestamp));
  m.probe(a);
  m.sync(300);
  expect(stamps).toEqual([200]);
  m.close();
});

it('reports the host’s timestamp for a mix dropped under a hold', () => {
  const t = transport();
  const m = mix<Part, Pose>(K, { transport: t });
  const other = mix<Part, Pose>(K, { transport: t });
  const stamps: number[] = [];
  entryOf(m).watch((f) => stamps.push(f.timestamp));
  t.sync(100);
  const h = entryOf(other).hold();
  t.sync(116);
  t.drop(m);
  m.probe(a);
  t.sync(132);
  expect(stamps).toEqual([116]);
  h.free();
  m.close();
  other.close();
});

describe('where a watched frame begins', () => {
  /** Two mixes on one transport, and their entries. */
  function pair() {
    const t = transport({ history: { ms: 10_000, tape } });
    const m = mix<Part, Pose>(K, { transport: t });
    const other = mix<Part, Pose>(K, { transport: t });
    m.cue({ patch: clock, start: 0 });
    return { t, m, other, e: entryOf(m), second: entryOf(other) };
  }
  const read = (f: WatchedFrame<Part, Pose>) => f.probed.map((p) => p.subject.id).join();
  /** A booker whose outside clock runs `probe` at each sync, as host code in the frame. */
  const reads = (m: Mix<Part, Pose>, probe: () => void) =>
    m.book({
      ahead: 0,
      late: 0,
      clock: () => {
        probe();
        return 0;
      },
      take: () => {},
    });

  it.each(['playing', 'paused hold', 'running back'] as const)(
    'files a booker’s read under the frame its sync made, %s',
    (state) => {
      const { t, m, other, e, second } = pair();
      let armed = false;
      e.watch(() => {});
      second.watch(() => {});
      t.sync(0);
      t.sync(100);
      if (state === 'running back') t.rate = -1;
      const h = state === 'paused hold' ? e.hold() : null;
      reads(m, () => {
        if (!armed) return;
        armed = false;
        m.probe(a);
        other.probe(b);
      });
      armed = true;
      t.sync(116);
      // One frame on, both are still listed, but for the reads a run back has since taken back.
      t.sync(120);
      expect([e.subjects(), second.subjects()]).toEqual(
        state === 'running back' ? [[], []] : [[a], [b]],
      );
      t.sync(124);
      expect([e.subjects(), second.subjects()]).toEqual([[], []]);
      h?.free();
      m.close();
      other.close();
    },
  );

  it('files a read a wake listener makes under the held step that woke it', () => {
    const { t, m, other, e } = pair();
    const frames: string[] = [];
    e.watch((f) => frames.push(read(f)));
    t.sync(0);
    const h = e.hold();
    t.sync(8);
    m.onWake(() => m.probe(a));
    h.step(16);
    expect(e.subjects()).toEqual([a]);
    t.sync(16);
    expect(e.subjects()).toEqual([a]);
    expect(frames).toEqual(['a']);
    h.free();
    m.close();
    other.close();
  });

  it.each([false, true])('counts a sync that seeks as one frame, held %s', (held) => {
    const { t, m, other, e } = pair();
    e.watch(() => {});
    for (const at of [0, 50, 100]) t.sync(at);
    const early: Part = { id: 'early' };
    t.rate = -1;
    const h = held ? e.hold() : null;
    if (h) h.rate = 1;
    const stop = m.onSeek(() => m.probe(early));
    t.sync(110);
    expect(t.now).toBe(90);
    stop();
    // Standing still, so no seek back takes the read away: it was made one frame ago, then two.
    if (h) h.rate = 0;
    else t.rate = 0;
    t.sync(120);
    expect(e.subjects()).toEqual([early]);
    t.sync(130);
    expect(e.subjects()).toEqual([]);
    h?.free();
    m.close();
    other.close();
  });

  it.each([false, true])('closes a handed-over frame to every watcher, held %s', (held) => {
    const { t, m, other, e, second } = pair();
    const frames: string[] = [];
    e.watch((f) => frames.push(read(f)));
    second.watch(() => m.probe(b));
    t.sync(0);
    const h = held ? e.hold() : null;
    m.probe(a);
    other.probe(a);
    t.sync(16);
    t.sync(32);
    expect(frames).toEqual(['a']);
    h?.free();
    m.close();
    other.close();
  });

  it.each([
    [false, 'once'],
    [true, 'once'],
    [false, 'always'],
    [true, 'always'],
  ] as const)('hands over a frame a watcher’s own sync began, held %s, syncing %s', (held, how) => {
    const { t, m, other, e } = pair();
    const frames: number[] = [];
    let host = 100;
    e.watch((f) => {
      frames.push(f.timestamp);
      if (how === 'once' && frames.length > 1) return;
      host++;
      t.sync(host);
      m.probe(a);
    });
    t.sync(host);
    const h = held ? e.hold() : null;
    m.probe(a);
    t.sync(120);
    expect(frames).toEqual([100, 101]);
    h?.free();
    m.close();
    other.close();
  });

  it('goes on reading the frame a numbered seek leaves the mix in', () => {
    const { t, m, other, e } = pair();
    const frames: string[] = [];
    e.watch((f) => frames.push(read(f)));
    t.sync(0);
    t.sync(100);
    m.probe(a);
    t.seek({ frame: t.seq });
    const h = e.hold();
    h.seek({ frame: t.seq });
    m.probe(b);
    expect(frames).toEqual([]);
    h.step(10);
    expect(frames).toEqual(['a,b']);
    h.free();
    m.close();
    other.close();
  });
});

describe('a method the host bound before watching began', () => {
  const sends = patch<Part, Pose>(
    100,
    (_p, _s, { send }) => {
      send('hit');
      return { x: 1 };
    },
    { writes: ['x'] },
  );
  const watchedBound = (wrap: boolean) => {
    const m = mix<Part, Pose>(K, { name: 'bound', history: { ms: 1000, tape } });
    m.cue({ patch: sends, start: 0 });
    const probe = m.probe.bind(m);
    const pull = m.pull.bind(m);
    const drain = m.drain.bind(m);
    let wrapped = 0;
    const own: typeof m.probe = (...args) => {
      wrapped++;
      return probe(...args);
    };
    if (wrap) m.probe = own;
    const frames: WatchedFrame<Part, Pose>[] = [];
    const stop = entryOf(m).watch((f) => frames.push(f as WatchedFrame<Part, Pose>));
    return { m, probe, pull, drain, frames, stop, own, count: () => wrapped };
  };

  it('has its reads recorded, each once', () => {
    const { m, probe, pull, drain, frames, stop } = watchedBound(false);
    m.sync(0);
    probe(a);
    pull([b], { x: new Float64Array(1) });
    expect(drain().length).toBeGreaterThan(0);
    m.sync(16);
    expect(frames).toHaveLength(1);
    expect(frames[0]?.probed.map((r) => r.subject)).toEqual([a]);
    expect(frames[0]?.pulled.map((r) => r.subjects)).toEqual([[b]]);
    expect(frames[0]?.sent.length).toBeGreaterThan(0);
    stop();
    probe(a);
    m.sync(32);
    expect(frames).toHaveLength(1);
    m.close();
  });

  it('has them recorded paused, after a seek back, and by role', () => {
    const { m, probe, frames, stop } = watchedBound(false);
    for (let t = 0; t <= 64; t += 16) {
      m.sync(t);
      probe(a);
    }
    m.seek(16);
    probe(b);
    m.rate = 0;
    m.sync(80);
    probe(a, undefined, { role: 'none' });
    m.sync(96);
    expect(frames.at(-2)?.probed.map((r) => r.subject)).toEqual([b]);
    expect(frames.at(-1)?.probed.map((r) => [r.subject, r.role])).toEqual([[a, 'none']]);
    stop();
    m.close();
  });

  it('keeps a wrapper of the host’s own while watched and after', () => {
    const { m, frames, stop, own, count } = watchedBound(true);
    m.sync(0);
    m.probe(a);
    m.sync(16);
    expect(count()).toBe(1);
    expect(frames[0]?.probed).toHaveLength(1);
    stop();
    expect(m.probe).toBe(own);
    m.close();
  });
});

describe('a watcher that syncs and reads twice each time it is called', () => {
  /** Watches `m` with one that advances `on` and reads `read` twice a call, up to a cap a hang would hit. */
  const busy = (m: Mix<Part, Pose>, on: Mix<Part, Pose> | Transport, read: Mix<Part, Pose>) => {
    const seen: number[] = [];
    const off = entryOf(m).watch((f) => {
      seen.push(f.timestamp);
      if (seen.length > 1000) return;
      for (let i = 0; i < 2; i++) {
        on.sync(on.timestamp + 1);
        read.probe(a);
      }
    });
    return { seen, off };
  };

  it('does the same bounded work each host sync, and misses no frame of the host', () => {
    const m = mix<Part, Pose>(K);
    const { seen, off } = busy(m, m, m);
    const counts: number[] = [];
    let host = Number.NaN;
    for (let t = 0; t < 2000; t += 100) {
      const was = seen.length;
      m.sync(t);
      // The watchers have moved the mix on by now, and the host reads the frame they left it in.
      if (t > 0) expect(seen).toContain(host);
      host = m.timestamp;
      m.probe(a);
      counts.push(seen.length - was);
    }
    // The frame left waiting and the host's; then the newest begun while handing over the first, and
    // the two begun while handing over the host's.
    expect(new Set(counts.slice(2))).toEqual(new Set([5]));
    off();
    m.close();
  });

  it('ends for two mixes whose watchers sync and read each other', () => {
    const t = transport();
    const [m, n] = [0, 1].map(() => mix<Part, Pose>(K, { transport: t })) as [
      Mix<Part, Pose>,
      Mix<Part, Pose>,
    ];
    const one = busy(m, t as Transport, n);
    const two = busy(n, t as Transport, m);
    const counts: number[] = [];
    for (let at = 0; at < 2000; at += 100) {
      const was = one.seen.length + two.seen.length;
      t.sync(at);
      m.probe(a);
      n.probe(a);
      counts.push(one.seen.length + two.seen.length - was);
    }
    expect(Math.max(...counts.slice(2))).toBeLessThanOrEqual(10);
    m.close();
    n.close();
  });

  it('ends for a seek and for a paused hold', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    m.sync(100);
    const { seen, off } = busy(m, m, m);
    m.probe(a);
    m.seek(50);
    expect(seen.length).toBeLessThan(10);
    const h = entryOf(m).hold();
    for (let t = 1000; t < 2000; t += 100) {
      const was = seen.length;
      m.sync(t);
      m.probe(a);
      expect(seen.length - was).toBeLessThan(10);
    }
    h.free();
    off();
    m.close();
  });

  it('hands over nothing more once it stops while frames wait', () => {
    const m = mix<Part, Pose>(K);
    const { seen, off } = busy(m, m, m);
    m.sync(0);
    m.probe(a);
    m.sync(100);
    const was = seen.length;
    off();
    const later: number[] = [];
    const stop = entryOf(m).watch((f) => later.push(f.timestamp));
    m.sync(200);
    m.probe(a);
    m.sync(300);
    expect(seen).toHaveLength(was);
    expect(later).toEqual([200]);
    stop();
    m.close();
  });
});

it('hands the replacement watcher a frame begun with no watcher attached', () => {
  const m = mix<Part, Pose>(K);
  const e = entryOf(m);
  const seen: number[] = [];
  const stop = e.watch(() => {
    stop();
    m.sync(50);
    e.watch((frame) => seen.push(frame.now));
    m.probe(a);
  });
  m.sync(0);
  m.probe(a);
  m.sync(100);
  expect(seen).toEqual([50]);
  m.close();
});

it('keeps a delivered visit closed across resubscription after a failed sync', () => {
  const t = transport();
  let fail = false;
  const m = mix<Part, Pose>(K, {
    transport: t,
    reduce: () => {
      if (fail) throw new Error('reduce failed');
      return false;
    },
  });
  const sibling = mix<Part, Pose>(K, { transport: t });
  const seen: number[] = [];
  const e = entryOf(m);
  const stop = e.watch((frame) => seen.push(frame.now));
  entryOf(sibling).watch(() => {});
  t.sync(0);
  m.probe(a);
  fail = true;
  expect(() => t.sync(100)).toThrow('reduce failed');
  stop();
  e.watch((frame) => seen.push(frame.now));
  m.probe(a);
  fail = false;
  t.sync(100);
  expect(seen).toEqual([0]);
  m.close();
  sibling.close();
});

it('frees the hold when the last listed mix drops and is collected', async () => {
  setFlagsFromString('--expose_gc');
  const gc = runInNewContext('gc') as () => void;
  const t = transport();
  const ref = (() => {
    const m = mix<Part, Pose>(K, { transport: t });
    t.sync(0);
    entryOf(m).hold();
    t.drop(m);
    return new WeakRef(m);
  })();
  const held = () => (t as Transport).debug?.held != null;
  expect(held()).toBe(true);
  for (let i = 0; i < 20 && held(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    gc();
  }
  expect(ref.deref()).toBeUndefined();
  expect(held()).toBe(false);
  t.sync(100);
  const now = t.now;
  t.sync(116);
  expect(t.now - now).toBe(16);
});

it('guards channel copies during inspection before the first sync', () => {
  let change = () => {};
  const k = kit<Pose>({
    x: {
      ...sum(),
      copy(value) {
        change();
        return value;
      },
    },
  });
  const m = mix<Part, Pose>(k);
  change = () => {
    m.cue({ patch: clock });
  };
  expect(() => entryOf(m).read(a)).toThrow(/cannot cue/);
  expect(m.voices()).toHaveLength(0);
  change = () => {};
  m.sync(0);
  expect(m.probe(a).x).toBe(0);
  m.close();
});

it.each([false, true])(
  'delivers a sibling frame opened during the opening flush after the move, sibling first %s',
  (first) => {
    const t = transport();
    const make = () => mix<Part, Pose>(K, { transport: t });
    const earlier = make();
    const later = make();
    const [source, sibling] = first ? [later, earlier] : [earlier, later];
    const received: number[] = [];
    entryOf(source).watch(() => {
      t.sync(10);
      sibling.probe(b);
    });
    entryOf(sibling).watch(() => received.push(t.now));
    t.sync(0);
    source.probe(a);
    t.sync(30);
    expect(received).toEqual([30]);
    source.close();
    sibling.close();
  },
);

it.each([false, true])(
  'delivers a sibling watcher frame after the outer move, sibling first %s',
  (first) => {
    const t = transport();
    const make = () => mix<Part, Pose>(K, { transport: t });
    const earlier = make();
    const later = make();
    const [source, sibling] = first ? [later, earlier] : [earlier, later];
    const received: number[] = [];
    entryOf(source).watch(() => {
      t.sync(10);
      sibling.probe(b);
      t.sync(20);
    });
    entryOf(sibling).watch(() => received.push(t.now));
    t.sync(0);
    source.probe(a);
    t.sync(30);
    expect(received).toEqual([30]);
    source.close();
    sibling.close();
  },
);

it('delivers the final visit of a replayed drop once and records again after a seek restores it', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const m = mix<Part, Pose>(K, { transport: t });
  const sibling = mix<Part, Pose>(K, { transport: t });
  const frames: WatchedFrame<Part, Pose>[] = [];
  const off = entryOf(m).watch((frame) => frames.push(frame));
  t.sync(0);
  m.probe(a);
  t.sync(16);
  sibling.call('drop', () => {
    t.drop(m);
    m.probe(b);
  });
  t.sync(32);
  expect(frames).toHaveLength(2);

  t.seek(0);
  m.probe(a);
  t.sync(t.timestamp + 16);
  m.probe(b);
  t.sync(t.timestamp + 16);
  m.probe(b);
  t.sync(t.timestamp + 16);
  expect(frames).toHaveLength(4);
  expect(frames.at(-1)?.probed.map(({ subject }) => subject)).toEqual([b, b]);
  off();
  m.close();
  sibling.close();
});

it('copies a watched error as a native error without its custom fields', () => {
  class CodedError extends Error {
    readonly code = 'broken';
  }
  type Fault = { error?: CodedError };
  const m = mix<Part, Fault>(kit<Fault>({ error: last() }));
  const frames: WatchedFrame<Part, Fault>[] = [];
  const stop = entryOf(m).watch((frame) => frames.push(frame));
  m.cue({ patch: patch(0, () => ({ error: new CodedError('broken') }), { writes: ['error'] }) });
  m.sync(0);
  m.probe(a);
  m.sync(1);
  const error = frames.at(-1)?.probed[0]?.pose.error;
  expect(error).toBeInstanceOf(Error);
  expect(error).not.toHaveProperty('code');
  stop();
  m.close();

  type RecordError = { name: string; message: string; code: number };
  expectTypeOf<Cloned<Error>>().toEqualTypeOf<Error>();
  expectTypeOf<Cloned<RangeError>>().toEqualTypeOf<Error>();
  expectTypeOf<Cloned<CodedError>>().toEqualTypeOf<Error>();
  expectTypeOf<Cloned<RecordError>>().toExtend<RecordError>();
});

it('types a copied DataView as a DataView', () => {
  class LabelledView extends DataView<ArrayBuffer> {
    readonly label = 'bytes';
  }
  expectTypeOf<Cloned<DataView>>().toEqualTypeOf<DataView>();
  expectTypeOf<Cloned<LabelledView>>().toEqualTypeOf<DataView>();
});

it.each(['probe', 'pull', 'atRest'] as const)(
  'restores the watched read context before a wake from %s',
  (read) => {
    const m = mix<Part, Pose>(K, { lanes: false });
    const reads: Part[] = [];
    const stop = entryOf(m).watch((f) => reads.push(...f.probed.map((p) => p.subject)));
    const mixer = m as unknown as Mixer<Part, Pose>;
    let nudge = false;
    m.cue({
      patch: patch<Part, Pose>(
        100,
        (_, subject) => {
          if (subject === a && nudge) mixer.nudge();
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
    });
    m.sync(0);
    m.probe(a);
    m.sync(20);
    m.onWake(() => m.probe(b));
    nudge = true;
    if (read === 'pull') m.pull([a], { x: new Float64Array(1) });
    else m[read](a);
    m.sync(40);
    expect(reads).toContain(b);
    stop();
    m.close();
  },
);

it('keeps a probe made by a velocity callback out of watched host reads', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const other = mix<Part, Pose>(K);
  const reads: Part[] = [];
  const stop = entryOf(other).watch((f) => reads.push(...f.probed.map((p) => p.subject)));
  m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), {
      writes: ['x'],
      velocity: () => ({ x: other.probe(b).x + 2 }),
    }),
    tags: ['move'],
  });
  m.sync(0);
  other.sync(0);
  m.probe(a);
  m.sync(20);
  expect(m.velocity(a, { tag: 'move', channel: 'x' })).toBe(2);
  other.probe(a);
  other.sync(20);
  expect(reads).toEqual([a]);
  stop();
  other.close();
  m.close();
});
