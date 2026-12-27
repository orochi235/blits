import { FitReadout } from '@pg/app/FitReadout';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

it('tells a fit that never ends from a span with no budget', () => {
  const shown = (result: Partial<Parameters<typeof FitReadout>[0]['result']>) => {
    const html = renderToStaticMarkup(
      createElement(FitReadout, {
        result: { budget: 1000, length: 1000, over: 0, skipped: 0, fell: false, ...result },
      }),
    );
    return [...html.matchAll(/<dd[^>]*>([^<]*)/g)].slice(0, 3).map((m) => m[1]?.trim());
  };
  const endless = Number.POSITIVE_INFINITY;
  expect(shown({ length: endless, over: endless })).toEqual(['1000.0 ms', '∞ ms', '∞ ms']);
  expect(shown({ budget: endless })).toEqual(['none', '1000.0 ms', '0.0 ms']);
});
