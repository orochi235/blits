import { build, FRAME_MS, readInto } from '@stress/scenarios/deck/build';
import { deck } from '@stress/scenarios/deck/scenario';
import { afterEach, expect, test, vi } from 'vitest';

vi.mock(import('@stress/scenarios/deck/build'), async (original) => {
  const real = await original();
  return { ...real, build: vi.fn(real.build), readInto: vi.fn(real.readInto) };
});

const make = () => deck({ seed: 0, size: 0.05 });
const play = (s: ReturnType<typeof make>, frames = 44) => {
  const buf = new Float64Array(s.width);
  for (let f = 0; f < frames; f++) {
    s.step(f);
    s.read(buf);
    s.verify?.(f);
  }
};

afterEach(() => vi.resetAllMocks());

test('fresh decks replay the same checkpoint at different cadences', async () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  const live = make();
  const replays: number[][] = [];
  vi.mocked(build).mockImplementation((...args) => {
    const d = real(...args);
    const times: number[] = [];
    replays.push(times);
    const sync = d.m.sync.bind(d.m);
    vi.spyOn(d.m, 'sync').mockImplementation((now) => {
      times.push(now);
      return sync(now);
    });
    return d;
  });
  try {
    play(live);
    expect(await live.check()).toEqual([]);
    const [fast, slow] = replays.slice(-2);
    expect(fast?.[0]).toBe(FRAME_MS);
    expect(slow?.[0]).toBe(1000 / 45);
    expect(fast?.at(-1)).toBe(slow?.at(-1));
  } finally {
    live.close();
  }
});

test('a failed fresh replay preserves existing findings and checks later checkpoints', async () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  const compare = vi.mocked(build);
  compare.mockImplementationOnce((...args) => ({
    ...real(...args),
    markIssue: { kind: 'fail', what: 'missing start mark' },
  }));
  const live = make();
  const failed = real(0, 0.05, undefined);
  const close = vi.spyOn(failed.m, 'close');
  vi.spyOn(failed.m, 'seek').mockImplementation(() => {
    throw new Error('bad seek');
  });
  compare.mockReturnValueOnce(failed);
  try {
    play(live);
    expect(await live.check()).toEqual([
      { kind: 'fail', what: 'missing start mark' },
      { kind: 'fail', at: 41, what: expect.stringContaining('60 fps threw Error: bad seek') },
    ]);
    expect(close).toHaveBeenCalledOnce();
    expect(live.stats().checked).toBe(2);
  } finally {
    live.close();
  }
});

test('a fresh replay whose seek lands elsewhere is reported', async () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  const live = make();
  const off = real(0, 0.05, undefined);
  const seek = off.m.seek.bind(off.m);
  vi.spyOn(off.m, 'seek').mockImplementation((at) => seek((at as number) + FRAME_MS));
  vi.mocked(build).mockReturnValueOnce(off);
  try {
    play(live);
    expect(await live.check()).toEqual([
      { kind: 'fail', at: 41, what: expect.stringContaining('60 fps landed at mix') },
    ]);
  } finally {
    live.close();
  }
});

test.each([NaN, Infinity])(
  'flags nonfinite poses produced by the live deck and fresh replays (%s)',
  async (bad) => {
    const live = make();
    vi.mocked(readInto).mockImplementation((_d, out) => {
      out[0] = bad;
    });
    try {
      play(live);
      const found = await live.check();
      expect(found[0]).toMatchObject({
        kind: 'fail',
        what: expect.stringContaining('nonfinite pose'),
      });
    } finally {
      live.close();
    }
  },
);
