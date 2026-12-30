import { tiling } from '@stress/paint';
import { scenarios } from '@stress/registry';
import { draw } from '@stress/scenarios/heatmap/view';
import { expect, test, vi } from 'vitest';
import { Mixer } from '../../../src/engine/mix/mixer.js';

const play = (name: string, size: number, frames: number, seed = 1, lanes?: boolean) => {
  const entry = scenarios[name];
  if (!entry) throw new Error(name);
  const s = entry.make({ seed, size, lanes });
  const buf = new Float64Array(s.width);
  const trace: number[][] = [];
  for (let f = 0; f < frames; f++) {
    s.step(f);
    s.read(buf);
    s.verify?.(f);
    trace.push(Array.from(buf));
  }
  return { s, trace };
};

test('cells settle on their last targets and the lanes agree with the general path', async () => {
  const { s } = play('heatmap', 0.1, 300);
  expect((await s.check()).filter((f) => f.kind === 'fail')).toEqual([]);
  s.close();
});

test('a sampled frame is copied by verify, and a lanes difference there is reported at it', async () => {
  const entry = scenarios.heatmap;
  if (!entry) throw new Error('missing heatmap');
  const pull = Mixer.prototype.pull;
  let reads = 0;
  const spied = vi.spyOn(Mixer.prototype, 'pull').mockImplementation(function (
    this: Mixer<unknown, unknown>,
    ...args
  ) {
    Reflect.apply(pull, this, args);
    // The live run's 31st read, frame 30, delivers one wrong number.
    if (++reads === 31) ((args[1] as unknown as { value: Float64Array }).value[3] as number) += 1;
  } as typeof pull);
  const s = entry.make({ seed: 1, size: 0.05 });
  const copied = vi.spyOn(Float64Array, 'from');
  const set = vi.spyOn(Float64Array.prototype, 'set');
  try {
    const buf = new Float64Array(s.width);
    let sampledRead = 0;
    let plainRead = 0;
    let sampledVerify = 0;
    let plainVerify = 0;
    for (let f = 0; f <= 40; f++) {
      s.step(f);
      const calls = () => set.mock.calls.length + copied.mock.calls.length;
      const before = calls();
      s.read(buf);
      const read = calls();
      s.verify?.(f);
      const verified = calls();
      if (f === 29) [plainRead, plainVerify] = [read - before, verified - read];
      if (f === 30) [sampledRead, sampledVerify] = [read - before, verified - read];
    }
    expect(sampledRead).toBe(plainRead);
    expect(plainVerify).toBe(0);
    expect(sampledVerify).toBeGreaterThan(0);
    expect(await s.check()).toContainEqual({
      kind: 'fail',
      at: 30,
      what: expect.stringContaining('differ at cell 3 value'),
    });
  } finally {
    s.close();
    spied.mockRestore();
    copied.mockRestore();
    set.mockRestore();
  }
});

test('the same seed plays the same bits, lanes on or off', () => {
  const on = play('heatmap', 0.05, 120, 7, true);
  const off = play('heatmap', 0.05, 120, 7, false);
  expect(on.trace.length).toBe(120);
  expect(on.trace.every((row, f) => row.every((v, k) => Object.is(v, off.trace[f]?.[k])))).toBe(
    true,
  );
  on.s.close();
  off.s.close();
});

test('a single cell keeps retargeting at the 20 Hz trough', () => {
  const entry = scenarios.heatmap;
  if (!entry) throw new Error('missing heatmap');
  const s = entry.make({ seed: 1, size: 0.001 });
  try {
    for (let f = 0; f < 420; f++) s.step(f);
    const before = s.stats().retargets ?? 0;
    for (let f = 420; f < 480; f++) s.step(f);
    const ticks = (s.stats().retargets ?? 0) - before;
    expect(ticks).toBeGreaterThanOrEqual(20);
    expect(ticks).toBeLessThanOrEqual(21);
  } finally {
    s.close();
  }
});

test('heatmap tiles share edges and leave the incomplete row empty past its last cell', () => {
  const rects: number[][] = [];
  const ctx = {
    getTransform: () => ({ a: 1, d: 1 }),
    fillRect: (...rect: number[]) => rects.push(rect),
  } as unknown as CanvasRenderingContext2D;
  draw(ctx, 500, 497, 101, new Float64Array(505), 5);
  expect(rects[0]?.[2]).toBe(rects[1]?.[0]);
  expect((rects[87]?.[0] ?? 0) + (rects[87]?.[2] ?? 0)).toBe(500);
  for (const [, y, , height] of rects.slice(88, 99) as [number, number, number, number][]) {
    expect(y + height).toBe(rects[99]?.[1]);
  }
  expect((rects[100]?.[1] ?? 0) + (rects[100]?.[3] ?? 0)).toBe(497);
});

test('the page draws the current heatmap frame, whoever last read it', () => {
  const pull = vi.spyOn(Mixer.prototype, 'pull');
  const s = scenarios.heatmap?.make({ seed: 1, size: 0.05, browser: true });
  if (!s) throw new Error('missing heatmap');
  const paint = () => {
    const fills: string[] = [];
    const ctx = {
      fillStyle: '',
      getTransform: () => ({ a: 1, d: 1 }),
      fillRect() {
        fills.push(this.fillStyle);
      },
    };
    s.draw?.(ctx as unknown as CanvasRenderingContext2D, 400, 400);
    return fills;
  };
  try {
    const out = new Float64Array(s.width);
    for (let f = 0; f < 10; f++) s.step(f);
    s.read(out);
    const read = paint();
    expect(pull).toHaveBeenCalledOnce();
    out.fill(0);
    expect(paint()).toEqual(read);
    for (let f = 10; f < 20; f++) s.step(f);
    const stepped = paint();
    expect(stepped).not.toEqual(read);
    s.read(out);
    expect(paint()).toEqual(stepped);
  } finally {
    s.close();
    pull.mockRestore();
  }
});

test('every cell of a dense heatmap is drawn at pixel ratio 2', () => {
  const ratio = 2;
  const n = 100_000;
  const lefts = new Set<number>();
  const rights = new Set<number>();
  const tops = new Set<number>();
  const bottoms = new Set<number>();
  let thinnest = Number.POSITIVE_INFINITY;
  const ctx = {
    getTransform: () => ({ a: ratio, d: ratio }),
    fillRect(x: number, y: number, w: number, h: number) {
      thinnest = Math.min(thinnest, w, h);
      lefts.add(Math.round(x * 1e6));
      rights.add(Math.round((x + w) * 1e6));
      tops.add(Math.round(y * 1e6));
      bottoms.add(Math.round((y + h) * 1e6));
    },
  } as unknown as CanvasRenderingContext2D;
  draw(ctx, 240, 400, n, new Float64Array(n * 5), 5);
  expect(thinnest).toBeGreaterThan(0);
  expect(lefts.size * tops.size).toBeGreaterThanOrEqual(n);
  rights.delete(240e6);
  bottoms.delete(400e6);
  lefts.delete(0);
  tops.delete(0);
  expect(rights).toEqual(lefts);
  expect(bottoms).toEqual(tops);
});

test('every cell of a dense heatmap is drawn at pixel ratio 1', () => {
  const [n, w, h, per] = [100_000, 240, 400, 5];
  const { cols, rows } = tiling(n, w, h);
  // More cells than pixels on each axis, so cells share pixels and none has a rect of its own.
  expect(cols).toBeGreaterThan(w);
  expect(rows).toBeGreaterThan(h);
  const raster = (heat: Float64Array) => {
    const images: Uint8ClampedArray[] = [];
    const ctx = {
      getTransform: () => ({ a: 1, d: 1 }),
      createImageData: (iw: number, ih: number) => ({
        width: iw,
        height: ih,
        data: new Uint8ClampedArray(iw * ih * 4),
      }),
      putImageData(image: ImageData, x: number, y: number) {
        expect([image.width, image.height, x, y]).toEqual([w, h, 0, 0]);
        images.push(image.data);
      },
    } as unknown as CanvasRenderingContext2D;
    draw(ctx, w, h, n, heat, per);
    expect(images).toHaveLength(1);
    return images[0] as Uint8ClampedArray;
  };
  const cold = raster(new Float64Array(n * per));
  const missing = new Set<number>();
  // Cells lit three apart never share a pixel, so a change at a cell's center is its own.
  for (let phase = 0; phase < 9; phase++) {
    const lit: number[] = [];
    const heat = new Float64Array(n * per);
    for (let i = 0; i < n; i++) {
      if ((i % cols) % 3 !== phase % 3) continue;
      if (Math.floor(i / cols) % 3 !== Math.floor(phase / 3)) continue;
      lit.push(i);
      heat.set([1, 0, 0, 1, 1], i * per);
    }
    const image = raster(heat);
    for (const i of lit) {
      const x = Math.floor((((i % cols) + 0.5) * w) / cols);
      const y = Math.floor(((Math.floor(i / cols) + 0.5) * h) / rows);
      const p = (y * w + x) * 4;
      if (image[p] === cold[p]) missing.add(i);
    }
  }
  expect(missing.size).toBe(0);
});
