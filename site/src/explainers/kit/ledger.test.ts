// @vitest-environment happy-dom
import { kit, sum } from '@msb235/blits';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Ledger } from './Ledger';
import type { Frame } from './scene';
import { settled } from './settle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('shows settled weights beside settled values and ignores inherited channels', () => {
  const weightOf = vi.fn(() => 0.8);
  const format = vi.fn(() => 'unexpected');
  const frame: Frame<string, { x: number }> = {
    t: 0,
    now: 0,
    subjects: ['subject'],
    poses: [{ x: 4 }],
    played: [{ x: 4 }],
    past: () => undefined,
    voices: [{ name: 'Voice', color: 'v1', spec: {} as never }],
    alone: [{ x: 4 }],
    handles: [{ weightOf } as never],
    on: [true],
    weights: [0.8],
    history: [],
    hidden: false,
  };
  const softened = settled(kit<{ x: number }>({ x: sum() }), frame, 0.25);
  const el = document.createElement('div');
  const root = createRoot(el);
  try {
    act(() =>
      root.render(
        createElement(Ledger<string, { x: number }>, {
          frame: softened,
          channels: ['x', 'constructor'],
          focus: 0,
          format: { constructor: format },
        }),
      ),
    );
    expect([...el.querySelectorAll('tbody td')].map((td) => td.textContent)).toEqual([
      '0.200',
      '1.000',
      '—',
    ]);
    expect(el.querySelector('tfoot td:last-child')?.textContent).toBe('—');
    expect(format).not.toHaveBeenCalled();
    expect(weightOf).not.toHaveBeenCalled();
  } finally {
    act(() => root.unmount());
  }
});
