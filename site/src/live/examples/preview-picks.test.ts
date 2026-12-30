import { kit, mix, patch, sum, transport, watched } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, test, vi } from 'vitest';
import { previewPicks } from './preview-picks';

const setup = (ms: number) => {
  const show = transport({ history: { ms, tape } });
  show.sync(0);
  const make = (x: number) => {
    const view = mix<string, { x: number }>(kit({ x: sum() }), { transport: show });
    view.cue({
      patch: patch<string, { x: number }>(100, () => ({ x }), { writes: ['x'] }),
      loop: true,
    });
    return { mixes: [view] as [typeof view] };
  };
  const draw = vi.fn();
  const picks = previewPicks<ReturnType<typeof make>>(show, draw);
  return { show, make, draw, picks };
};

test('a seek shows the pick whose mix the transport has there', () => {
  const { show, make, draw, picks } = setup(1000);
  const first = make(1);
  picks.keep(first);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  const second = make(2);
  picks.keep(second);
  show.sync(60);
  show.seek({ frame: before });
  picks.follow();
  expect(draw.mock.lastCall?.[0]).toBe(first);
  expect(first.mixes[0].probe('cell').x).toBe(1);
  show.seek(60);
  picks.follow();
  expect(draw.mock.lastCall?.[0]).toBe(second);
  picks.close();
});

test('a pick on a replaced branch never shows again, and is let go once out of reach', () => {
  const { show, make, draw, picks } = setup(100);
  const first = make(1);
  picks.keep(first);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  const second = make(2);
  picks.keep(second);
  show.sync(60);
  show.seek({ frame: before });
  picks.follow();
  const third = make(3);
  const closed = [first, second, third].map((pick) => vi.spyOn(pick.mixes[0], 'close'));
  const closes = () => closed.map((close) => close.mock.calls.length);
  picks.keep(third);
  picks.follow();
  expect(show.has(second.mixes[0])).toBe(false);
  expect(closes()).toEqual([0, 1, 0]);
  for (let t = 40; t <= 300; t += 20) {
    show.sync(t);
    picks.follow();
    expect(draw.mock.lastCall?.[0]).toBe(third);
  }
  expect(closes()).toEqual([1, 1, 0]);
  picks.close();
  expect(closes()).toEqual([1, 1, 1]);
});

test('a pick that went quiet before it was replaced is still there to seek back to', () => {
  const { show, draw, picks } = setup(1000);
  const quiet = {
    mixes: [mix<string, { x: number }>(kit({ x: sum() }), { transport: show })] as const,
  };
  picks.keep(quiet as never);
  show.sync(40);
  const before = show.seq;
  show.sync(60);
  picks.keep({ mixes: [mix<string, { x: number }>(kit({ x: sum() }), { transport: show })] });
  show.sync(80);
  picks.follow();
  show.seek({ frame: before });
  picks.follow();
  expect(draw.mock.lastCall?.[0]).toBe(quiet);
  picks.close();
});

test('every pick made while paused can be restored by frame', () => {
  const { show, make, draw, picks } = setup(1000);
  const played = make(1);
  picks.keep(played);
  show.sync(20);
  show.sync(40);
  show.rate = 0;
  const made = [2, 3, 4, 5].map((x) => {
    const pick = make(x);
    const close = vi.spyOn(pick.mixes[0], 'close');
    picks.keep(pick);
    show.sync(40 + 40 * x);
    picks.follow();
    const frame = show.seq;
    show.sync(60 + 40 * x);
    return { pick, close, frame };
  });
  const kept = vi.spyOn(played.mixes[0], 'close');
  expect(made.map(({ close }) => close.mock.calls.length)).toEqual([0, 0, 0, 0]);
  const hold = watched()
    .entries()
    .find((entry) => entry.mix === made[3]?.pick.mixes[0])
    ?.hold();
  expect(hold).toBeDefined();
  for (const { pick, frame } of made.toReversed()) {
    hold?.seek({ frame });
    picks.follow();
    expect(picks.current).toBe(pick);
  }
  hold?.seek(20);
  picks.follow();
  expect(draw.mock.lastCall?.[0]).toBe(played);
  hold?.free();
  draw.mockClear();
  for (let i = 0; i < 20; i++) {
    show.sync(show.timestamp + 20);
    picks.follow();
  }
  expect(made.map(({ pick }) => draw.mock.calls.some(([shown]) => shown === pick))).toEqual([
    true,
    true,
    true,
    true,
  ]);
  expect(kept).not.toHaveBeenCalled();
  picks.close();
});

test('a pick is shown once, by the next follow', () => {
  const { make, draw, picks } = setup(1000);
  const passed = make(1);
  const pick = make(2);
  picks.keep(passed);
  picks.keep(pick);
  expect(picks.current).toBe(pick);
  expect(draw).not.toHaveBeenCalled();
  picks.follow();
  picks.follow();
  expect(draw.mock.calls).toEqual([[pick]]);
  picks.close();
});

test('locks picks while a debugger holds the clock behind one it recorded', () => {
  const { show, make, picks } = setup(1000);
  picks.keep(make(1));
  show.sync(20);
  show.sync(40);
  const later = make(2);
  picks.keep(later);
  show.sync(60);
  const hold = watched()
    .entries()
    .find((entry) => Object.is(entry.mix, later.mixes[0]))
    ?.hold();
  picks.follow();
  expect(picks.locked()).toBe(false);
  hold?.seek(20);
  picks.follow();
  expect(picks.locked()).toBe(true);
  hold?.seek(60);
  picks.follow();
  expect(picks.locked()).toBe(false);
  hold?.free();
  picks.close();
});

test.each([0, 1])('restores a pick at the current focus gain (%s) before drawing', (gain) => {
  const { show, make, draw, picks } = setup(1000);
  const first = make(1);
  picks.keep(first);
  picks.follow();
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  first.mixes[0].gain = 0.5;
  const second = make(2);
  picks.keep(second);
  expect(second.mixes[0].gain).toBe(0.5);
  picks.follow();
  second.mixes[0].gain = gain;
  show.sync(60);
  draw.mockImplementation((pick) => {
    expect(pick).toBe(first);
    expect(pick.mixes[0].gain).toBe(gain);
  });
  show.seek({ frame: before });
  picks.follow();
  expect(draw.mock.lastCall?.[0]).toBe(first);
  picks.close();
});

test('a host call on a paused branch releases the abandoned pick', () => {
  const { show, make, picks } = setup(100);
  const first = make(1);
  picks.keep(first);
  show.sync(20);
  show.rate = 0;
  show.sync(40);
  const before = show.seq;
  show.sync(60);
  show.sync(80);
  const second = make(2);
  const closed = vi.spyOn(second.mixes[0], 'close');
  picks.keep(second);
  show.sync(100);
  picks.follow();
  show.seek({ frame: before });
  expect(show.has(first.mixes[0])).toBe(true);
  expect(show.has(second.mixes[0])).toBe(false);
  first.mixes[0].cue({ patch: patch(500, () => ({ x: 4 }), { writes: ['x'] }) });
  show.rate = 1;
  show.sync(200);
  picks.follow();
  expect(picks.current).toBe(first);
  expect(closed).toHaveBeenCalledOnce();
  picks.close();
});
