import { describe, expect, it, vi } from 'vitest';
import { Col } from '../../../src/gpu/columns.js';
import { gpu, gpuOf, mixerOf } from '../../../src/gpu/engine.js';
import { MAX_ROLES } from '../../../src/gpu/kernel.js';
import { Reasons } from '../../../src/gpu/reasons.js';
import { shaderPatch } from '../../../src/gpu/shader-patch.js';
import type { GpuDevice } from '../../../src/gpu/webgpu.js';
import { keys, kit, level, mix, patch, slew, spring, sum, tween } from '../../../src/index.js';
import { motionOf } from '../../../src/values/motion/motion.js';
import { fakeDevice } from '../../gpu-device.js';

interface C {
  x: number;
}
interface P {
  y: number;
}
const wave = shaderPatch<C, P>(1000, {
  wgsl: 'out.y = phase;',
  at: (phase, c) => ({ y: phase + c.x }),
  writes: ['y'],
});
/** A device whose every call throws: a mix that never asks for a channel must not touch it. */
const untouched = new Proxy(
  { lost: new Promise(() => {}) },
  {
    get(target, key) {
      if (key === 'lost') return target.lost;
      if (key === 'then') return undefined;
      throw new Error(`the device was asked for ${String(key)}`);
    },
  },
) as unknown as GpuDevice;

/** The fake device, read as these tests count dispatches and the last data written to a buffer. */
function stub() {
  const d = fakeDevice();
  const dispatched = () => d.log.filter((l) => l === 'dispatch').length;
  return { device: d.device, destroyed: d.destroyed, lose: d.lose, dispatched, write: d.written };
}

/** A gpu mix folding a staggered spring that fades in, so the side has a mirror and a timing block. */
async function folding(device: GpuDevice) {
  const cells = Array.from({ length: 8 }, (_, x) => ({ x }));
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device }) });
  m.sync(0);
  const s = spring<C, P>('y', { to: (c) => c.x });
  const h = m.cue({ patch: s, subjects: cells, stagger: (c) => c.x * 100, fade: { in: 300 } });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(16);
  expect(side.channel('y')).not.toBeNull();
  const motions = motionOf<C>(s);
  expect(motions?.listener).not.toBeNull();
  expect(mixerOf(m).reorigined).not.toBeNull();
  return { m, s, h, side, cells, motions };
}

describe('gpu engine', () => {
  it('destroys its buffers and lets go of the patch and the clock on close', async () => {
    const d = stub();
    const { m, s, h, side, cells, motions } = await folding(d.device);
    m.close();
    expect(d.destroyed.sort()).toEqual([
      'frame',
      'out',
      'persub',
      'subjects',
      'table',
      'twins',
      'values',
    ]);
    expect(side.channel('y')).toBeNull();
    expect(gpuOf(m)).toBe(side);
    // Nothing of the side hears the patch or the clock now.
    expect(motions?.listener).toBeNull();
    s.to(cells[1] as C, 5);
    expect(mixerOf(m).reorigined).toBeNull();
    h.rate = 2;
    expect(mixerOf(m).reorigined).toBeNull();
    expect(mixerOf(m).unheld).toBeNull();
    expect(mixerOf(m).unmet).toBeNull();
    expect(mixerOf(m).unseen).toBeNull();
    expect(mixerOf(m).folds).toBeNull();
  });

  it('folds nothing again while the mix stands still, and folds at the first change', async () => {
    const d = stub();
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    const s = spring<C, P>('y', { to: (c) => c.x });
    m.cue({ patch: s, subjects: cells });
    const h = m.cue({ patch: wave, subjects: cells, loop: 1, freeze: 'after' });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    await side.ready;
    const folds = (t: number) => {
      const was = d.dispatched();
      m.sync(t);
      expect(side.channel('y')).not.toBeNull();
      return d.dispatched() - was;
    };
    for (let t = 16; t < 1000; t += 16) expect(folds(t)).toBe(1);
    for (let t = 1000; t < 1100; t += 16) folds(t);
    for (let t = 1100; t < 1300; t += 16) expect(folds(t)).toBe(0);
    s.to(cells[0] as C, 4);
    expect(folds(1300)).toBe(1);
    expect(folds(1316)).toBe(1);
    for (let t = 1332; t < 4000; t += 16) folds(t);
    expect(folds(4000)).toBe(0);
    h.weight = 0.5;
    expect(folds(4016)).toBe(1);
    folds(4032);
    expect(folds(4048)).toBe(0);
    const was = d.dispatched();
    void side.read('y');
    expect(d.dispatched()).toBe(was + 1);
  });

  it('reads inert false while an owned or staggered motion it alone folds may move', async () => {
    const d = stub();
    const cells = [{ x: 0 }, { x: 1 }];
    const made = (owned: boolean) => {
      const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
      m.sync(0);
      const s = spring<C, P>('y', { to: (c) => c.x });
      const owner = owned ? m.owns({}) : undefined;
      m.cue({ patch: s, ...(owner ? { owner, subjects: cells } : { stagger: (c) => c.x * 100 }) });
      gpuOf(m).subjects(cells, () => ({}));
      return m;
    };
    for (const owned of [true, false]) {
      const m = made(owned);
      for (let t = 16; t < 5000; t += 16) m.sync(t);
      expect(m.inert).toBe(false);
      m.close();
      // With the engine closed, the CPU reads it as the stock mixer would.
      expect(mixerOf(m).unseen).toBeNull();
    }
  });

  it('keeps a motion it alone folds moving until every subject lands, in production', async () => {
    // Development's twin check probes the CPU, which production never does.
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const d = stub();
      const cells = [{ x: 0 }, { x: 1 }];
      const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
      m.sync(0);
      const s = tween<C, P>('y', { from: 0, to: (c) => c.x, ms: 100 });
      const h = m.cue({ patch: s, subjects: cells });
      const side = gpuOf(m);
      side.subjects(cells, () => ({}));
      m.sync(16);
      expect(h.landed).toBe(false);
      expect(h.landsIn).toBe(84);
      expect(m.inert).toBe(false);
      side.channel('y');
      await side.ready;
      const folds = (t: number) => {
        const was = d.dispatched();
        m.sync(t);
        expect(side.channel('y')).not.toBeNull();
        return d.dispatched() - was;
      };
      for (const t of [32, 48, 64, 80]) {
        expect(folds(t)).toBe(1);
        expect(h.landed).toBe(false);
        expect(h.landsIn).toBe(100 - t);
        expect(m.inert).toBe(false);
      }
      expect(motionOf<C>(s)?.known(cells[1] as C)).toBeUndefined();
      folds(100);
      expect(h.landed).toBe(true);
      expect(h.landsIn).toBe(0);
      expect(m.inert).toBe(true);
      expect(folds(116)).toBe(0);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('lets go of the patch and the clock, and destroys nothing, when the device is lost', async () => {
    const d = stub();
    const { m, side, motions } = await folding(d.device);
    d.lose();
    await d.device.lost;
    await expect(side.ready).rejects.toThrow(/device was lost/);
    expect(d.destroyed).toEqual([]);
    expect(side.channel('y')).toBeNull();
    expect(motions?.listener).toBeNull();
    expect(mixerOf(m).reorigined).toBeNull();
    expect(mixerOf(m).unheld).toBeNull();
    expect(mixerOf(m).unmet).toBeNull();
  });

  it('drops a twin check whose map a lost device refuses, rejecting nothing unhandled', async () => {
    const d = fakeDevice();
    const seen: unknown[] = [];
    const hear = (e: unknown) => seen.push(e);
    process.on('unhandledRejection', hear);
    try {
      // The first fold of a runner maps a sample back to check against the CPU.
      await folding(d.device);
      expect(d.log).toContain('map twins');
      d.refuse();
      await new Promise((r) => setTimeout(r, 0));
    } finally {
      process.off('unhandledRejection', hear);
    }
    expect(seen).toEqual([]);
  });

  it("times a change as the CPU's record would, once a fold has met the voice", async () => {
    const d = stub();
    const cells = Array.from({ length: 4 }, (_, x) => ({ x }));
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    const s = spring<C, P>('y', { to: (c) => c.x });
    // Weight 0 under its owner, so no read commits a change and only its stamp shows.
    const owner = m.owns({ weight: 0 });
    const named = [cells[0], cells[1], cells[3]] as C[];
    m.cue({ patch: s, owner, subjects: named, stagger: (c) => c.x * 100 });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    const at = (c: C) => {
      const motions = motionOf<C>(s);
      const list = motions?.pending?.[motions.known(c) as number];
      return list?.[0]?.at;
    };
    // No fold has met it, as no probe has on the CPU.
    s.to(cells[0] as C, 5);
    expect(at(cells[0] as C)).toBeUndefined();
    side.channel('y');
    await side.ready;
    m.sync(150);
    side.channel('y');
    for (const c of cells) s.to(c, 5);
    expect(cells.map(at)).toEqual([150, 50, undefined, undefined]);
  });

  it('folds again after a level is set between syncs', async () => {
    const d = stub();
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    const lvl = level<C>(0.5);
    m.cue({ patch: wave, subjects: cells, loop: true, weight: lvl });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    await side.ready;
    side.channel('y');
    side.channel('y');
    expect(d.dispatched()).toBe(1);
    lvl.set(0.25);
    side.channel('y');
    expect(d.dispatched()).toBe(2);
    expect(d.write('table')?.[Col.WEIGHT]).toBe(0.25);
    side.channel('y');
    expect(d.dispatched()).toBe(2);
  });

  it("writes each subject's weight read after the other per-subject data", async () => {
    const d = stub();
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    m.cue({ patch: wave, subjects: cells, loop: true, weight: (c) => c.x + 0.5 });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    await side.ready;
    m.sync(16);
    expect(side.channel('y')).not.toBeNull();
    expect(Array.from(d.write('persub') ?? [])).toEqual([0.5, 1.5]);
    expect(new Uint32Array((d.write('table') as Float32Array).buffer)[Col.WEIGHTS]).toBe(0);
  });

  it('marks no voice met in a frame with more roles than it folds', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = stub();
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    for (let r = 0; r <= MAX_ROLES; r++)
      m.cue({ patch: wave, subjects: cells, loop: true, role: `r${r}` });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    await side.ready;
    m.sync(16);
    expect(side.channel('y')).toBeNull();
    expect(d.dispatched()).toBe(0);
    const mixer = mixerOf(m);
    const unheld = mixer.unheld as NonNullable<typeof mixer.unheld>;
    for (const v of mixer.cued) expect(unheld(v, cells[0] as C)).toBeUndefined();
    warn.mockRestore();
  });

  it('keeps a voice weighted by a slew on the CPU from its first frame, unprobed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = stub();
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    m.cue({ patch: wave, subjects: cells, loop: true, weight: slew((c) => c.x, { riseMs: 100 }) });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    expect(side.channel('y')).toBeNull();
    await side.ready;
    m.sync(16);
    expect(side.channel('y')).toBeNull();
    expect(d.dispatched()).toBe(0);
    expect(warn).toHaveBeenCalledWith(
      "blits: y: its weight signal keeps state for each subject, which only the CPU's records hold, so the gpu engine leaves it on the CPU",
    );
    warn.mockRestore();
  });

  it('plays on the CPU as mixer does while nothing asks for a channel', () => {
    const cells = [{ x: 0 }, { x: 1 }];
    const g = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: untouched }) });
    const c = mix<C, P>(kit<P>({ y: sum() }));
    for (const m of [g, c]) {
      m.sync(0);
      m.cue({ patch: wave, subjects: cells, loop: true });
      m.sync(250);
    }
    for (const s of cells) expect(g.probe(s).y).toBe(c.probe(s).y);
  });

  it('waits on a compiling kernel without starting the fold again at each call', async () => {
    const d = fakeDevice({ compile: 'held' });
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    const s = spring<C, P>('y', { to: (c) => c.x });
    m.cue({ patch: s, subjects: cells });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    d.compiled();
    await side.ready;
    m.sync(16);
    expect(side.channel('y')).not.toBeNull();
    m.cue({ patch: keys<C, P>(0, [{ at: 0, delta: { y: 1 } }]), subjects: cells });
    expect(side.channel('y')).toBeNull();
    s.to(cells[0] as C, 5);
    const note = vi.spyOn(Reasons.prototype, 'note');
    side.channel('y');
    side.channel('y');
    side.channel('y');
    expect(note.mock.calls.length).toBeLessThanOrEqual(1);
    note.mockRestore();
    d.compiled();
    await side.ready;
    expect(side.channel('y')).not.toBeNull();
  });

  it('warns once where two voices on one mix fold one motion patch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = stub();
    const cells = [{ x: 0 }, { x: 1 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    const s = spring<C, P>('y', { to: (c) => c.x });
    m.cue({ patch: s, subjects: cells });
    m.cue({ patch: s, subjects: cells, weight: 0.5 });
    const side = gpuOf(m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    await side.ready;
    for (const t of [16, 32, 48]) {
      m.sync(t);
      side.channel('y');
    }
    const shared = warn.mock.calls.filter(([w]) => /folded by two voices at once/.test(String(w)));
    expect(shared).toHaveLength(1);
    warn.mockRestore();
  });

  it('folds a subject list growing each frame on the one kernel', async () => {
    const d = fakeDevice();
    const builds = vi.spyOn(d.device, 'createComputePipelineAsync');
    const cells = [{ x: 0 }];
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    m.sync(0);
    m.cue({ patch: wave, loop: true });
    const side = gpuOf(m);
    for (let t = 16; t <= 320; t += 16) {
      side.subjects([...cells], () => ({}));
      m.sync(t);
      side.channel('y');
      await side.ready;
      expect(side.channel('y')).not.toBeNull();
      cells.push({ x: cells.length });
    }
    expect(builds).toHaveBeenCalledTimes(1);
  });

  it('gives no channel before any subject is registered', () => {
    const g = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: untouched }) });
    g.sync(0);
    expect(gpuOf(g).channel('y')).toBeNull();
  });

  it('refuses gpuOf for a mix another engine made', () => {
    expect(() => gpuOf(mix<C, P>(kit<P>({ y: sum() })))).toThrow(/gpu engine/);
  });
});

it('detaches a retired motion even when a CPU patch prevents all GPU folding', async () => {
  const { m, h, side, motions } = await folding(fakeDevice().device);
  m.cue({ patch: patch<C, P>(1000, () => ({ y: 1 }), { writes: ['y'] }) });
  h.fade({ over: 0 });
  m.sync(32);
  expect(side.channel('y')).toBeNull();
  expect(motions?.listener).toBeNull();
});

it('initializes motion rows only for subjects reached by the voice', async () => {
  const from = vi.fn((c: C) => {
    if (c.x < 0) throw new Error('excluded subject');
    return c.x;
  });
  const m = mix<C, P>(kit({ y: sum() }), { engine: gpu({ device: fakeDevice().device }) });
  const side = gpuOf(m);
  side.subjects([{ x: 1 }, { x: -1 }], () => ({}));
  m.sync(0);
  m.cue({ patch: spring<C, P>('y', { from, to: 10 }), target: (c) => c.x >= 0 });
  side.channel('y');
  await side.ready;
  expect(side.channel('y')).not.toBeNull();
  expect(from).toHaveBeenCalledTimes(1);
});

it('writes zero for an absent field inherited from Object.prototype', async () => {
  const d = fakeDevice();
  const m = mix<C, P>(kit({ y: sum() }), { engine: gpu({ device: d.device }) });
  const side = gpuOf(m);
  side.subjects([{ x: 0 }], () => ({}));
  m.sync(0);
  m.cue({
    patch: shaderPatch<C, P>(1000, {
      fields: { constructor: 'f32' as const },
      wgsl: 'out.y = subject.constructor;',
      at: () => ({ y: 0 }),
      writes: ['y'],
    }),
  });
  side.channel('y');
  await side.ready;
  side.channel('y');
  expect(Array.from(d.written('subjects') ?? [])).toEqual([0]);
});

it('leaves no watch on a motion whose first row fails to initialize', async () => {
  const m = mix<C, P>(kit({ y: sum() }), { engine: gpu({ device: fakeDevice().device }) });
  const side = gpuOf(m);
  side.subjects([{ x: 1 }], () => ({}));
  m.sync(0);
  const s = spring<C, P>('y', {
    from: () => {
      throw new Error('bad initial value');
    },
    to: 10,
  });
  m.cue({ patch: s });
  side.channel('y');
  await side.ready;
  expect(() => side.channel('y')).toThrow('bad initial value');
  expect(motionOf<C>(s)?.listener).toBeNull();
});

it('forgets prepared primitive IDs removed from a GPU registration', async () => {
  const m = mix<string, P>(kit({ y: sum() }), { engine: gpu(fakeDevice()) });
  const p = spring<string, P>('y', { from: 0, to: 1 });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({ patch: p });
  side.subjects(['a', 'b'], () => ({}));
  side.channel('y');
  await side.ready;
  side.channel('y');
  const motion = motionOf<string>(p);
  expect(motion?.firsts?.has('a')).toBe(true);
  expect(motion?.firsts?.has('b')).toBe(true);
  side.subjects(['b', 'c'], () => ({}));
  expect(motion?.firsts?.has('a')).toBe(false);
  expect(motion?.firsts?.has('b')).toBe(true);
  side.close();
  expect(motion?.firsts?.has('b')).toBe(false);
});

it('forecasts a GPU registration whose motion already numbered the subject on CPU', () => {
  const a = { x: 1 };
  const channels = kit<P>({ y: sum() });
  const cpu = mix<C, P>(channels);
  const m = mix<C, P>(channels, { engine: gpu({ device: stub().device }) });
  const s = tween<C, P>('y', { from: 0, to: (c) => c.x, ms: 100 });
  cpu.cue({ patch: s });
  cpu.sync(0);
  cpu.probe(a);
  expect(motionOf<C>(s)?.known(a)).toBeDefined();
  const h = m.cue({ patch: s });
  gpuOf(m).subjects([a], () => ({}));
  m.sync(0);
  m.sync(16);
  expect(h.landsIn).toBe(84);
  m.sync(100);
  expect(h.landed).toBe(true);
});
