import { describe, expect, it } from 'vitest';
import { originOf } from '../../../src/engine/time/map.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { mixerOf } from '../../../src/gpu/engine.js';
import { kit, type Mix, mix, patch, sum } from '../../../src/index.js';

interface Pose {
  y: number;
}
const keep = { state: 'keep' } as const;

/** A mix that stands at 100, with an owner and a voice of its own that count ms from 0, or from `start`. */
function standing(owned: boolean, start = 0) {
  const m = mix<object, Pose>(kit<Pose>({ y: sum() }));
  m.sync(0);
  const owner = m.owns({});
  const voice = m.cue({
    patch: patch<object, Pose, { n: number }>(0, (_u, _s, { state }) => ({ y: state.n }), {
      writes: ['y'],
      state: () => ({ n: 0 }),
      step: (s, dt) => {
        s.n += dt;
      },
    }),
    start,
    ...(owned && { owner }),
  });
  m.sync(100);
  m.rate = 0;
  return { m, owner, voice };
}

/** When a record `elapsed` ms into the voice began. */
const began = (m: Mix<object, Pose>, elapsed: number): number => {
  const voice = mixerOf(m).cued.find((v) => v.holding === null) as unknown as Voice<object, Pose>;
  return originOf(voice, elapsed, true);
};

describe('a record is dated by the order of what was written at one mix time', () => {
  it('on the first seek that took it past its time, when a later one kept its state', () => {
    const { m, voice } = standing(false, 100);
    voice.seek(60, keep);
    m.sync(110);
    voice.seek(200, keep);
    expect(began(m, 50)).toBe(90);
  });

  it('afresh from a seek that landed short of it, though the next took it past', () => {
    const { m, voice } = standing(false);
    voice.seek(10, keep);
    voice.seek(80, keep);
    expect(began(m, 50)).toBe(70);
  });

  it('on the clock its owner was sought back to, not one it takes further on', () => {
    const { m, owner, voice } = standing(true);
    voice.seek(500, keep);
    owner.seek(60);
    expect(began(m, 0)).toBe(40);
  });

  it('on the clock an owner’s seek took past its time, before its own seek', () => {
    const { m, owner, voice } = standing(true);
    owner.seek(220);
    voice.seek(280, keep);
    expect(began(m, 0)).toBe(-120);
  });

  it('on the earlier clock an owner’s seek back put it on, before a seek that kept its state', () => {
    const { m, owner, voice } = standing(true);
    voice.rate = 3;
    m.rate = 1;
    m.sync(120);
    m.rate = 0;
    owner.seek(60);
    voice.seek(40, keep);
    // At 120 its owner reads 60, and so did it.
    expect(began(m, 0)).toBe(60);
  });

  it('on the rate it was given before its owner was sought', () => {
    const { m, owner, voice } = standing(true);
    voice.rate = 0.5;
    owner.seek(200);
    // It reads 100 and half of the 100 its owner was taken ahead.
    expect(began(m, 0)).toBe(-200);
  });

  it('as it was sought past its time, for a child a ramp takes back to it, as with no owner', () => {
    for (const owned of [false, true]) {
      const { m, voice } = standing(owned);
      voice.rate = -1;
      voice.ramp(1, 1000);
      voice.seek(300);
      // The ramp takes its clock back through 250 later, but it was past it from the seek on.
      expect(began(m, 250)).toBe(100);
    }
  });
});
