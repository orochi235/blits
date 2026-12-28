import { keys, mix, patch } from '@msb235/blits';
import { close, compile } from '@pg/blits/compile';
import { KIT, type Mixed } from '@pg/blits/kit';
import { columnsFor, sampleOf, scratchFor, tryPull } from '@pg/blits/playerColumns';
import type { Subject } from '@pg/blits/stage';
import { expect, it } from 'vitest';
import { comp, subjects, voice } from './helpers';

const picked = subjects[1] as Subject;
const pair = subjects.slice(0, 2);

it('copies just the written color width to the output', () => {
  const m = mix<Subject, Mixed>(KIT);
  m.cue({ patch: keys(100, [{ at: 0, delta: { scale: 2 } }]) });
  m.sync(0);
  const out = { ...columnsFor(2), color: new Float64Array(8) };
  expect(tryPull(m, pair, out)).toBeNull();
  expect([...out.scale]).toEqual([2, 2]);
});

it('keeps the previous columns when a pull throws with aliasing scratch', () => {
  const m = mix<Subject, Mixed>(KIT, { lanes: false });
  m.cue({
    patch: patch<Subject, Mixed>(
      100,
      (_p, subject) => {
        if (subject === picked) throw new Error('bad row');
        return { glow: 5 };
      },
      { writes: ['glow'] },
    ),
  });
  m.sync(0);
  const out = scratchFor(2);
  out.glow.fill(2);
  expect(tryPull(m, pair, out, out)).toBe('bad row');
  expect([...out.glow]).toEqual([2, 2]);
});

it('reads the picked subject’s updated weights after its independent probe', () => {
  const built = compile(comp([]), subjects);
  const m = mix<Subject, Mixed>(KIT, { lanes: false });
  let w = 0.25;
  let failing = false;
  const h = m.cue({
    patch: patch<Subject, Mixed>(
      100,
      (_p, subject) => {
        if (failing && subject !== picked) throw new Error('bad row');
        return { glow: 4 };
      },
      { writes: ['glow'] },
    ),
    weight: () => w,
  });
  m.sync(0);
  m.pull(pair, columnsFor(2));
  m.sync(10);
  w = 0.75;
  failing = true;
  expect(tryPull(m, pair, columnsFor(2))).toBe('bad row');
  const sampled = sampleOf(
    { ...built, mix: m, handles: new Map([['signal', h]]) },
    picked,
    () => {},
  );
  expect(sampled.full?.glow).toBe(3);
  expect(sampled?.weights.get('signal')).toBe(0.75);
  close(built);
});

it('retains every overlapping ordered color voice', () => {
  const c = comp(
    Array.from({ length: 5 }, (_, i) =>
      voice({
        id: `color-${i}`,
        patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { color: 0xff0000 + i } }] },
      }),
    ),
  );
  c.rules = { color: { rule: 'overlay', type: 'color' } };
  const built = compile(c, subjects);
  built.transport.sync(0);
  expect(built.mix.probe(picked).color[1]).toBe(5);
  close(built);
});
