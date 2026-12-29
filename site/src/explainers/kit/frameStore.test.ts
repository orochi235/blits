import { expect, it, vi } from 'vitest';
import { createFrameStore } from './frameStore';

it('gives each frame subscription its own lifetime', () => {
  const store = createFrameStore<number>();
  const refresh = vi.fn();
  const first = store.subscribe(refresh);
  const second = store.subscribe(refresh);
  first();
  first();
  store.set(1);
  expect(refresh).toHaveBeenCalledTimes(1);
  second();
  store.set(2);
  expect(refresh).toHaveBeenCalledTimes(1);
});
