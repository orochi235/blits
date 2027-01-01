import { describe, expect, it } from 'vitest';
import { Frames } from '../../../src/engine/history/frames.js';
import { copyHeld, copyHeldInto, recordInput } from '../../../src/engine/history/history.js';
import { packHeld, unpackHeld } from '../../../src/engine/history/pack.js';
import type { Subject } from '../../../src/engine/subject/subject.js';
import { wholeRecord } from '../../../src/engine/voice/records/record.js';

/** A record with every field holding a value of its own, none the one `record` starts it at. */
function full(): Subject<unknown> {
  const h = wholeRecord({ id: 1 }, true, { x: 1 });
  let n = 1;
  for (const key of Object.keys(h) as (keyof Subject<unknown>)[]) {
    const v = h[key];
    if (typeof v === 'number') (h as unknown as Record<string, unknown>)[key] = n++ + 0.5;
  }
  h.reaches = false;
  h.copied = true;
  h.bands = new Uint8Array([1, 2]);
  h.delta = { gain: 1 };
  h.base = { gain: 2 };
  h.slope = { gain: 3 };
  h.kept = new Map([[{}, { y: 4 }]]);
  h.unkept = [{ z: 5 }];
  h.snaps = [];
  h.from = 6.5;
  h.unknown = true;
  h.inputs = [];
  h.replay = [];
  h.next = wholeRecord(null, true, undefined);
  h.roles = new Map();
  return h;
}

describe('copyHeldInto', () => {
  for (const shared of [false, true])
    it(`writes every field copyHeld copies${shared ? ', sharing the state' : ''}`, () => {
      const h = full();
      const voice = { patch: {} } as never;
      const copy = copyHeld(voice, h, shared);
      const into = wholeRecord(null, true, undefined);
      const out = copyHeldInto(voice, h, into, shared);
      expect(out).toBe(into);
      expect(Object.keys(out)).toEqual(Object.keys(copy));
      expect(out).toEqual(copy);
      if (shared) expect(out.state).toBe(h.state);
      else expect(out.state).not.toBe(h.state);
      expect(out.base).not.toBe(h.base);
      expect(out.kept).not.toBe(h.kept);
    });

  it('leaves nothing of a reused record behind, its trail row included', () => {
    const h = full();
    const voice = { patch: {} } as never;
    const into = full();
    into.probeRow = 3;
    into.probeEpoch = 7;
    expect(copyHeldInto(voice, h, into)).toEqual(copyHeld(voice, h));
  });
});

describe('recordInput', () => {
  it('keeps each numbered input value at the same mix time', () => {
    const transport = { seq: 10, pager: null, frames: new Frames() };
    const m = {
      opts: { history: { ms: 1000, inputs: true } },
      projecting: false,
      sampled: 500,
      sampledPause: () => undefined,
      transport,
    };
    const h = wholeRecord(null, true, undefined);
    recordInput(m as never, {} as never, 's', h, 0.2);
    transport.seq = 11;
    recordInput(m as never, {} as never, 's', h, 0.8);
    expect(h.inputs).toEqual([
      { at: 500, seq: 10, value: 0.2 },
      { at: 500, seq: 11, value: 0.8 },
    ]);
  });
});

it('unpacks explicit undefined and restores independent kept values on repeated loads', () => {
  const h = wholeRecord(null, true, { value: 1 });
  const owner = {};
  h.kept = new Map([[owner, { value: 5 }]]);
  const patch = {
    pack: () => undefined,
    unpack: (value: unknown) => ({ value: value === undefined ? 1 : 0 }),
  };
  const voice = { patch } as never;
  const packed = packHeld(voice, h);
  expect(Object.hasOwn(packed, 'state')).toBe(true);
  const first = unpackHeld(voice, packed);
  expect(first.state).toEqual({ value: 1 });
  const kept = first.kept?.get(owner) as { value: number };
  kept.value = 7;
  expect(unpackHeld(voice, packed).kept?.get(owner)).toEqual({ value: 5 });
  expect(unpackHeld({ patch: { ...patch } } as never, packed).unkept).toEqual([{ value: 5 }]);
  const absent = packHeld(voice, wholeRecord(null, true, undefined));
  expect(Object.hasOwn(absent, 'state')).toBe(false);
  expect(unpackHeld(voice, absent).state).toBeUndefined();
});

it('preserves shared objects across keep owners and independently restored records', () => {
  const owner = {};
  const counter = { value: 2 };
  const held = wholeRecord(null, true, undefined);
  held.kept = new Map<object, unknown>([[owner, counter]]);
  held.unkept = [{ counter }];
  const voice = { patch: {} } as never;
  const copied = copyHeld(voice, held);
  expect(copied.kept?.get(owner)).toBe(
    (copied.unkept?.[0] as { counter: unknown } | undefined)?.counter,
  );
  expect(copied.kept?.get(owner)).not.toBe(counter);
  const packed = packHeld(voice, held);
  type Holder = { counter: unknown } | undefined;
  // The patch that packed it gives the owner its own value back; the other still waits for its owner.
  const first = unpackHeld(voice, packed);
  const second = unpackHeld(voice, packed);
  expect(first.kept?.get(owner)).toEqual({ value: 2 });
  expect(first.unkept).toEqual([{ counter: { value: 2 } }]);
  expect(first.kept?.get(owner)).toBe((first.unkept?.[0] as Holder)?.counter);
  expect(first.kept?.get(owner)).not.toBe(second.kept?.get(owner));
  // A patch rebuilt from its descriptor knows no owners, so every value waits in call order.
  const rebuilt = { patch: {} } as never;
  const third = unpackHeld(rebuilt, packed);
  const fourth = unpackHeld(rebuilt, packed);
  expect(third.unkept).toEqual([{ value: 2 }, { counter: { value: 2 } }]);
  expect(third.unkept?.[0]).toBe((third.unkept?.[1] as Holder)?.counter);
  expect(third.unkept?.[0]).not.toBe(fourth.unkept?.[0]);
});

it('round-trips the pre-step reading alongside an exact sample', () => {
  const held = wholeRecord(null, true, undefined);
  held.delta = { x: 10 };
  held.stepWeight = 1;
  held.stepWeightAt = 20;
  const voice = { patch: {} } as never;
  const packed = packHeld(voice, held, true);
  expect(unpackHeld(voice, structuredClone(packed))).toMatchObject({
    delta: { x: 10 },
    stepWeight: 1,
    stepWeightAt: 20,
  });
});
