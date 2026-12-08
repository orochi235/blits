// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@pg/app/App', () => ({ App: () => createElement('p', { id: 'app' }, 'app') }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('Playground', () => {
  it('mounts the app without waiting for diagram fonts', async () => {
    const load = vi.fn(() => new Promise<FontFace[]>(() => {}));
    const fonts = Object.getOwnPropertyDescriptor(document, 'fonts');
    Object.defineProperty(document, 'fonts', { configurable: true, value: { load } });
    const { Playground } = await import('@pg/Playground');
    const el = document.createElement('div');
    document.body.append(el);
    const root = createRoot(el);
    try {
      await act(async () => root.render(createElement(Playground)));
      expect(load).not.toHaveBeenCalled();
      expect(el.querySelector('#app')).not.toBeNull();
    } finally {
      await act(async () => root.unmount());
      if (fonts === undefined) Reflect.deleteProperty(document, 'fonts');
      else Object.defineProperty(document, 'fonts', fonts);
    }
  });
});
