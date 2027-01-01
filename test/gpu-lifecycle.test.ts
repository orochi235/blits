import { createHistory } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { watched } from '../src/engine/mix/debug/watch.js';
import { Buffers } from '../src/gpu/buffers.js';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { Usage } from '../src/gpu/webgpu.js';
import {
  color,
  input,
  keys,
  kit,
  mix,
  overlay,
  patch,
  spring,
  sum,
  transport,
  tween,
} from '../src/index.js';
import { motionOf } from '../src/values/motion/motion.js';
import { fakeDevice } from './gpu-device.js';

const K = kit<{ x: number }>({ x: sum() });

it('allocates an aligned buffer that fits both device limits', () => {
  const fake = fakeDevice();
  Object.assign(fake.device, { limits: { maxBufferSize: 49, maxStorageBufferBindingSize: 55 } });
  const buffers = new Buffers(fake.device);
  const usage = Usage.STORAGE | Usage.COPY_DST;
  const buffer = buffers.sized('table', 36, usage);
  expect(buffer.size).toBe(48);
  expect(() => buffers.sized('table', 52, usage)).toThrow(/GPU limit/);
  expect(buffers.of('table')).toBe(buffer);
  expect(fake.destroyed).toEqual([]);
});

it('keeps the channel on the CPU when its bytes exceed the allocation limit', () => {
  const fake = fakeDevice();
  Object.assign(fake.device, { limits: { maxBufferSize: 32, maxStorageBufferBindingSize: 128 } });
  const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  m.sync(0);
  side.subjects(
    Array.from({ length: 9 }, () => ({})),
    () => ({}),
  );
  expect(side.channel('x')).toBeNull();
  expect(fake.made('out')).toBe(0);
  expect(side.reasons()[0]?.why).toContain('output buffer');
  m.close();
});

for (const loss of [false, true]) {
  it(`releases the uploaded list and reads a prototype getter ${loss ? 'after device loss' : 'after replacing the list'}`, async () => {
    class Subject {
      [key: string]: number;
      readonly rawX = 12;
      get x() {
        return this.rawX;
      }
    }
    const fake = fakeDevice();
    const m = mix<Subject, { x: number }>(K, { engine: gpu(fake) });
    m.sync(0);
    m.cue({
      patch: shaderPatch<Subject, { x: number }>(1000, {
        fields: { x: 'f32' },
        wgsl: 'out.x = subject.x;',
        writes: ['x'],
        at: (_phase, subject) => ({ x: subject.x }),
      }),
    });
    const side = gpuOf(m);
    side.subjects([new Subject()], (subject) => subject);
    side.channel('x');
    await side.ready;
    expect(side.channel('x')).not.toBeNull();
    expect(fake.written('subjects')).toEqual(Float32Array.of(12));
    const { buffers, kernels } = side as unknown as {
      buffers: Pick<Buffers, 'of'> & { uploaded: unknown; group: unknown };
      kernels: { built: Map<string, unknown> };
    };
    expect(buffers.uploaded).not.toBeNull();
    if (loss) {
      fake.lose();
      await fake.device.lost;
      expect(buffers.group).toBeNull();
      expect(buffers.of('out')).toBeUndefined();
      expect(kernels.built.size).toBe(0);
      expect(fake.destroyed).toEqual([]);
    } else side.subjects([], () => ({}));
    expect(buffers.uploaded).toBeNull();
    expect(side.channel('x')).toBeNull();
    m.close();
  });
}

it('exposes the GPU side to a registry listener that closes the mix immediately', async () => {
  const fake = fakeDevice();
  let duringAdd: unknown;
  const stop = watched().on((change) => {
    if (change.kind !== 'add' || change.entry.name !== 'close gpu on add') return;
    duringAdd = gpuOf(change.entry.mix);
    change.entry.mix.close();
  });
  try {
    const m = mix<object, { x: number }>(K, { name: 'close gpu on add', engine: gpu(fake) });
    expect(gpuOf(m)).toBe(duringAdd);
    expect(
      watched()
        .entries()
        .some((e) => e.name === 'close gpu on add'),
    ).toBe(false);
    expect(await gpuOf(m).read('x')).toBeNull();
  } finally {
    stop();
  }
});

it('keeps the GPU side after a close refused inside a CPU read', async () => {
  const fake = fakeDevice();
  const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
  const subject = {};
  const side = gpuOf(m);
  m.sync(0);
  m.cue({
    patch: patch<object, { x: number }>(
      0,
      () => {
        expect(() => m.close()).toThrow(/close/);
        return { x: 42 };
      },
      { writes: ['x'] },
    ),
  });
  expect(m.probe(subject).x).toBe(42);
  expect(gpuOf(m)).toBe(side);
  expect(
    watched()
      .entries()
      .some((entry) => Object.is(entry.mix, m)),
  ).toBe(true);
  m.close();
  expect(await gpuOf(m).read('x')).toBeNull();
});

it('stops before uploading or dispatching if a subject field callback closes the GPU side', async () => {
  const fake = fakeDevice();
  const m = mix<{ x: number }, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({
    patch: shaderPatch<{ x: number }, { x: number }>(1000, {
      fields: { x: 'f32' },
      wgsl: 'out.x = subject.x;',
      writes: ['x'],
      at: (_phase, subject) => ({ x: subject.x }),
    }),
  });
  side.subjects([{ x: 1 }], (subject) => {
    side.close();
    return subject;
  });
  side.channel('x');
  await side.ready;
  expect(side.channel('x')).toBeNull();
  expect(fake.made('subjects')).toBe(0);
  expect(fake.made('out')).toBe(0);
  expect(fake.log).not.toContain('dispatch');
  m.close();
});

it('clears readiness for an empty subject list during compilation', async () => {
  const fake = fakeDevice({ compile: 'held' });
  const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  m.sync(0);
  side.subjects([{}], () => ({}));
  expect(side.channel('x')).toBeNull();
  const previous = side.ready;
  side.subjects([], () => ({}));
  expect(side.channel('x')).toBeNull();
  expect(side.ready).not.toBe(previous);
  await expect(side.ready).resolves.toBeUndefined();
  m.close();
});

it('releases staged stagger codes without destroying them on device loss', async () => {
  const fake = fakeDevice();
  const subjects = Array.from({ length: 33_000 }, (_, index) => ({ index }));
  const m = mix<{ index: number }, { x: number }>(K, { engine: gpu(fake) });
  m.sync(0);
  gpuOf(m).subjects(subjects, () => ({}));
  m.cue({
    patch: keys(1000, [{ at: 0, delta: { x: 1 } }]),
    subjects,
    stagger: (s) => s.index % 4,
  });
  expect(fake.made('codes')).toBeGreaterThan(0);
  fake.lose();
  await fake.device.lost;
  expect(fake.destroyed).toEqual([]);
  m.close();
  expect(fake.destroyed).toEqual([]);
});

it('refuses mix changes inside GPU weight signals', () => {
  const fake = fakeDevice({ compile: 'held' });
  const subject = {};
  const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({
    patch: shaderPatch(1000, { wgsl: 'out.x = 1.0;', at: () => ({ x: 1 }), writes: ['x'] }),
    weight: (s) => {
      m.touch(s);
      return 1;
    },
  });
  side.subjects([subject], () => ({}));
  expect(() => side.channel('x')).toThrow(/cannot touch.*inside/);
  expect(() => m.touch(subject)).not.toThrow();
  m.close();
});

it('counts a GPU signal’s first sample from its start after waiting for a kernel', async () => {
  const fake = fakeDevice({ compile: 'held' });
  const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  const reads: number[] = [];
  m.sync(0);
  m.cue({
    patch: shaderPatch(1000, { wgsl: 'out.x = 1.0;', at: () => ({ x: 1 }), writes: ['x'] }),
    weight: (_subject, setting) => {
      reads.push(setting.dt);
      return 1;
    },
  });
  side.subjects([{}], () => ({}));
  for (const t of [10, 20, 30]) {
    m.sync(t);
    expect(side.channel('x')).toBeNull();
  }
  fake.compiled();
  await side.ready;
  m.sync(40);
  reads.length = 0;
  expect(side.channel('x')).not.toBeNull();
  expect(reads[0]).toBe(40);
  m.close();
});

it('uses a CPU meeting made while a first GPU fold waits for compilation', async () => {
  const fake = fakeDevice({ compile: 'held' });
  const m = mix<{ enabled: boolean }, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  const subject = { enabled: false };
  m.sync(0);
  m.cue({
    patch: shaderPatch(1000, { wgsl: 'out.x = 1.0;', at: () => ({ x: 1 }), writes: ['x'] }),
    target: (s) => s.enabled,
  });
  side.subjects([subject], () => ({}));
  expect(side.channel('x')).toBeNull();
  subject.enabled = true;
  expect(m.probe(subject).x).toBe(1);
  m.sync(16);
  fake.compiled();
  await side.ready;
  expect(side.channel('x')).not.toBeNull();
  const raw = m as unknown as import('../src/engine/mix/mixer.js').Mixer<
    typeof subject,
    { x: number }
  >;
  expect(raw.cued[0]?.asked?.reaches(subject)).toBe(true);
  m.close();
});

it('stages large named timing codes only for eligible voices and releases them with the list', () => {
  const fake = fakeDevice();
  const list = Array.from({ length: 33_000 }, (_, i) => i);
  const stagger = (i: number) => i % 4;
  const m = mix<number, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  m.sync(0);
  const stock = keys<number, { x: number }>(100, [{ at: 0, delta: { x: 1 } }]);
  m.cue({ patch: stock, subjects: list, stagger });
  expect(fake.made('codes')).toBe(0);
  side.subjects(list, () => ({}));
  m.cue({
    patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: list,
    stagger,
  });
  expect(fake.made('codes')).toBe(0);
  m.cue({ patch: stock, subjects: list, stagger });
  expect(fake.made('codes')).toBe(1);
  side.subjects([], () => ({}));
  expect(fake.destroyed).toContain('codes');
  side.close();
  m.close();
});

it('releases the stagger codes of a voice whose cue the tape no longer reaches', () => {
  const fake = fakeDevice();
  const list = Array.from({ length: 33_000 }, (_, i) => i);
  const m = mix<number, { x: number }>(K, {
    engine: gpu(fake),
    history: { ms: 10_000, tape: createHistory },
  });
  gpuOf(m).subjects(list, () => ({}));
  const cue = () => {
    const stock = keys<number, { x: number }>(100, [{ at: 0, delta: { x: 1 } }]);
    m.cue({ patch: stock, subjects: list, stagger: (i) => i % 4 });
  };
  let host = 0;
  m.sync(host);
  for (const at of [30, 20, 10]) {
    // Each cue comes before the one parked ahead of it, so the tape branches there.
    host += at;
    m.sync(host);
    cue();
    host += 10;
    m.sync(host);
    m.seek(0);
  }
  // Parked with its cue still ahead, the last keeps its codes; those branched away from do not.
  expect(fake.made('codes') - fake.destroyed.filter((name) => name === 'codes').length).toBe(1);
  m.close();
});

it('releases the stagger codes of a voice that ends while no channel folds', () => {
  const fake = fakeDevice();
  const list = Array.from({ length: 33_000 }, (_, i) => i);
  const m = mix<number, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  side.subjects(list, () => ({}));
  m.sync(0);
  const stock = keys<number, { x: number }>(100, [{ at: 0, delta: { x: 1 } }]);
  m.cue({ patch: stock, subjects: list, stagger: (i) => i % 4, loop: false });
  m.cue({ patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }) });
  m.sync(16);
  expect(side.channel('x')).toBeNull();
  expect(fake.destroyed).not.toContain('codes');
  m.sync(300);
  expect(fake.destroyed).toContain('codes');
  expect(side.channel('x')).toBeNull();
  m.close();
});

for (const where of ["a spring's from", "a due retarget's ms", "a hosted shader's at"])
  it(`leaves nothing made or held behind where ${where} closes the side inside a fold`, async () => {
    const fake = fakeDevice({ compile: 'held' });
    const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
    const side = gpuOf(m);
    const cell = {};
    let close = false;
    const closes = <T>(value: T): T => {
      if (close) side.close();
      return value;
    };
    const s = spring<object, { x: number }>('x', { from: () => closes(0), to: 1 });
    const t = tween<object, { x: number }>('x', { from: 0, to: 1, ms: () => closes(500) });
    side.subjects([cell], () => ({}));
    m.sync(0);
    const first = where.includes('ms') ? t : spring<object, { x: number }>('x', { to: 1 });
    m.cue({ patch: first });
    side.channel('x');
    fake.compiled();
    await side.ready;
    expect(side.channel('x')).not.toBeNull();
    if (where.includes('ms')) t.to(cell, 5);
    else if (where.includes('from')) m.cue({ patch: s });
    else
      m.cue({
        patch: shaderPatch<object, { x: number }>(1000, {
          wgsl: 'out.x = 1.0;',
          at: () => closes({ x: 1 }),
          writes: ['x'],
        }),
      });
    const logged = fake.log.length;
    close = true;
    m.sync(16);
    expect(side.channel('x')).toBeNull();
    expect(fake.log.slice(logged).filter((l) => /dispatch|submit|write/.test(l))).toEqual([]);
    const { hosted, buffers } = side as unknown as {
      hosted: { placed: unknown[]; length: number };
      buffers: Pick<Buffers, 'of'>;
    };
    expect([hosted.placed.length, hosted.length]).toEqual([0, 0]);
    expect(buffers.of('out')).toBeUndefined();
    for (const p of [s, t, first]) expect(motionOf(p)?.listener).toBeNull();
    m.close();
  });

it('returns a shared motion watch after a retarget throws and can fold again', async () => {
  const fake = fakeDevice({ compile: 'held' });
  const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  const cell = {};
  let fail = false;
  const patch = tween<object, { x: number }>('x', {
    from: 0,
    to: 1,
    ms: () => {
      if (fail) throw new Error('duration failed');
      return 500;
    },
  });
  side.subjects([cell], () => ({}));
  m.sync(0);
  m.cue({ patch });
  m.cue({ patch });
  side.channel('x');
  fake.compiled();
  await side.ready;
  expect(side.channel('x')).not.toBeNull();
  patch.to(cell, 5);
  fail = true;
  m.sync(16);
  expect(() => side.channel('x')).toThrow('duration failed');
  expect(motionOf(patch)?.listener).toBeNull();
  fail = false;
  expect(side.channel('x')).not.toBeNull();
  side.close();
  expect(motionOf(patch)?.listener).toBeNull();
  m.close();
});

it.each(['unregisters', 'has no eligible channels'])(
  'clears packed voice owners when a fold %s',
  async (how) => {
    const fake = fakeDevice({ compile: 'held' });
    const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
    const side = gpuOf(m);
    const cell = {};
    const fields = () => ({});
    const shader = shaderPatch<object, { x: number }, { value: number }>(100, {
      wgsl: 'out.x = params.value;',
      params: { value: 'f32' },
      at: (_u, _c, _s, p) => ({ x: p.value }),
      writes: ['x'],
    }).with({ value: 1 });
    const patchOnCpu = patch<object, { x: number }>(1000, () => ({ x: 2 }), { writes: ['x'] });
    side.subjects([cell], fields);
    m.sync(0);
    const voice = m.cue({ patch: shader });
    side.channel('x');
    fake.compiled();
    await side.ready;
    expect(side.channel('x')).not.toBeNull();
    const { regions } = side as unknown as { regions: { length: number } };
    expect(regions.length).toBeGreaterThan(0);
    if (how === 'unregisters') side.subjects([], fields);
    else {
      voice.fade({ over: 0 });
      const blocker = m.cue({
        patch: patchOnCpu,
      });
      m.sync(16);
      expect(side.channel('x')).toBeNull();
      blocker.fade({ over: 0 });
    }
    expect(regions.length).toBe(0);
    side.subjects([cell], fields);
    m.cue({ patch: shader });
    expect(side.channel('x')).not.toBeNull();
    expect(regions.length).toBeGreaterThan(0);
    m.close();
  },
);

it('keeps a shared first stretch until its last GPU registration leaves', async () => {
  const a = mix<object, { x: number }>(K, { engine: gpu(fakeDevice()) });
  const b = mix<object, { x: number }>(K, { engine: gpu(fakeDevice()) });
  const cell = {};
  const fields = () => ({});
  let calls = 0;
  const patch = spring<object, { x: number }>('x', { from: () => ++calls, to: 10 });
  for (const m of [a, b]) {
    const side = gpuOf(m);
    side.subjects([cell], fields);
    m.sync(0);
    m.cue({ patch });
    side.channel('x');
    await side.ready;
    expect(side.channel('x')).not.toBeNull();
  }
  expect(calls).toBe(1);
  gpuOf(a).subjects([], fields);
  expect(motionOf(patch)?.firsts?.has(cell)).toBe(true);
  b.sync(16);
  expect(gpuOf(b).channel('x')).not.toBeNull();
  expect(calls).toBe(1);
  b.close();
  expect(motionOf(patch)?.firsts?.has(cell)).not.toBe(true);
  a.close();
});

it('forgets first stretches cached before mirror construction threw', async () => {
  const m = mix<object, { x: number }>(K, { engine: gpu(fakeDevice()) });
  const side = gpuOf(m);
  const a = {};
  const b = {};
  const fields = () => ({});
  let calls = 0;
  const patch = spring<object, { x: number }>('x', {
    from: (subject) => {
      if (subject === b) throw new Error('initialization failed');
      return ++calls;
    },
    to: 10,
  });
  side.subjects([a, b], fields);
  m.sync(0);
  m.cue({ patch });
  side.channel('x');
  await side.ready;
  expect(() => side.channel('x')).toThrow('initialization failed');
  expect(calls).toBe(1);
  side.subjects([], fields);
  side.subjects([a], fields);
  expect(side.channel('x')).not.toBeNull();
  expect(calls).toBe(2);
  m.close();
});

it.each(['stagger', 'silence'])(
  'initializes a GPU motion when a subject first reads after %s',
  async (when) => {
    const fake = fakeDevice();
    const m = mix<{ x: number }, { x: number }>(K, { engine: gpu(fake) });
    const side = gpuOf(m);
    const a = { x: 0 };
    const b = { x: 10 };
    const starts: number[] = [];
    const patch = spring<{ x: number }, { x: number }>('x', {
      from: (subject) => {
        starts.push(subject.x);
        return subject.x;
      },
      to: 100,
    });
    side.subjects([a, b], () => ({}));
    m.sync(0);
    const voice = m.cue({
      patch,
      subjects: [a, b],
      ...(when === 'stagger'
        ? { stagger: (subject: { x: number }) => (subject === b ? 300 : 0) }
        : { weight: (subject: { x: number }) => (subject === b && b.x === 10 ? 0 : 1) }),
    });
    side.channel('x');
    await side.ready;
    expect(side.channel('x')).not.toBeNull();
    expect(starts).toEqual([0]);
    b.x = 40;
    m.sync(300);
    expect(side.channel('x')).not.toBeNull();
    expect(starts).toEqual([0, 40]);
    voice.seek(0);
    side.channel('x');
    expect(starts).toEqual([0, 40]);
    m.close();
  },
);

it('retains buffer usage flags when an equal-sized fold needs another flag', () => {
  const fake = fakeDevice();
  const buffers = new Buffers(fake.device);
  const create = vi.spyOn(fake.device, 'createBuffer');
  const plain = Usage.STORAGE | Usage.COPY_SRC;
  const first = buffers.sized('out', 16, plain);
  const second = buffers.sized('out', 16, Usage.COPY_DST);
  expect(second).not.toBe(first);
  expect(create).toHaveBeenLastCalledWith(
    expect.objectContaining({ usage: plain | Usage.COPY_DST }),
  );
  expect(buffers.sized('out', 16, plain)).toBe(second);
});

it.each([false, true])(
  'retires readiness when no channel can fold (rejected %s)',
  async (rejects) => {
    const fake = fakeDevice({ compile: 'held' });
    const rejection = new Error('invalid shader');
    if (rejects)
      fake.device.createComputePipelineAsync = async () => {
        throw rejection;
      };
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
    try {
      const side = gpuOf(m);
      m.sync(0);
      side.subjects([{}], () => ({}));
      expect(side.channel('x')).toBeNull();
      const previous = side.ready;
      if (rejects) await expect(previous).rejects.toBe(rejection);
      m.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }) });
      expect(side.channel('x')).toBeNull();
      expect(side.ready).not.toBe(previous);
      await expect(side.ready).resolves.toBeUndefined();
    } finally {
      fake.compiled();
      m.close();
      error.mockRestore();
    }
  },
);

it('closes GPU reads before notifying registry listeners', async () => {
  const fake = fakeDevice();
  const m = mix<object, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  m.sync(0);
  side.subjects([{}], () => ({}));
  side.channel('x');
  await side.ready;
  const channel = vi.fn(() => side.channel('x'));
  const read = vi.fn(() => side.read('x'));
  const stop = watched().on((event) => {
    if (event.kind !== 'gone') return;
    channel();
    read();
  });
  try {
    m.close();
    m.close();
    expect(channel).toHaveReturnedWith(null);
    expect(channel).toHaveBeenCalledTimes(1);
    await expect(read.mock.results[0]?.value).resolves.toBeNull();
    expect(fake.log).not.toContain('dispatch');
  } finally {
    stop();
  }
});

it.each([1, 2])(
  'rebuilds for a subject registration of length %s made inside a field callback',
  async (length) => {
    const fake = fakeDevice();
    const m = mix<{ x: number }, { x: number }>(K, { engine: gpu(fake) });
    const side = gpuOf(m);
    m.sync(0);
    m.cue({
      patch: shaderPatch<{ x: number }, { x: number }>(1000, {
        fields: { x: 'f32' },
        wgsl: 'out.x = subject.x;',
        at: (_, subject) => subject,
        writes: ['x'],
      }),
    });
    const next = Array.from({ length }, (_, i) => ({ x: 10 + i }));
    side.subjects([{ x: 1 }], (subject) => {
      side.subjects(next, (s) => s);
      return subject;
    });
    try {
      side.channel('x');
      await side.ready;
      expect(side.channel('x')).not.toBeNull();
      expect(fake.written('subjects')).toEqual(Float32Array.from(next, (s) => s.x));
      expect(fake.log.filter((line) => line === 'dispatch')).toHaveLength(1);
    } finally {
      m.close();
    }
  },
);

it('bounds registration rebuilds when a field callback asks for a channel again', async () => {
  const fake = fakeDevice();
  const m = mix<{ x: number }, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  const list = [{ x: 1 }];
  m.sync(0);
  m.cue({
    patch: shaderPatch<{ x: number }, { x: number }>(1000, {
      fields: { x: 'f32' },
      wgsl: 'out.x = subject.x;',
      at: (_, subject) => subject,
      writes: ['x'],
    }),
  });
  try {
    function replace(subject: { x: number }) {
      side.subjects(list, replace);
      expect(side.channel('x')).toBeNull();
      return subject;
    }
    side.subjects(list, replace);
    side.channel('x');
    await side.ready;
    expect(() => side.channel('x')).toThrow(/GPU subjects kept changing/);
    expect(fake.log).not.toContain('dispatch');
    side.subjects(list, (subject) => subject);
    expect(side.channel('x')).not.toBeNull();
  } finally {
    m.close();
  }
});

it.each([false, true])(
  'resets overflow on a writable output across an environment change (starts in production %s)',
  async (prod) => {
    vi.stubEnv('NODE_ENV', prod ? 'production' : 'development');
    const fake = fakeDevice();
    const create = vi.spyOn(fake.device, 'createBuffer');
    const m = mix<object, { c: number[] }>(kit({ c: color(overlay()) }), { engine: gpu(fake) });
    const checkOutputUsage = (writable: boolean) => {
      const out = create.mock.calls.filter(([desc]) => desc.label === 'blits gpu out').at(-1);
      expect(out).toBeDefined();
      expect(Boolean((out?.[0].usage ?? 0) & Usage.COPY_DST)).toBe(writable);
    };
    try {
      const side = gpuOf(m);
      m.sync(0);
      side.subjects([{}], () => ({}));
      side.channel('c');
      await side.ready;
      expect(side.channel('c')).not.toBeNull();
      checkOutputUsage(!prod);
      vi.stubEnv('NODE_ENV', prod ? 'development' : 'production');
      if (prod) {
        m.cue({
          patch: shaderPatch<object, { c: number[] }>(1000, {
            wgsl: 'out.c = array<f32, 4>(0.5, 0.0, 0.0, 1.0);',
            at: () => ({ c: [0.5, 0, 0, 1] }),
            writes: ['c'],
          }),
        });
        side.channel('c');
        await side.ready;
      } else
        side.subjects(
          Array.from({ length: 4 }, () => ({})),
          () => ({}),
        );
      expect(side.channel('c')).not.toBeNull();
      expect(fake.made('out')).toBe(2);
      checkOutputUsage(true);
    } finally {
      m.close();
      vi.unstubAllEnvs();
    }
  },
);

it('keeps the GPU side open when a sibling read prevents releasing a hold', async () => {
  const fake = fakeDevice();
  const t = transport();
  const m = mix<object, { x: number }>(K, { transport: t, engine: gpu(fake) });
  const sibling = mix<object, { x: number }>(K, { transport: t });
  sibling.close();
  t.sync(0);
  const entry = watched()
    .entries()
    .find((e) => e.mix === m);
  if (entry === undefined) throw new Error('missing mix in the registry');
  const hold = entry.hold();
  const cell = {};
  try {
    sibling.cue({
      patch: patch(
        1000,
        () => {
          expect(() => m.close()).toThrow(/free the hold/);
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
    });
    expect(sibling.probe(cell).x).toBe(1);
    const side = gpuOf(m);
    side.subjects([cell], () => ({}));
    side.channel('x');
    await side.ready;
    expect(side.channel('x')).not.toBeNull();
  } finally {
    hold.free();
    m.close();
  }
});

it('bounds pending GPU stack maps and preserves an overflow from a skipped fold', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const fake = fakeDevice();
  const m = mix<object, { c: number[] }>(kit({ c: color(overlay()) }), { engine: gpu(fake) });
  try {
    const side = gpuOf(m);
    const list = [{}];
    side.subjects(list, () => ({}));
    m.sync(0);
    side.channel('c');
    await side.ready;
    const first = side.channel('c');
    if (first === null) throw new Error('no ordered color output');
    fake.onDispatch((out, serial) => {
      if (serial === 2) new Uint32Array(out.buffer)[first.stride / 4] = 1;
    });
    for (let i = 0; i < 11; i++) {
      m.touch();
      expect(side.channel('c')).not.toBeNull();
    }
    expect(fake.made('stack warnings')).toBe(1);
    await fake.settle();
    expect(warn).not.toHaveBeenCalled();
    m.touch();
    side.channel('c');
    await fake.settle();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('layers left one off'));
  } finally {
    m.close();
    warn.mockRestore();
  }
});

it('handles a mapped range failure while reading GPU stack flags', async () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => {});
  const fake = fakeDevice();
  const create = fake.device.createBuffer.bind(fake.device);
  vi.spyOn(fake.device, 'createBuffer').mockImplementation((desc) => {
    const buffer = create(desc);
    if (desc.label === 'blits gpu stack warnings') {
      vi.spyOn(buffer, 'getMappedRange').mockImplementation(() => {
        throw new Error('flags unavailable');
      });
    }
    return buffer;
  });
  const m = mix<object, { c: number[] }>(kit({ c: color(overlay()) }), { engine: gpu(fake) });
  try {
    const side = gpuOf(m);
    side.subjects([{}], () => ({}));
    m.sync(0);
    side.channel('c');
    await side.ready;
    expect(side.channel('c')).not.toBeNull();
    await fake.settle();
    expect(report).toHaveBeenCalledWith(expect.stringContaining('flags unavailable'));
    expect(fake.destroyed).toContain('stack warnings');
  } finally {
    m.close();
    report.mockRestore();
  }
});

it.each([true, false])(
  'keeps only errors from the current field registration (%s)',
  async (replace) => {
    const fake = fakeDevice();
    const m = mix<{ x: number }, { x: number }>(K, { engine: gpu(fake) });
    const side = gpuOf(m);
    m.sync(0);
    m.cue({
      patch: shaderPatch<{ x: number }, { x: number }>(1000, {
        fields: { x: 'f32' },
        wgsl: 'out.x = subject.x;',
        at: (_, subject) => subject,
        writes: ['x'],
      }),
    });
    side.subjects([{ x: 1 }], () => {
      if (replace) side.subjects([{ x: 2 }], (s) => s);
      throw new Error('reading old fields');
    });
    try {
      side.channel('x');
      await side.ready;
      if (replace) {
        expect(side.channel('x')).not.toBeNull();
        expect(fake.written('subjects')).toEqual(Float32Array.of(2));
      } else {
        expect(() => side.channel('x')).toThrow('reading old fields');
      }
    } finally {
      m.close();
    }
  },
);

it.each(['relist', 'close', 'throw'] as const)(
  'releases a motion initializer’s abandoned subject after %s',
  async (action) => {
    const m = mix<string, { x: number }>(K, { engine: gpu(fakeDevice()) });
    const side = gpuOf(m);
    const fields = () => ({});
    let asked = 0;
    const motion = spring<string, { x: number }>('x', {
      from: (subject) => {
        if (subject === 'a' && ++asked === 1) {
          side.subjects(['b'], fields);
          if (action === 'close') side.close();
        }
        if (subject === 'b' && action === 'throw') throw new Error('replacement is unavailable');
        return 0;
      },
      to: 10,
    });
    try {
      side.subjects(['a'], fields);
      m.sync(0);
      m.cue({ patch: motion });
      side.channel('x');
      await side.ready;
      if (action === 'throw') expect(() => side.channel('x')).toThrow('replacement is unavailable');
      else side.channel('x');
      expect(motionOf(motion)?.firsts?.has('a')).not.toBe(true);
      if (action !== 'close') {
        side.subjects(['a'], fields);
        expect(side.channel('x')).not.toBeNull();
        expect(asked).toBe(2);
      }
    } finally {
      m.close();
    }
  },
);

it('bounds a nested query after a field callback reports an input change', async () => {
  const fake = fakeDevice();
  const m = mix<{ x: number }, { x: number }>(K, { engine: gpu(fake) });
  const side = gpuOf(m);
  const changed = input(() => 1);
  let nested: ReturnType<typeof side.read> | undefined;
  side.subjects([{ x: 1 }], (subject) => {
    changed.touch();
    expect(side.channel('x')).toBeNull();
    nested = side.read('x');
    return subject;
  });
  m.sync(0);
  m.cue({
    patch: shaderPatch<{ x: number }, { x: number }>(1000, {
      fields: { x: 'f32' },
      wgsl: 'out.x = subject.x;',
      at: (_, subject) => subject,
      writes: ['x'],
    }),
  });
  try {
    side.channel('x');
    await side.ready;
    expect(side.channel('x')).not.toBeNull();
    expect(nested).toBeDefined();
    await expect(nested).resolves.toBeNull();
    expect(fake.log.filter((line) => line === 'dispatch')).toHaveLength(1);
    expect(side.channel('x')).not.toBeNull();
    expect(fake.log.filter((line) => line === 'dispatch')).toHaveLength(2);
  } finally {
    m.close();
  }
});

it('restages a voice’s timing codes when a seek brings it back', async () => {
  const fake = fakeDevice();
  const list = Array.from({ length: 33_000 }, (_, i) => i);
  const m = mix<number, { x: number }>(K, {
    engine: gpu(fake),
    history: { ms: 1000, tape: createHistory },
  });
  const side = gpuOf(m);
  side.subjects(list, () => ({}));
  m.sync(0);
  m.cue({
    patch: keys(100, [{ at: 0, delta: { x: 1 } }]),
    subjects: list,
    stagger: (i) => i % 4,
  });
  m.sync(16);
  expect(fake.made('codes')).toBe(1);
  m.sync(200);
  expect(fake.destroyed).toContain('codes');
  m.seek(16);
  side.channel('x');
  await side.ready;
  expect(side.channel('x')).not.toBeNull();
  expect(fake.made('codes')).toBe(2);
  m.close();
});
