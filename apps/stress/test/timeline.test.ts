import { scenarios } from '@stress/registry';
import * as random from '@stress/rng';
import type { Scenario } from '@stress/scenario';
import * as timelineBuild from '@stress/scenarios/timeline/build';
import { timeline } from '@stress/scenarios/timeline/scenario';
import { editor } from '@stress/scenarios/timeline/script';
import { draw } from '@stress/scenarios/timeline/view';
import { expect, test, vi } from 'vitest';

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

/** Plays frame `f` as the runner does. */
function frame(s: Scenario, f: number): void {
  s.step(f);
  s.read(new Float64Array(s.width));
  s.verify?.(f);
}

test('the timeline after scrubs, jumps and rate changes reads as one played straight through', async () => {
  const { s } = play('timeline', 0.1, 400);
  const found = await s.check();
  expect(found.filter((f) => f.kind === 'fail')).toEqual([]);
  expect(s.stats().checked).toBeGreaterThan(0);
  s.close();
}, 15_000);

test('the same seed plays the same bits', () => {
  const a = play('timeline', 0.1, 200, 5);
  const b = play('timeline', 0.1, 200, 5);
  expect(a.trace.every((row, f) => row.every((v, k) => Object.is(v, b.trace[f]?.[k])))).toBe(true);
  a.s.close();
  b.s.close();
});

const { FRAME_MS } = timelineBuild;

function scriptedEditor(seed: number, next: number[], picks: number[] = []): () => void {
  const rng = random.rng;
  const spy = vi.spyOn(random, 'rng').mockImplementation((value) => {
    if (value !== (seed ^ 0x5bd1e995)) return rng(value);
    return {
      next: () => next.shift() ?? 0,
      int: (n) => (n === 21 ? 10 : n === 1300 ? 1200 : 0),
      pick: (xs) => xs[picks.shift() ?? 0] as (typeof xs)[number],
    };
  });
  return () => spy.mockRestore();
}

test('the playhead reads the reel before zero without treating it as the first frame', () => {
  const t = timelineBuild.build(1, 0.1, false);
  try {
    t.m.sync(0);
    t.reel.seek(-5);
    expect(timelineBuild.playhead(t)).toBe(-5);
  } finally {
    t.m.close();
  }
});

test('drawing and stats see the reel after a debugger seek between steps', () => {
  const t = timelineBuild.build(1, 0.1, false);
  const built = vi.spyOn(timelineBuild, 'build').mockReturnValueOnce(t);
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  built.mockRestore();
  try {
    s.step(0);
    t.reel.seek(12_000);
    expect(s.stats().reel).toBe(12_000);
    const fillRect = vi.fn();
    s.draw?.({ fillRect } as unknown as CanvasRenderingContext2D, 800, 400);
    expect(fillRect).toHaveBeenLastCalledWith(0, 80, 800, 1);
  } finally {
    s.close();
  }
});

test('reference playback keeps each nominal cadence between checkpoint reads', async () => {
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  for (let f = 0; f <= 3; f++) frame(s, f);
  const builds = timelineBuild.build;
  const grids: number[][] = [];
  const references = vi.spyOn(timelineBuild, 'build').mockImplementation((...args) => {
    const fresh = builds(...args);
    const sync = fresh.m.sync.bind(fresh.m);
    const grid: number[] = [];
    grids.push(grid);
    vi.spyOn(fresh.m, 'sync').mockImplementation((at) => {
      grid.push(at);
      sync(at);
    });
    return fresh;
  });
  try {
    await s.check();
    expect(grids[0]?.slice(0, 3)).toEqual([0, FRAME_MS, 2 * FRAME_MS]);
    expect(grids[1]?.slice(0, 3)).toEqual([0, 1000 / 61, 2000 / 61]);
  } finally {
    references.mockRestore();
    s.close();
  }
});

test('a live checkpoint with an infinite clip coordinate fails against finite references', async () => {
  const t = timelineBuild.build(1, 0.1, false);
  const built = vi.spyOn(timelineBuild, 'build').mockReturnValueOnce(t);
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  built.mockRestore();
  const pull = t.m.pull.bind(t.m);
  vi.spyOn(t.m, 'pull').mockImplementation((subjects, out) => {
    pull(subjects, out);
    t.x[0] = Number.POSITIVE_INFINITY;
    return out;
  });
  try {
    frame(s, 0);
    expect(
      (await s.check()).some(
        (f) => f.kind === 'fail' && f.what.includes('live (pulled) Infinity,'),
      ),
    ).toBe(true);
  } finally {
    s.close();
  }
});

test('a pull that disagrees with a projection is reported against the live read, not the frame rate', async () => {
  const builds = timelineBuild.build;
  const built = vi.spyOn(timelineBuild, 'build').mockImplementation((...args) => {
    const t = builds(...args);
    const pull = t.m.pull.bind(t.m);
    vi.spyOn(t.m, 'pull').mockImplementation((subjects, out) => {
      pull(subjects, out);
      t.x[0] = (t.x[0] as number) + 100;
      return out;
    });
    return t;
  });
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  try {
    for (let f = 0; f <= 3; f++) frame(s, f);
    const found = await s.check();
    expect(found).toHaveLength(4);
    for (const { what } of found) expect(what).toContain('clip 0 x live (pulled)');
    expect(s.stats().framedAt).toBe(0);
  } finally {
    s.close();
    built.mockRestore();
  }
});

test('checkpoints keep the measured read and pull nothing themselves', () => {
  const t = timelineBuild.build(1, 0.1, false);
  const built = vi.spyOn(timelineBuild, 'build').mockReturnValueOnce(t);
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  built.mockRestore();
  const pull = vi.spyOn(t.m, 'pull');
  try {
    s.step(0);
    expect(pull).not.toHaveBeenCalled();
    s.read(new Float64Array(s.width));
    s.verify?.(0);
    expect(pull).toHaveBeenCalledOnce();
  } finally {
    s.close();
  }
});

test('keeps a checkpoint where a later frame returns to the reel head', async () => {
  const t = timelineBuild.build(1, 0.1, false);
  const built = vi.spyOn(timelineBuild, 'build').mockReturnValueOnce(t);
  const restore = scriptedEditor(1, [0.3, 0]);
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  restore();
  built.mockRestore();
  try {
    for (let f = 0; f < 30; f++) s.step(f);
    for (let f = 30; f < 40; f++) frame(s, f);
    expect(t.m.now).toBe(0);
    expect(timelineBuild.playhead(t)).toBe(0);
    expect(await s.check()).toEqual([]);
    expect(s.stats().checked).toBe(10);
    await s.check();
    expect(s.stats().checked).toBe(10);
  } finally {
    s.close();
  }
});

test('does not keep a post-start checkpoint in preroll', async () => {
  const t = timelineBuild.build(1, 0.1, false);
  const built = vi.spyOn(timelineBuild, 'build').mockReturnValueOnce(t);
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  built.mockRestore();
  try {
    frame(s, 0);
    t.reel.seek(-100);
    frame(s, 1);
    await s.check();
    expect(s.stats().checked).toBe(1);
  } finally {
    s.close();
  }
});

test.each([
  ['jump', [0.1, 0, 0.9], 30],
  ['scrub', [0.3, 0], 37],
])('a %s back past what history keeps lands on the earliest time it does', (_, next, last) => {
  const t = timelineBuild.build(1, 0.1, false);
  const restore = scriptedEditor(1, next);
  const ed = editor(1, t);
  restore();
  try {
    t.m.sync(0);
    for (let at = 1000; at <= 80_000; at += 1000) t.m.sync(at);
    t.m.seek(21_000);
    const { horizon } = t.m;
    expect(horizon).toBeGreaterThan(19_000);
    for (let f = 30; f <= last; f++) ed.act(f, 5000);
    expect(t.m.now).toBe(horizon);
    expect(ed.stats().seeks).toBe(last - 29);
    expect(ed.findings()).toEqual([]);
  } finally {
    t.m.close();
  }
});

test.each([0.5, 0.7])(
  'a forward shuttle command cancels a running reverse ramp at roll %s',
  (roll) => {
    const t = timelineBuild.build(1, 0.1, false);
    const restore = scriptedEditor(1, [0.7, roll], [0, 4]);
    const ed = editor(1, t);
    restore();
    try {
      t.m.sync(0);
      t.reel.seek(5000);
      ed.act(30, 5000);
      t.m.sync(300);
      ed.played();
      expect(t.reel.rate).toBeGreaterThan(0);
      ed.act(60, 5000);
      t.m.sync(4000);
      ed.played();
      expect(t.reel.rate).toBe(1);
      expect(ed.stats().reversals).toBe(0);
    } finally {
      t.m.close();
    }
  },
);

test.each([
  ['rate', 0.5],
  ['ramp', 0.7],
])(
  'a %s that turns the reel backward counts one reversal, and a seek across it none',
  (_, roll) => {
    const t = timelineBuild.build(1, 0.1, false);
    const restore = scriptedEditor(1, [roll, 0.1, 0.9, 0.5], [0]);
    const ed = editor(1, t);
    restore();
    try {
      t.m.sync(0);
      t.reel.seek(30_000);
      for (let f = 1; f <= 200; f++) {
        if (f === 30) ed.act(f, 30_000);
        t.m.sync(f * FRAME_MS);
        ed.played();
      }
      expect(t.reel.rate).toBe(-1);
      expect(ed.stats().reversals).toBe(1);
      t.m.seek(100);
      expect(t.reel.rate).toBe(1);
      ed.played();
      ed.act(60, 30_000);
      expect(t.reel.rate).toBe(-1);
      ed.played();
      expect(ed.stats()).toEqual({ seeks: 1, reversals: 1 });
    } finally {
      t.m.close();
    }
  },
);

test('a shuttle ramp turns the reel and changes speed over the same host time', () => {
  const t = timelineBuild.build(1, 0.1, false);
  // Rate 4 at frame 30, then a ramp to -2 over 1400 ms at frame 60.
  const restore = scriptedEditor(1, [0.5, 0.7], [6, 0]);
  const ed = editor(1, t);
  restore();
  try {
    t.m.sync(0);
    t.reel.seek(30_000);
    ed.act(30, 30_000);
    t.m.sync(1000);
    expect(t.m.rate).toBe(4);
    ed.act(60, 30_000);
    t.m.sync(1700);
    expect(t.m.rate).toBeCloseTo(3);
    expect(t.reel.rate).toBeGreaterThan(-1);
    t.m.sync(2390);
    expect(t.m.rate).toBeGreaterThan(2);
    expect(t.reel.rate).toBeGreaterThan(-1);
    t.m.sync(2400);
    expect(t.m.rate).toBeCloseTo(2, 9);
    expect(t.reel.rate).toBeCloseTo(-1, 9);
  } finally {
    t.m.close();
  }
});

test('scrubs by the specified mix time without advancing between seeks', () => {
  const restore = scriptedEditor(1, [0.3, 0.6 - 100 / 6000]);
  const s = timeline({ seed: 1, size: 0.1, lanes: false });
  restore();
  try {
    for (let f = 0; f < 30; f++) s.step(f);
    const before = s.stats().now as number;
    for (let f = 30; f < 50; f++) s.step(f);
    expect(s.stats().now).toBeCloseTo(before - 100);
    s.step(50);
    expect(s.stats().now).toBeCloseTo(before - 100);
    s.step(51);
    expect(s.stats().now).toBeCloseTo(before - 100 + FRAME_MS);
  } finally {
    s.close();
  }
});

test('a scene still plays its clips at stress size three', () => {
  const t = timelineBuild.build(1, 3, false);
  try {
    const visible = new Set<number>();
    const values = new Float64Array(t.clips.length * 6);
    for (let f = 0; f < 120; f++) {
      t.m.sync(f * FRAME_MS);
      timelineBuild.readInto(t, values);
      for (let i = 0; i < 30; i++)
        if ((t.tint[4 * i + 3] as number) > 0.01 && (t.opacity[i] as number) > 0.01) visible.add(i);
    }
    expect(visible.size).toBe(30);
  } finally {
    t.m.close();
  }
});

test('draws large position arrays without a call argument for each clip', () => {
  const t = timelineBuild.build(1, 0.1, false);
  const n = 300_000;
  try {
    t.clips = Array.from({ length: n }, () => ({ i: 0 }));
    t.x = new Float64Array(n);
    t.opacity = new Float64Array(n);
    vi.spyOn(t.m, 'pull').mockImplementation((_subjects, out) => out);
    const canvas = { fillRect() {} } as unknown as CanvasRenderingContext2D;
    expect(() => draw(t, canvas, 800, 400, 0)).not.toThrow();
  } finally {
    t.m.close();
  }
});

test('keeps a negative-position bar on the canvas and inside its row', () => {
  const t = timelineBuild.build(1, 1, false);
  try {
    vi.spyOn(t.m, 'pull').mockImplementation((_subjects, out) => out);
    t.x[1] = -180;
    t.opacity[1] = 0.5;
    t.tint[7] = 1;
    const bars: number[][] = [];
    const canvas = {
      globalAlpha: 1,
      fillRect(x: number, y: number, w: number, h: number) {
        if (this.globalAlpha === 0.5) bars.push([x, y, w, h]);
      },
    };
    draw(t, canvas as unknown as CanvasRenderingContext2D, 1200, 400, 0);
    const [x, y, w, h] = bars[0] as [number, number, number, number];
    const row = 400 / t.clips.length;
    expect(y).toBeGreaterThanOrEqual(row);
    expect(y + h).toBeLessThanOrEqual(2 * row);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + w).toBeLessThanOrEqual(1200);
  } finally {
    t.m.close();
  }
});

test('closes every opened reference when initial sync fails', () => {
  const s = timeline({ seed: 1, size: 0.1 });
  const opened: ReturnType<typeof timelineBuild.build>[] = [];
  const build = timelineBuild.build;
  const spy = vi.spyOn(timelineBuild, 'build').mockImplementation((...args) => {
    const t = build(...args);
    vi.spyOn(t.m, 'close');
    opened.push(t);
    if (opened.length === 2)
      vi.spyOn(t.m, 'sync').mockImplementation(() => {
        throw new Error('reference sync');
      });
    return t;
  });
  try {
    expect(() => s.check()).toThrow('reference sync');
    expect(opened).toHaveLength(2);
    for (const t of opened) expect(t.m.close).toHaveBeenCalledOnce();
  } finally {
    spy.mockRestore();
    for (const t of opened) t.m.close();
    s.close();
  }
});

test('a scrub across the reel head preserves the recorded correction and later edits', () => {
  const t = timelineBuild.build(1, 0.1, false);
  const restore = scriptedEditor(1, [0.3, 0.6 - 210 / 6000, 0.3, 0.6 + 310 / 6000], [0]);
  const ed = editor(1, t);
  restore();
  try {
    t.m.sync(0);
    t.reel.seek(500);
    t.reel.rate = -1;
    t.m.sync(200);
    t.reel.rate = 1;
    t.m.sync(300);
    t.reel.seek(1000);
    t.m.sync(400);
    for (let f = 30; f < 50; f++) expect(ed.act(f, t.reel.elapsed)).toBe(true);
    expect(t.m.now).toBeCloseTo(190);
    expect(t.reel.rate).toBe(-1);
    expect(t.reel.elapsed).toBeLessThan(400);
    for (let f = 60; f < 80; f++) expect(ed.act(f, t.reel.elapsed)).toBe(true);
    expect(t.m.now).toBeCloseTo(500);
    expect(t.reel.rate).toBe(1);
    expect(t.reel.elapsed).toBeCloseTo(1200);
    expect(ed.recent().every((line) => !line.includes('head at'))).toBe(true);
  } finally {
    t.m.close();
  }
});

test('a debugger seek into reverse playback counts no reversal on the next frame', () => {
  const t = timelineBuild.build(1, 0.1, false);
  const ed = editor(1, t);
  try {
    t.m.sync(0);
    t.reel.seek(5000);
    t.reel.rate = -1;
    t.m.sync(100);
    t.m.sync(200);
    t.reel.rate = 1;
    t.m.sync(300);
    ed.played();
    t.m.seek(100);
    expect(t.reel.rate).toBe(-1);
    expect(ed.act(1, t.reel.elapsed)).toBe(false);
    t.m.sync(310);
    ed.played();
    expect(ed.stats().reversals).toBe(0);
  } finally {
    t.m.close();
  }
});

test('another clip moving below zero does not shift a fixed bar', () => {
  const t = timelineBuild.build(1, 0.1, false);
  try {
    vi.spyOn(t.m, 'pull').mockImplementation((_subjects, out) => out);
    t.x.set([500, 20]);
    t.opacity.set([0.5, 1]);
    t.tint[3] = t.tint[7] = 1;
    const fixed: number[] = [];
    const canvas = {
      globalAlpha: 1,
      fillRect(x: number) {
        if (this.globalAlpha === 0.5) fixed.push(x);
      },
    };
    draw(t, canvas as unknown as CanvasRenderingContext2D, 1200, 400, 0);
    t.x[1] = -100;
    draw(t, canvas as unknown as CanvasRenderingContext2D, 1200, 400, 0);
    expect(fixed).toHaveLength(2);
    expect(fixed[1]).toBe(fixed[0]);
  } finally {
    t.m.close();
  }
});
