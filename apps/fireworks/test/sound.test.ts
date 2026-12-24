import { mix } from '@msb235/blits';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { drive, Tone } from '../../../packages/tone/test/audio.js';
import type { Pose, Shell, Sound } from '../src/show.js';

// After the harness, so Tone finds Web Audio as it loads.
const { createSounds } = await import('../src/sound.js');
const { cue, KIT } = await import('../src/show.js');

const SR = 48000;
const DUR = 4600;
/** A small shell bursting at the left, and a big one later at the right. */
const left: Shell = { x: -6, apex: 5, color: [1, 1, 1], stars: 90 };
const right: Shell = { x: 6, apex: 5, color: [1, 1, 1], stars: 200 };
const LATER = 2400;

/** Runs `render` with `Math.random` seeded, so what it draws is the same every time. */
async function seeded<T>(render: () => Promise<T>): Promise<T> {
  const random = Math.random;
  let seed = 1;
  Math.random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  try {
    return await render();
  } finally {
    Math.random = random;
  }
}

// Tone draws each noise once, at its first start, and keeps it for the file. Drawn unseeded, a
// rumble can cancel enough of the thump that a bigger bang measures quieter.
beforeAll(async () => {
  await seeded(() =>
    Tone.Offline(
      () => {
        for (const type of ['brown', 'white'] as const) new Tone.Noise(type).start(0);
      },
      0.1,
      2,
      SR,
    ),
  );
});

/**
 * The show's two shells through the Tone driver, as `main.ts` plays them, rendered offline. The
 * noise is seeded, so two renders differ only where their shells do.
 */
async function show(
  late: Shell = right,
  later = LATER,
  early: Shell | null = left,
): Promise<{ l: Float32Array; r: Float32Array }> {
  const render = () =>
    Tone.Offline(
      () => {
        const m = mix<Shell, Pose>(KIT, { name: 'show' });
        const sounds = createSounds();
        let read = 0;
        const sound = drive<Shell, Pose, Sound>(m, {
          clock: () => read / 1000,
          take: (item, time) => {
            if (!('hit' in item)) return undefined;
            const fired = item.subjects?.[0];
            return fired === undefined ? undefined : sounds.play(item.event, fired, time);
          },
        });
        const launch = (s: Shell) => {
          const whistle = sounds.borrow();
          if (whistle) sound.attach(s, whistle);
          cue(m, s);
        };
        for (let f = 0; f < DUR; f += 1000 / 60) {
          read = f;
          m.sync(f);
          if (f === 0 && early) launch(early);
          if (f >= later && f - 1000 / 60 < later) launch(late);
          sound.write();
        }
      },
      DUR / 1000,
      2,
      SR,
    );
  const buffer = await seeded(render);
  // Copies: node-web-audio-api's arrays read freed memory once their AudioBuffer is collected.
  return { l: buffer.getChannelData(0).slice(), r: buffer.getChannelData(1).slice() };
}

/** Root mean square of `x` from `a` to `b` ms. */
function rms(x: Float32Array, a: number, b: number): number {
  let sum = 0;
  const i0 = Math.round((a * SR) / 1000);
  const i1 = Math.round((b * SR) / 1000);
  for (let i = i0; i < i1; i++) sum += (x[i] as number) ** 2;
  return Math.sqrt(sum / (i1 - i0));
}

it('lets go of a burst past the six it keeps only once its ring is over on the audio clock', async () => {
  const disposed = vi.spyOn(Tone.Panner.prototype, 'dispose');
  try {
    await Tone.Offline(
      () => {
        const clock = vi.spyOn(Tone.getContext(), 'immediate').mockReturnValue(0);
        const sounds = createSounds();
        // Seven at once, each ringing until 0.8 s after its bang at 0.1 s.
        for (let k = 0; k < 7; k++) sounds.play('bang', { ...left }, 0.1);
        clock.mockReturnValue(0.85);
        sounds.play('bang', { ...left }, 0.95);
        expect(disposed).not.toHaveBeenCalled();
        clock.mockReturnValue(0.92);
        sounds.play('bang', { ...left }, 1);
        expect(disposed).toHaveBeenCalledOnce();
        clock.mockRestore();
      },
      0.1,
      2,
      SR,
    );
  } finally {
    disposed.mockRestore();
  }
});

describe('the fireworks show, rendered', () => {
  // Renders the show twice, which can take seconds inside the full suite on a CI runner.
  it('pans each bang to its shell and sizes it by its stars, whistles centered, never clipping', async () => {
    const { l, r } = await show();
    // Each shell rises for 1.1 s, then bangs.
    const bangL = [rms(l, 1100, 1500), rms(r, 1100, 1500)] as const;
    const bangR = [rms(l, LATER + 1100, LATER + 1500), rms(r, LATER + 1100, LATER + 1500)] as const;
    expect(bangL[0] / bangL[1]).toBeGreaterThan(3);
    expect(bangR[1] / bangR[0]).toBeGreaterThan(3);
    // Each render draws the same noise, so these two differ only in the later shell's size.
    const small = await show({ ...right, stars: left.stars });
    const at = [LATER + 1100, LATER + 1500] as const;
    expect(rms(r, ...at)).toBeGreaterThan(rms(small.r, ...at));
    const whistle = [rms(l, 300, 900), rms(r, 300, 900)] as const;
    expect(whistle[0]).toBeGreaterThan(0.01);
    expect(whistle[0] / whistle[1]).toBeCloseTo(1, 2);
    let peak = 0;
    for (let i = 0; i < l.length; i++)
      peak = Math.max(peak, Math.abs(l[i] as number), Math.abs(r[i] as number));
    expect(peak).toBeLessThan(1);
  }, 20_000);

  it("keeps a bang's tail on its own side when another shell bangs on the other while it rings", async () => {
    // Panned hard each way, so each sounds on its own side only. The right bangs 200 ms after the
    // left, at 1.3 s, while the left's tail still rings.
    const hardLeft: Shell = { ...left, x: -8 };
    const hardRight: Shell = { ...right, x: 8 };
    const alone = await show(hardLeft, 0, null);
    const both = await show(hardRight, 200, hardLeft);
    const tail = [1310, 1500] as const;
    expect(rms(alone.l, ...tail)).toBeGreaterThan(0.005);
    expect(rms(both.l, ...tail) / rms(alone.l, ...tail)).toBeGreaterThan(0.9);
  });

  it('silences a bang the driver cancels, and plays it where it is booked again', async () => {
    const shell: Shell = { ...left, x: 0 };
    const buffer = await Tone.Offline(
      () => {
        const sounds = createSounds();
        sounds.play('bang', shell, 0.5).cancel();
        sounds.play('bang', shell, 0.3);
      },
      1.2,
      2,
      SR,
    );
    const l = buffer.getChannelData(0).slice();
    expect(rms(l, 300, 500)).toBeGreaterThan(0.01);
    expect(rms(l, 900, 1200)).toBeLessThan(rms(l, 300, 500) / 20);
  });
});
