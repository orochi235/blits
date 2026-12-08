// @vitest-environment happy-dom
import { useSize } from '@pg/app/useSize';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('a detached or replaced measurement target has no dimensions yet', () => {
  const measure: ((w: number, h: number) => void)[] = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        measure.push((width, height) => {
          callback([{ contentRect: { width, height } } as ResizeObserverEntry], this);
        });
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  function Fixture({ target }: { target: string | null }) {
    const [size, ref] = useSize();
    return createElement(
      'output',
      null,
      size ? `${size.width} × ${size.height}` : 'unmeasured',
      target === null ? null : createElement('div', { key: target, ref }),
    );
  }
  const container = document.createElement('div');
  const root = createRoot(container);
  const render = (target: string | null) =>
    act(() => root.render(createElement(Fixture, { target })));
  try {
    render('old');
    act(() => measure[0]?.(400, 300));
    expect(container.textContent).toBe('400 × 300');
    render(null);
    expect(container.textContent).toBe('unmeasured');
    render('new');
    expect(container.textContent).toBe('unmeasured');
    act(() => measure[1]?.(200, 100));
    expect(container.textContent).toBe('200 × 100');
    act(() => measure[0]?.(640, 480));
    expect(container.textContent).toBe('200 × 100');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
