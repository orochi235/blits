import { keys, kit, mix, sum } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { OfflineAudioContext } from 'node-web-audio-api';
import { describe, expect, it } from 'vitest';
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
