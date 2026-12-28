// @vitest-environment happy-dom
import { useCourses } from '@pg/app/useCourses';
import type { Composition } from '@pg/blits/composition';
import type { Track } from '@pg/widgets/ScoreLanes';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { comp, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  vi.useRealTimers();
});

const at = (start: number) =>
  comp([
    voice({
      id: 'a',
      start,
      patch: { kind: 'keys', period: 400, stops: [{ at: 0, delta: { glow: 1 } }] },
    }),
  ]);

it('drops the tracks of another composition once closed, where none replace them', () => {
  vi.useFakeTimers();
  vi.stubGlobal('requestIdleCallback', undefined);
  let tracks: ReadonlyMap<string, Track> = new Map();
  function Probe(p: { comp: Composition; open: boolean }) {
    tracks = useCourses(p.comp, subjects, 0, p.open, 0);
    return null;
  }
  root = createRoot(document.createElement('div'));
  const show = (c: Composition, open: boolean) =>
    act(() => root?.render(createElement(Probe, { comp: c, open })));
  const sample = () => act(() => vi.runAllTimers());
  const first = at(0);
  show(first, true);
  sample();
  const drawn = tracks;
  expect(drawn.has('a')).toBe(true);

  show(first, false);
  expect(tracks).toBe(drawn);
  const edited = at(500);
  show(edited, false);
  sample();
  expect(tracks.size).toBe(0);
  show(first, false);
  expect(tracks).toBe(drawn);

  show(edited, true);
  expect(tracks).toBe(drawn);
  sample();
  expect(tracks.has('a')).toBe(true);
  expect(tracks).not.toBe(drawn);
});

it('clears channel lines immediately when the subject is cleared and keeps scoring weights', () => {
  vi.useFakeTimers();
  vi.stubGlobal('requestIdleCallback', undefined);
  const c = at(0);
  c.voices[0] = voice({
    id: 'a',
    patch: {
      kind: 'keys',
      period: 400,
      stops: [
        { at: 0, delta: { glow: 0 } },
        { at: 1, delta: { glow: 1 } },
      ],
    },
  });
  let tracks: ReadonlyMap<string, Track> = new Map();
  function Probe({ subject }: { subject: number | null }) {
    tracks = useCourses(c, subjects, subject, true, 0);
    return null;
  }
  root = createRoot(document.createElement('div'));
  const show = (subject: number | null) =>
    act(() => root?.render(createElement(Probe, { subject })));
  show(0);
  act(() => vi.runAllTimers());
  expect(tracks.get('a')?.channel).toBe('glow');
  show(null);
  expect(tracks.get('a')?.channel).toBeUndefined();
  expect(tracks.get('a')?.weights).toBeDefined();
  show(0);
  act(() => vi.runAllTimers());
  expect(tracks.get('a')?.channel).toBe('glow');
});
