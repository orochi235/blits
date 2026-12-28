import { keys, kit, type Mix, mix, type Patch, patch, sum } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { OfflineAudioContext } from 'node-web-audio-api';
import { describe, expect, it } from 'vitest';
import type { Target } from '../src/index.js';
import { drive } from './audio.js';
import { render, worst } from './render.js';
import { DUR, frameTimes, make, reference, SR, SUBJECT, scene } from './scene.js';

/** Where the 150 ms read ahead ran out in the 200 ms stall at 3.2 s, to the frame after it. */
const HELD = [3350, 3420] as const;

describe('a native AudioParam as a target', () => {
  it('plays the mix as closely as a Tone Signal does, with no Tone node in the graph', async () => {
    const context = new OfflineAudioContext(2, (DUR / 1000) * SR, SR);
    const merge = context.createChannelMerger(2);
    merge.connect(context.destination);
    // A constant source's output is its `offset`, so each channel renders one parameter's curve.
    const freq = context.createConstantSource();
    const gain = context.createConstantSource();
    freq.offset.value = 0;
    gain.offset.value = 0;
    freq.connect(merge, 0, 0);
    gain.connect(merge, 0, 1);
    freq.start();
    gain.start();

    const m = make();
    scene(m);
    let read = 0;
    const driver = drive(m, { clock: () => read / 1000 });
    driver.attach(SUBJECT, { freq: freq.offset, gain: gain.offset });
    for (const f of frameTimes()) {
      read = f;
      m.sync(f);
      driver.write();
    }

    const buffer = await context.startRendering();
    const tone = await render();
    const ref = reference([], []);
    const native = worst(buffer.getChannelData(0), ref, 'freq', HELD);
    expect(native).toBeLessThan(0.75);
    expect(native).toBeLessThanOrEqual(worst(tone.freq, ref, 'freq', HELD));
    expect(worst(buffer.getChannelData(1), ref, 'gain', HELD)).toBeLessThan(1e-4);
  });
});

it.each([50, 150])(
  'steps to a new value after a seek at %s ms and keeps the earlier curve',
  async (resume) => {
    const context = new OfflineAudioContext(1, SR / 4, SR);
    const param = context.createConstantSource();
    param.connect(context.destination);
    param.start();
    const m = mix<string, { gain: number }>(kit({ gain: sum() }), { history: { ms: 1000, tape } });
    m.cue({
      patch: keys<string, { gain: number }>(100, [
        { at: 0, delta: { gain: 0 } },
        { at: 1, delta: { gain: 1 } },
      ]),
      freeze: 'after',
      start: 0,
    });
    let now = 0;
    const d = drive(m, { clock: () => now / 1000, ahead: 100 });
    d.attach('a', { gain: param.offset });
    m.sync(0);
    d.write();
    now = resume;
    m.sync(now);
    m.seek(0);
    d.write();
    const buffer = await context.startRendering();
    const sample = (ms: number) => buffer.getChannelData(0)[(ms * SR) / 1000] as number;
    expect(sample(25)).toBeCloseTo(0.25, 3);
    expect(sample(resume - 1)).toBeCloseTo(Math.min(1, (resume - 1) / 100), 3);
    expect(sample(resume + 1)).toBeCloseTo(0.01, 3);
  },
);

describe('a write over a ramp already scheduled on a native target', () => {
  type Gain = { gain: number };
  /** Plays `patch` through writes at each of `writes`, ms, running `act` before the second. */
  const play = async (
    ramp: Patch<string, Gain>,
    writes: readonly number[],
    act?: (m: Mix<string, Gain>) => void,
  ) => {
    const context = new OfflineAudioContext(1, SR / 4, SR);
    const param = context.createConstantSource();
    param.offset.value = 0;
    param.connect(context.destination);
    param.start();
    const calls: string[] = [];
    // Replaces the event at a time with a later one there, as some native schedulers do.
    const events = new Map<number, number>();
    const offset = param.offset;
    const target: Target = {
      cancelAndHoldAtTime: (t) => {
        for (const at of events.keys()) if (at > t) events.delete(at);
        offset.cancelAndHoldAtTime(t);
      },
      linearRampToValueAtTime: (v, t) => {
        events.set(t, v);
        calls.push('ramp');
        offset.linearRampToValueAtTime(v, t);
      },
      setValueAtTime: (v, t) => {
        calls.push('set');
        offset.setValueAtTime(v, t);
      },
    };
    const m = mix<string, Gain>(kit({ gain: sum() }));
    m.cue({ patch: ramp, start: 0, loop: true });
    let now = 0;
    const d = drive(m, { clock: () => now / 1000 });
    d.attach('a', { gain: target });
    let last: string[] = [];
    writes.forEach((at, i) => {
      now = at;
      m.sync(at);
      if (i === 1) act?.(m);
      calls.length = 0;
      d.write();
      last = [...calls];
    });
    const buffer = await context.startRendering();
    const data = buffer.getChannelData(0).slice();
    return { at: (ms: number) => data[(ms * SR) / 1000] as number, events, last };
  };
  const rise = (to: number) =>
    keys<string, Gain>(100, [
      { at: 0, delta: { gain: 0 } },
      { at: 1, delta: { gain: to } },
    ]);
  const step = (m: Mix<string, Gain>) =>
    m.cue({ patch: patch<string, Gain>(0, () => ({ gain: 1 }), { writes: ['gain'] }) });

  it.each([[[0, 50]], [[0, 50, 50]]])(
    'steps to a voice cued mid-ramp and keeps the ramp up to it, writing at %j',
    async (writes) => {
      const r = await play(rise(1), writes, step);
      expect(r.at(25)).toBeCloseTo(0.25, 3);
      expect(r.at(49)).toBeCloseTo(0.49, 3);
      expect(r.at(51)).toBeCloseTo(1.51, 3);
    },
  );

  it('keeps the ramp into a loop when a write falls on the boundary', async () => {
    const r = await play(rise(20), [0, 100]);
    expect(r.events.get(0.1)).toBeCloseTo(20, 9);
    expect(r.at(99)).toBeCloseTo(19.8, 2);
    expect(r.at(101)).toBeCloseTo(0.2, 2);
  });

  it('carries a ramp on through a write that changes nothing', async () => {
    const r = await play(rise(1), [0, 50]);
    expect(r.last[0]).toBe('ramp');
    for (const ms of [25, 49, 50, 51, 75]) expect(r.at(ms)).toBeCloseTo(ms / 100, 3);
  });
});
