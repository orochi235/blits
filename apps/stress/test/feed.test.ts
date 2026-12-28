import { watched } from '@msb235/blits';
import { scenarios } from '@stress/registry';
import * as random from '@stress/rng';
import type { Scenario } from '@stress/scenario';
import * as sampler from '@stress/scenarios/feed/poisson';
import { feed } from '@stress/scenarios/feed/scenario';
import { draw } from '@stress/scenarios/feed/view';
import { afterEach, expect, test, vi } from 'vitest';

const play = async (name: string, size: number, frames: number, seed = 1, lanes?: boolean) => {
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
    // A browser runs promise handlers between frames; `done` resolves in them.
    await null;
  }
  return { s, trace };
};

test('voices stay bounded, every departure resolves once, and the gone show nothing', async () => {
  const { s } = await play('feed', 0.5, 600);
  expect((await s.check()).filter((f) => f.kind === 'fail')).toEqual([]);
  const stats = s.stats();
  expect(stats.pending).toBe(0);
  expect(stats.departures).toBeGreaterThan(0);
  expect(stats.resolved).toBe(stats.departures);
  expect(stats.voices).toBeLessThan(1500);
  s.close();
});

test('the same seed plays the same bits', async () => {
  const a = await play('feed', 0.2, 200, 3);
  const b = await play('feed', 0.2, 200, 3);
  expect(a.trace.every((row, f) => row.every((v, k) => Object.is(v, b.trace[f]?.[k])))).toBe(true);
  a.s.close();
  b.s.close();
});

/** Start with an established feed and let each test choose when an item departs. */
function controlled() {
  const counts = vi.spyOn(sampler, 'poisson').mockReturnValueOnce(400).mockReturnValue(0);
  const s = feed({ seed: 1, size: 1 });
  let next = 0;
  return {
    s,
    depart: () => counts.mockReturnValueOnce(0).mockReturnValueOnce(1),
    through(last: number) {
      for (; next <= last; next++) s.step(next);
    },
  };
}

function opacities(s: Scenario): number[] {
  const out = new Float64Array(s.width);
  s.read(out);
  return Array.from(out.subarray(s.width / 2)).filter(Number.isFinite);
}

afterEach(() => vi.restoreAllMocks());

test('a departing bar fades through partial opacity', () => {
  const { s, through, depart } = controlled();
  try {
    through(30);
    expect(opacities(s).at(-1)).toBe(1);
    depart();
    through(34);
    expect(s.stats().pending).toBe(1);
    expect(opacities(s).at(-1)).toBeGreaterThan(0);
    expect(opacities(s).at(-1)).toBeLessThan(1);
  } finally {
    s.close();
  }
});

test('the read drops a visible departure on the sync that completes it', () => {
  const { s, through, depart } = controlled();
  try {
    through(30);
    depart();
    through(31);
    const outgoing = watched()
      .entries()
      .find((entry) => entry.name === 'feed')
      ?.mix.voices()
      .find((voice) => voice.state === 'fading');
    if (!outgoing) throw new Error('expected a fading entrance');
    for (let frame = 32; frame <= 44 && outgoing.state !== 'done'; frame++) through(frame);
    expect(outgoing.state).toBe('done');
    expect(s.stats().pending).toBe(0);
    expect(opacities(s)).toHaveLength(399);
  } finally {
    s.close();
  }
});

test('a filtered item retires without coming back in the read or the drawing', () => {
  vi.spyOn(random, 'rng').mockReturnValue({
    next: () => 0.25,
    int: () => 0,
    pick: <T>(xs: readonly T[]) => xs[0] as T,
  });
  const { s, through, depart } = controlled();
  try {
    through(360);
    expect(s.stats().items).toBe(0);
    depart();
    through(361);
    expect(s.stats().pending).toBe(1);
    expect(opacities(s)).toEqual([]);
    const fillRect = vi.fn();
    s.draw?.({ fillRect } as unknown as CanvasRenderingContext2D, 400, 400);
    expect(fillRect).not.toHaveBeenCalled();
  } finally {
    s.close();
  }
});

/** Has every entrance show `original` as its done until it has left, and `after` from then on. */
function rigDone(original: Promise<void>, after: Promise<void>): void {
  const voices = watched()
    .entries()
    .find((entry) => entry.name === 'feed')
    ?.mix.voices()
    .filter((voice) => voice.state === 'frozen');
  expect(voices).toHaveLength(400);
  for (const voice of voices ?? [])
    vi.spyOn(voice, 'done', 'get').mockImplementation(() =>
      voice.state === 'done' ? after : original,
    );
}

const stalled = new Promise<void>(() => {});
test.each([
  ['a stalled original', stalled, stalled],
  ['a stalled original whose replacement resolves', stalled, Promise.resolve()],
  ['a stalled replacement', undefined, stalled],
])('one check catches %s', async (_name, original, after) => {
  const { s, through, depart } = controlled();
  let leave = () => {};
  const left = new Promise<void>((resolve) => {
    leave = resolve;
  });
  try {
    through(30);
    rigDone(original ?? left, after);
    depart();
    for (let f = 31; f < 200 && (f === 31 || s.stats().pending); f++) through(f);
    leave();
    await null;
    expect(await s.check()).toEqual([
      {
        kind: 'fail',
        at: expect.any(Number),
        what: expect.stringMatching(/done has not resolved 61 frames on$/),
      },
    ]);
    expect(s.stats()).toMatchObject({ departures: 1, resolved: original === after ? 0 : 1 });
  } finally {
    s.close();
  }
});

test('a duplicate completion is reported at the frame it was seen, however often the check runs', async () => {
  const { s, through, depart } = controlled();
  let leave = () => {};
  const left = new Promise<void>((resolve) => {
    leave = resolve;
  });
  try {
    through(30);
    rigDone(left, Promise.resolve());
    depart();
    let f = 31;
    for (through(f); s.stats().pending; through(f)) f++;
    leave();
    await null;
    const found = await s.check();
    expect(found).toEqual([
      { kind: 'fail', at: f, what: expect.stringMatching(/resolved its done twice$/) },
    ]);
    expect(await s.check()).toEqual(found);
    expect(s.stats()).toMatchObject({ departures: 1, resolved: 1 });
  } finally {
    s.close();
  }
});

test('size ten keeps room for about 400 live items while more than 100 depart', async () => {
  const s = feed({ seed: 1, size: 10 });
  try {
    expect(s.width).toBe(1422);
    for (let f = 0; f < 240; f++) {
      s.step(f);
      await null;
    }
    const stats = s.stats();
    expect(stats.departures).toBeGreaterThan(3300);
    expect(stats.pending).toBeGreaterThan(100);
    expect(stats.items).toBeGreaterThan(350);
  } finally {
    s.close();
  }
});

test.each([10, 200])('at size %i no item leaves before its entrance has finished', async (size) => {
  const s = feed({ seed: 1, size });
  const mix = watched()
    .entries()
    .find((entry) => entry.name === 'feed')?.mix;
  if (!mix) throw new Error('expected a watched feed');
  const cue = mix.cue.bind(mix);
  const states = new Set<string>();
  vi.spyOn(mix, 'cue').mockImplementation((spec) => {
    const h = cue(spec);
    const fade = h.fade.bind(h);
    h.fade = (...args) => {
      states.add(h.state);
      return fade(...args);
    };
    return h;
  });
  try {
    for (let f = 0; f < 60; f++) {
      s.step(f);
      await null;
    }
    expect(s.stats().departures).toBeGreaterThan(size * 30);
    expect([...states]).toEqual(['frozen']);
    expect(s.stats().waiting).toBeLessThan(size);
  } finally {
    s.close();
  }
});

test('a fade that interrupts an entrance leaves from the opacity it reached', () => {
  const { s, through } = controlled();
  try {
    through(8);
    const entrances = watched()
      .entries()
      .find((entry) => entry.name === 'feed')
      ?.mix.voices()
      .filter((voice) => voice.state === 'live');
    const before = opacities(s).at(-1) as number;
    expect(before).toBeGreaterThan(0);
    expect(before).toBeLessThan(1);
    for (const voice of entrances ?? []) if (voice.elapsed > 0) voice.fade({ over: 200 });
    let last = Number.POSITIVE_INFINITY;
    let peak = 0;
    for (let f = 9; f <= 19; f++) {
      through(f);
      last = opacities(s).at(-1) as number;
      peak = Math.max(peak, last);
    }
    expect(peak).toBeLessThan(1);
    expect(last).toBeLessThan(before);
    through(22);
    expect(opacities(s).at(-1)).toBe(0);
  } finally {
    s.close();
  }
});

test('a burst the feed has no room for is carried until every arrival is cued', async () => {
  const real = sampler.poisson;
  let sampled = 0;
  /** Whether the next sample is a frame's first, its arrivals; one after it is its departures. */
  let arriving = true;
  const s = feed({ seed: 1, size: 0.05 });
  const mix = watched()
    .entries()
    .find((entry) => entry.name === 'feed')?.mix;
  if (!mix) throw new Error('expected a watched feed');
  const cue = vi.spyOn(mix, 'cue');
  vi.spyOn(sampler, 'poisson').mockImplementation((rand, mean) => {
    const n = sampled === 0 ? 100 : real(rand, mean);
    if (arriving) sampled += n;
    arriving = false;
    return n;
  });
  try {
    s.step(0);
    expect(s.stats().waiting).toBeGreaterThan(0);
    for (let f = 1; f < 900; f++) {
      arriving = true;
      s.step(f);
      await null;
    }
    expect(s.stats().waiting).toBe(0);
    expect(sampled).toBeGreaterThan(100);
    expect(cue).toHaveBeenCalledTimes(sampled);
    expect(await s.check()).toEqual([]);
  } finally {
    s.close();
  }
});

test.each([1, 100])('at size %i the settled list fills most of the canvas', async (size) => {
  const s = feed({ seed: 1, size });
  try {
    for (let f = 0; f < 300; f++) {
      s.step(f);
      await null;
    }
    const fillRect = vi.fn<(x: number, y: number, w: number, h: number) => void>();
    s.draw?.({ fillRect } as unknown as CanvasRenderingContext2D, 400, 400);
    let lowest = 0;
    for (const [, y, , h] of fillRect.mock.calls) lowest = Math.max(lowest, y + h);
    expect(lowest).toBeGreaterThan(280);
    expect(lowest).toBeLessThanOrEqual(400);
  } finally {
    s.close();
  }
});

test('the debug feed exposes a tape and seeks back to an earlier entrance pose', () => {
  const s = feed({ seed: 1, size: 1, debug: true });
  try {
    for (let f = 0; f < 20; f++) s.step(f);
    const entry = watched()
      .entries()
      .find((item) => item.name === 'feed');
    expect(entry?.history?.tape).toBe(true);
    expect(entry?.history?.added).toBe(false);
    if (!entry) throw new Error('expected a watched feed');
    const [subject] = entry.subjects();
    const alpha = () => (entry.mix.probe(subject) as { alpha: number }).alpha;
    expect(alpha()).toBe(1);
    entry.mix.seek(100);
    expect(entry.mix.now).toBe(100);
    expect(alpha()).toBeGreaterThan(0);
    expect(alpha()).toBeLessThan(1);
  } finally {
    s.close();
  }
});

/** A debug feed at size 1, played and read by `to` through a frame, with its entry in the registry. */
function debugged() {
  const s = feed({ seed: 1, size: 1, debug: true });
  const entry = watched()
    .entries()
    .find((item) => item.name === 'feed');
  if (!entry) throw new Error('expected a watched feed');
  let next = 0;
  const out = new Float64Array(s.width);
  return {
    s,
    entry,
    async to(last: number) {
      for (; next <= last; next++) {
        s.step(next);
        s.read(out);
        s.verify?.(next);
        await null;
      }
    },
  };
}

const poses = (s: Scenario) => {
  const out = new Float64Array(s.width);
  s.read(out);
  return Array.from(out);
};

test.each([
  ['the page seeks', 5000, false],
  ['a panel seeks and frees its hold', 5000, true],
  ['a panel seeks to the start', 0, true],
])('played on after a seek back, the feed settles again: %s', async (_name, target, panel) => {
  const { s, entry, to } = debugged();
  try {
    await to(420);
    const before = s.stats();
    expect(before.departures).toBeGreaterThan(50);
    expect(before.pending).toBeGreaterThan(0);
    if (panel) {
      const hold = entry.hold();
      hold.seek(target);
      await to(440);
      // Nothing arrives or leaves under the hold, and the tape ahead is whole.
      expect(s.stats()).toMatchObject({ departures: before.departures, items: before.items });
      hold.seek(6000);
      hold.seek(target);
      hold.free();
    } else entry.mix.seek(target);
    await to(700);
    const after = s.stats();
    const live = (after.voices as number) - (after.pending as number) - 1;
    // About 20 fade at once; the entrances put back have all gone.
    expect(after.pending).toBeLessThan(40);
    expect(live).toBeGreaterThan(350);
    expect(live).toBeLessThan(464);
    expect(after.departures).toBeGreaterThan(before.departures as number);
    expect(await s.check()).toEqual([]);
    const end = s.stats();
    expect(end.pending).toBe(0);
    expect(end.resolved).toBe(end.departures);
    // Each item on the list comes to rest at its own row.
    await s.check();
    const y = poses(s).slice(0, end.items);
    for (const [row, v] of y.entries()) expect(v).toBeCloseTo(row * 20, 3);
  } finally {
    s.close();
  }
});

test('a scrub back and forward to the present adds no call and changes no row', async () => {
  const run = async (scrub: boolean) => {
    const { s, entry, to } = debugged();
    try {
      await to(420);
      if (scrub) {
        const { now } = entry.mix;
        entry.mix.seek(5000);
        entry.mix.seek(now);
      }
      await to(600);
      return { stats: s.stats(), calls: entry.mix.tape?.undoDepth(), poses: poses(s) };
    } finally {
      s.close();
    }
  };
  const plain = await run(false);
  const scrubbed = await run(true);
  expect(scrubbed.stats).toEqual(plain.stats);
  expect(plain.calls).toBeGreaterThan(0);
  expect(scrubbed.calls).toBe(plain.calls);
  for (const [k, v] of plain.poses.entries())
    if (Number.isNaN(v)) expect(scrubbed.poses[k]).toBeNaN();
    else expect(scrubbed.poses[k]).toBeCloseTo(v, 1);
});

function rectangles(listed: number) {
  const fillRect = vi.fn<(x: number, y: number, w: number, h: number) => void>();
  const ctx = { fillRect } as unknown as CanvasRenderingContext2D;
  draw(
    ctx,
    400,
    200,
    2,
    {
      y: Float64Array.of(4000, 4020),
      alpha: Float64Array.of(1, 1),
      share: Float64Array.of(1, 1),
    },
    20,
    listed,
    500,
  );
  return fillRect.mock.calls;
}

test('a changed visible count leaves spring positions on the same drawing scale', () => {
  expect(rectangles(400)[0]?.[1]).toBe(rectangles(270)[0]?.[1]);
});

test('dense feed bars fit inside their settled row spacing', () => {
  const [[, firstTop, , height] = [], [, secondTop] = []] = rectangles(400);
  expect(height).toBeGreaterThan(0);
  expect(height).toBeLessThanOrEqual((secondTop ?? 0) - (firstTop ?? 0));
});

test('keeps the departing row even if no earlier read reached it', () => {
  const sample = (readBefore: boolean) => {
    const { s, through, depart } = controlled();
    try {
      through(30);
      if (readBefore) opacities(s);
      depart();
      through(34);
      const out = new Float64Array(s.width);
      s.read(out);
      return Array.from(out.subarray(0, s.width / 2))
        .filter(Number.isFinite)
        .at(-1);
    } finally {
      s.close();
      vi.restoreAllMocks();
    }
  };
  const y = sample(true);
  expect(y).toBeGreaterThan(0);
  expect(sample(false)).toBe(y);
});

test('flags completion that resolves before a departing voice leaves', async () => {
  const { s, through, depart } = controlled();
  try {
    through(30);
    const entry = watched()
      .entries()
      .find((entry) => entry.name === 'feed');
    for (const voice of entry?.mix.voices() ?? [])
      if (voice.state === 'frozen')
        vi.spyOn(voice, 'done', 'get').mockReturnValue(Promise.resolve());
    depart();
    through(31);
    await null;
    expect(await s.check()).toContainEqual({
      kind: 'fail',
      at: 31,
      what: expect.stringMatching(/resolved its done before leaving/),
    });
  } finally {
    s.close();
  }
});

test('runs departures at a scaled-down workload', async () => {
  const s = feed({ seed: 1, size: 0.05 });
  try {
    for (let f = 0; f < 3600; f++) {
      s.step(f);
      s.verify?.(f);
      await null;
    }
    expect(s.stats().departures).toBeGreaterThan(0);
    expect(await s.check()).toEqual([]);
  } finally {
    s.close();
  }
});
