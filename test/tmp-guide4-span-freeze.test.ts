import { expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { patch } from '../src/values/motion/patch.js';

interface Pose {
  r: number;
}
const p = patch<string, Pose>(100, (phase) => ({ r: phase }), { writes: ['r'] });

it('a frozen span keeps its lines typed and its played resolves', async () => {
  const m = mix<string, Pose>(kit<Pose>({ r: sum() }), { name: 't' });
  m.sync(5000);
  m.cue({ patch: p, name: 'title', subjects: ['h'], freeze: 'after' });
  m.cue({
    patch: p,
    subjects: ['u'],
    anchor: { start: { of: 'title', mark: 'coast', by: 20 } },
    freeze: 'after',
  });
  const intro = m.span({
    name: 'intro',
    duration: 200,
    anchor: { start: { with: 'title' } },
    freeze: 'after',
  });
  const la = m.cue({ patch: p, owner: intro, subjects: ['a'] });
  const lb = m.cue({ patch: p, owner: intro, subjects: ['b'] });
  let lines: boolean[] | undefined;
  void Promise.all([la.played, lb.played]).then((v) => {
    lines = v;
  });
  let played: boolean | undefined;
  void intro.played.then((v) => {
    played = v;
  });
  // A line partway: the first has finished, the second not.
  m.sync(5150);
  expect(m.probe('a').r).toBe(1);
  for (let t = 5150; t <= 5800; t += 16) m.sync(t);
  await new Promise((r) => setTimeout(r, 0));
  expect(lines).toEqual([true, true]);
  expect(played).toBe(true);
  expect(m.probe('a').r).toBe(1);
  expect(m.probe('b').r).toBe(1);
  expect(m.probe('h').r).toBe(1);
  expect(m.probe('u').r).toBe(1);
});
