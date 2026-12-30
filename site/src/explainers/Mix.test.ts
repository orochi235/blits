// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import Mix from './Mix';

it('updates Pulse’s curve after a ledger pick without replacing the live mix', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(
        private readonly resize: (entries: { contentRect: { width: number } }[]) => void,
      ) {}
      observe() {
        this.resize([{ contentRect: { width: 600 } }]);
      }
      disconnect() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    act(() => root.render(createElement(Mix)));
    const canvas = host.querySelector('canvas');
    const figure = host.querySelector('figure');
    const liveMix = () =>
      watched()
        .entries()
        .find((e) => e.name === figure?.dataset.mix)?.mix;
    const pulse = () =>
      [...host.querySelectorAll('.timeline-track')]
        .find((track) => track.querySelector('.timeline-name')?.textContent?.startsWith('Pulse'))
        ?.querySelector('.timeline-curve')
        ?.getAttribute('d');
    const first = liveMix();
    expect(first).toBeDefined();
    expect(pulse()).toBeTruthy();
    act(() => canvas?.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 175 })));
    expect(pulse()).toBe('');
    expect(liveMix()).toBe(first);
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
