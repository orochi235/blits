import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, lag, level, mix, patch, slew, sum } from '../src/index.js';

interface Pose {
  x: number;
}
const one = patch<object, Pose>(0, () => ({ x: 1 }), { writes: ['x'] });
const frame = 16.7;

/** What a follower weighs a voice by in the frame its input goes to 1, played straight and after a seek back. */
function rising(make: typeof lag | typeof slew, every?: number) {
  const m = mix<object, Pose>(kit<Pose>({ x: sum() }), {
    history: { ms: 10_000, tape, ...(every === undefined ? {} : { every }) },
  });
  const on = level<object>(0);
  m.cue({ patch: one, weight: make(on, { riseMs: 150, fallMs: 150 }) });
  const subject = {};
  let straight = Number.NaN;
  for (let f = 0; f <= 66; f++) {
    if (f === 46) on.set(1);
    m.sync(f * frame);
    const { x } = m.probe(subject);
    if (f === 46) straight = x;
  }
  on.set(0);
  m.seek(44 * frame);
  on.set(1);
  m.sync(67 * frame);
  return { straight, again: m.probe(subject).x };
}

for (const [name, make] of Object.entries({ lag, slew })) {
  it(`${name} climbs one frame after a seek back, with a copy kept each read`, () => {
    const { straight, again } = rising(make, 0);
    expect(again).toBeCloseTo(straight, 9);
  });

  // `docs/TODO.md`, Engine: between copies, the step after the seek is as long as the time since the copy.
  it.fails(`${name} climbs one frame after a seek back between copies`, () => {
    const { straight, again } = rising(make);
    expect(again).toBeCloseTo(straight, 9);
  });
}
