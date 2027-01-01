import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';

import type { Mix, Watched } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };
/** x reads the voice's elapsed ms, for 100 s. */
const clock = patch<object, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const entryOf = <I, O>(m: Mix<I, O>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched<I, O>;

function setup() {
  const m = mix<object, Pose>(K, { history: { ms: 10_000, tape } });
  m.cue({ patch: clock, start: 0 });
  m.sync(0);
  m.sync(100);
  return { m, e: entryOf(m) };
}

describe('holding', () => {
  it('rejects an unprepared paged frame while accepting it after prepare', async () => {
    const store = memoryStore();
    const m = mix<object, Pose>(K, { history: { ms: 100, tape, store } });
    m.sync(0);
    m.sync(20);
    const frame = m.seq;
    m.sync(500);
    m.sync(1000);
    const h = entryOf(m).hold();
    expect(() => m.seek({ frame })).toThrow(/await prepare/);
    await m.prepare({ frame });
    m.seek({ frame });
    h.free();
    expect(m.now).toBe(20);
    m.close();
  });

  it('rejects unsupported reverse playback when the host asks for it on a held mix', () => {
    const m = mix<object, Pose>(K, { history: { ms: 1000 } });
    m.sync(0);
    const h = entryOf(m).hold();
    expect(() => {
      m.rate = -1;
    }).toThrow(/only under history with a tape/);
    m.rate = 2;
    h.free();
    expect(m.rate).toBe(2);
    m.close();
  });

  it('hands off forward playback from a reverse drive during a running hold', () => {
    const { m, e } = setup();
    m.rate = -1;
    m.sync(150);
    m.rate = 2;
    const h = e.hold();
    h.rate = 1;
    m.sync(175);
    expect(m.rate).toBe(2);
    const now = m.now;
    m.sync(200);
    expect(m.now - now).toBe(50);
    h.free();
    m.close();
  });

  it('can hold and resume a mix with a frozen tape adapter', () => {
    const m = mix<object, Pose>(K, {
      history: { ms: 1000, tape: (adapter, opts) => Object.freeze(tape(adapter, opts)) },
    });
    m.sync(0);
    m.sync(100);
    const h = entryOf(m).hold();
    m.rate = 2;
    h.free();
    expect(m.rate).toBe(2);
    m.close();
  });

  it('keeps one history frame across idle syncs while the debugger is paused', () => {
    const { m, e } = setup();
    const h = e.hold();
    m.sync(110);
    const seq = m.seq;
    for (let t = 120; t < 1000; t += 10) m.sync(t);
    expect(m.seq).toBe(seq);
    m.cue({ patch: clock, start: m.now });
    m.sync(1000);
    expect(m.seq).toBeGreaterThan(seq);
    h.free();
    m.close();
  });

  it("wakes the mix's own listeners when taken", () => {
    const { m, e } = setup();
    let woke = 0;
    m.onWake(() => woke++);
    const h = e.hold();
    expect(woke).toBeGreaterThan(0);
    h.free();
    m.close();
  });

  it('hands a watcher the frame read before a step or a seek begins the next', () => {
    const { m, e } = setup();
    const seqs: number[] = [];
    const off = e.watch((f) => seqs.push(f.seq));
    const h = e.hold();
    m.probe(a);
    const read = m.seq;
    h.step(50);
    expect(seqs).toEqual([read]);
    m.probe(a);
    const stepped = m.seq;
    h.seek(20);
    expect(seqs).toEqual([read, stepped]);
    h.free();
    off();
    m.close();
  });

  it("puts off a rate an onSeek listener sets during the hold's seek until it is freed", () => {
    const { m, e } = setup();
    const h = e.hold();
    const stop = m.onSeek(() => {
      m.rate = 2;
    });
    h.seek(50);
    expect(m.rate).toBe(1);
    stop();
    h.free();
    expect(m.rate).toBe(2);
    m.close();
  });
});

it('lands a queued seek at the reach once its target has expired during a hold', () => {
  const m = mix<object, Pose>(K, { history: { ms: 200, tape } });
  m.cue({ patch: clock });
  m.sync(0);
  m.sync(100);
  const h = entryOf(m).hold();
  m.seek(0);
  h.step(500);
  const reachable = h.reach;
  expect(reachable).toBeGreaterThan(0);
  h.free();
  expect(m.now).toBe(reachable);
  m.close();
});

it('defers an entire driver call, including its cues and clock changes', () => {
  const { m, e } = setup();
  const hold = e.hold();
  let calls = 0;
  m.call('speed', () => {
    calls++;
    m.cue({ patch: clock, name: 'deferred' });
    m.rate = 2;
  });
  expect(calls).toBe(0);
  expect(m.voices()).toHaveLength(1);
  expect(m.rate).toBe(1);
  hold.free();
  expect(calls).toBe(1);
  expect(m.voices()).toHaveLength(2);
  expect(m.rate).toBe(2);
  m.close();
});

it('steps a taped clock that the host has paused', () => {
  const { m, e } = setup();
  m.rate = 0;
  const hold = e.hold();
  hold.step(16);
  expect(hold.now).toBe(116);
  expect(m.rate).toBe(0);
  hold.free();
  m.close();
});

it.each(['step', 'seek'] as const)('does not %s after a frame watcher frees the hold', (move) => {
  const { m, e } = setup();
  const hold = e.hold();
  const off = e.watch(() => hold.free());
  m.probe(a);
  if (move === 'step') hold.step(20);
  else hold.seek(50);
  expect(m.now).toBe(100);
  off();
  m.sync(200);
  expect(m.now).toBe(100);
  m.close();
});

it('reports real host input on watched frames and holds the transport timestamp still', () => {
  const { m, e } = setup();
  const stamps: number[] = [];
  const off = e.watch((f) => stamps.push(f.timestamp));
  const hold = e.hold();
  m.sync(116);
  m.probe(a);
  m.sync(132);
  expect(stamps).toEqual([116]);
  expect(m.timestamp).toBe(100);
  hold.free();
  off();
  m.close();
});

it('preserves a rate queued by a sleeping mix through a held seek', () => {
  const m = mix<object, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  m.sync(100);
  expect(m.inert).toBe(true);
  m.rate = 2;
  const hold = entryOf(m).hold();
  hold.seek(50);
  hold.free();
  m.sync(200);
  m.sync(220);
  expect(m.rate).toBe(2);
  expect(m.now).toBe(90);
  m.close();
});

it('consumes a pending rebase when taking a hold so a step advances one frame', () => {
  const { m, e } = setup();
  m.rebase();
  const hold = e.hold();
  const seq = m.seq;
  hold.step(50);
  expect(m.now).toBe(150);
  expect(m.seq).toBe(seq + 1);
  hold.free();
  m.close();
});

it('recovers from overflow in a held host sync', () => {
  const { m, e } = setup();
  const hold = e.hold();
  hold.rate = Number.MAX_VALUE;
  expect(() => m.sync(116)).toThrow(RangeError);
  hold.rate = 1;
  m.sync(120);
  expect(m.now).toBe(120);
  hold.free();
  m.close();
});

it('rejects an unreachable seek without ending the current watched frame', () => {
  const { m, e } = setup();
  const hold = e.hold();
  const reads: number[] = [];
  const off = e.watch((f) => reads.push(f.probed.length));
  m.probe(a);
  expect(() => hold.seek(-10)).toThrow(/older/);
  expect(reads).toEqual([]);
  m.probe(a);
  m.sync(120);
  expect(reads).toEqual([2]);
  off();
  hold.free();
  m.close();
});

it('keeps a numbered paged seek pinned after a held seek discards the frame', async () => {
  const store = memoryStore();
  const m = mix<object, Pose>(K, { history: { ms: 100, tape, store } });
  m.sync(0);
  const first = m.seq;
  m.sync(20);
  const frame = m.seq;
  m.sync(500);
  m.sync(1000);
  const hold = entryOf(m).hold();
  await m.prepare({ frame: first });
  m.seek({ frame });
  hold.seek(0);
  hold.free();
  expect(m.now).toBe(20);
  m.close();
});

it('lands a step at the requested mix time across a taped rate change', () => {
  const { m, e } = setup();
  m.sync(200);
  m.rate = 2;
  m.sync(300);
  const hold = e.hold();
  hold.seek(100);
  hold.step(200);
  expect(hold.now).toBe(300);
  expect(m.rate).toBe(2);
  hold.free();
  m.close();
});

it('does not append history for an idle paused hold with a booker or waiting anchor', () => {
  const { m, e } = setup();
  const book = m.book({ ahead: 100, late: 0, clock: () => 0, take: () => {} });
  m.cue({ patch: clock, anchor: { start: { with: 'unannounced' } } });
  const hold = e.hold();
  m.sync(110);
  const seq = m.seq;
  for (let t = 120; t < 1000; t += 10) m.sync(t);
  expect(m.seq).toBe(seq);
  book.cancel();
  hold.free();
  m.close();
});

it('never records a jump during a driven hold', () => {
  let adapted: ReturnType<typeof tape> | undefined;
  const t = transport({
    seek: 'jump',
    history: { ms: 1000, tape: (adapter, opts) => (adapted = tape(adapter, opts)) },
  });
  const m = mix<object, Pose>(K, { transport: t });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(300);
  t.rate = -1;
  t.sync(350);
  t.rate = 2;
  const hold = entryOf(m).hold();
  hold.rate = 1;
  const depth = adapted?.undoDepth();
  t.sync(400);
  expect(adapted?.undoDepth()).toBe(depth);
  expect(m.now).toBeGreaterThan(250);
  hold.free();
  m.close();
});

it('rejects impossible frame numbers synchronously while held', () => {
  const m = mix<object, Pose>(K, { history: { ms: 100, tape, store: memoryStore() } });
  m.sync(0);
  const hold = entryOf(m).hold();
  try {
    expect(() => m.seek({ frame: -1 })).toThrow(RangeError);
  } finally {
    hold.free();
  }
});

it('advertises an already prepared page within the hold’s reach', async () => {
  const m = mix<object, Pose>(K, { history: { ms: 100, tape, store: memoryStore() } });
  for (const t of [0, 20, 500, 1000]) m.sync(t);
  await m.prepare(20);
  const h = entryOf(m).hold();
  expect(h.reach).toBe(20);
  h.seek(20);
  expect(h.now).toBe(20);
  h.free();
  m.close();
});

it('defers a valid backward clock seek after the only transport member drops', () => {
  const t = transport();
  const m = mix<object, Pose>(K, { transport: t });
  t.sync(100);
  const h = entryOf(m).hold();
  t.drop(m);
  expect(() => t.seek(50)).not.toThrow();
  expect(t.now).toBe(100);
  h.free();
  expect(t.now).toBe(50);
  m.close();
});

it('does not cross a recorded jump beyond the step’s target', () => {
  const t = transport({ history: { ms: 2000, tape }, seek: 'jump' });
  const m = mix<object, Pose>(K, { transport: t });
  for (const at of [0, 50, 100]) t.sync(at);
  t.seek(1000);
  const h = entryOf(m).hold();
  h.seek(50);
  h.step(100);
  expect(h.now).toBe(150);
  expect(t.tape?.timestampAt(t.tape.undoDepth())).toBeDefined();
  h.free();
  m.close();
});

it('does not leave a hold installed when its pending rebase sync throws', () => {
  const m = mix<object, Pose>(K);
  m.cue({ patch: clock, start: 0 });
  m.sync(100);
  let fail = false;
  m.book({
    ahead: 0,
    late: 0,
    clock: () => {
      if (fail) throw new Error('book clock failed');
      return 100;
    },
    take: () => {},
  });
  m.rebase();
  fail = true;
  const e = entryOf(m);
  const stop = e.watch(() => {
    m.rate = 0.5;
  });
  m.probe(a);
  expect(() => e.hold()).toThrow('book clock failed');
  expect(e.held).toBe(false);
  expect(m.rate).toBe(0.5);
  stop();
  fail = false;
  e.hold().free();
  m.close();
});

it('routes a queued seek listener’s sync to the real host clock on release', () => {
  const { m, e } = setup();
  const h = e.hold();
  m.sync(200);
  m.onSeek(() => m.sync(200));
  m.seek(50);
  h.free();
  const after = m.now;
  m.sync(216);
  expect(m.now - after).toBe(16);
  m.close();
});

it('replays a taped drop of a mix the host dropped again under a hold behind it', () => {
  const t = transport({ history: { ms: 10_000, tape } });
  const m = mix<object, Pose>(K, { transport: t });
  const other = mix<object, Pose>(K, { transport: t });
  t.sync(0);
  t.sync(100);
  t.drop(other);
  t.sync(200);
  const h = entryOf(m).hold();
  h.seek(50);
  t.drop(other);
  h.step(200);
  expect(t.now).toBe(250);
  expect(t.has(other)).toBe(false);
  h.free();
  m.close();
});

it('falls back to reach when a queued numbered seek expires but its anchor remains', () => {
  const m = mix<object, Pose>(K, { history: { ms: 100, tape } });
  m.sync(0);
  const frame = m.seq;
  m.sync(100);
  const h = entryOf(m).hold();
  m.seek({ frame });
  h.step(90);
  const reach = h.reach;
  h.free();
  expect(m.now).toBe(reach);
  m.close();
});

it('queues a host rate written by a wake listener during a held seek', () => {
  const { m, e } = setup();
  const h = e.hold();
  m.onWake(() => {
    m.rate = 0.5;
  });
  h.seek(50);
  expect(m.rate).toBe(1);
  h.free();
  expect(m.rate).toBe(0.5);
  m.close();
});

it('refuses held clock changes before a patch can queue them or deliver a frame', () => {
  const { m, e } = setup();
  const h = e.hold();
  let armed = false;
  let delivered = 0;
  e.watch(() => delivered++);
  const changes = [
    () => m.ramp(0.5, 0),
    () => m.seek(50),
    () => m.sync(300),
    () => h.seek(50),
    () => h.step(5),
    () => h.setGrid?.(10),
    () => {
      h.rate = 1;
    },
    () => h.free(),
  ];
  m.cue({
    patch: patch<object, Pose>(
      100,
      () => {
        if (armed) {
          armed = false;
          for (const change of changes) expect(change).toThrow(/inside a patch/);
        }
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  m.probe(a);
  armed = true;
  m.probe({ id: 'second' });
  expect(armed).toBe(false);
  expect(delivered).toBe(0);
  expect(h.now).toBe(100);
  h.free();
  expect(m.rate).toBe(1);
  expect(m.now).toBe(100);
  m.close();
});

it('refuses seek, step and sync inside the Mix.call that acquired a hold', () => {
  const { m, e } = setup();
  m.call('refused moves', () => {
    const h = e.hold();
    expect(() => h.seek(50)).toThrow(/inside Mix.call/);
    expect(() => h.step(10)).toThrow(/inside Mix.call/);
    expect(() => m.sync(200)).toThrow(/inside Mix.call/);
    expect(h.now).toBe(100);
    h.free();
  });
  m.close();
});

it('wakes a remaining unlisted member once when the first wake closes the held mix', () => {
  const t = transport();
  const m = mix<object, Pose>(K, { transport: t });
  const other = mix<object, Pose>(K, { transport: t, listed: false });
  let wakes = 0;
  m.onWake(() => m.close());
  other.onWake(() => wakes++);
  entryOf(m).hold();
  expect(wakes).toBe(1);
  other.close();
});

it.each(['debugger', 'host', 'equal host'] as const)(
  'keeps the %s grid write’s tape ownership across a hold',
  (owner) => {
    const t = transport({ history: { ms: 2000, tape } });
    const m = mix<object, Pose>(K, { transport: t });
    t.sync(0);
    t.sync(50);
    t.sync(100);
    m.cue({ patch: clock, start: 100 });
    const depth = t.tape?.undoDepth() ?? 0;
    t.seek(50);
    expect(t.tape?.undoDepth()).toBeLessThan(depth);
    if (owner === 'host') t.grid = 10;
    const h = entryOf(m).hold();
    if (owner !== 'host') h.setGrid?.(10);
    if (owner !== 'debugger') h.step(100);
    if (owner === 'equal host') t.grid = 10;
    h.free();
    t.sync(300);
    t.sync(500);
    expect(t.grid).toBe(10);
    expect(t.tape?.undoDepth()).toBe(depth + (owner === 'debugger' ? 0 : 1));
    m.close();
  },
);

/** Has a mix's `reduce` throw while `fails.now` is set. */
function failing(history: boolean) {
  const fails = { now: false };
  const m = mix<object, Pose>(K, {
    ...(history ? { history: { ms: 10_000, tape } } : {}),
    reduce: () => {
      if (fails.now) throw new Error('reduce failed');
      return false;
    },
  });
  return { m, e: entryOf(m), fails };
}

it('counts a second hold’s first gap from the host’s last sync, not the first hold’s clock', () => {
  const { m, e } = setup();
  const first = e.hold();
  m.sync(200);
  first.free();
  const second = e.hold();
  second.rate = 1;
  m.sync(216);
  expect(m.now).toBe(116);
  second.free();
  m.close();
});

it('starts a hold’s clock at the first sync that succeeds', () => {
  const { m, e, fails } = failing(false);
  const h = e.hold();
  fails.now = true;
  expect(() => m.sync(100)).toThrow('reduce failed');
  fails.now = false;
  m.sync(116);
  expect(m.now).toBe(116);
  expect(m.timestamp).toBe(116);
  h.free();
  m.close();
});

it.each([false, true])(
  'steps from where the mix stands after a failed step, history %s',
  (kept) => {
    const { m, e, fails } = failing(kept);
    m.sync(100);
    const h = e.hold();
    fails.now = true;
    expect(() => h.step(100)).toThrow('reduce failed');
    fails.now = false;
    h.step(20);
    expect(m.now).toBe(120);
    h.free();
    m.close();
  },
);

it('plays the whole host gap once a held sync that failed part way is made again', () => {
  const { m, e } = setup();
  let fail = false;
  m.cue({ patch: clock, name: 'late' });
  m.sync(150);
  m.cue({ patch: clock, name: 'later' });
  m.sync(200);
  (m as unknown as { opts: { reduce: () => boolean } }).opts.reduce = () => {
    if (fail && m.now > 100) throw new Error('reduce failed');
    return false;
  };
  const h = e.hold();
  h.seek(100);
  h.rate = 0.5;
  fail = true;
  expect(() => m.sync(400)).toThrow('reduce failed');
  expect(m.now).toBe(150);
  fail = false;
  m.sync(400);
  expect(m.now).toBe(200);
  h.free();
  m.close();
});

describe.each([true, false])('a numbered seek a watcher runs before, held %s', (heldBy) => {
  function pending(watcher: (m: Mix<object, Pose>, seek: (to: Target) => void) => void) {
    const { m, e } = setup();
    m.sync(200);
    m.sync(300);
    const h = heldBy ? e.hold() : null;
    const seek = (to: Target) => (h ?? m).seek(to);
    let ran = false;
    e.watch(() => {
      if (ran) return;
      ran = true;
      watcher(m, seek);
    });
    m.probe(a);
    return { m, seek, ran: () => ran, free: () => h?.free() };
  }
  type Target = number | { frame: number };

  it('goes to the frame it was given though the watcher reuses the object', () => {
    const to = { frame: 0 };
    const { m, seek, ran, free } = pending(() => {
      to.frame--;
    });
    to.frame = m.seq - 1;
    seek(to);
    expect(ran()).toBe(true);
    expect(m.now).toBe(200);
    free();
    m.close();
  });

  it('goes to that frame’s time though the watcher seeks back past it', () => {
    const { m, seek, ran, free } = pending((_, back) => back(50));
    seek({ frame: m.seq - 1 });
    expect(ran()).toBe(true);
    expect(m.now).toBe(200);
    free();
    m.close();
  });
});

it('holds the clock however the host kept its calls to it', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const m = mix<object, Pose>(K, { transport: t });
  const [sync, seek, ramp, rebase] = [
    t.sync.bind(t),
    t.seek.bind(t),
    t.ramp.bind(t),
    t.rebase.bind(t),
  ];
  sync(0);
  sync(100);
  const h = entryOf(m).hold();
  sync(200);
  ramp(2, 0);
  rebase();
  seek(50);
  sync(300);
  expect(t.now).toBe(100);
  expect(t.rate).toBe(1);
  h.free();
  expect(t.now).toBe(50);
  m.close();
});

it('leaves a host’s own sync wrapper running, made before the watch or during it', () => {
  const t = transport();
  const m = mix<object, Pose>(K, { transport: t });
  const heard: string[] = [];
  const wrap = (name: string) => {
    const sync = t.sync.bind(t);
    t.sync = (at) => {
      heard.push(name);
      sync(at);
    };
  };
  wrap('before');
  const stop = entryOf(m).watch(() => {});
  t.sync(0);
  wrap('during');
  const h = entryOf(m).hold();
  t.sync(16);
  h.free();
  stop();
  t.sync(32);
  expect(heard).toEqual(['before', 'during', 'before', 'during', 'before']);
  m.close();
});

describe('a call host code makes while the hold moves the clock', () => {
  /** A voice with a hit at 110, and a booker that hears of it 10 ms ahead. */
  function booked(taken: (m: Mix<object, Pose>) => void, canceled = (_: Mix<object, Pose>) => {}) {
    const t = transport({ history: { ms: 10_000, tape } });
    const m = mix<object, Pose>(K, { transport: t });
    let first = true;
    m.cue({ patch: clock, start: 0, hits: [{ at: 110, event: 'hit' }] });
    m.book({
      ahead: 20,
      late: 0,
      clock: () => t.timestamp,
      take: (item) => {
        if (first && 'hit' in item) {
          first = false;
          taken(m);
        }
        return { cancel: () => canceled(m) };
      },
    });
    t.sync(0);
    return { t, m, e: entryOf(m) };
  }

  it('records a cue a take makes in a held sync, so a seek back plays it again', () => {
    const { t, m, e } = booked((on) => on.cue({ patch: clock, name: 'taken' }));
    t.sync(80);
    const h = e.hold();
    h.rate = 1;
    t.sync(96);
    expect(m.voices()).toHaveLength(2);
    h.free();
    t.seek(50);
    expect(m.voices()).toHaveLength(1);
    t.seek(100);
    expect(m.voices()).toHaveLength(2);
    m.close();
  });

  it('has a rate a cancel sets in a held seek wait for free', () => {
    const { t, m, e } = booked(
      () => {},
      () => {
        t.rate = 2;
      },
    );
    t.sync(95);
    const h = e.hold();
    h.seek(50);
    expect(t.rate).toBe(1);
    h.free();
    expect(t.rate).toBe(2);
    m.close();
  });

  it('records a cue an onSeek listener makes in a held sync that seeks', () => {
    const { m, e } = setup();
    m.rate = -1;
    m.sync(150);
    m.rate = 2;
    const h = e.hold();
    h.rate = 1;
    const depth = () => (m as Mixer<object, Pose>).transport.tape?.undoDepth() ?? 0;
    const before = depth();
    const stop = m.onSeek(() => m.cue({ patch: clock, name: 'sought' }));
    m.sync(160);
    stop();
    expect(depth()).toBe(before + 1);
    h.free();
    m.close();
  });
});

describe('whether a hold can step', () => {
  type Any = Mix<object, Pose>;
  const cases: [string, boolean, (m: Any) => void, [ms: number, can: boolean][]][] = [
    [
      'never synced',
      false,
      () => {},
      [
        [0, true],
        [10, false],
      ],
    ],
    [
      'at rate 1',
      false,
      (m) => m.sync(0),
      [
        [0, true],
        [10, true],
        [-1, false],
        [Infinity, false],
        [NaN, false],
      ],
    ],
    [
      'at rate 0',
      false,
      (m) => {
        m.sync(0);
        m.rate = 0;
        m.sync(10);
      },
      [
        [0, true],
        [10, false],
      ],
    ],
    [
      'down a ramp with 50 ms to go',
      false,
      (m) => {
        m.sync(0);
        m.ramp(0, 100);
      },
      [
        [40, true],
        [60, false],
      ],
    ],
    [
      'down that ramp with a tape',
      true,
      (m) => {
        m.sync(0);
        m.ramp(0, 100);
      },
      [
        [40, true],
        [60, true],
      ],
    ],
    [
      'running back, with the tape that takes',
      true,
      (m) => {
        m.sync(0);
        m.sync(100);
        m.rate = -1;
        m.sync(150);
      },
      [
        [10, true],
        [80, true],
      ],
    ],
  ];
  it.each(cases)('answers as the step does: %s', (_, taped, play, asked) => {
    for (const [ms, can] of asked) {
      const m = mix<object, Pose>(K, taped ? { history: { ms: 10_000, tape } } : {});
      play(m);
      const h = entryOf(m).hold();
      expect(h.canStep?.(ms)).toBe(can);
      const from = m.now;
      if (can) {
        h.step(ms);
        if (ms > 0) expect(m.now).toBeCloseTo(from + ms, 6);
      } else {
        expect(() => h.step(ms)).toThrow(/blits/);
        expect(m.now).toBe(from);
      }
      h.free();
      expect(h.canStep?.(ms)).toBe(false);
      m.close();
    }
  });
});

describe('whether a held mix plays', () => {
  type Play = (m: Mix<object, Pose>) => void;
  const cases: [string, boolean, boolean, Play][] = [
    ['running', false, true, (m) => m.sync(0)],
    ['before its first sync', false, true, () => {}],
    [
      'stopped',
      false,
      false,
      (m) => {
        m.sync(0);
        m.rate = 0;
        m.sync(100);
      },
    ],
    [
      'stopped, with a tape and nothing ahead on it',
      true,
      false,
      (m) => {
        m.sync(0);
        m.rate = 0;
        m.sync(100);
      },
    ],
    [
      'sought back into a stop it later left',
      true,
      true,
      (m) => {
        m.sync(0);
        m.sync(50);
        m.rate = 0;
        const { seq } = m;
        m.sync(100);
        m.rate = 1;
        m.sync(200);
        m.seek({ frame: seq + 1 });
      },
    ],
    [
      'on a ramp to 0, and 1 ms from its end',
      false,
      true,
      (m) => {
        m.sync(0);
        m.ramp(0, 100);
        m.sync(99);
      },
    ],
    [
      'past the end of a ramp to 0',
      false,
      false,
      (m) => {
        m.sync(0);
        m.ramp(0, 100);
        m.sync(100);
      },
    ],
  ];
  it.each(cases)('is answered as its frames go: %s', (_, taped, can, play) => {
    const m = mix<object, Pose>(K, taped ? { history: { ms: 10_000, tape } } : {});
    play(m);
    const e = entryOf(m);
    expect(e.canPlay).toBe(can);
    const h = e.hold();
    expect(e.canPlay).toBe(can);
    h.rate = 1;
    const from = m.now;
    // The first sync only begins; the host's next ones play.
    for (const ms of [300, 400, 500, 600]) m.sync(ms);
    expect(!Object.is(m.now, from)).toBe(can);
    h.free();
    m.close();
  });
});

describe("whether a mix's grid can be set alone", () => {
  it.each([
    // [the transport's grid, the mix's own, another mix beside it, free, held]
    [0, undefined, true, true, true],
    [0, 40, true, true, true],
    [100, undefined, true, false, false],
    [100, undefined, false, false, true],
    [100, 100, false, false, false],
  ])('is answered as the write goes: %s, %s, %s', (shared, own, beside, free, held) => {
    const t = transport({ grid: shared });
    const m = mix<object, Pose>(K, { transport: t, ...(own !== undefined && { grid: own }) });
    const other = beside ? mix<object, Pose>(K, { transport: t }) : null;
    t.sync(0);
    const e = entryOf(m);
    expect(e.canSetGrid).toBe(free);
    if (!free)
      expect(() => {
        m.grid = 50;
      }).toThrow(/asks for a grid/);
    const h = e.hold();
    expect(h.canSetGrid?.(m)).toBe(held);
    if (held) {
      h.setGrid?.(50, m);
      expect([m.grid, other?.grid ?? 0]).toEqual([50, 0]);
    }
    h.free();
    expect(h.canSetGrid?.(m)).toBe(false);
    m.close();
    other?.close();
  });
});

it.each([false, true])(
  'wakes a sibling when the first stepped mix drops itself, tape %s',
  (recorded) => {
    const t = transport(recorded ? { history: { ms: 1000, tape } } : {});
    const first = mix<object, Pose>(K, { transport: t });
    const second = mix<object, Pose>(K, { transport: t });
    t.sync(0);
    const h = entryOf(first).hold();
    let wakes = 0;
    first.onWake(() => t.drop(first));
    second.onWake(() => wakes++);
    h.step(10);
    expect(wakes).toBe(1);
    h.free();
    first.close();
    second.close();
  },
);

it.each([false, true])('schedules held grid boundaries in host time, shared %s', (shared) => {
  const t = transport();
  const m = mix<object, Pose>(K, shared ? { transport: t } : {});
  const clock = shared ? t : m;
  m.cue({ patch: patch<object, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  clock.grid = 100;
  clock.sync(0);
  const h = entryOf(m).hold();
  const wakes: number[] = [];
  const stop = clock.onWake(() => wakes.push(h.rate));
  try {
    for (const rate of [0.5, 1, 2]) {
      h.rate = rate;
      expect(m.next(0)).toBe(100 / rate);
      expect(clock.next(0)).toBe(100 / rate);
    }
    expect(wakes).toEqual([0.5, 1, 2]);
  } finally {
    stop();
    h.free();
    m.close();
  }
});

it('queues just one rebase for each uninterrupted run under a hold', () => {
  const t = transport();
  const m = mix<object, Pose>(K, { transport: t });
  t.sync(0);
  const h = entryOf(m).hold();
  const rebase = vi.spyOn(t, 'rebase');
  for (let at = 300; at <= 3000; at += 300) {
    t.rebase();
    t.sync(at);
  }
  t.rate = 2;
  t.rebase();
  t.rebase();
  rebase.mockClear();
  h.free();
  expect(rebase).toHaveBeenCalledTimes(3);
  expect(t.rate).toBe(2);
  t.sync(4000);
  expect(t.now).toBe(0);
  t.sync(4010);
  expect(t.now).toBe(20);
  m.close();
});

it('keeps an untaped projection available after a held step', () => {
  const m = mix<object, Pose>(K);
  m.cue({ patch: clock, start: 0 });
  m.sync(0);
  const h = entryOf(m).hold();
  try {
    h.step(100);
    expect(m.project(50).probe(a).x).toBeCloseTo(50);
  } finally {
    h.free();
    m.close();
  }
});

it.each([0, 0.5])('uses host deadlines inside release callbacks at hold rate %s', (rate) => {
  const t = transport({ grid: 100, history: { ms: 1000, tape } });
  const m = mix<object, Pose>(K, { transport: t });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(100);
  const h = entryOf(m).hold();
  h.rate = rate;
  let deadlines: number[] = [];
  t.onSeek(() => {
    deadlines = [t.next(100), m.next(100)];
  });
  t.seek(0);
  h.free();
  expect(deadlines).toEqual([t.next(100), m.next(100)]);
  m.close();
});

it.each([0, 0.5])('renotifies shared and mix wake listeners on release at rate %s', (rate) => {
  const t = transport({ grid: 100 });
  const m = mix<object, Pose>(K, { transport: t });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  const host = vi.fn();
  const member = vi.fn();
  t.onWake(host);
  m.onWake(member);
  const h = entryOf(m).hold();
  h.rate = rate;
  host.mockClear();
  member.mockClear();
  h.free();
  expect(host).toHaveBeenCalledOnce();
  expect(member).toHaveBeenCalledOnce();
  m.close();
});

it('plays the interval of a step under a forward drive', () => {
  const { m, e } = setup();
  m.rate = -1;
  m.sync(120);
  m.rate = 2;
  const h = e.hold();
  const now = m.now;
  const played = m.played;
  h.step(20);
  expect(m.now).toBe(now + 20);
  expect(m.played).toBe(played + 20);
  h.free();
  m.close();
});

it('plays through a partly spent recorded rebase gap in a held step', () => {
  const { m, e } = setup();
  m.call('resume', () => m.rebase());
  m.sync(200);
  m.call('landing', () => m.cue({ patch: clock, name: 'landed' }));
  m.sync(250);
  m.seek(0);
  const base = m.timestamp;
  m.sync(base + 150);
  expect(m.now).toBe(100);
  const h = e.hold();
  const played = m.played;
  h.step(50);
  expect(m.now).toBe(150);
  expect(m.played).toBeCloseTo(played + 50);
  expect(m.voices()).toHaveLength(2);
  h.free();
  m.close();
});

it('checks a host grid against the member grid that will replay', () => {
  const t = transport({ history: { ms: 5000, tape } });
  const m = mix<object, Pose>(K, { transport: t });
  t.sync(0);
  m.grid = 50;
  t.sync(100);
  const held = entryOf(m).hold();
  held.setGrid?.(0, m);
  held.free();
  t.sync(200);
  expect(() => {
    t.grid = 25;
  }).toThrow(/asks for a grid/);
  expect(m.grid).toBe(0);
});

it.each([false, true])(
  'keeps a debugger grid over the pending host write (past tape %s)',
  (past) => {
    const m = mix<object, Pose>(K, { history: { ms: 5000, tape } });
    const driver = (m as Mixer<object, Pose>).transport;
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(500);
    m.cue({ patch: clock });
    const depth = driver.tape?.undoDepth() ?? 0;
    m.sync(700);
    m.seek(200);
    m.grid = 25;
    const held = entryOf(m).hold();
    if (past) held.step(400);
    held.grid = 40;
    expect(m.grid).toBe(40);
    held.free();
    m.sync(m.timestamp + 500);
    m.sync(m.timestamp + 500);
    expect(m.grid).toBe(40);
    expect(driver.tape?.undoDepth()).toBe(depth + 1);
    const promoted = m.now;
    m.seek(500);
    m.sync(m.timestamp + promoted - m.now + 100);
    expect(m.grid).toBe(25);
  },
);

it('starts an equal host grid at the time the queued write takes effect', () => {
  const m = mix<object, Pose>(K, { history: { ms: 2000, tape } });
  const subject = {};
  m.cue({ patch: clock });
  m.sync(0);
  m.sync(100);
  const held = entryOf(m).hold();
  held.setGrid?.(40);
  held.step(130);
  m.grid = 40;
  held.free();
  expect(m.probe(subject).x).toBe(130);
  m.close();
});
