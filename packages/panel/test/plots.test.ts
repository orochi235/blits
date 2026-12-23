import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Sample, VoiceInfo } from '../src/protocol.js';
import { Samples } from '../src/store.js';
import { Plots, weightSeriesFor } from '../src/ui/Plots.js';

const voice = (id: number, name: string | null): VoiceInfo =>
  ({ id, name }) as unknown as VoiceInfo;

describe('the weightOf plot', () => {
  it('draws a line for each voice, even two voices with one name', () => {
    const weights = new Map([
      [1, [1]],
      [2, [0.5]],
      [3, [0]],
    ]);
    const series = weightSeriesFor(weights, [voice(1, 'fade'), voice(2, 'fade'), voice(3, null)]);
    expect(series.map((s) => s.id)).toEqual(['1', '2', '3']);
    expect(series.map((s) => s.label)).toEqual(['fade', 'fade', '#3']);
  });
});

it('labels retired weight series from retained marks', () => {
  const weights = new Map([
    [1, [1]],
    [2, [0.5]],
    [3, [0]],
  ]);
  const series = weightSeriesFor(
    weights,
    [voice(1, 'live'), voice(2, null)],
    [
      { voice: 1, name: 'old live name', at: 0, track: null, tags: [], mark: 'start' },
      { voice: 2, name: 'retired', at: 10, track: null, tags: [], mark: 'end' },
    ],
  );
  expect(series.map((s) => s.label)).toEqual(['live', 'retired', '#3']);
});

it('marks only the channels the panel read, and never the weights', () => {
  const captions = (sample: Partial<Sample>) => {
    const samples = new Samples();
    samples.push({
      now: 0,
      values: { x: 1, y: 2 },
      colors: { ink: ['red'] },
      weights: { 1: 1 },
      read: false,
      ...sample,
    });
    const html = renderToStaticMarkup(
      createElement(Plots, {
        samples,
        drawn: 0,
        voices: [],
        marks: [],
        playhead: 0,
        picked: true,
        mix: false,
      }),
    );
    return [...html.matchAll(/<figcaption[^>]*>([^<]*)/g)].map((m) => m[1]);
  };
  const read = ' · read, not shown';
  expect(captions({})).toEqual(['ink', 'x', 'y', 'weightOf']);
  expect(captions({ read: true, readKeys: ['y'] })).toEqual(['ink', 'x', `y${read}`, 'weightOf']);
  // As a sample read whole comes, and every read one from an older agent.
  expect(captions({ read: true })).toEqual([`ink${read}`, `x${read}`, `y${read}`, 'weightOf']);
});
