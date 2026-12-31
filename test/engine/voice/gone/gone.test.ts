import { describe, expect, it } from 'vitest';
import { Frames } from '../../../../src/engine/history/frames.js';
import type { Frame } from '../../../../src/engine/time/transport/transport.js';
import {
  expireGone as expire,
  GoneIndex,
  goneIndex,
} from '../../../../src/engine/voice/gone/gone.js';

/**
 * The part of a mix `expireGone` reads and writes, over gone voices finished at `reached`, each in
 * the frame numbered for its time.
 */
const stub = (reached: number[]) => {
  const gone = reached.map((reachedTo) => ({
    reachedTo,
    doneAt: reachedTo,
    cuedSeq: Number.NEGATIVE_INFINITY,
    doneSeq: reachedTo,
    named: null,
    staggers: null,
    spec: {},
    ref: { voice: {} },
  }));
  return {
    gone,
    goneIx: new GoneIndex(),
    parters: new Set(),
    departed: { add() {} },
    markIx: { drop() {} },
    idleSweep: { again: false },
    transport: { forgotTo: Number.NEGATIVE_INFINITY, frames: new Frames() },
    scored: { gone: null },
  };
};

/** Expires `mix` back to `reach`, where history holds the frame that landed there. */
function expireGone(mix: never, reach: number, page?: Parameters<typeof expire>[2]): void {
  const { frames } = (mix as ReturnType<typeof stub>).transport;
  frames.push({ at: reach, seq: reach, k: 0, u: reach } as Frame);
  expire(mix, reach, page);
}

describe('expireGone', () => {
  it('lets go of the voices finished before the reach, keeping the rest in order', () => {
    const mix = stub([50, 3, 20, 1, 60]);
    expireGone(mix as never, 10);
    expect(mix.gone.map((v) => v.reachedTo)).toEqual([50, 20, 60]);
  });

  it('keeps more voices at the front than a call can take arguments', () => {
    const n = 300_000;
    const reached = [n + 1, 0];
    for (let i = 1; i <= n; i++) reached.push(i);
    const mix = stub(reached);
    expireGone(mix as never, 1);
    expect(mix.gone.length).toBe(n + 1);
    expect(mix.gone[0]?.reachedTo).toBe(n + 1);
    expect(mix.gone[n]?.reachedTo).toBe(n);
  });

  it('under a store, asks once after each voice that cannot page out, not at every sync', () => {
    const mix = stub(Array.from({ length: 1000 }, (_, i) => i));
    let asked = 0;
    const page = () => {
      asked++;
      return false;
    };
    for (let sync = 0; sync < 100; sync++) expireGone(mix as never, 2000 + sync, page);
    expect(asked).toBe(1000);
    expect(mix.gone).toHaveLength(1000);
  });

  it('under a store, lets go of those it pages out and keeps the rest in order', () => {
    const mix = stub([50, 3, 20, 1, 60, 4]);
    const page = (_m: unknown, v: { reachedTo: number }) => v.reachedTo !== 3;
    expireGone(mix as never, 10, page);
    expect(mix.gone.map((v) => v.reachedTo)).toEqual([50, 3, 20, 60]);
    expireGone(mix as never, 55, page);
    expect(mix.gone.map((v) => v.reachedTo)).toEqual([3, 60]);
  });
});

describe('a store that throws while paging', () => {
  const pager = (fails: number) => (_m: unknown, v: { reachedTo: number }) => {
    if (v.reachedTo === fails) throw new Error('store down');
    return true;
  };

  it('leaves the gone list holding each voice it did not page, once', () => {
    const mix = stub([1, 50, 2, 3]);
    expect(() => expireGone(mix as never, 10, pager(2))).toThrow('store down');
    expect(mix.gone.map((v) => v.reachedTo)).toEqual([50, 2, 3]);
  });

  it('lets go of those it paged before it threw, where a voice will never be reached', () => {
    const mix = stub([Number.POSITIVE_INFINITY, 1, 2, 3]);
    expect(() => expireGone(mix as never, 10, pager(2))).toThrow('store down');
    expect(mix.gone.map((v) => v.reachedTo)).toEqual([Number.POSITIVE_INFINITY, 2, 3]);
  });
});

describe('goneIndex', () => {
  it('lets the voices of a list it rebuilds over go of the groups it set aside', () => {
    const list = Array.from({ length: 1024 }, (_, i) => i);
    const set = new Set(list);
    const named = { list, has: (s: number) => set.has(s) };
    const voices = [1, 2, 3].map((id) => ({ id, reachedTo: id, named, goneGroup: null }));
    const mix = { gone: voices, goneIx: new GoneIndex() };
    goneIndex(mix as never);
    const old = voices[0]?.goneGroup;
    expect(old).not.toBeNull();
    // A seek puts the first back among the playing and leaves the rest gone.
    mix.gone = voices.slice(1);
    goneIndex(mix as never);
    expect(voices[0]?.goneGroup).toBeNull();
    expect(voices[1]?.goneGroup).not.toBe(old);
    expect(voices[1]?.goneGroup).toBe(voices[2]?.goneGroup);
  });
});

it('includes an out-of-order departure when its scan bound rounds to the previous end', () => {
  const mix = stub([1000, 0.1]);
  expireGone(mix as never, 0.10000000000000002);
  expect(mix.gone.map((v) => v.reachedTo)).toEqual([1000]);
});

it('clears an ordering bound when no unsettled voices remain', () => {
  const mix = stub([1000, 0.1]);
  expireGone(mix as never, 1100);
  expect(mix.gone).toHaveLength(0);
  expect(mix.goneIx.slack).toBe(0);
  expect(mix.goneIx.latest).toBe(-Infinity);
});

it('keeps the permanently retained general prefix in place when later voices page out', () => {
  const mix = stub([1, 2, 10]);
  expireGone(mix as never, 5, () => false);
  const general = mix.goneIx.general;
  expect(mix.goneIx.settledGeneral).toBe(2);
  expireGone(mix as never, 15, () => true);
  expect(mix.goneIx.general).toBe(general);
  expect(mix.goneIx.general.map((v) => v.reachedTo)).toEqual([1, 2]);
});

it('batches an expired chronological prefix before shifting retained voices', () => {
  const mix = stub(Array.from({ length: 32 }, (_, i) => i));
  expireGone(mix as never, 1);
  expect(mix.gone).toHaveLength(32);
  expireGone(mix as never, 4);
  expect(mix.gone).toHaveLength(28);
  expect(mix.gone[0]?.reachedTo).toBe(4);
});
