// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';
import { Card } from './card';
import { StageProvider } from './stage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('draws a seek at once, with no frame running', async () => {
  const undo = fakeClock();
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    const tree = { children: createElement(Card, { title: 'One' }) };
    await act(async () => root.render(createElement(StageProvider, tree)));
    const card = host.querySelector('button') as HTMLButtonElement;
    vi.advanceTimersByTime(100);
    const resting = card.style.transform;
    card.click();
    vi.advanceTimersByTime(160);
    expect(card.style.transform).not.toBe(resting);
    const mix = watched()
      .entries()
      .find((entry) => entry.name === 'cards')?.mix;
    if (!mix) throw new Error('missing cards mix');
    mix.seek(mix.now - 200);
    expect(card.style.transform).toBe(resting);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    undo();
  }
});
