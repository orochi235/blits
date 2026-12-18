import { kit, mix, patch, sum, transport } from '@msb235/blits';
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
