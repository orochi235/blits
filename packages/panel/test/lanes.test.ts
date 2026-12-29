import { describe, expect, it } from 'vitest';
import type { MarkInfo, VoiceInfo } from '../src/protocol.js';
import { AHEAD_CAP_MS, AHEAD_MS } from '../src/store.js';
import { axisOf, lanesIn, lanesOf } from '../src/ui/lanes.js';

const mark = (
  at: number,
  voice: number | null,
  m: string | null,
  name = 'v',
  track: string | null = null,
): MarkInfo => ({ at, mark: m, voice, name, tags: [], track });
const voice = (
  id: number,
  state: string,
  name: string | null = null,
  track: string | null = null,
): VoiceInfo => ({
  id,
  name,
  tags: [],
  track,
  state,
  weight: Number.NaN,
  bounded: false,
});

describe('the plan', () => {
  it('lays out a lane per voice from its start to its end, open where no end is known', () => {
    const { lanes, announced } = lanesOf(
      [
        mark(100, 2, 'start', 'a'),
        mark(300, 2, 'end', 'a'),
        mark(200, 3, 'start', 'b'),
        mark(250, null, null, 'beat'),
      ],
      [voice(2, 'live', 'a'), voice(3, 'pending', 'b'), voice(4, 'live', 'c')],
    );
    expect(lanes.map((l) => [l.label, l.spans.map((s) => [s.from, s.to])])).toEqual([
      ['c', [[Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY]]],
      ['a', [[100, 300]]],
      ['b', [[200, Number.POSITIVE_INFINITY]]],
    ]);
    expect(announced.map((m) => m.name)).toEqual(['beat']);
  });

  it('keeps the marks before the first sample on the axis, as those to come on a mix running back', () => {
    const marks = [mark(980, null, null, 'far'), mark(990, null, null, 'near')];
    expect(axisOf(1000, [1000], marks)).toEqual([980, 1000 + AHEAD_MS]);
    expect(axisOf(20_000, [20_000], [mark(5000, 1, 'end')])).toEqual([10_000, 20_000 + AHEAD_MS]);
    // A clock held ahead of its samples keeps them all.
    expect(axisOf(20_000, [5000, 9000], [mark(6000, 1, 'end')])).toEqual([5000, 20_000 + AHEAD_MS]);
  });

  it('puts the voices that share a track on one lane, each its own span', () => {
    const { lanes } = lanesOf(
      [
        mark(100, 2, 'start', 'line 1', 'lead'),
        mark(300, 2, 'end', 'line 1', 'lead'),
        mark(300, 3, 'start', 'fa-la 1', 'chorus'),
        mark(500, 3, 'end', 'fa-la 1', 'chorus'),
        mark(500, 4, 'start', 'line 2', 'lead'),
        mark(50, 5, 'start', 'loose'),
      ],
      [voice(4, 'pending', 'line 2', 'lead')],
    );
    expect(lanes.map((l) => [l.label, l.spans.map((s) => s.label)])).toEqual([
      ['loose', ['loose']],
      ['lead', ['line 1', 'line 2']],
      ['chorus', ['fa-la 1']],
    ]);
  });

  it('keeps a voice with no track off a track named like it', () => {
    const { lanes } = lanesOf(
      [mark(100, 1, 'start', 'loose'), mark(200, 2, 'start', 'tracked', '#1')],
      [],
    );
    expect(lanes.map((l) => [l.label, l.spans.map((s) => s.voice)])).toEqual([
      ['loose', [1]],
      ['#1', [2]],
    ]);
  });

  it('leaves out the lanes whose voices all ended before the axis', () => {
    const ended = Array.from({ length: 12 }, (_, i) => [
      mark(100 + i, 10 + i, 'start', `old ${i}`),
      mark(200 + i, 10 + i, 'end', `old ${i}`),
    ]).flat();
    const { lanes } = lanesOf([...ended, mark(2000, 1, 'start', 'next')], []);
    expect(lanesIn(lanes, [1000, 3000]).map((l) => l.label)).toEqual(['next']);
  });

  it('runs the axis a little past now, out to the furthest mark within the cap', () => {
    expect(axisOf(1000, [0, 500, 1000], [])).toEqual([0, 1000 + AHEAD_MS]);
    expect(axisOf(1000, [0, 1000], [mark(9000, 1, 'end')])).toEqual([0, 9000]);
    expect(axisOf(1000, [0, 1000], [mark(1e9, null, null)])).toEqual([0, 1000 + AHEAD_CAP_MS]);
    expect(axisOf(1000, [], [mark(-5000, 1, 'start')])).toEqual([-5000, 1000 + AHEAD_MS]);
    expect(axisOf(1000, [], [])).toEqual([1000 - AHEAD_MS, 1000 + AHEAD_MS]);
  });
});

it('keeps only the spans in the visible time window on a shared track', () => {
  const { lanes } = lanesOf(
    [
      mark(0, 1, 'start', 'old', 'lead'),
      mark(50, 1, 'end', 'old', 'lead'),
      mark(100, 2, 'start', 'current', 'lead'),
      mark(400, 3, 'start', 'future', 'lead'),
    ],
    [],
  );
  expect(
    lanesIn(lanes, [100, 300]).map((lane) => [lane.from, lane.spans.map((s) => s.voice)]),
  ).toEqual([[100, [2]]]);
});

it('caps the lookahead from raw mix time and keeps the sampled playhead in view', () => {
  const marks = [{ at: 40_025, voice: null, name: 'soon', mark: null, track: null, tags: [] }];
  expect(axisOf(10_000, [], marks, 10_050)[1]).toBe(40_025);
  expect(axisOf(10_050, [], marks)[1]).toBe(40_025);
  expect(axisOf(0, [], [], 10_050)[0]).toBe(0);
  expect(axisOf(5000, [5000], [], 5050, true)[0]).toBe(5050 - AHEAD_MS);
  expect(axisOf(5000, [5000], [mark(2000, null, null)], 5050, true)[0]).toBe(2000);
});
