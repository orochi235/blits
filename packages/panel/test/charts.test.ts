// @vitest-environment happy-dom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChannelPlot } from '../src/ui/ChannelPlot.js';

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
