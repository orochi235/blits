import { describe, expect, it, vi } from 'vitest';
import { type Fold, type GpuRead, Readback } from '../src/gpu/readback.js';
import type { GpuChannel } from '../src/gpu/side.js';
import { Usage } from '../src/gpu/webgpu.js';
import { fakeDevice } from './gpu-device.js';

const n = 4;
const abcd = ['a', 'b', 'c', 'd'];

function ring() {
  const d = fakeDevice();
  const r = new Readback<string>(d.device);
  const out = d.device.createBuffer({
    size: n * 4 * 4,
    usage: Usage.STORAGE | Usage.COPY_SRC,
    label: 'blits gpu out',
  });
  const outputs = new Map<string, GpuChannel>([
    ['s', { buffer: out, offset: 0, stride: 4, axes: 1 }],
    ['p', { buffer: out, offset: n * 4, stride: 12, axes: 3 }],
  ]);
  /** A fold at `frame`, with `seq` the frame too, as a host syncing every frame makes them. */
  const fold = (frame: number, list: readonly string[] = abcd): Fold<string> => ({
    out,
    outputs,
    frame,
    seq: frame,
    now: frame * 16,
    timestamp: 1000 + frame,
    list,
  });
  const fill = (base: number) =>
    d.fill(out, (a) => {
      for (let j = 0; j < a.length; j++) a[j] = base + j;
    });
  const read = (name: string, frame: number) => r.read(name, frame);
  return { d, r, out, fold, fill, read };
}

const copies = (log: string[]) => log.filter((l) => l.startsWith('copy'));

describe('gpu readback ring', () => {
  it('copies the wanted channels of the last fold into one staging buffer, then maps it', async () => {
    const { d, r, fold, fill, read } = ring();
    fill(0);
    const f1 = fold(1);
    r.want('s');
    r.fold(f1);
    r.turn(2, 2);
    expect(d.log).toEqual(['copy out->readback 0+16', 'submit', 'map readback']);
    await d.settle();
    const got = (await read('s', 2)) as GpuRead<string>;
    expect(Array.from(got.values)).toEqual([0, 1, 2, 3]);
    expect(got.axes).toBe(1);
    expect(got.now).toBe(f1.now);
    expect(got.timestamp).toBe(f1.timestamp);
    expect(got.subjects).toEqual(abcd);
  });

  it('reads this fold after a speculative copy failed before anyone read it', async () => {
    const { d, r, fold, fill, read } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    d.refuse();
    await d.settle();
    fill(40);
    r.fold(fold(2));
    const pending = read('s', 2);
    await d.settle();
    const got = await pending;
    expect(got?.timestamp).toBe(1002);
    expect(got?.values).toEqual(Float32Array.of(40, 41, 42, 43));
  });

  it('copies nothing when nothing was read, the fold is this frame’s, or it was copied already', () => {
    const { d, r, fold } = ring();
    r.fold(fold(1));
    r.turn(2, 2);
    expect(copies(d.log)).toEqual([]);
    r.want('s');
    r.fold(fold(2));
    r.turn(2, 2);
    expect(copies(d.log)).toEqual([]);
    r.turn(3, 3);
    expect(copies(d.log)).toHaveLength(1);
    r.want('s');
    r.turn(3, 3);
    expect(copies(d.log)).toHaveLength(1);
  });

  it('copies only wanted channels the fold holds, and throws on a channel laid out otherwise', () => {
    const { d, r, out, fold } = ring();
    r.want('q');
    r.fold(fold(1));
    r.turn(2, 2);
    expect(copies(d.log)).toEqual([]);
    const wide = new Map<string, GpuChannel>([
      ['w', { buffer: out, offset: 0, stride: 16, axes: 3 }],
    ]);
    r.want('w');
    r.fold({ ...fold(2), outputs: wide });
    expect(() => r.turn(3, 3)).toThrow(/stride/);
  });

  it('lays a multi-axis channel out subject by subject', async () => {
    const { d, r, fold, fill, read } = ring();
    fill(0);
    r.want('p');
    r.fold(fold(1));
    r.turn(2, 2);
    await d.settle();
    const got = (await read('p', 2)) as GpuRead<string>;
    expect(Array.from(got.values)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(got.axes).toBe(3);
  });

  it('gives the same read to every call in a frame', async () => {
    const { d, r, fold, read } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    const first = read('s', 2);
    const second = read('s', 2);
    await d.settle();
    const got = await first;
    expect(got).not.toBeNull();
    expect(await second).toBe(got);
  });

  it('copies the current fold for a channel the turn did not copy', async () => {
    const { d, r, fold, read } = ring();
    const f2 = fold(2);
    r.fold(f2);
    const pending = read('s', 2);
    expect(d.log).toEqual(['copy out->readback 0+16', 'submit', 'map readback']);
    await d.settle();
    expect((await pending)?.timestamp).toBe(f2.timestamp);
    await read('s', 2);
    expect(copies(d.log)).toHaveLength(1);
  });

  it('copies the other wanted channels at the next turn after one channel’s first read', async () => {
    const { d, r, fold, read } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    const f2 = fold(2);
    r.fold(f2);
    const p = read('p', 2);
    r.want('s');
    r.want('p');
    r.turn(3, 3);
    expect(copies(d.log)).toEqual([
      'copy out->readback 0+16',
      'copy out->readback 16+48',
      'copy out->readback 0+16',
    ]);
    await d.settle();
    expect((await read('s', 3))?.timestamp).toBe(f2.timestamp);
    expect((await read('p', 3))?.timestamp).toBe(f2.timestamp);
    expect(await read('p', 3)).toBe(await p);
  });

  it('copies the current fold rather than give, or copy at the turn, one from before a gap', async () => {
    const { d, r, fold, read } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    await d.settle();
    r.want('s');
    r.fold(fold(2));
    const f101 = fold(101);
    r.turn(101, 101);
    expect(copies(d.log)).toHaveLength(1);
    r.fold(f101);
    const pending = read('s', 101);
    expect(copies(d.log)).toHaveLength(2);
    await d.settle();
    expect((await pending)?.timestamp).toBe(f101.timestamp);
  });

  it('lets go of an unread channel’s copy once it is too old for a read to give', async () => {
    const { d, r, fold } = ring();
    const held = (r as unknown as { held: Map<string, unknown> }).held;
    r.want('s');
    r.want('p');
    r.fold(fold(1));
    r.turn(2, 2);
    await d.settle();
    // A frame a control change starts, with no sync since: a read could still give the copy.
    r.fold(fold(2));
    r.turn(3, 2);
    expect([...held.keys()].sort()).toEqual(['p', 's']);
    r.want('s');
    r.fold(fold(3));
    r.turn(4, 4);
    expect([...held.keys()]).toEqual(['s']);
    r.fold(fold(4));
    r.turn(5, 5);
    expect(held.size).toBe(0);
  });

  it('holds three staging buffers at most, and skips a frame rather than wait', async () => {
    const { d, r, fold, read } = ring();
    const folds = [1, 2, 3, 4].map((frame) => fold(frame));
    for (const f of folds) {
      r.want('s');
      r.fold(f);
      r.turn(f.frame + 1, f.frame + 1);
    }
    expect(d.made('readback')).toBe(3);
    expect(copies(d.log)).toHaveLength(3);
    await d.settle();
    const got = await read('s', 5);
    expect(got?.timestamp).toBe(folds[2]?.timestamp);
    expect(got?.timestamp).toBeLessThan(folds[3]?.timestamp as number);
  });

  it('a first read with every slot busy waits for a staging buffer', async () => {
    const { d, r, fold, read } = ring();
    for (const frame of [1, 2, 3]) {
      r.want('p');
      r.fold(fold(frame));
      r.turn(frame + 1, frame + 1);
    }
    r.fold(fold(4));
    const pending = read('p', 4);
    expect(d.made('readback')).toBe(3);
    await d.settle();
    expect(await pending).not.toBeNull();
    expect(d.destroyed).toEqual([]);
  });

  it('copies the latest fold when a frame refolds before a second read', async () => {
    const { d, r, fold, fill, read } = ring();
    fill(1);
    r.fold(fold(1));
    const first = read('s', 1);
    fill(10);
    r.fold(fold(1));
    const second = read('s', 1);
    await d.settle();
    expect((await first)?.values[0]).toBe(1);
    expect((await second)?.values[0]).toBe(10);
  });

  it("a skipped turn doesn't keep older copies of channels it would not have copied", async () => {
    const { d, r, fold, fill, read } = ring();
    r.fold(fold(1));
    const old = read('s', 1);
    await d.settle();
    expect(await old).not.toBeNull();
    const withoutS = (frame: number): Fold<string> => {
      const f = fold(frame);
      return { ...f, outputs: new Map([...f.outputs].filter(([n]) => n !== 's')) };
    };
    for (const frame of [4, 7, 10]) {
      r.fold(withoutS(frame));
      void read('p', frame);
    }
    r.want('s');
    r.want('p');
    r.fold(withoutS(13));
    const copiesBeforeTurn = copies(d.log).length;
    r.turn(14, 14);
    expect(copies(d.log)).toHaveLength(copiesBeforeTurn);
    fill(140);
    r.fold(fold(14));
    await d.settle();
    const next = read('s', 14);
    await d.settle();
    expect((await next)?.values[0]).toBe(140);
  });

  it('reuses a held copy for late reads while every staging slot is busy', async () => {
    const { d, r, fold, read } = ring();
    const reads = [1, 3, 5, 7, 9, 11].map((frame) => {
      r.fold(fold(frame));
      return read('s', frame);
    });
    expect(d.made('readback')).toBe(3);
    await d.settle();
    const results = await Promise.all(reads);
    expect(results.map((read) => read?.timestamp)).toEqual([1001, 1003, 1005, 1005, 1005, 1005]);
  });

  it('reuses a free staging buffer, and remakes one only when it is too small', async () => {
    const { d, r, fold } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    await d.settle();
    r.want('s');
    r.fold(fold(2));
    r.turn(3, 3);
    await d.settle();
    expect(d.made('readback')).toBe(1);
    r.want('s');
    r.want('p');
    r.fold(fold(3));
    r.turn(4, 4);
    expect(d.destroyed).toEqual(['readback']);
    expect(d.made('readback')).toBe(2);
  });

  it('a held read keeps its values', async () => {
    const { d, r, fold, fill, read } = ring();
    fill(0);
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    await d.settle();
    const held = (await read('s', 2)) as GpuRead<string>;
    for (let frame = 2; frame < 7; frame++) {
      fill(frame * 100);
      r.want('s');
      r.fold(fold(frame));
      r.turn(frame + 1, frame + 1);
      await d.settle();
      expect((await read('s', frame + 1))?.values[0]).toBe(frame * 100);
    }
    expect(d.made('readback')).toBe(1);
    expect(Array.from(held.values)).toEqual([0, 1, 2, 3]);
  });

  it('keeps its copy source independent of the returned values', async () => {
    const { d, r, fold, fill, read } = ring();
    fill(1);
    r.fold(fold(1));
    const first = read('s', 1);
    await d.settle();
    (await first)?.values.fill(99);
    const into = new Float32Array(n);
    const next = await r.read('s', 1, into);
    expect(next?.values).toBe(into);
    expect(Array.from(into)).toEqual([1, 2, 3, 4]);
  });

  it('resolves null when close lands between a map and result delivery', async () => {
    const { d, r, fold } = ring();
    const create = d.device.createBuffer.bind(d.device);
    const mapping: { pending?: Promise<void> } = {};
    d.device.createBuffer = (desc) => {
      const buffer = create(desc);
      const map = buffer.mapAsync.bind(buffer);
      buffer.mapAsync = (mode) => {
        const pending = map(mode);
        mapping.pending = pending;
        return pending;
      };
      return buffer;
    };
    r.fold(fold(1));
    const into = new Float32Array(n).fill(-1);
    const pending = r.read('s', 1, into);
    void mapping.pending?.then(() => r.close(true));
    await d.settle();
    expect(await pending).toBeNull();
    expect(Array.from(into)).toEqual([-1, -1, -1, -1]);
  });

  it('a copy that fails to read out resolves null and frees its slot', async () => {
    const { d, r, fold, read } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    const failed = read('s', 2);
    const set = vi.spyOn(Float32Array.prototype, 'set').mockImplementationOnce(() => {
      throw new Error('no range');
    });
    await d.settle();
    set.mockRestore();
    expect(await failed).toBeNull();
    r.want('s');
    r.fold(fold(2));
    r.turn(3, 3);
    expect(d.made('readback')).toBe(1);
  });

  it('retries a failed copy while the same fold is still available', async () => {
    const { d, r, fold, read } = ring();
    r.fold(fold(1));
    const failed = read('s', 1);
    const set = vi.spyOn(Float32Array.prototype, 'set').mockImplementationOnce(() => {
      throw new Error('no range');
    });
    await d.settle();
    set.mockRestore();
    expect(await failed).toBeNull();
    const retry = read('s', 1);
    await d.settle();
    expect(await retry).not.toBeNull();
    expect(copies(d.log)).toHaveLength(2);
  });

  it('says why a copy failed to read out, once, in development only', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fail = async (frame: number) => {
      const { d, r, fold, read } = ring();
      r.want('s');
      r.fold(fold(frame));
      r.turn(frame + 1, frame + 1);
      const failed = read('s', frame + 1);
      const set = vi.spyOn(Float32Array.prototype, 'set').mockImplementation(() => {
        throw new Error('no range');
      });
      await d.settle();
      set.mockRestore();
      expect(await failed).toBeNull();
      return r;
    };
    await fail(1);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('no range');
    vi.stubEnv('NODE_ENV', 'production');
    await fail(1);
    vi.unstubAllEnvs();
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });

  it('forget: a waiting read keeps its own list, and the next read copies the current fold', async () => {
    const { d, r, fold, read } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    const waiting = read('s', 2);
    r.forget();
    const f2 = fold(2, ['d', 'c']);
    r.fold(f2);
    const next = read('s', f2.frame);
    expect(copies(d.log)).toEqual(['copy out->readback 0+16', 'copy out->readback 0+8']);
    await d.settle();
    expect((await waiting)?.subjects).toEqual(abcd);
    const got = await next;
    expect(got?.subjects).toEqual(['d', 'c']);
    expect(got?.values).toHaveLength(2);
  });

  it('close resolves waiting reads with null and destroys every staging buffer', async () => {
    const { d, r, fold, read } = ring();
    r.want('s');
    r.fold(fold(1));
    r.turn(2, 2);
    const waiting = read('s', 2);
    r.close(true);
    expect(await waiting).toBeNull();
    expect(d.destroyed).toEqual(['readback']);
    expect(d.made('readback')).toBe(1);
    r.fold(fold(2));
    expect(await read('s', 3)).toBeNull();
    expect(copies(d.log)).toHaveLength(1);
    await d.settle();
  });

  for (const outcome of ['refuse', 'settle'] as const) {
    it(`device loss resolves waiting reads with null and destroys nothing (maps ${outcome}d)`, async () => {
      const { d, r, fold, read } = ring();
      r.want('s');
      r.fold(fold(1));
      r.turn(2, 2);
      const waiting = read('s', 2);
      r.close(false);
      if (outcome === 'refuse') d.refuse();
      await d.settle();
      expect(await waiting).toBeNull();
      expect(d.destroyed).toEqual([]);
      expect(await read('s', 3)).toBeNull();
      r.close(true);
      expect(d.destroyed).toEqual([]);
    });
  }
});

it('releases old registration arrays even when a map settles after a relist', async () => {
  const { d, r, fold, read } = ring();
  const spare = (r as unknown as { spare: Map<string, Float32Array[]> }).spare;
  r.fold(fold(1));
  const first = read('s', 1);
  await d.settle();
  expect(await first).not.toBeNull();
  r.fold(fold(2));
  const second = read('s', 2);
  r.forget(true);
  expect(spare.size).toBe(0);
  await d.settle();
  expect(await second).not.toBeNull();
  expect(spare.size).toBe(0);
});
