import { describe, expect, it, vi } from 'vitest';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { color, kit, mix, overlay, sum } from '../src/index.js';
import { fakeDevice } from './gpu-device.js';

interface C {
  a: number;
  b: number;
  c: number;
}
interface P {
  y: number;
}

/** A gpu mix over `n` subjects on a device binding at most `limit` bytes of storage. */
async function bound(n: number, limit: number, cue: boolean) {
  const d = fakeDevice();
  Object.assign(d.device, { limits: { maxStorageBufferBindingSize: limit } });
  const dispatched = () => d.log.filter((l) => l === 'dispatch').length;
  const cells = Array.from({ length: n }, (_, i) => ({ a: i, b: i, c: i }));
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
  m.sync(0);
  if (cue)
    m.cue({
      patch: shaderPatch<C, P>(1000, {
        wgsl: 'out.y = subject.a + subject.b + subject.c;',
        at: (_, s) => ({ y: s.a + s.b + s.c }),
        writes: ['y'],
        fields: { a: 'f32', b: 'f32', c: 'f32' },
      }),
      loop: true,
    });
  const side = gpuOf(m);
  side.subjects(cells, (s) => ({ ...s }));
  side.channel('y');
  await side.ready;
  m.sync(16);
  return { side, dispatched };
}

describe('gpu binding limits', () => {
  it('keeps the fold on the CPU where the output buffer would pass the largest the device binds', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { side, dispatched } = await bound(8, 16, false);
    expect(side.channel('y')).toBeNull();
    expect(dispatched()).toBe(0);
    expect(side.reasons()).toEqual([
      {
        voice: undefined,
        channels: ['y'],
        why: 'its channels would take the output buffer past the largest the device binds, so every channel stays on the CPU',
      },
    ]);
    warn.mockRestore();
  });

  it("keeps the fold on the CPU where the subjects' fields would pass the largest the device binds", async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { side, dispatched } = await bound(4, 32, true);
    expect(side.channel('y')).toBeNull();
    expect(dispatched()).toBe(0);
    expect(side.reasons().map((r) => r.why)).toEqual([
      "the subjects' fields would take the subjects buffer past the largest the device binds, so every channel stays on the CPU",
    ]);
    warn.mockRestore();
  });

  it('folds where every buffer fits', async () => {
    const { side, dispatched } = await bound(4, 1024, true);
    expect(side.channel('y')).not.toBeNull();
    expect(dispatched()).toBe(1);
  });
});

it('bounds the overflow flags of a cached kernel after switching to production', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  const d = fakeDevice();
  const limit = 256;
  Object.assign(d.device, { limits: { maxStorageBufferBindingSize: limit } });
  const m = mix<object, { c: number[] }>(kit({ c: color(overlay()) }), { engine: gpu(d) });
  try {
    const side = gpuOf(m);
    m.sync(0);
    side.subjects([{}], () => ({}));
    side.channel('c');
    await side.ready;
    const small = side.channel('c');
    expect(small).not.toBeNull();
    if (small === null) return;
    vi.stubEnv('NODE_ENV', 'production');
    Object.assign(d.device, { limits: { maxStorageBufferBindingSize: small.stride * 8 } });
    side.subjects(
      Array.from({ length: 8 }, () => ({})),
      () => ({}),
    );
    expect(side.channel('c')).toBeNull();
    expect(side.reasons()[0]?.why).toContain('output buffer');
  } finally {
    m.close();
    vi.unstubAllEnvs();
  }
});

it('uses a compiled stand-in when replacement shader fields exceed the binding limit', async () => {
  const d = fakeDevice();
  Object.assign(d.device, { limits: { maxStorageBufferBindingSize: 256 } });
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  const side = gpuOf(m);
  const cells = Array.from({ length: 32 }, () => ({ a: 1, b: 2, c: 3 }));
  side.subjects(cells, (s) => ({ ...s }));
  m.sync(0);
  const warm = m.cue({
    patch: shaderPatch<C, P>(1000, {
      wgsl: 'out.y = 0.0;',
      at: () => ({ y: 0 }),
      writes: ['y'],
    }),
    loop: true,
  });
  try {
    side.channel('y');
    await side.ready;
    expect(side.channel('y')).not.toBeNull();
    warm.fade({ over: 0 });
    m.cue({
      patch: shaderPatch<C, P>(1000, {
        wgsl: 'out.y = subject.a + subject.b + subject.c;',
        at: (_, s) => ({ y: s.a + s.b + s.c }),
        writes: ['y'],
        fields: { a: 'f32', b: 'f32', c: 'f32' },
      }),
      loop: true,
    });
    m.sync(16);
    expect(side.channel('y')).not.toBeNull();
    await expect(side.ready).resolves.toBeUndefined();
    expect(d.written('persub')).toContain(6);
    expect(side.reasons()).toEqual([]);
  } finally {
    m.close();
  }
});
