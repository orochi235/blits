import { kit, mix, patch, sum } from '@msb235/blits';
import { describe, expect, it, vi } from 'vitest';
import { channels, drive, Tone } from './audio.js';

type Pose = { detune: number; volume: number; gain: number };
const K = kit<Pose>(channels);

describe('cancel', () => {
  it('a node wired by a cancelled driver can be wired by the driver that replaces it', async () => {
    let error: unknown;
    await Tone.Offline(
      () => {
        const m = mix<unknown, Pose>(K);
        const node = new Tone.Oscillator();
        const first = drive<unknown, Pose>(m, { kit: K, clock: () => 0 });
        first.wire(node);
        first.cancel();
        // README: "The driver is done after it; drive the mix again to play on."
        const second = drive<unknown, Pose>(m, { kit: K, clock: () => 0 });
        try {
          second.wire(node);
        } catch (e) {
          error = e;
        }
      },
      0.1,
      1,
      48000,
    );
    expect(error).toBeUndefined();
  });
});

describe('a cancelled driver', () => {
  it('refuses an attach, as it refuses a wire', async () => {
    let error: unknown;
    await Tone.Offline(
      () => {
        const m = mix<unknown, Pose>(K);
        const d = drive<unknown, Pose>(m, { kit: K, clock: () => 0 });
        d.cancel();
        try {
          d.attach({}, { gain: new Tone.Gain().gain });
        } catch (e) {
          error = e;
        }
      },
      0.1,
      1,
      48000,
    );
    expect(String(error)).toMatch(/cancelled/);
  });
});

describe('a cancel refused inside a patch', () => {
  it('changes nothing, and a cancel after the read ends the driver', () => {
    const m = mix<string, { x: number }>(kit({ x: sum() }));
    const target = {
      cancelAndHoldAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      setValueAtTime: vi.fn(),
    };
    const retracted = vi.fn(() => d.cancel());
    const d = drive(m, {
      clock: () => 0,
      take: (item) => ('hit' in item ? { cancel: retracted } : undefined),
    });
    d.attach('a', { x: target });
    let refused: unknown;
    m.cue({
      patch: patch(
        1000,
        () => {
          try {
            d.cancel();
          } catch (e) {
            refused = e;
          }
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
      hits: [{ at: 50, event: 'note' }],
    });
    m.sync(0);
    m.probe('a');
    expect(String(refused)).toMatch(/inside a patch/);
    expect(retracted).not.toHaveBeenCalled();
    d.write();
    expect(target.setValueAtTime).toHaveBeenCalled();

    d.cancel();
    expect(retracted).toHaveBeenCalledTimes(1);
    target.cancelAndHoldAtTime.mockClear();
    d.write();
    expect(target.cancelAndHoldAtTime).not.toHaveBeenCalled();
    expect(() => drive(m, { clock: () => 0 }).attach('a', { x: target })).not.toThrow();
  });
});
