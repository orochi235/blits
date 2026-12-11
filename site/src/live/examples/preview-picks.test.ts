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
    return { mix: view };
  };
  const draw = vi.fn();
  const release = vi.fn();
  const picks = previewPicks<ReturnType<typeof make>>(show, draw, release);
  return { show, make, draw, release, picks };
};

test('a seek shows the pick whose mix the transport has there', () => {
  const { show, make, draw, picks } = setup(1000);
  const first = make(1);
  picks.keep(first);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  show.drop(first.mix);
  const second = make(2);
  picks.keep(second);
  show.sync(60);
  show.seek({ frame: before });
  expect(draw.mock.lastCall?.[0]).toBe(first);
  expect(first.mix.probe('cell').x).toBe(1);
  show.seek(60);
  expect(draw.mock.lastCall?.[0]).toBe(second);
  picks.close();
});

test('a pick on a replaced branch never shows again, and is let go once out of reach', () => {
  const { show, make, draw, release, picks } = setup(100);
  const first = make(1);
  picks.keep(first);
  show.sync(20);
  const before = show.seq;
  show.sync(40);
  show.drop(first.mix);
  const second = make(2);
  picks.keep(second);
  show.sync(60);
  show.seek({ frame: before });
  show.drop(first.mix);
  const third = make(3);
  picks.keep(third);
  picks.follow();
  expect(show.has(second.mix)).toBe(false);
  expect(release.mock.calls.map(([p]) => p)).toEqual([second]);
  for (let t = 40; t <= 300; t += 20) {
    show.sync(t);
    picks.follow();
    expect(draw.mock.lastCall?.[0]).toBe(third);
  }
  expect(release.mock.calls.map(([p]) => p)).toEqual([second, first]);
  picks.close();
  expect(release).toHaveBeenLastCalledWith(third);
});
