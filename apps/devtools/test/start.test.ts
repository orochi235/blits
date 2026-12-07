import { watched } from '@msb235/blits';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appliedHistory } from '../src/history.js';
import { MARK } from '../src/names.js';

const stub = (value: string | null) =>
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => (key === MARK ? value : null) });

describe('start', () => {
  afterEach(() => {
    watched().history = undefined;
    Reflect.deleteProperty(globalThis, Symbol.for(MARK));
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('gives every later mix the history the tab asked for', async () => {
    stub('10000');
    await import('../src/start.js');
    expect(watched().history?.ms).toBe(10_000);
    stub(null);
    expect(appliedHistory(MARK)).toBe(10_000);
  });

  it('leaves history off in a tab that did not ask', async () => {
    stub(null);
    await import('../src/start.js');
    expect(watched().history).toBeUndefined();
  });

  it('leaves history off for a mark that is not a positive finite duration', async () => {
    for (const mark of ['-5', 'Infinity', 'soon']) {
      stub(mark);
      await import('../src/start.js');
      expect(watched().history).toBeUndefined();
      vi.resetModules();
    }
  });
});
