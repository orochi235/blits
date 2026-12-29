import { createHistory as tape } from '@weasel-js/history';

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { MAX_ROLES } from '../src/gpu/kernel.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { input, kit, level, mix, patch, slew, spring, sum } from '../src/index.js';
import { motionOf } from '../src/values/motion/motion.js';
import { fakeDevice } from './gpu-device.js';

interface C {
  x: number;
}
interface P {
  y: number;
  z: number;
}
const wave = shaderPatch<C, P>(1000, {
  wgsl: 'out.y = phase;',
  at: (phase, c) => ({ y: phase + c.x }),
  writes: ['y'],
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** A gpu mix playing `wave` over three cells, its kernel compiled, each fold writing its serial. */
async function folding(opts: { compile?: 'held' } = {}) {
  const fake = fakeDevice(opts);
  fake.onDispatch((out, serial) => out.fill(serial));
  const cells = [{ x: 0 }, { x: 1 }, { x: 2 }];
  const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu({ device: fake.device }) });
  m.sync(0);
  const h = m.cue({ patch: wave, subjects: cells, loop: true });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  expect(await side.read('y')).toBeNull();
  if (opts.compile !== 'held') await side.ready;
  const dispatched = () => fake.log.filter((l) => l === 'dispatch').length;
  return { fake, m, h, side, cells, dispatched };
}

const every = (values: Float32Array, v: number) => Array.from(values).every((x) => x === v);

describe('gpu read', () => {
  it('resolves null wherever channel() is null', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fake = fakeDevice();
    const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu({ device: fake.device }) });
    m.sync(0);
    m.cue({ patch: wave, subjects: [{ x: 0 }], loop: true });
    expect(await gpuOf(m).read('y')).toBeNull();

    const f = await folding();
    f.m.cue({ patch: patch<C, P>(0, () => ({ z: 1 }), { writes: ['z'] }), subjects: f.cells });
    await f.side.read('z');
    await f.side.ready;
    expect(f.side.channel('z')).toBeNull();
    expect(await f.side.read('z')).toBeNull();
    const y = f.side.read('y');
    await f.fake.settle();
    expect(await y).not.toBeNull();

    const held = await folding({ compile: 'held' });
    held.m.sync(16);
    expect(held.side.channel('y')).toBeNull();
    expect(await held.side.read('y')).toBeNull();

    const closed = await folding();
    closed.m.close();
    expect(await closed.side.read('y')).toBeNull();

    const lost = await folding();
    lost.fake.lose();
    await lost.fake.device.lost;
    expect(await lost.side.read('y')).toBeNull();
  });

  it('copies the restored channel after a fold with no GPU outputs', async () => {
    const { fake, m, side } = await folding();
    m.sync(16);
    const before = side.read('y');
    await fake.settle();
    const serial = (await before)?.values[0] as number;
    const cpu = m.cue({
      patch: patch<C, P>(1000, () => ({ y: 5 }), { writes: ['y'] }),
      loop: true,
    });
    expect(side.channel('y')).toBeNull();
    cpu.weight = 0;
    const after = side.read('y');
    await fake.settle();
    expect((await after)?.values[0]).toBeGreaterThan(serial);
  });

  it('does not retain names read without a fold', async () => {
    const fake = fakeDevice();
    const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu({ device: fake.device }) });
    const side = gpuOf(m);
    const readback = (side as unknown as { readback: { wanted: Set<string> } }).readback;
    for (const name of ['x', 'none', 'y']) expect(await side.read(name)).toBeNull();
    expect(readback.wanted.size).toBe(0);
    m.close();
  });

  it('a read alone folds again after each kind of change', async () => {
    const fake = fakeDevice();
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu({ device: fake.device }) });
    m.sync(0);
    const lvl = level<C>(0.5);
    m.cue({ patch: wave, subjects: cells, loop: true, weight: lvl });
    const s = spring<C, P>('z', { to: (c) => c.x });
    m.cue({ patch: s, subjects: cells });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    await side.read('y');
    await side.ready;
    const dispatched = () => fake.log.filter((l) => l === 'dispatch').length;
    // The spring's first fold sets up its mirror, which folds once more.
    void side.read('y');
    void side.read('y');
    const base = dispatched();
    void side.read('y');
    expect(dispatched()).toBe(base);
    m.sync(16);
    void side.read('y');
    expect(dispatched()).toBe(base + 1);
    m.cue({ patch: wave, subjects: cells, loop: true });
    void side.read('y');
    expect(dispatched()).toBe(base + 2);
    lvl.set(0.25);
    void side.read('y');
    expect(dispatched()).toBe(base + 3);
    s.to(cells[0] as C, 5);
    void side.read('y');
    expect(dispatched()).toBe(base + 4);
    void side.read('y');
    expect(dispatched()).toBe(base + 4);
  });

  it("copies the previous frame's last fold before the new frame writes anything", async () => {
    const { fake, m, side, cells } = await folding();
    m.sync(50);
    void side.read('y');
    m.cue({ patch: wave, subjects: cells, loop: true });
    // Leave the second fold uncopied until the next frame's turn.
    expect(side.channel('y')).not.toBeNull();
    expect(fake.log.filter((l) => l === 'dispatch')).toHaveLength(2);
    m.sync(66);
    const from = fake.log.length;
    const read = side.read('y');
    const log = fake.log.slice(from);
    const copy = log.findIndex((l) => l.startsWith('copy out->readback'));
    expect(copy).toBeGreaterThanOrEqual(0);
    expect(copy).toBeLessThan(log.indexOf('write table'));
    expect(copy).toBeLessThan(log.indexOf('dispatch'));
    await fake.settle();
    const r = await read;
    expect(r).not.toBeNull();
    expect(every(r?.values as Float32Array, 2)).toBe(true);
    expect(r?.values).toHaveLength(3);
    expect(r?.timestamp).toBe(50);
  });

  it('gives the same read again with no sync between', async () => {
    const { fake, m, side } = await folding();
    m.sync(16);
    void side.read('y');
    await fake.settle();
    m.sync(32);
    const a = side.read('y');
    const b = side.read('y');
    await fake.settle();
    const [ra, rb] = [await a, await b];
    expect(ra).not.toBeNull();
    expect(ra).toBe(rb);
    expect(ra?.timestamp).toBe(16);
  });

  it('copies into the array it is handed, where that holds the values', async () => {
    const { fake, m, side } = await folding();
    // Each frame, a read handed `into` and one handed nothing, of the same copy.
    const both = async (t: number, into?: Float32Array) => {
      m.sync(t);
      const a = side.read('y', into);
      const b = side.read('y');
      await fake.settle();
      return [await a, await b] as const;
    };
    const into = new Float32Array(3);
    const [ra, rf] = await both(16, into);
    expect(ra?.values).toBe(into);
    expect(rf?.values).not.toBe(into);
    expect(Array.from(into)).toEqual(Array.from(rf?.values ?? []));
    expect(ra?.timestamp).toBe(rf?.timestamp);
    const first = Array.from(rf?.values ?? []);

    for (const t of [32, 48, 64]) {
      const [r, f] = await both(t, into);
      expect(r?.values).toBe(into);
      expect(Array.from(into)).toEqual(Array.from(f?.values ?? []));
    }
    expect(Array.from(rf?.values ?? [])).toEqual(first);

    const wide = new Float32Array(5).fill(-1);
    const [rw, fw] = await both(80, wide);
    expect(rw?.values).toHaveLength(3);
    expect(rw?.values.buffer).toBe(wide.buffer);
    expect(Array.from(wide)).toEqual([...Array.from(fw?.values ?? []), -1, -1]);

    const short = new Float32Array(2);
    const [rs, fs] = await both(96, short);
    expect(rs?.values).not.toBe(short);
    expect(Array.from(rs?.values ?? [])).toEqual(Array.from(fs?.values ?? []));
    expect(Array.from(short)).toEqual([0, 0]);
  });

  it("never writes a read's values given no array, across frames", async () => {
    const { fake, m, side } = await folding();
    const kept: [Float32Array, number[]][] = [];
    for (let t = 16; t <= 96; t += 16) {
      m.sync(t);
      const r = side.read('y');
      await fake.settle();
      const values = (await r)?.values as Float32Array;
      kept.push([values, Array.from(values)]);
    }
    expect(new Set(kept.map(([v]) => v[0])).size).toBeGreaterThan(3);
    for (const [values, then] of kept) expect(Array.from(values)).toEqual(then);
  });

  it('a control change starts a frame', async () => {
    const { fake, m, h, side } = await folding();
    m.sync(100);
    const first = side.read('y');
    await fake.settle();
    const before = await first;
    const serial = before?.values[0] as number;
    h.rate = 2;
    const after = side.read('y');
    expect(fake.log.filter((l) => l === 'dispatch')).toHaveLength(serial + 1);
    await fake.settle();
    const r = await after;
    expect(r?.now).toBe(100);
    expect(every(r?.values as Float32Array, serial)).toBe(true);
  });

  it('reads now and then', async () => {
    const { fake, m, side } = await folding();
    const serials: number[] = [];
    fake.onDispatch((_, serial) => serials.push(serial));
    const read = async () => {
      const r = side.read('y');
      await fake.settle();
      return (await r)?.values[0];
    };
    m.sync(16);
    expect(await read()).toBe(serials[0]);
    m.sync(32);
    expect(await read()).toBe(serials[0]);
    m.sync(48);
    side.channel('y');
    const third = serials[2];
    m.sync(64);
    expect(await read()).toBe(third);
    // Read in frame 4, so frame 5 gives frame 4's fold though channel() folds it first.
    const fourth = serials[3];
    m.sync(80);
    side.channel('y');
    expect(await read()).toBe(fourth);
  });

  it('subjects() between a fold and its read resolving', async () => {
    const { fake, m, side, cells } = await folding();
    m.sync(16);
    const waiting = side.read('y');
    const reversed = cells.slice().reverse();
    side.subjects(reversed, () => ({}));
    await fake.settle();
    const old = await waiting;
    expect(old?.subjects).toEqual(cells);
    expect(old?.subjects).not.toBe(cells);
    expect(Object.isFrozen(old?.subjects)).toBe(true);
    expect(every(old?.values as Float32Array, 1)).toBe(true);
    const next = side.read('y');
    await fake.settle();
    const r = await next;
    expect(r?.subjects).toEqual(reversed);
    expect(every(r?.values as Float32Array, 2)).toBe(true);
  });

  it('leaves closed GPU sides alone when their shared device is later lost', async () => {
    const { fake, m, side } = await folding();
    m.close();
    const ready = side.ready;
    fake.lose();
    await fake.device.lost;
    expect(side.ready).toBe(ready);
  });

  it('retries a failed fold on the same frame without marking its voices as seen', async () => {
    const { m, side, cells } = await folding();
    let fails = true;
    side.subjects(cells, () => {
      if (fails) throw new Error('fields unavailable');
      return {};
    });
    const mixer = m as Mixer<C, P>;
    const voice = mixer.cued[0];
    const cell = cells[0];
    if (voice === undefined || cell === undefined) throw new Error('no voice or cell');
    expect(() => side.channel('y')).toThrow('fields unavailable');
    expect(mixer.unheld?.(voice, cell)).toBeUndefined();
    fails = false;
    expect(side.channel('y')).not.toBeNull();
    expect(mixer.unheld?.(voice, cell)).toBe(0);
    m.close();
  });

  it('resolves a read whose fold failed and lets the same frame retry', async () => {
    const { m, side, cells } = await folding();
    let unavailable = true;
    side.subjects(cells, () => {
      if (unavailable) throw new Error('fields unavailable');
      return {};
    });
    await expect(side.read('y')).resolves.toBeNull();
    unavailable = false;
    expect(side.channel('y')).not.toBeNull();
    m.close();
  });

  it('close() destroys the staging buffers; device loss destroys nothing', async () => {
    const closed = await folding();
    closed.m.sync(16);
    const a = closed.side.read('y');
    closed.m.close();
    expect(closed.fake.destroyed).toContain('readback');
    expect(await a).toBeNull();

    const lost = await folding();
    lost.m.sync(16);
    const b = lost.side.read('y');
    lost.fake.lose();
    await lost.fake.device.lost;
    expect(await b).toBeNull();
    expect(lost.fake.destroyed).toEqual([]);
  });

  it('copies from the output buffer a fold used, across a kernel that grows it', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fake = fakeDevice();
    const serials: number[] = [];
    fake.onDispatch((out, serial) => {
      out.fill(serial);
      serials.push(serial);
    });
    // 17 cells: `out` holds y alone in 128 bytes, and needs 256 once z folds too.
    const cells = Array.from({ length: 17 }, (_, x) => ({ x }));
    const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu({ device: fake.device }) });
    m.sync(0);
    m.cue({ patch: wave, subjects: cells, loop: true });
    const cpu = m.cue({ patch: patch<C, P>(0, () => ({ z: 1 }), { writes: ['z'] }), loop: true });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    await side.read('y');
    await side.ready;
    const read = async (name: string) => {
      const r = side.read(name);
      await fake.settle();
      return (await r)?.values;
    };
    m.sync(16);
    await read('y');
    m.sync(32);
    await read('y');
    const second = serials[1] as number;
    m.sync(48);
    cpu.weight = 0;
    // The turn copies frame 2's fold out of `out`; the old kernel folds y while the new compiles.
    const during = side.read('y');
    await fake.settle();
    expect(every((await during)?.values as Float32Array, second)).toBe(true);
    await side.ready;
    const grown = side.read('y');
    expect(fake.destroyed).toContain('out');
    await fake.settle();
    expect(every((await grown)?.values as Float32Array, second)).toBe(true);
    const third = serials[serials.length - 1] as number;
    m.sync(64);
    const y = side.read('y');
    const z = side.read('z');
    await fake.settle();
    expect(every((await y)?.values as Float32Array, third)).toBe(true);
    expect(every((await z)?.values as Float32Array, third + 1)).toBe(true);
  });

  it('reasons() names each voice left on the CPU and why, in production too, without folding', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { m, side, cells, dispatched } = await folding();
    void side.read('y');
    expect(side.reasons()).toEqual([]);
    m.cue({
      patch: wave,
      subjects: cells,
      loop: true,
      name: 'drift',
      weight: slew((c) => c.x, { riseMs: 100 }),
    });
    expect(side.reasons()).toEqual([]);
    expect(await side.read('y')).toBeNull();
    const before = dispatched();
    const reasons = [
      {
        voice: 'drift',
        channels: ['y'],
        why: "its weight signal keeps state for each subject, which only the CPU's records hold",
      },
    ];
    expect(side.reasons()).toEqual(reasons);
    expect(side.reasons()).toEqual(reasons);
    expect(dispatched()).toBe(before);
    expect(warn).not.toHaveBeenCalled();
  });

  /** `folding()` with a second voice, `drift`, that the next fold leaves on the CPU. */
  async function drifting() {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const f = await folding();
    const weight = slew((c: C) => c.x, { riseMs: 100 });
    f.m.cue({ patch: wave, subjects: f.cells, loop: true, name: 'drift', weight });
    expect(await f.side.read('y')).toBeNull();
    expect(f.side.reasons()).toHaveLength(1);
    return f;
  }

  it('reasons() empties at subjects()', async () => {
    const { side, cells } = await drifting();
    side.subjects(cells, () => ({}));
    expect(side.reasons()).toEqual([]);
  });

  it('reasons() empties at close()', async () => {
    const { m, side } = await drifting();
    m.close();
    expect(side.reasons()).toEqual([]);
  });

  it('reasons() empties at device loss', async () => {
    const { fake, side } = await drifting();
    fake.lose();
    await fake.device.lost;
    expect(side.reasons()).toEqual([]);
  });

  it('reasons() is frozen, entries and channels too', async () => {
    const { side } = await drifting();
    const reasons = side.reasons();
    expect(Object.isFrozen(reasons)).toBe(true);
    for (const r of reasons) {
      expect(Object.isFrozen(r)).toBe(true);
      expect(Object.isFrozen(r.channels)).toBe(true);
    }
  });

  it('reasons() says why when a frame has more roles than the gpu engine folds', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { m, side, cells } = await folding();
    for (let r = 0; r <= MAX_ROLES; r++)
      m.cue({ patch: wave, subjects: cells, loop: true, role: `r${r}` });
    side.channel('y');
    await side.ready;
    m.sync(16);
    expect(side.channel('y')).toBeNull();
    expect(side.reasons()).toEqual([
      {
        voice: undefined,
        channels: ['y', 'z'],
        why: `the gpu engine folds at most ${MAX_ROLES} roles a frame, so in a frame with more every channel stays on the CPU`,
      },
    ]);
  });
});

it('keeps a due motion change pending until subject fields upload', async () => {
  const d = fakeDevice();
  const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu({ device: d.device }) });
  const subject = { x: 0 };
  const p = spring<C, P>('y', { from: 0, to: 10 });
  const side = gpuOf(m);
  let fails = false;
  side.subjects([subject], () => {
    if (fails) throw new Error('fields unavailable');
    return {};
  });
  m.sync(0);
  const h = m.cue({ patch: p, subjects: [subject] });
  side.channel('y');
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  // A fold does not number a subject; a probe does.
  m.probe(subject);
  const motion = motionOf<C>(p);
  const slot = motion?.known(subject);
  if (motion === undefined || slot === undefined) throw new Error('motion was not met');
  const before = motion.latest(slot);
  h.to(subject, 40, 100);
  fails = true;
  m.touch();
  m.sync(100);
  expect(() => side.channel('y')).toThrow('fields unavailable');
  expect(motion.latest(slot)).toEqual(before);
  fails = false;
  expect(side.channel('y')).not.toBeNull();
  expect(motion.latest(slot)).not.toEqual(before);
});

it('uploads changed motion rows after an incremental write throws', async () => {
  const d = fakeDevice();
  const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu({ device: d.device }) });
  const subjects = [{ x: 0 }, { x: 1 }];
  const first = subjects[0] as C;
  const p = spring<C, P>('y', { from: 0, to: 10 });
  const side = gpuOf(m);
  side.subjects(subjects, () => ({}));
  m.sync(0);
  const h = m.cue({ patch: p, subjects });
  side.channel('y');
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  const before = d.written('persub');
  h.to(first, 40, 100);
  const write = d.device.queue.writeBuffer;
  let fail = true;
  vi.spyOn(d.device.queue, 'writeBuffer').mockImplementation((buffer, offset, data) => {
    if (fail && (buffer as { label?: string }).label === 'persub') {
      fail = false;
      throw new Error('mirror upload failed');
    }
    write(buffer, offset, data);
  });
  m.sync(100);
  expect(() => side.channel('y')).toThrow('mirror upload failed');
  expect(side.channel('y')).not.toBeNull();
  expect(d.written('persub')).not.toEqual(before);
});

it.each([false, true])(
  'reads across control frames with an intervening failure: %s',
  async (fails) => {
    const { fake, m, side, cells } = await folding();
    let unavailable = false;
    side.subjects(cells, () => {
      if (unavailable) throw new Error('fields unavailable');
      return {};
    });
    const first = side.read('y');
    await fake.settle();
    expect((await first)?.values[0]).toBe(1);
    m.touch();
    unavailable = fails;
    if (fails) expect(() => side.channel('y')).toThrow('fields unavailable');
    else expect(side.channel('y')).not.toBeNull();
    m.touch();
    unavailable = false;
    if (!fails) expect(side.channel('y')).not.toBeNull();
    const next = side.read('y');
    await fake.settle();
    expect((await next)?.values[0]).toBe(2);
  },
);

it('discards a readback source after a backward seek and branch', async () => {
  const fake = fakeDevice();
  fake.onDispatch((out, serial) => out.fill(serial));
  const m = mix<C, P>(kit({ y: sum(), z: sum() }), {
    engine: gpu(fake),
    history: { ms: 1000, tape },
  });
  const cells = [{ x: 0 }];
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(0);
  const voice = m.cue({ patch: wave, loop: true, subjects: cells });
  side.channel('y');
  await side.ready;
  for (let at = 10; at <= 100; at += 10) m.sync(at);
  const old = side.read('y');
  await fake.settle();
  expect((await old)?.values[0]).toBe(1);
  m.seek(20);
  voice.weight = 0.5;
  for (const at of [110, 120, 130]) m.sync(at);
  const current = side.read('y');
  await fake.settle();
  expect((await current)?.values[0]).toBe(2);
});

it('shares bounded staging across repeated registrations with maps pending', async () => {
  const { fake, m, side } = await folding();
  const reads = [];
  let list: C[] = [];
  for (let x = 0; x < 12; x++) {
    list = [{ x }];
    side.subjects(list, () => ({}));
    m.touch();
    reads.push(side.read('y'));
  }
  expect(fake.made('readback')).toBe(3);
  // Let the first maps settle, then the shared deferred copy.
  await fake.settle();
  await fake.settle();
  const results = await Promise.all(reads);
  expect(results.every((read) => read !== null)).toBe(true);
  expect(results[3]).toBe(results[11]);
  expect(results[11]?.subjects).toEqual(list);
});

it('keeps the last completed fold reasons if replacement fields throw', async () => {
  const { m, side, cells } = await folding();
  let fails = false;
  side.subjects(cells, () => {
    if (fails) throw new Error('fields unavailable');
    return {};
  });
  m.cue({
    patch: patch<C, P>(10, () => ({ z: 1 }), { writes: ['z'] }),
  });
  expect(side.channel('y')).not.toBeNull();
  const previous = side.reasons();
  expect(previous.some((reason) => reason.channels.includes('z'))).toBe(true);
  fails = true;
  m.sync(20);
  m.touch();
  expect(() => side.channel('y')).toThrow('fields unavailable');
  expect(side.reasons()).toBe(previous);
});

it.each([false, true])(
  'reads after a same-frame failure with a successful retry %s',
  async (retry) => {
    const fake = fakeDevice();
    fake.onDispatch((out, serial) => out.fill(serial));
    const m = mix<C, P>(kit<P>({ y: sum(), z: sum() }), { engine: gpu(fake) });
    const side = gpuOf(m);
    let fails = false;
    const changed = input(() => 1);
    side.subjects([{ x: 0 }], () => ({}));
    m.sync(0);
    m.cue({
      patch: wave,
      loop: true,
      weight: input(() => {
        if (fails) throw new Error('weight unavailable');
        return 1;
      }),
    });
    try {
      side.channel('y');
      await side.ready;
      expect(side.channel('y')).not.toBeNull();
      fails = true;
      changed.touch();
      expect(await side.read('y')).toBeNull();
      fails = false;
      if (retry) expect(side.channel('y')).not.toBeNull();
      m.sync(16);
      const pending = side.read('y');
      await fake.settle();
      expect((await pending)?.values).toEqual(new Float32Array([2]));
    } finally {
      m.close();
    }
  },
);
