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

type Asked = {
  c: Composition;
  subject?: number | null;
  backdrop?: string;
  opened?: number;
  open?: boolean;
};

/** The hook, shown with `now` and again on each `show`. */
function hook(first: Asked) {
  let tracks!: Map<string, Track>;
  let now = first;
  function Probe({ c, subject = 0, backdrop, opened = 0, open = true }: Asked) {
    tracks = useCourses(c, subjects, subject, open, opened, backdrop);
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

const plenty = { didTimeout: false, timeRemaining: () => 50 };
/** Runs the `k`th replay waiting to its end: the weights ask first, then the trace, and one asked for again goes last. */
const finish = (k: number) => act(() => asked.splice(k, 1)[0]?.run(plenty));

it.each<[string, Partial<Asked>, Partial<Asked>]>([
  ['subject', { subject: 0 }, { subject: 1 }],
  ['backdrop', { backdrop: '#112233' }, { backdrop: '#445566' }],
])('keeps the last tracks until the trace of the %s now asked for is done', (_, first, second) => {
  const { show, tracks } = hook({ c: made(1), ...first });
  finish(0);
  finish(0);
  const before = tracks();
  expect(before.size).toBe(1);

  const edited = made(2);
  show({ c: edited });
  finish(1);
  show(second);
  finish(0);
  expect(asked).toHaveLength(1);
  expect(tracks()).toBe(before);
  finish(0);
  expect(tracks()).not.toBe(before);
  expect(tracks()).toEqual(coursesOf(edited, subjects, second.subject ?? 0));

  // Back to the first before the second's next trace is done shows a finished one at once.
  const shown = tracks();
  show(first);
  expect(tracks()).toBe(shown);
  show(second);
  expect(tracks()).toEqual(shown);
});

it('drops the last tracks on an open, and on an undo across one, but not on a reopening', () => {
  const [first, edited, second] = [made(1), made(2), made(3)];
  const { show, tracks } = hook({ c: first });
  finish(0);
  finish(0);
  const before = tracks();
  show({ c: edited });
  expect(tracks()).toBe(before);
  show({ c: second, opened: 1 });
  expect(tracks().size).toBe(0);
  finish(0);
  expect(tracks().size).toBe(0);
  finish(0);
  const after = tracks();
  expect(after).toEqual(coursesOf(second, subjects));

  // Reopening equal content keeps the composition, whose tracks these are, and replays nothing.
  show({ opened: 2 });
  expect(asked).toEqual([]);
  expect(tracks()).toBe(after);

  show({ c: edited, opened: 0 });
  expect(tracks().size).toBe(0);
  finish(0);
  finish(0);
  expect(tracks()).toEqual(coursesOf(edited, subjects));
  show({ c: second, opened: 1 });
  expect(tracks().size).toBe(0);
});

it('keeps the weights shown with no subject picked over a reopening, but not over an open', () => {
  const { show, tracks } = hook({ c: made(1), subject: null });
  finish(0);
  const before = tracks();
  expect(before.get('a')?.weights).toBeDefined();

  show({ opened: 1 });
  expect(asked).toEqual([]);
  expect(tracks()).toBe(before);
  show({ c: made(2) });
  expect(tracks()).toBe(before);

  show({ c: made(3), opened: 2 });
  expect(tracks().size).toBe(0);
  finish(0);
  expect(tracks().get('a')?.weights).toBeDefined();
});
