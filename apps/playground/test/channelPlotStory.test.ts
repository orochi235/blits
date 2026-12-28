import { Controls } from '@pg/widgets/ChannelPlot.stories';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

it('explains an inverted or empty time range instead of plotting another span', () => {
  const render = Controls.render;
  const args = { series: 'one voice' as const, label: 'test', playhead: 0, width: 320, height: 90 };
  if (render === undefined) throw new Error('missing story render');
  for (const [from, to] of [
    [2000, 1000],
    [3000, 3000],
  ] as const) {
    const Example = () => render({ ...args, span: true, from, to }, undefined as never);
    const html = renderToStaticMarkup(createElement(Example));
    expect(html).toContain('Set From earlier than To.');
    expect(html).not.toContain('<svg');
  }
  const LastSample = () =>
    render({ ...args, span: true, from: 2950, to: 3000 }, undefined as never);
  const html = renderToStaticMarkup(createElement(LastSample));
  expect(html).toContain('<svg');
  expect(html).toContain('outside the plotted span');
  expect(html).not.toContain('<line class="bp-plot-playhead"');
});
