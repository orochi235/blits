import { watched } from '@msb235/blits';
import { scenarios } from '@stress/registry';
import { cueDesk } from '@stress/scenarios/cues/scenario';
import {
  type Cue,
  FRAME_MS,
  GROUPS,
  type Op,
  recent,
  type Show,
  show,
} from '@stress/scenarios/cues/script';
import { draw } from '@stress/scenarios/cues/view';
import { expect, test } from 'vitest';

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

test('the cue stack shows the levels a plain model of the cue sheet gives', async () => {
  const { s } = play('cues', 0.1, 1200);
  // Blits departing from blending.mdx's reading of `from: 'current'` is a finding the check reports
  // once; the model then holds blits to the reading it implements.
  const fails = (await s.check()).filter(
    (f) => f.kind === 'fail' && f.key !== 'cues/from-current-speed',
  );
  expect(fails).toEqual([]);
  expect(s.stats().gos).toBeGreaterThan(2);
  s.close();
});

test('the same seed plays the same bits, lanes on or off', () => {
  const a = play('cues', 0.1, 600, 5);
  const b = play('cues', 0.1, 600, 5, false);
  expect(a.trace.every((row, f) => row.every((v, k) => Object.is(v, b.trace[f]?.[k])))).toBe(true);
  a.s.close();
  b.s.close();
});

function fixture(cues: Cue[], ops: readonly (readonly [number, Op])[]): Show {
  const at = new Map(ops);
  return {
    fixtures: 1,
    cues,
    presets: Array.from({ length: GROUPS }, () => new Float64Array(1)),
    at(f) {
      const op = at.get(f);
      return op === undefined ? [] : [op];
    },
  };
}

const cue = (hue: number, fadeMs: number, follow?: number): Cue => ({
  hue,
  fadeMs,
  follow,
  levels: Float64Array.of(hue / 360),
});

function checked(s: ReturnType<typeof cueDesk>, frames: number): void {
  const out = new Float64Array(s.width);
  for (let f = 0; f < frames; f++) {
    s.step(f);
    s.read(out);
    s.verify?.(f);
  }
}

test('keeps a manual BACK fade after the canceled follow would have started', async () => {
  const s = cueDesk(
    fixture(
      [cue(100, 320), cue(210, 500), cue(320, 300, 600.37)],
      [
        [1, { kind: 'go' }],
        [80, { kind: 'go' }],
        [120, { kind: 'back' }],
      ],
    ),
  );
  try {
    checked(s, 230);
    expect(s.stats()).toMatchObject({ backs: 1, follows: 0 });
    expect(await s.check()).toEqual([]);
  } finally {
    s.close();
  }
});

test('a second BACK fades out the first BACK at the rise weight it reached', async () => {
  const s = cueDesk(
    fixture(
      [cue(100, 320), cue(210, 500), cue(320, 300)],
      [
        [1, { kind: 'go' }],
        [100, { kind: 'go' }],
        [200, { kind: 'go' }],
        [300, { kind: 'back' }],
        [345, { kind: 'back' }],
      ],
    ),
  );
  try {
    checked(s, 450);
    expect(s.stats().backs).toBe(2);
    expect(await s.check()).toEqual([]);
  } finally {
    s.close();
  }
});

test('a GO on frame 0, and the follow chained from it, count from mix time 0', async () => {
  const s = cueDesk(fixture([cue(100, 320), cue(210, 500, 100.37)], [[0, { kind: 'go' }]]));
  try {
    checked(s, 90);
    expect(s.stats()).toMatchObject({ gos: 1, follows: 1 });
    expect(await s.check()).toEqual([]);
  } finally {
    s.close();
  }
});

test('counts a started follow before another button press and keeps it after BACK', async () => {
  const s = cueDesk(
    fixture(
      [cue(100, 320), cue(210, 500, 100.37)],
      [
        [1, { kind: 'go' }],
        [45, { kind: 'back' }],
      ],
    ),
  );
  const out = new Float64Array(s.width);
  try {
    for (let f = 0; f < 90; f++) {
      s.step(f);
      s.read(out);
      s.verify?.(f);
      if (f === 35) expect(s.stats()).toMatchObject({ cue: 1, follows: 1, backs: 0 });
    }
    expect(s.stats()).toMatchObject({ cue: 0, follows: 1, backs: 1 });
    expect(await s.check()).toEqual([]);
  } finally {
    s.close();
  }
});

test('the cue desk can seek in its history', () => {
  const s = cueDesk(fixture([cue(100, 320)], [[1, { kind: 'go' }]]));
  try {
    checked(s, 80);
    const watchedCue = watched()
      .entries()
      .find((entry) => entry.name === 'cues');
    expect(watchedCue?.history?.tape).toBe(true);
    watchedCue?.mix.seek(200);
    expect(watchedCue?.mix.now).toBe(200);
  } finally {
    s.close();
  }
});

test('timed button presses only move back from a real cue and interrupt a running fade', () => {
  const s = show(1, 0.1);
  let pointer = -1;
  let chain: { cue: number; start: number; end: number }[] = [];
  let short = 0;
  let backs = 0;
  for (let f = 0; f < 24_000; f++) {
    const now = (f - 1) * FRAME_MS;
    const button = s.at(f).find((op) => op.kind !== 'fader');
    if (button === undefined) continue;
    for (const part of chain) if (part.start <= now) pointer = part.cue;
    const last = chain.at(-1);
    if (last !== undefined && now < last.end) {
      expect(chain.some(({ start, end }) => now > start && now < end)).toBe(true);
      short++;
    }
    chain = [];
    if (button.kind === 'back') {
      backs++;
      expect(pointer).toBeGreaterThan(0);
      pointer--;
      continue;
    }
    pointer = (pointer + 1) % s.cues.length;
    let start = now;
    for (let k = pointer; ; k = (k + 1) % s.cues.length) {
      const end = start + (s.cues[k] as Cue).fadeMs;
      chain.push({ cue: k, start, end });
      const next = (k + 1) % s.cues.length;
      const delay = s.cues[next]?.follow;
      if (next === pointer || delay === undefined) break;
      start = end + delay;
    }
  }
  expect(short).toBeGreaterThan(0);
  expect(backs).toBeGreaterThan(0);
  expect(s.at(60)).toEqual([]);
  expect(recent(s, 24_000).every((entry) => Number(entry.slice(1).split(' ')[0]) >= 23_400)).toBe(
    true,
  );
});

test.each([
  [180, 48],
  [375, 96],
])('fits %i canvas pixels across %i fixtures', (width, count) => {
  const rects: [number, number][] = [];
  const ctx = { fillRect: (x: number, _y: number, w: number) => rects.push([x, w]) };
  draw(
    ctx as unknown as CanvasRenderingContext2D,
    width,
    100,
    new Float64Array(count),
    new Float64Array(count),
  );
  expect(rects).toHaveLength(count * 3);
  for (const [x, w] of rects) {
    expect(x).toBeGreaterThan(0);
    expect(w).toBeGreaterThan(0);
    expect(x + w).toBeLessThan(width);
  }
});

test.each([1, 25, 300])('level bars grow up from the baseline %i px tall', (height) => {
  const rects: number[][] = [];
  const ctx = { fillRect: (...rect: number[]) => rects.push(rect) };
  draw(
    ctx as unknown as CanvasRenderingContext2D,
    100,
    height,
    Float64Array.of(0.25, 1),
    new Float64Array(2),
  );
  const [back, low, strip, , high] = rects as [number, number, number, number][];
  if (!back || !low || !strip || !high) throw new Error('expected two drawn fixtures');
  expect(back[3]).toBeGreaterThan(0);
  expect(low[3]).toBeCloseTo(back[3] / 4);
  expect(low[1] + low[3]).toBeCloseTo(back[1] + back[3]);
  expect(high[1]).toBeCloseTo(back[1]);
  expect(back[1]).toBeGreaterThanOrEqual(0);
  expect(strip[1]).toBeGreaterThanOrEqual(back[1] + back[3]);
  expect(strip[1] + strip[3]).toBeLessThanOrEqual(height);
});
