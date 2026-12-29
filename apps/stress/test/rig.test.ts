import { scenarios } from '@stress/registry';
import { BONES } from '@stress/scenarios/rig/clips';
import { angle, offset } from '@stress/scenarios/rig/expect';
import { crossfade } from '@stress/scenarios/rig/gait';
import { rig } from '@stress/scenarios/rig/scenario';
import { draw } from '@stress/scenarios/rig/view';
import { expect, test, vi } from 'vitest';
import { watched } from '../../../src/engine/mix/debug/watch.js';
import { Mixer } from '../../../src/engine/mix/mixer.js';

const play = (name: string, size: number, frames: number, seed = 1, lanes?: boolean) => {
  const entry = scenarios[name];
  if (!entry) throw new Error(name);
  const s = entry.make({ seed, size, lanes, frames });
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

test('each bone turns and moves as its role blends the clips and the IK hold', async () => {
  const { s } = play('rig', 0.2, 300);
  const found = await s.check();
  expect(found.filter((x) => x.kind === 'fail')).toEqual([]);
  expect(found.filter((x) => x.kind === 'gap')).toEqual([]);
  const stats = s.stats();
  expect(stats.checkedDuring).toBe(30);
  expect(stats.checked).toBe(60);
  expect(stats.threeWay).toBeGreaterThan(0);
  expect(stats.held).toBeGreaterThan(0);
  s.close();
});

test('checks clip phase during and after a browser clock hold', async () => {
  const s = rig({ seed: 1, size: 0.1, frames: 30, browser: true });
  const buf = new Float64Array(s.width);
  const tick = (f: number) => {
    s.step(f);
    s.read(buf);
    s.verify?.(f);
  };
  try {
    tick(0);
    const entry = watched()
      .entries()
      .find((e) => e.name === 'rig');
    if (!entry) throw new Error('rig missing from the debug registry');
    const hold = entry.hold();
    try {
      for (let f = 1; f < 20; f++) tick(f);
    } finally {
      hold.free();
    }
    for (let f = 20; f < 30; f++) tick(f);
    expect(s.stats().checkedDuring).toBe(30);
    expect(await s.check()).toEqual([]);
  } finally {
    s.close();
  }
});

test('a run no longer than the checkpoint count checks every frame', () => {
  const { s } = play('rig', 0.1, 30);
  expect(s.stats().checkedDuring).toBe(30);
  s.close();
});

test('the same seed plays the same bits, lanes on or off', () => {
  const a = play('rig', 0.2, 300, 3);
  const b = play('rig', 0.2, 300, 3, false);
  expect(a.trace.every((row, f) => row.every((v, k) => Object.is(v, b.trace[f]?.[k])))).toBe(true);
  a.s.close();
  b.s.close();
});

test('checks benchmark rotation columns after the measured read, without a second pull', async () => {
  const pull = Mixer.prototype.pull;
  const read = vi.spyOn(Mixer.prototype, 'pull').mockImplementation(function (
    this: Mixer<unknown, unknown>,
    subjects,
    columns,
  ) {
    pull.call(this, subjects, columns);
    (columns as { rot?: Float64Array }).rot?.set([1, 0, 0, 0]);
  });
  const rig = scenarios.rig?.make({ seed: 1, size: 0.01, frames: 1 });
  if (!rig) throw new Error('missing rig');
  try {
    const out = new Float64Array(rig.width);
    rig.step(0);
    expect(read).not.toHaveBeenCalled();
    rig.read(out);
    expect(Array.from(out.subarray(0, 4))).toEqual([1, 0, 0, 0]);
    rig.verify?.(0);
    expect(read).toHaveBeenCalledOnce();
    expect(rig.stats().checkedDuring).toBe(1);
    expect(await rig.check()).toContainEqual({
      kind: 'fail',
      at: 0,
      what: expect.stringContaining('rot reads [1, 0, 0, 0]'),
    });
  } finally {
    rig.close();
    read.mockRestore();
  }
});

test('drawing a rig pulls only a frame that was not read', () => {
  const pull = vi.spyOn(Mixer.prototype, 'pull');
  const { s } = play('rig', 0.1, 1);
  try {
    const paint = () => {
      const points: number[] = [];
      s.draw?.(
        {
          beginPath() {},
          moveTo() {},
          lineTo: (x: number, y: number) => points.push(x, y),
          stroke() {},
          arc() {},
          fill() {},
        } as unknown as CanvasRenderingContext2D,
        400,
        80,
      );
      return points;
    };
    const first = paint();
    expect(pull).toHaveBeenCalledOnce();
    s.step(1);
    expect(paint()).not.toEqual(first);
    expect(pull).toHaveBeenCalledTimes(2);
  } finally {
    s.close();
    pull.mockRestore();
  }
});

test('checking a finished rig again returns the same findings and plays no further', async () => {
  const pull = Mixer.prototype.pull;
  const read = vi.spyOn(Mixer.prototype, 'pull').mockImplementation(function (
    this: Mixer<unknown, unknown>,
    subjects,
    columns,
  ) {
    pull.call(this, subjects, columns);
    // One bad bone at each checkpoint produces many failed readings.
    (columns as { pos?: Float64Array }).pos?.fill(9, 0, 3);
  });
  const { s } = play('rig', 0.1, 1);
  try {
    const first = await s.check();
    const kept = structuredClone(first);
    const { checked } = s.stats();
    expect(first.at(-1)?.what).toContain('21 more pos readings');
    expect(await s.check()).toEqual(kept);
    expect(first).toEqual(kept);
    expect(s.stats().checked).toBe(checked);
  } finally {
    s.close();
    read.mockRestore();
  }
});

test('the angular oracle rejects malformed rotations even with a matching dot product', () => {
  const identity = [0, 0, 0, 1];
  expect(angle([0, 0, 0, -1], identity)).toBe(0);
  expect(angle([0.01, 0, 0, 1], identity)).toBe(Infinity);
  expect(angle([0, 0, 0, 0], identity)).toBe(Infinity);
  expect(angle([0, 0, 0, NaN], identity)).toBe(Infinity);
});

test('the position oracle rates a coordinate that is not finite as infinitely far off', () => {
  expect(offset([1, 2, 3], [1, 2.5, 2])).toBe(1);
  expect(offset([NaN, 0, 0], [0, 0, 0])).toBe(Infinity);
  expect(offset([0, 0, Infinity], [0, 0, Infinity])).toBe(Infinity);
});

test('rig drawing distinguishes reach heights and keeps animated joints in their row', () => {
  function paint(raise: number) {
    const xs: number[] = [];
    const ys: number[] = [];
    const ctx = {
      beginPath() {},
      moveTo() {},
      lineTo(x: number, y: number) {
        xs.push(x);
        ys.push(y);
      },
      stroke() {},
      arc() {},
      fill() {},
    } as unknown as CanvasRenderingContext2D;
    const pose = new Float64Array(BONES * 3);
    pose[12 * 3 + 1] = raise;
    pose[8 * 3 + 1] = -0.15;
    draw(ctx, 400, 80, 1, pose);
    return { xs, ys };
  }
  const { xs, ys: low } = paint(0.5);
  const mid = paint(1).ys;
  const high = paint(1.5).ys;
  // The spine rests on the center line: one character takes the whole canvas.
  expect(xs.slice(0, 4)).toEqual([200, 200, 200, 200]);
  expect(low[11]).toBeGreaterThan(mid[11] as number);
  expect(mid[11]).toBeGreaterThan(high[11] as number);
  expect(Math.min(...high)).toBeGreaterThan(0);
  expect(Math.max(...high)).toBeLessThan(80);
});

test.each([1 / 24, 1000 / 60 / 400])('with gait rise %s', (rise) => {
  for (const start of [
    [1, 0, 0],
    [0.5, 0.5, 0],
  ]) {
    const weights = Float64Array.from(start);
    for (let tick = 1; tick <= 24; tick++) {
      crossfade(weights, 0, 3, 2, rise);
      expect(weights[2]).toBeCloseTo(tick / 24, 12);
      expect((weights[0] as number) + (weights[1] as number)).toBeCloseTo(1 - tick / 24, 12);
    }
    expect(Array.from(weights)).toEqual([0, 0, 1]);
  }
});
