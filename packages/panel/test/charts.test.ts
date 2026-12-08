// @vitest-environment happy-dom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChannelPlot } from '../src/ui/ChannelPlot.js';
import { cellsOf } from '../src/ui/ColorStrip.js';
import { Plan } from '../src/ui/Plan.js';

const parse = (html: string) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host;
};

describe('ChannelPlot', () => {
  it('clips samples outside a given range to the plot', () => {
    const host = parse(
      renderToStaticMarkup(
        createElement(ChannelPlot, {
          label: 'x',
          times: [0, 100, 200, 300],
          series: [{ id: 'x', hue: 0, values: [0, 1, 2, 3] }],
          range: [100, 200],
          playhead: 150,
        }),
      ),
    );
    const path = host.querySelector('path.bp-plot-thick, path.bp-plot-thin') as Element;
    const group = path.closest('g[clip-path]') as Element;
    expect(group).not.toBeNull();
    const id = /url\(#(.+)\)/.exec(group.getAttribute('clip-path') ?? '')?.[1];
    const rect = host.querySelector(`[id="${id}"] rect`);
    expect(rect?.getAttribute('width')).toBe('320');
    expect(rect?.getAttribute('height')).toBe('90');
  });
});

describe('ColorStrip', () => {
  const half = ['rgb(255 0 0 / 0.5)'];
  it('shows the last sample at the right edge', () => {
    const cells = cellsOf([0, 50, 100], [['a'], ['b'], ['c']], (t) => t, 100);
    expect(cells.map((c) => [c.x0, c.x1, c.colors[0]])).toEqual([
      [0, 50, 'a'],
      [50, 99, 'b'],
      [99, 100, 'c'],
    ]);
  });
  it('never paints two samples over one pixel', () => {
    const times = Array.from({ length: 720 }, (_, i) => i * (1000 / 60));
    const colors = times.map(() => half);
    const cells = cellsOf(times, colors, (t) => (t / 12_000) * 320, 320);
    for (let i = 1; i < cells.length; i++)
      expect(cells[i]?.x0).toBeGreaterThanOrEqual(cells[i - 1]?.x1 as number);
    expect(cells.every((c) => c.x1 > c.x0)).toBe(true);
  });
});

it('a missing color sample clears any earlier sample in its pixel', () => {
  const times = [9, 10.1, 10.8, 12];
  const cells = cellsOf(times, [['green'], ['red'], undefined, ['blue']], (t) => t, 320);
  expect(cells).toEqual([
    { x0: 9, x1: 10, colors: ['green'] },
    { x0: 12, x1: 13, colors: ['blue'] },
  ]);
});

it('a final sample before the range does not paint even a partial pixel', () => {
  expect(cellsOf([99.5], [['red']], (t) => t - 100, 320)).toEqual([]);
  expect(cellsOf([99.5, 101], [['red'], ['blue']], (t) => t - 100, 320)[0]).toEqual({
    x0: 0,
    x1: 1,
    colors: ['red'],
  });
});

it('merges adjacent voice marks and keeps the final tooltip inside plan geometry', () => {
  const host = parse(
    renderToStaticMarkup(
      createElement(Plan, {
        marks: [
          { at: 0, mark: 'start', voice: 1, name: 'first', track: 'lead', tags: [] },
          { at: 50, mark: 'end', voice: 1, name: 'first', track: 'lead', tags: [] },
          { at: 50, mark: 'start', voice: 2, name: 'second', track: 'lead', tags: [] },
          { at: 90, mark: 'end', voice: 2, name: 'second', track: 'lead', tags: [] },
          { at: 100, mark: 'start', voice: 3, name: 'edge', track: 'lead', tags: [] },
          { at: 101, mark: 'start', voice: 4, name: 'beyond', track: 'lead', tags: [] },
          { at: 100, mark: null, voice: null, name: 'long announcement', track: null, tags: [] },
        ],
        voices: [],
        range: [0, 100],
        playhead: 40,
        width: 320,
      }),
    ),
  );
  const middle = host.querySelectorAll('line.bp-plan-tick[x1="160"] title');
  expect(middle).toHaveLength(1);
  expect(middle[0]?.textContent).toMatch(/first end.*\nsecond start/);
  expect(host.querySelector('[aria-label^="beyond"]')).toBeNull();
  const arrow = host.querySelector('[aria-label^="edge:"] path');
  expect(arrow?.getAttribute('d')).toBe('M314 10l6 5.5l-6 5.5z');
  expect(host.querySelector('line.bp-plan-said title')?.textContent).toContain('long announcement');
  expect([...host.querySelectorAll('text')].map((t) => t.textContent)).not.toContain(
    'long announcement',
  );
});
