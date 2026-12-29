import type { Handle, Marked } from '@msb235/blits';
import { watched as registry } from '@msb235/blits';
import { build, FRAME_MS, SLIDE_MS } from '@stress/scenarios/deck/build';
import { doneWatch } from '@stress/scenarios/deck/done';
import { presenter } from '@stress/scenarios/deck/script';
import { draw } from '@stress/scenarios/deck/view';
import { expect, test, vi } from 'vitest';

const injected = vi.hoisted(() => ({
  marks: undefined as ((mark: Marked) => Marked[]) | undefined,
  closed: vi.fn(),
}));

vi.mock(import('@msb235/blits'), async (original) => {
  const real = await original();
  return {
    ...real,
    mix: <I, O, H = unknown>(...args: Parameters<typeof real.mix<I, O, H>>) => {
      const m = real.mix<I, O, H>(...args);
      const change = injected.marks;
      if (!change) return m;
      const marks = m.marks.bind(m);
      const close = m.close.bind(m);
      vi.spyOn(m, 'close').mockImplementation(() => {
        injected.closed();
        close();
      });
      vi.spyOn(m, 'marks').mockImplementation((...range) =>
        marks(...range)
          .flatMap((mark) =>
            mark.name === 's0b1' && mark.mark === 'start' ? change(mark) : [mark],
          )
          .filter(({ timestamp }) => timestamp >= range[0] && timestamp <= range[1]),
      );
      return m;
    },
  };
});

const moved = (mark: Marked) => ({ ...mark, timestamp: mark.timestamp + 50 });
test.each<[string, string, (mark: Marked) => Marked[]]>([
  ['a late start mark', 'start mark for slide 0 build 1', (k) => [moved(k)]],
  ['a duplicate before the right one', '2 start marks for slide 0 build 1', (k) => [moved(k), k]],
  ['a duplicate after the right one', '2 start marks for slide 0 build 1', (k) => [k, moved(k)]],
  [
    'a duplicate past the last slide',
    '2 start marks for slide 0 build 1',
    (k) => [k, { ...k, timestamp: 9000 }],
  ],
  [
    'a mark with the wrong voice',
    'start mark for slide 0 build 1 belongs to voice',
    (k) => [{ ...k, voice: (k.voice as number) - 1 }],
  ],
  ['an omitted start mark', 'missing start mark for slide 0 build 1', () => []],
])('%s fails without replacing the scheduled start', (_name, what, change) => {
  injected.marks = change;
  try {
    const d = build(0, 0.05, undefined);
    try {
      expect(d.markIssue).toEqual({ kind: 'fail', what: expect.stringContaining(what) });
      expect(d.builds[1]?.start).toBe(d.builds[0]?.ms);
    } finally {
      d.m.close();
    }
  } finally {
    injected.marks = undefined;
  }
});

test('a deck that throws during setup closes its mix', () => {
  injected.closed.mockClear();
  injected.marks = () => {
    throw new Error('no marks');
  };
  try {
    expect(() => build(0, 0.05, undefined)).toThrow('no marks');
    expect(injected.closed).toHaveBeenCalledOnce();
  } finally {
    injected.marks = undefined;
  }
});

test('first-build BACK falls forward without counting a backward seek', () => {
  const d = build(1, 0.05, undefined);
  try {
    const p = presenter(1, d);
    p.act(31);
    expect(p.latest()?.build.build).toBe(1);
    expect(p.stats().backs).toBe(0);
  } finally {
    d.m.close();
  }
});

test('a press settles once after the mix reaches the build end', () => {
  const d = build(0, 0.05, undefined);
  try {
    const p = presenter(0, d);
    p.act(41);
    const target = p.latest()?.build;
    if (!target) throw new Error('missing first press');
    d.m.rate = 0;
    d.m.sync(100 * FRAME_MS);
    expect(p.settled()).toBeUndefined();
    d.m.seek(target.start + target.ms);
    expect(p.settled()?.build).toBe(target);
    expect(p.settled()).toBeUndefined();
  } finally {
    d.m.close();
  }
});

/** Plays a presenter, holding the mix for 90 frames from each frame in `holds`; lists where it pressed. */
function pressed(holds: number[], frames: number) {
  const d = build(1, 0.25, undefined);
  try {
    const p = presenter(1, d);
    const entry = registry()
      .entries()
      .find((e) => Object.is(e.mix, d.m));
    if (!entry) throw new Error('expected a watched deck');
    const seek = vi.spyOn(d.m, 'seek');
    const presses: { f: number; to: unknown; mids: number }[] = [];
    let hold: ReturnType<typeof entry.hold> | undefined;
    for (let f = 0; f < frames; f++) {
      if (holds.includes(f)) hold = entry.hold();
      if (holds.includes(f - 90)) {
        const at = d.m.now;
        hold?.free();
        expect(d.m.now).toBe(at);
      }
      const before = seek.mock.calls.length;
      p.act(f);
      d.m.sync(f * FRAME_MS);
      if (seek.mock.calls.length > before)
        presses.push({ f, to: seek.mock.lastCall?.[0], mids: p.stats().mids });
    }
    expect(p.errors()).toEqual([]);
    return presses;
  } finally {
    d.m.close();
  }
}

test('a hold over a due press, and over a due second press, only puts them off', () => {
  const free = pressed([], 3000);
  const k = free.findIndex((x) => x.mids === 1);
  const first = free[0]?.f as number;
  const second = free[k]?.f as number;
  expect(k).toBeGreaterThan(1);
  // Each hold starts a frame before its press is due; the second is 90 frames later for the first.
  const held = pressed([first - 1, second - 1 + 90], 3180);
  expect(held).toEqual(free.map((x, i) => ({ ...x, f: x.f + (i < k ? 90 : 180) })));
});

test('large decks can seek to the start after the last slide has ended', () => {
  const d = build(0, 5, undefined);
  try {
    d.m.seek(200 * SLIDE_MS + 1000);
    d.m.sync(FRAME_MS);
    expect(() => d.m.seek(0)).not.toThrow();
    expect(d.m.now).toBe(0);
  } finally {
    d.m.close();
  }
});

test('repeated failed presses coalesce by target and error', () => {
  const d = build(0, 0.05, undefined);
  try {
    vi.spyOn(d.m, 'seek').mockImplementation(() => {
      throw new Error('no seek');
    });
    const p = presenter(0, d);
    for (let frame = 0; frame < 1000; frame++) p.act(frame);
    const next = p.errors().filter((what) => what.startsWith('next to slide 0 build 1 threw'));
    expect(next).toHaveLength(1);
    expect(next[0]).toContain('no seek');
  } finally {
    d.m.close();
  }
});

type Seek = ReturnType<typeof build>['m']['seek'];
test.each<[string, string, (seek: Seek, at: number) => void]>([
  [
    'throws',
    'threw Error: no seek',
    () => {
      throw new Error('no seek');
    },
  ],
  [
    'throws after landing',
    'threw Error: committed seek',
    (seek, at) => {
      seek(at);
      throw new Error('committed seek');
    },
  ],
  ['lands a frame off', 'landed at mix', (seek, at) => seek(Math.abs(at - FRAME_MS))],
])('a press whose seek %s counts as no action and is reported', (_name, what, press) => {
  const d = build(0, 0.05, undefined);
  try {
    const p = presenter(0, d);
    p.act(41);
    const before = p.latest();
    expect(before).toBeDefined();
    const seek = d.m.seek.bind(d.m);
    vi.spyOn(d.m, 'seek').mockImplementation((at) => press(seek, at as number));
    for (let frame = 42; frame < 5000; frame++) p.act(frame);
    expect(p.stats()).toMatchObject({ seeks: 1, backs: 0, jumps: 0, mids: 0 });
    expect(p.errors()[0]).toContain(what);
    expect(p.latest()).toBe(what === 'threw Error: no seek' ? before : undefined);
  } finally {
    d.m.close();
  }
});

test('the deck draws only active builds and centers labels in short cards', () => {
  const d = build(0, 0.05, undefined);
  const fillText = vi.fn();
  const fillRect = vi.fn();
  const ctx = {
    fillText,
    fillRect,
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
  try {
    draw(d, ctx, 500, 120);
    expect(fillRect).toHaveBeenCalledTimes(1);
    const [, y, , height] = fillRect.mock.calls[0] ?? [];
    expect(fillText).toHaveBeenLastCalledWith(
      'build 0',
      expect.any(Number),
      y + height / 2,
      expect.any(Number),
    );
    expect(ctx.textBaseline).toBe('alphabetic');
    fillText.mockClear();
    fillRect.mockClear();
    d.m.seek(2 * SLIDE_MS);
    draw(d, ctx, 500, 120);
    expect(fillRect).not.toHaveBeenCalled();
    expect(fillText).not.toHaveBeenCalled();
  } finally {
    d.m.close();
  }
});

test.each([80, 166, 500])(
  'cards and text stay inside a canvas %i px wide all through the slide',
  (w) => {
    const d = build(0, 0.05, undefined);
    const fillRect = vi.fn();
    const fillText = vi.fn();
    const ctx = { fillText, fillRect } as unknown as CanvasRenderingContext2D;
    try {
      for (let now = 0; now < SLIDE_MS; now += 50) {
        d.m.sync(now);
        draw(d, ctx, w, 300);
      }
      expect(fillRect).toHaveBeenCalled();
      for (const [x, , width] of fillRect.mock.calls) {
        expect(width).toBeGreaterThan(0);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + width).toBeLessThanOrEqual(w);
      }
      const labels = fillText.mock.calls.filter(([text]) => text.startsWith('build'));
      expect(labels).toHaveLength(fillRect.mock.calls.length);
      for (const [i, [, x, , room]] of labels.entries()) {
        const [left, , width] = fillRect.mock.calls[i] as [number, number, number, number];
        expect(room).toBeGreaterThan(0);
        expect(x).toBeGreaterThan(left);
        expect(x + room).toBeLessThan(left + width);
      }
      for (const [, x, , room] of fillText.mock.calls) {
        expect(room).toBeGreaterThan(0);
        expect(x + room).toBeLessThanOrEqual(w);
      }
    } finally {
      d.m.close();
    }
  },
);

function completion() {
  let resolve = () => {};
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** A handle whose state and promise the test sets, due to end at mix time 1000, and its watcher. */
function watched(state: Handle<never>['state'], done: Promise<void>) {
  const handle = { id: 42, state, done };
  const watch = doneWatch([handle as Handle<never>], [1000]);
  return {
    handle,
    watch: {
      ...watch,
      scan: (f: number, now = handle.state === 'done' ? 1000 : 0) => watch.scan(f, now),
    },
  };
}

test('duplicate done findings identify the frame the duplicate resolved', async () => {
  const original = completion();
  const duplicate = completion();
  const { handle, watch } = watched('done', original.promise);
  watch.scan(1);
  original.resolve();
  await null;
  handle.done = duplicate.promise;
  watch.scan(2);
  watch.scan(3);
  duplicate.resolve();
  await null;
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 3, what: expect.stringContaining('resolved done a second time') },
  ]);
});

test('a replacement done promise gets a grace window of its own', async () => {
  const original = completion();
  const { handle, watch } = watched('done', original.promise);
  original.resolve();
  for (let f = 0; f <= 100; f++) {
    watch.scan(f);
    await null;
  }
  handle.done = Promise.resolve();
  watch.scan(101);
  await null;
  watch.scan(102);
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 101, what: expect.stringContaining('resolved done a second time') },
  ]);
});

test('a done that resolves a frame before its voice is done is flagged as early', async () => {
  const c = completion();
  const { handle, watch } = watched('live', c.promise);
  watch.scan(1);
  c.resolve();
  await null;
  watch.scan(2);
  handle.state = 'done';
  watch.scan(3);
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 1, what: expect.stringContaining('before it was done') },
  ]);
});

test('a done whose voice a seek back revived before its handler ran is not early', async () => {
  const c = completion();
  const { handle, watch } = watched('done', c.promise);
  watch.scan(1);
  c.resolve();
  handle.state = 'live';
  handle.done = completion().promise;
  await null;
  watch.scan(2);
  expect(watch.findings()).toEqual([]);
});

test('a voice whose done promise keeps changing fails within one grace window', async () => {
  const { handle, watch } = watched('done', completion().promise);
  let f = 0;
  watch.scan(f);
  while (watch.outstanding() && f < 500) {
    handle.done = completion().promise;
    watch.scan(++f);
    await null;
  }
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 61, what: expect.stringContaining('its done never resolved') },
  ]);
});

test('replacements after a resolved ending share one further window', async () => {
  const original = completion();
  const { handle, watch } = watched('done', original.promise);
  watch.scan(0);
  original.resolve();
  await null;
  expect(watch.outstanding()).toBe(false);
  let f = 0;
  do {
    handle.done = completion().promise;
    watch.scan(++f);
    await null;
  } while (watch.outstanding() && f < 500);
  expect(f).toBe(62);
});

test('a handler that runs after its voice was revived leaves the next ending alone', async () => {
  const old = completion();
  const next = completion();
  const { handle, watch } = watched('done', old.promise);
  watch.scan(1);
  old.resolve();
  handle.state = 'live';
  handle.done = next.promise;
  watch.scan(2);
  await null;
  handle.state = 'done';
  watch.scan(3);
  next.resolve();
  await null;
  watch.scan(4);
  expect(watch.findings()).toEqual([]);
  expect(watch.outstanding()).toBe(false);
  expect(watch.stats().resolutions).toBe(2);
});

test('an ending a seek back revives before it resolved is still judged', async () => {
  const { handle, watch } = watched('done', completion().promise);
  watch.scan(1);
  handle.state = 'live';
  handle.done = completion().promise;
  watch.scan(30);
  expect(watch.outstanding()).toBe(true);
  expect(watch.findings()).toEqual([]);
  watch.scan(62);
  expect(watch.outstanding()).toBe(false);
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 62, what: expect.stringContaining('its done never resolved') },
  ]);
});

test('a promise that resolved at one ending fails when a later ending shows it again', async () => {
  const first = completion();
  const { handle, watch } = watched('done', first.promise);
  watch.scan(1);
  first.resolve();
  await null;
  handle.state = 'live';
  const second = completion();
  handle.done = second.promise;
  watch.scan(2);
  handle.state = 'done';
  handle.done = first.promise;
  second.resolve();
  watch.scan(3);
  await null;
  watch.scan(4);
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 3, what: expect.stringContaining('resolved at an earlier ending') },
  ]);
  expect(watch.stats().resolutions).toBe(2);
});

test('a voice still live past its scheduled end fails, unless the mix goes back in time', () => {
  const { watch } = watched('live', completion().promise);
  watch.scan(0, 1000);
  expect(watch.outstanding()).toBe(false);
  for (let f = 1; f <= 50; f++) watch.scan(f, 1000 + f);
  watch.scan(51, 500);
  expect(watch.outstanding()).toBe(false);
  let f = 51;
  do watch.scan(++f, 2000);
  while (watch.outstanding());
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 113, what: expect.stringContaining('still live 61 frames after') },
  ]);
});

test('a seek back onto the end of a voice, which the next sync ends again, is a new ending', async () => {
  const first = completion();
  const { handle, watch } = watched('done', first.promise);
  watch.scan(1, 1500);
  first.resolve();
  await null;
  const again = completion();
  handle.state = 'live';
  watch.soughtBack(1000);
  handle.done = again.promise;
  handle.state = 'done';
  watch.scan(2, 1016);
  again.resolve();
  await null;
  expect(watch.findings()).toEqual([]);
  expect(watch.outstanding()).toBe(false);
  const extra = completion();
  handle.done = extra.promise;
  watch.scan(3, 1033);
  extra.resolve();
  await null;
  expect(watch.findings()).toHaveLength(1);
});

test('a postponed second press is dropped when the first entrance has played out', () => {
  const presses = pressed([], 3000);
  const k = presses.findIndex((x) => x.mids === 1);
  const due = presses[k]?.f as number;
  const d = build(1, 0.25, undefined);
  const p = presenter(1, d);
  try {
    for (let f = 0; f < due; f++) {
      p.act(f);
      d.m.sync(f * FRAME_MS);
    }
    const target = p.latest()?.build;
    if (!target) throw new Error('expected an entrance');
    const entry = registry()
      .entries()
      .find((e) => Object.is(e.mix, d.m));
    if (!entry) throw new Error('expected a watched deck');
    const hold = entry.hold();
    p.act(due);
    hold.seek(target.start + target.ms);
    expect(p.settled()?.build).toBe(target);
    hold.free();
    p.act(due + 1);
    expect(p.stats().mids).toBe(0);
    expect(p.latest()?.build).toBe(target);
  } finally {
    d.m.close();
  }
});

test('deck cards fit their own rows on a short canvas', () => {
  const d = build(0, 0.25, undefined);
  try {
    const slide = d.builds.find((b) => b.build === 5)?.slide;
    if (slide === undefined) throw new Error('expected six builds');
    d.m.seek((slide + 1) * SLIDE_MS - 1);
    const fillRect = vi.fn();
    const ctx = { fillRect, fillText: vi.fn() } as unknown as CanvasRenderingContext2D;
    draw(d, ctx, 500, 60);
    expect(fillRect).toHaveBeenCalledTimes(6);
    let bottom = 0;
    for (const [, top, , height] of fillRect.mock.calls) {
      expect(top).toBeGreaterThanOrEqual(bottom);
      expect(height).toBeGreaterThan(0);
      bottom = top + height;
    }
    expect(bottom).toBeLessThanOrEqual(60);
  } finally {
    d.m.close();
  }
});

test.each([false, true])(
  'an ending cannot reuse the previous pass promise (resolved: %s)',
  async (resolved) => {
    const c = completion();
    const { handle, watch } = watched('done', c.promise);
    watch.scan(1, 1500);
    if (resolved) {
      c.resolve();
      await null;
    }
    handle.state = 'live';
    watch.soughtBack(resolved ? 1000 : 900);
    if (!resolved) watch.scan(2, 900);
    handle.state = 'done';
    watch.scan(3, 1016);
    c.resolve();
    await null;
    expect(watch.findings()).toContainEqual({
      kind: 'fail',
      at: 3,
      what: expect.stringContaining('an earlier ending'),
    });
  },
);

test('a voice first seen done before its scheduled end fails', async () => {
  const c = completion();
  const { watch } = watched('done', c.promise);
  watch.scan(1, 500);
  c.resolve();
  await null;
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 1, what: expect.stringContaining('before its scheduled end') },
  ]);
});

test('a voice first seen done outside the grace period fails', async () => {
  const c = completion();
  const { handle, watch } = watched('live', c.promise);
  for (let f = 1; f <= 61; f++) watch.scan(f, 1000 + f);
  handle.state = 'done';
  watch.scan(62, 1062);
  c.resolve();
  await null;
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 62, what: expect.stringContaining('61 frames after') },
  ]);
});

test('an early resolution is still early when the live voice replaces its promise', async () => {
  const c = completion();
  const { handle, watch } = watched('live', c.promise);
  watch.scan(1, 100);
  c.resolve();
  handle.done = completion().promise;
  watch.scan(2, 116);
  await null;
  expect(
    watch.findings().some(({ what }) => what.includes('resolved its done while still live')),
  ).toBe(true);
});

test('a seek onto the boundary resets overdue grace even when sync passes it again', () => {
  const { watch } = watched('live', completion().promise);
  for (let f = 1; f <= 61; f++) watch.scan(f, 1000 + f);
  watch.soughtBack(1000);
  watch.scan(62, 1016);
  expect(watch.findings()).toEqual([]);
  expect(watch.outstanding()).toBe(true);
});

test('a boundary seek that keeps the finished voice also keeps its ending', async () => {
  const c = completion();
  const { watch } = watched('done', c.promise);
  watch.scan(1, 1500);
  c.resolve();
  await null;
  watch.soughtBack(1000);
  watch.scan(2, 1016);
  expect(watch.findings()).toEqual([]);
  expect(watch.outstanding()).toBe(false);
});
