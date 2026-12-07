import type { Handle } from '@msb235/blits';
import { build, FRAME_MS, SLIDE_MS } from '@stress/scenarios/deck/build';
import { doneWatch } from '@stress/scenarios/deck/done';
import { presenter } from '@stress/scenarios/deck/script';
import { draw } from '@stress/scenarios/deck/view';
import { expect, test, vi } from 'vitest';

const injected = vi.hoisted(() => ({ lateMark: false }));

vi.mock(import('@msb235/blits'), async (original) => {
  const real = await original();
  return {
    ...real,
    mix: <I, O, H = unknown>(...args: Parameters<typeof real.mix<I, O, H>>) => {
      const m = real.mix<I, O, H>(...args);
      if (!injected.lateMark) return m;
      const marks = m.marks.bind(m);
      vi.spyOn(m, 'marks').mockImplementation((...range) =>
        marks(...range).map((mark) =>
          mark.name === 's0b1' && mark.mark === 'start'
            ? { ...mark, timestamp: mark.timestamp + 50 }
            : mark,
        ),
      );
      return m;
    },
  };
});

test('late start marks are reported without replacing the scheduled start', () => {
  injected.lateMark = true;
  try {
    const d = build(0, 0.05, undefined);
    try {
      expect(d.markIssue).toMatchObject({
        kind: 'fail',
        what: expect.stringContaining('start mark for slide 0 build 1'),
      });
      expect(d.builds[1]?.start).toBe(d.builds[0]?.ms);
    } finally {
      d.m.close();
    }
  } finally {
    injected.lateMark = false;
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
}, 15_000);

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
    expect(fillText).toHaveBeenLastCalledWith('build 0', expect.any(Number), y + height / 2);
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

function completion() {
  let resolve = () => {};
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test('duplicate done findings identify the frame the duplicate resolved', async () => {
  const original = completion();
  const duplicate = completion();
  let done = original.promise;
  const handle = {
    id: 42,
    state: 'done',
    get done() {
      return done;
    },
  } as Handle<never>;
  const watch = doneWatch([handle]);
  watch.scan(1);
  original.resolve();
  await null;
  done = duplicate.promise;
  watch.scan(2);
  watch.scan(3);
  duplicate.resolve();
  await null;
  expect(watch.findings()).toEqual([
    { kind: 'fail', at: 3, what: expect.stringContaining('resolved done a second time') },
  ]);
});
