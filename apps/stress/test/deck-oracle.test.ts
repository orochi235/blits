import { build, FRAME_MS, readInto, SLIDE_MS } from '@stress/scenarios/deck/build';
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
      { kind: 'fail', at: 0, what: expect.stringContaining('60 fps threw Error: bad seek') },
    ]);
    expect(close).toHaveBeenCalledOnce();
    expect(live.stats().checked).toBe(39);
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
      { kind: 'fail', at: 0, what: expect.stringContaining('60 fps landed at mix') },
    ]);
  } finally {
    live.close();
  }
});

test('a fresh replay built with its marks wrong is reported, once for each issue', async () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  const live = make();
  const bad: typeof real = (...args) => ({
    ...real(...args),
    markIssue: { kind: 'fail', what: 'missing start mark' },
  });
  vi.mocked(build).mockImplementationOnce(bad).mockImplementationOnce(bad);
  try {
    play(live);
    expect(await live.check()).toEqual([
      { kind: 'fail', at: 0, what: expect.stringMatching(/60 fps .*missing start mark/) },
    ]);
    expect(live.stats().checked).toBe(39);
  } finally {
    live.close();
  }
});

test('a fresh replay whose clock stops a frame short is reported even where every pose is settled', async () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  const live = make();
  vi.mocked(build).mockImplementation((...args) => {
    const d = real(...args);
    const sync = d.m.sync.bind(d.m);
    let seekTo = 0;
    const seek = d.m.seek.bind(d.m);
    vi.spyOn(d.m, 'seek').mockImplementation((at) => {
      seekTo = at as number;
      return seek(at);
    });
    // Past the slide every build has left, so the frame missing shows in no pose.
    vi.spyOn(d.m, 'sync').mockImplementation((now) =>
      sync(seekTo + now > 4100 ? now - FRAME_MS : now),
    );
    return d;
  });
  try {
    play(live, 40);
    for (let f = 40; f < 260; f++) {
      live.step(f);
      live.verify?.(f);
    }
    const found = await live.check();
    expect(found.some((x) => /ended at mix/.test(x.what))).toBe(true);
    expect(found.every((x) => /fresh replay .* ended at mix/.test(x.what))).toBe(true);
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
      expect(live.stats()).toMatchObject({ checked: 0, checkedMid: 0 });
    } finally {
      live.close();
    }
  },
);

test('a check plays no further frame for completions already resolved', async () => {
  const live = make();
  try {
    // Presses are seeded, so the first frame a slide's builds end on is found by playing to it.
    let frame = 0;
    const voices = () => live.stats().voices as number;
    let before = voices();
    for (; frame < 1000; frame++) {
      live.step(frame);
      live.verify?.(frame);
      if (voices() < before) break;
      before = voices();
    }
    expect(voices()).toBeLessThan(before);
    const { now } = live.stats();
    expect(await live.check()).toEqual([]);
    expect(live.stats().now).toBe(now);
    expect(live.stats().resolutions).toBeGreaterThan(0);
  } finally {
    live.close();
  }
});

test('a nonfinite number does not hide a finite one that differs beside it', async () => {
  const read = vi.mocked(readInto).getMockImplementation();
  if (!read) throw new Error('missing deck builder');
  const live = make();
  let playing = true;
  vi.mocked(readInto).mockImplementation((d, out) => {
    read(d, out);
    if (!playing) return;
    out[0] = Number.NaN;
    out[1] = 1234;
  });
  try {
    play(live, 1);
    playing = false;
    expect(await live.check()).toEqual([
      { kind: 'fail', at: 0, what: expect.stringContaining('nonfinite pose') },
      { kind: 'fail', at: 0, what: expect.stringMatching(/build 1 x live 1234 .* 1 of /) },
    ]);
    expect(live.stats()).toMatchObject({ checked: 0, checkedMid: 0 });
  } finally {
    live.close();
  }
});

test('a nonfinite live pose does not hide fresh decks that disagree with each other', async () => {
  const read = vi.mocked(readInto).getMockImplementation();
  if (!read) throw new Error('missing deck builder');
  const live = make();
  let fresh = -1;
  vi.mocked(readInto).mockImplementation((d, out) => {
    read(d, out);
    if (fresh < 0) out.fill(Number.NaN);
    else out[1] = fresh++;
  });
  try {
    play(live, 1);
    fresh = 0;
    expect(await live.check()).toEqual([
      { kind: 'fail', at: 0, what: expect.stringContaining('nonfinite pose') },
      { kind: 'fail', at: 0, what: expect.stringContaining('differently by frame rate alone') },
    ]);
    expect(live.stats()).toMatchObject({ checked: 0, framedAt: 1 });
  } finally {
    live.close();
  }
});

test('a completion still pending when the frames stop is judged before the check reports', async () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  let state = 'live';
  let seekToEnd = () => {};
  vi.mocked(build).mockImplementationOnce((...args) => {
    const d = real(...args);
    seekToEnd = () => d.m.seek(SLIDE_MS);
    const stuck = { id: -1, done: new Promise<void>(() => {}) };
    Object.defineProperty(stuck, 'state', { get: () => state });
    return {
      ...d,
      handles: [stuck as unknown as (typeof d.handles)[number], ...d.handles.slice(1)],
    };
  });
  const live = make();
  try {
    play(live, 20);
    live.step(20);
    seekToEnd();
    state = 'done';
    live.verify?.(20);
    const found = await live.check();
    expect(found).toEqual([
      { kind: 'fail', at: 81, what: expect.stringContaining('its done never resolved') },
    ]);
    const stats = live.stats();
    expect(stats.seeks).toBe(0);
    expect(await live.check()).toEqual(found);
    expect(live.stats()).toEqual(stats);
  } finally {
    live.close();
  }
});

test('a failed replay does not hide nonfinite values in the live pose', async () => {
  const real = vi.mocked(build).getMockImplementation();
  const read = vi.mocked(readInto).getMockImplementation();
  if (!real || !read) throw new Error('missing deck builder');
  const live = make();
  const failed = real(0, 0.05, undefined);
  vi.spyOn(failed.m, 'seek').mockImplementation(() => {
    throw new Error('bad seek');
  });
  vi.mocked(build).mockReturnValueOnce(failed);
  let playing = true;
  vi.mocked(readInto).mockImplementation((d, out) => {
    read(d, out);
    if (playing) out[0] = Number.NaN;
  });
  try {
    play(live);
    playing = false;
    const opening = (await live.check()).filter((f) => f.at === 0);
    expect(opening).toEqual([
      { kind: 'fail', at: 0, what: expect.stringContaining('60 fps threw Error: bad seek') },
      { kind: 'fail', at: 0, what: expect.stringMatching(/nonfinite pose .*: live .* is NaN$/) },
    ]);
  } finally {
    live.close();
  }
});

test.each([
  [60, 'throws'],
  [45, 'throws'],
  [60, 'NaN'],
  [45, 'NaN'],
])('compares live with the surviving cadence when %i fps returns %s', async (fps, fault) => {
  const real = vi.mocked(build).getMockImplementation();
  const read = vi.mocked(readInto).getMockImplementation();
  if (!real || !read) throw new Error('missing deck builder');
  const live = make();
  const fast = real(0, 0.05, undefined);
  const slow = real(0, 0.05, undefined);
  const bad = fps === 60 ? fast : slow;
  vi.mocked(build).mockReturnValueOnce(fast).mockReturnValueOnce(slow);
  if (fault === 'throws')
    vi.spyOn(bad.m, 'seek').mockImplementation(() => {
      throw new Error('bad seek');
    });
  vi.mocked(readInto).mockImplementation((d, out) => {
    read(d, out);
    out[0] = d === bad ? Number.NaN : d === fast ? 20 : d === slow ? 30 : 10;
  });
  try {
    play(live, 1);
    const found = await live.check();
    expect(found).toHaveLength(2);
    expect(found[1]?.what).toContain(
      fps === 60 ? 'live 10 fresh 30 at 45 fps' : 'live 10 fresh 20 at 60 fps',
    );
    expect(live.stats()).toMatchObject({ checked: 0, checkedMid: 0 });
  } finally {
    live.close();
  }
});

test('a debugger scrub before the target contributes no checkpoint', async () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  const d = real(0, 0.05, undefined);
  vi.mocked(build).mockReturnValueOnce(d);
  const live = make();
  try {
    for (let f = 0; f <= 41; f++) live.step(f);
    expect(d.m.now).toBeGreaterThan(0);
    d.m.seek(0);
    live.verify?.(42);
    expect(await live.check()).toEqual([]);
    expect(vi.mocked(build)).toHaveBeenCalledOnce();
  } finally {
    live.close();
  }
});

test('closing the deck unsubscribes its seek listener', () => {
  const real = vi.mocked(build).getMockImplementation();
  if (!real) throw new Error('missing deck builder');
  const d = real(0, 0.05, undefined);
  const onSeek = d.m.onSeek.bind(d.m);
  const unsubscribed = vi.fn();
  vi.spyOn(d.m, 'onSeek').mockImplementation((listen) => {
    const off = onSeek(listen);
    return () => {
      unsubscribed();
      off();
    };
  });
  vi.mocked(build).mockReturnValueOnce(d);
  make().close();
  expect(unsubscribed).toHaveBeenCalledOnce();
});
