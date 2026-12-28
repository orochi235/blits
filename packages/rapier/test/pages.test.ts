import type { HistoryStore, Paged } from '@msb235/blits';
import { expect, it } from 'vitest';
import { FrameLog } from '../src/frames.js';
import { paging, physicsStore } from '../src/store.js';

/** A store in memory, one record per key; while `gate` holds, its loads wait with the records they read. */
function memory() {
  const held = new Map<string, Paged>();
  const store = {
    gate: undefined as Promise<void> | undefined,
    page(out: readonly Paged[]) {
      for (const r of out)
        held.set(JSON.stringify([r.mix, r.stream, r.voice, r.subject, r.seq]), r);
    },
    async load() {
      const all = [...held.values()];
      await store.gate;
      return all;
    },
    cut(seq: number) {
      for (const [k, r] of held) if (r.seq > seq) held.delete(k);
    },
  } satisfies HistoryStore & { gate: Promise<void> | undefined };
  return store;
}

it('takes the later page of a branch paged again while the store loads', async () => {
  const inner = memory();
  const store = physicsStore(inner);
  const frames = new FrameLog(
    'test',
    Math.floor,
    () => ({ now: 0, timestamp: 0 }),
    () => 0,
  );
  paging.get(store)?.add(frames);
  const leave = (force: number) => {
    frames.record({ at: 20, seq: force, pushes: { 0: [force] }, holds: {}, goals: {} }, 10);
    frames.stash(7, 10);
    frames.forget(100, store.page);
  };
  leave(1);
  let open = () => {};
  inner.gate = new Promise((resolve) => {
    open = resolve;
  });
  const loading = store.load(10);
  leave(2);
  open();
  await loading;
  frames.unstash(7, 10);
  expect(frames.atStep(20)?.pushes).toEqual({ 0: [2] });
});
