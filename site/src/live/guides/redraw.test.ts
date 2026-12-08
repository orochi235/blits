// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { redraws } from './redraw';

afterEach(() => vi.useRealTimers());

it.each([false, true])('ignores redraw requests after stop with a queued frame=%s', (queued) => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  const draw = vi.fn();
  const offSeek = vi.fn();
  const offWake = vi.fn();
  const redraw = redraws({ onSeek: () => offSeek, onWake: () => offWake }, draw);
  if (queued) redraw.request();
  redraw.stop();
  redraw.request();
  vi.runAllTimers();
  expect(draw).not.toHaveBeenCalled();
  expect(offSeek).toHaveBeenCalledOnce();
  expect(offWake).toHaveBeenCalledOnce();
});

it.each([false, true])('draws once when the loop callback is queued first=%s', (first) => {
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout'],
  });
  const paint = vi.fn();
  const redraw = redraws({ onSeek: () => () => {}, onWake: () => () => {} }, paint);
  if (first) requestAnimationFrame(redraw.draw);
  redraw.request();
  if (!first) requestAnimationFrame(redraw.draw);
  vi.runAllTimers();
  expect(paint).toHaveBeenCalledOnce();
  redraw.request();
  vi.runAllTimers();
  expect(paint).toHaveBeenCalledTimes(2);
  redraw.stop();
});
