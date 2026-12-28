import { describe, expect, it } from 'vitest';
import { drive } from '../../../packages/tone/test/audio.js';
import { createShow, cue, shell } from '../src/show.js';

// After the harness, so Tone finds Web Audio as it loads.
const { hitsOf } = await import('../src/hits.js');

/** The show with one shell up, whose bloom runs from 1100 to 2000 ms, and what the driver sounded of it. */
function rising() {
  const m = createShow();
  const heard: { sound: string; at: number }[] = [];
  let host = 0;
  const hits = hitsOf(m, {
    play(sound, _shell, time) {
      heard.push({ sound, at: time * 1000 });
      return { cancel: () => {} };
    },
  });
  const driver = drive(m, { ...hits, clock: () => host / 1000 });
  /** Plays to `to` on frames `every` ms apart. */
  const play = (to: number, every = 16) => {
    while (host < to) {
      host = Math.min(to, host + every);
      m.sync(host);
      driver.write();
    }
  };
  m.sync(0);
  cue(m, shell(0, 5));
  play(800);
  expect(heard).toEqual([]);
  const bangs = () => heard.filter((h) => h.sound === 'bang');
  return { m, heard, bangs, play };
}

describe("a shell's bang", () => {
  it('sounds with its burst on the frame after a stall, and the crackles missed do not', () => {
    const { heard, bangs, play } = rising();
    play(1700, 900);
    expect(bangs()).toEqual([{ sound: 'bang', at: 1700 }]);
    expect(heard.filter((h) => h.sound === 'crackle').every((h) => h.at >= 1700)).toBe(true);
    play(2500);
    expect(bangs()).toHaveLength(1);
  });

  it('sounds late at a slow speed, where the bloom lasts longer', () => {
    const { m, bangs, play } = rising();
    m.rate = 0.1;
    play(800 + 8000, 8000);
    expect(bangs()).toHaveLength(1);
  });

  it('stays silent when the bloom is over by the frame after a stall', () => {
    const { heard, play } = rising();
    play(2200, 1400);
    expect(heard).toEqual([]);
  });

  it('stays silent when a seek jumps over it', () => {
    const { m, bangs, play } = rising();
    m.seek(1500);
    play(1400);
    expect(bangs()).toEqual([]);
  });
});
