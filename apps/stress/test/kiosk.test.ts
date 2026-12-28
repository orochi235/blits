import { watched } from '@msb235/blits';
import { scenarios } from '@stress/registry';
import { draw } from '@stress/scenarios/kiosk/view';
import { expect, test, vi } from 'vitest';
import { Mixer } from '../../../src/engine/mix/mixer.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';

test('three simulated minutes with a nap show no drift, no growth, and a return to rest', async () => {
  const entry = scenarios.kiosk;
  if (!entry) throw new Error('kiosk');
  const s = entry.make({ seed: 1, size: 0.05 });
  const buf = new Float64Array(s.width);
  const frames = entry.framesFor?.(0.05) ?? 0;
  expect(frames).toBe(10_800);
  for (let f = 0; f < frames; f++) {
    s.step(f);
    s.read(buf);
    s.verify?.(f);
  }
  expect((await s.check()).filter((x) => x.kind === 'fail')).toEqual([]);
  expect(s.stats().live).toBe(0);
  s.close();
}, 60_000);

test('seeds differ', () => {
  const entry = scenarios.kiosk;
  if (!entry) throw new Error('kiosk');
  const read = (seed: number) => {
    const s = entry.make({ seed, size: 0.05 });
    const buf = new Float64Array(s.width);
    for (let f = 0; f < 60; f++) s.step(f);
    s.read(buf);
    s.close();
    return buf;
  };
  const a = read(1);
  const b = read(2);
  expect(a.some((v, k) => !Object.is(v, b[k]))).toBe(true);
});

test('starts the old show fading at the incoming show timestamp', () => {
  const fade = vi.spyOn(VoiceHandle.prototype, 'fade');
  const cue = vi.spyOn(Mixer.prototype, 'cue');
  const sync = vi.spyOn(Mixer.prototype, 'sync');
  const s = scenarios.kiosk?.make({ seed: 1, size: 1 });
  if (!s) throw new Error('kiosk');
  try {
    for (let f = 0; f <= 18_000; f++) s.step(f);
    expect(fade).toHaveBeenCalledTimes(1);
    const fadeOrder = fade.mock.invocationCallOrder[0] as number;
    expect(sync.mock.invocationCallOrder.at(-1)).toBeLessThan(fadeOrder);
    expect(cue.mock.invocationCallOrder.at(-1)).toBeGreaterThan(fadeOrder);
    expect(fade).toHaveBeenCalledWith({ at: s.stats().now });
  } finally {
    s.close();
    fade.mockRestore();
    cue.mockRestore();
    sync.mockRestore();
  }
});

test.each([
  ['a wall swap', 18_000],
  ['a burst', undefined],
])('%s cued while a panel holds the clock starts at the held time', (_name, swap) => {
  const cue = vi.spyOn(Mixer.prototype, 'cue');
  const fade = vi.spyOn(VoiceHandle.prototype, 'fade');
  const s = scenarios.kiosk?.make({ seed: 1, size: 1, browser: true });
  if (!s) throw new Error('kiosk');
  try {
    let f = 0;
    // A burst's frame follows the seed, so an unheld cycle finds it.
    let due = swap;
    for (; due === undefined; f++) {
      const before = cue.mock.calls.length;
      s.step(f);
      if (f > 0 && cue.mock.calls.length > before) due = f + 1200;
    }
    for (; f < due - 5; f++) s.step(f);
    const entry = watched()
      .entries()
      .find((e) => e.name === 'kiosk');
    if (!entry) throw new Error('expected a watched kiosk');
    const hold = entry.hold();
    const held = entry.mix.now;
    const known = new Set(entry.mix.voices());
    for (; f < due + 60; f++) s.step(f);
    expect(entry.mix.now).toBe(held);
    if (swap !== undefined) expect(fade).toHaveBeenLastCalledWith({ at: held });
    const incoming = entry.mix.voices().find((voice) => !known.has(voice));
    if (!incoming) throw new Error('expected a voice cued under the hold');
    hold.step(100);
    expect(incoming.state).toBe('live');
    expect(incoming.elapsed).toBeCloseTo(100, 6);
    hold.free();
  } finally {
    s.close();
    cue.mockRestore();
    fade.mockRestore();
  }
});

test('reports an extra quiet voice at the first checkpoint', async () => {
  const voices = Mixer.prototype.voices;
  const count = vi.spyOn(Mixer.prototype, 'voices').mockImplementation(function (
    this: Mixer<unknown, unknown>,
  ) {
    const live = voices.call(this);
    const extra = live[0];
    return this.name === 'kiosk' && live.length === 2 && extra !== undefined
      ? [...live, extra]
      : live;
  });
  const s = scenarios.kiosk?.make({ seed: 1, size: 1 });
  if (!s) throw new Error('kiosk');
  try {
    s.step(0);
    expect(await s.check()).toContainEqual({
      kind: 'fail',
      at: 120,
      what: 'hour 0: 3 voices at a quiet moment; expected 2',
    });
  } finally {
    s.close();
    count.mockRestore();
  }
});

test('hourly checks cover all three wall shows', () => {
  const cue = Mixer.prototype.cue;
  const patches: unknown[] = [];
  const watched = vi.spyOn(Mixer.prototype, 'cue').mockImplementation(function (
    this: Mixer<unknown, unknown>,
    spec,
  ) {
    // The fresh mix each check compares the wall's first tile with.
    const [first] = (spec.subjects ?? []) as readonly { i: number }[];
    if (this.name === 'kiosk-fresh' && first?.i === 0) patches.push(spec.patch);
    return cue.call(this, spec);
  } as typeof cue);
  const s = scenarios.kiosk?.make({ seed: 1, size: 3 });
  if (!s) throw new Error('kiosk');
  try {
    for (let f = 0; f <= 2 * 216_000 + 36_000 + 3100; f++) {
      s.step(f);
      s.verify?.(f);
    }
    expect(patches).toHaveLength(3);
    expect(new Set(patches).size).toBe(3);
  } finally {
    s.close();
    watched.mockRestore();
  }
}, 30_000);

test.each([
  ['read just before the check', true],
  ['the check reads for itself', false],
])(
  'a wrong number in the bulk output is reported even where a probe is right: %s',
  async (_name, reads) => {
    const pull = Mixer.prototype.pull;
    const pulls = vi.spyOn(Mixer.prototype, 'pull').mockImplementation(function (
      this: Mixer<unknown, unknown>,
      ...args
    ) {
      Reflect.apply(pull, this, args);
      (args[1] as unknown as { gain: Float64Array }).gain[251] = 9;
    } as typeof pull);
    const s = scenarios.kiosk?.make({ seed: 1, size: 1 });
    if (!s) throw new Error('kiosk');
    try {
      const out = new Float64Array(s.width);
      for (let f = 0; f <= 3100; f++) s.step(f);
      if (reads) s.read(out);
      s.verify?.(3100);
      expect(pulls).toHaveBeenCalledOnce();
      const found = await s.check();
      expect(found[0]).toEqual({
        kind: 'fail',
        at: 3100,
        what: expect.stringMatching(/show on the wall: tile 251 reads gain 9 /),
      });
    } finally {
      s.close();
      pulls.mockRestore();
    }
  },
);

test('a kiosk run without frames reports no coverage and never starts a show', async () => {
  const s = scenarios.kiosk?.make({ seed: 1, size: 0.000001 });
  if (!s) throw new Error('kiosk');
  try {
    const findings = [{ kind: 'undecided', what: 'size 0.000001: no drift check ran' }];
    expect(await s.check()).toEqual(findings);
    expect(await s.check()).toEqual(findings);
    expect(s.stats().voices).toBe(0);
    expect(s.stats().now).toBeNaN();
  } finally {
    s.close();
  }
});

test('checking a completed kiosk again leaves its findings and clock alone', async () => {
  const s = scenarios.kiosk?.make({ seed: 1, size: 1 });
  if (!s) throw new Error('kiosk');
  try {
    s.step(0);
    expect(await s.check()).toEqual([]);
    const end = s.stats();
    expect(await s.check()).toEqual([]);
    expect(s.stats()).toEqual(end);
  } finally {
    s.close();
  }
});

test('draws tiny kiosk tiles within their cells with positive width and height', () => {
  const fills: [number, number, number, number][] = [];
  const ctx = {
    fillRect(x: number, y: number, w: number, h: number) {
      fills.push([x, y, w, h]);
    },
  } as unknown as CanvasRenderingContext2D;
  draw(ctx, 40, 40, new Float64Array(2000).fill(1), new Float64Array(8000));
  expect(fills).toHaveLength(2000);
  const cell = 40 / 45;
  for (const [i, [x, y, w, h]] of fills.entries()) {
    expect(w).toBeGreaterThan(cell * 0.5);
    expect(h).toBeGreaterThan(cell * 0.5);
    expect(x).toBeGreaterThanOrEqual((i % 45) * cell);
    expect(y).toBeGreaterThanOrEqual(Math.floor(i / 45) * cell);
    expect(x + w).toBeLessThan(((i % 45) + 1) * cell);
    expect(y + h).toBeLessThan((Math.floor(i / 45) + 1) * cell);
  }
});
