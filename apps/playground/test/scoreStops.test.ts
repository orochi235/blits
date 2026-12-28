import type { Composition, Group } from '@pg/blits/composition';
import { describe, expect, it } from 'vitest';
import { comp, group, scoreOf, subjects, voice } from './helpers';

const LOOPS = 12;

describe('the passes a clip’s right edge snaps to', () => {
  const groups: (Partial<Group> | undefined)[] = [
    undefined,
    { start: 400, seek: 900, rate: 2 },
    { start: 100, seek: 2500, rate: -1 },
    { start: 100, seek: 1200, rate: -0.5 },
  ];
  const staggers = [undefined, '(s) => s.index * 70 - 50', '(s) => s.index * 600'];
  const cases = groups.flatMap((g) =>
    staggers.flatMap((code) =>
      [
        { seek: 900 },
        { seek: -200 },
        { rate: -1 },
        { rate: -2, seek: 1100 },
        { rate: 0.5, seek: 2050 },
      ].map((over) => ({ g, code, over })),
    ),
  );

  it.each(cases)(
    'are what each loop leaves once compiled: $g, $code, $over',
    ({ g, code, over }) => {
      const at = (loop: number): Composition =>
        comp(
          [
            voice({
              id: 'a',
              patch: { kind: 'keys', period: 250, stops: [{ at: 0, delta: { glow: 1 } }] },
              start: 300,
              loop,
              ...(g ? { owner: 'g' } : {}),
              ...(code ? { stagger: { code } } : {}),
              ...over,
            }),
          ],
          g ? [group({ id: 'g', ...g })] : [],
        );
      const want: number[] = [];
      for (let loop = 1; loop <= LOOPS; loop++) {
        const passes = scoreOf(at(loop), subjects).clips[0]?.passes ?? 0;
        if (passes > 1e-9 && !want.some((n) => Math.abs(n - passes) < 1e-9)) want.push(passes);
      }
      const stops = scoreOf(at(2), subjects).clips[0]?.stops ?? [];
      expect(stops.length).toBeGreaterThanOrEqual(want.length);
      for (const passes of want)
        expect(stops.some((stop) => Math.abs(stop - passes) < 1e-6)).toBe(true);
    },
  );
});

it('retains the shorter stop when an added loop brings in an earlier subject', () => {
  const c = comp(
    [
      voice({
        id: 'a',
        owner: 'g',
        start: 100,
        rate: -1,
        seek: 550,
        loop: 1,
        patch: { kind: 'keys', period: 100, stops: [] },
        stagger: { code: '(s) => s.col ? 75 : -75' },
      }),
    ],
    [group({ id: 'g', rate: -1, seek: 600 })],
  );
  const stops = scoreOf(c, subjects).clips[0]?.stops;
  expect(stops?.slice(0, 2)).toEqual([0.75, 1]);
});
