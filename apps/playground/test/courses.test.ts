// @vitest-environment happy-dom
import { useCourses } from '@pg/app/useCourses';
import type { Composition } from '@pg/blits/composition';
import { coursesOf } from '@pg/blits/course';
import type { Track } from '@pg/widgets/ScoreLanes';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { comp, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The idle callbacks asked for and not yet run or canceled, in the order asked for. */
let asked: { id: number; run: IdleRequestCallback; timeout: number | undefined }[] = [];
let clock = 0;
let root: Root | undefined;
beforeEach(() => {
  asked = [];
  clock = 0;
  let ids = 0;
  vi.stubGlobal('requestIdleCallback', (run: IdleRequestCallback, o?: IdleRequestOptions) => {
    asked.push({ id: ++ids, run, timeout: o?.timeout });
    return ids;
  });
  vi.stubGlobal('cancelIdleCallback', (id: number) => {
    asked = asked.filter((x) => x.id !== id);
  });
});
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A voice whose scale runs from `scale` past it, further on each subject along. */
const made = (scale: number): Composition =>
  comp([
    voice({
      id: 'a',
      patch: {
        kind: 'fn',
        period: 1000,
        writes: ['scale'],
        at: `(p, s) => ({ scale: ${scale} + p * (1 + s.index) })`,
      },
    }),
  ]);

type Asked = { c: Composition; subject?: number; backdrop?: string; open?: boolean };

/** The hook, shown with `now` and again on each `show`. */
function hook(first: Asked) {
  let tracks!: Map<string, Track>;
  let now = first;
  function Probe({ c, subject = 0, backdrop, open = true }: Asked) {
    tracks = useCourses(c, subjects, subject, open, backdrop);
    return null;
  }
  const at = createRoot(document.createElement('div'));
  root = at;
  const show = (next: Partial<Asked> = {}) => {
    now = { ...now, ...next };
    act(() => at.render(createElement(Probe, now)));
  };
  show();
  return { show, tracks: () => tracks };
}

it('finishes the replays in short slices on a page with no idle time', () => {
  const c = made(1);
  // Each reading of the clock is a frame that took 1 ms.
  vi.spyOn(performance, 'now').mockImplementation(() => clock++);
  const { tracks } = hook({ c });
  let turns = 0;
  while (asked.length > 0) {
    const { run, timeout } = asked.shift() as (typeof asked)[number];
    expect(timeout).toBeGreaterThan(0);
    const from = clock;
    let to = from;
    act(() => {
      run({ didTimeout: true, timeRemaining: () => 0 });
      to = clock;
    });
    expect(to - from).toBeLessThan(12);
    turns++;
  }
  // Two replays of 2000 ms are 240 frames and more, played several to a turn.
  expect(turns).toBeGreaterThan(2);
  expect(turns).toBeLessThan(100);
  expect(tracks()).toEqual(coursesOf(c, subjects));

  hook({ c });
  expect(asked).toHaveLength(2);
  act(() => root?.unmount());
  root = undefined;
  expect(asked).toEqual([]);
});
