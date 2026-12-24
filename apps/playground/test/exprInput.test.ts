// @vitest-environment happy-dom
import { ExprInput } from '@pg/widgets/ExprInput';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
/** Past the wait a field takes for typing to have rested. */
const RESTED = 2000;
let root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  vi.useRealTimers();
});

/** An expression field holding `old`, focused, and what it commits. */
function field(settles: boolean) {
  const sent: string[] = [];
  const show = (settleOnIdle: boolean) =>
    act(() =>
      root.render(
        createElement(ExprInput, {
          value: 'old',
          label: 'expr',
          settleOnIdle,
          onCommit: (next: string) => sent.push(next),
        }),
      ),
    );
  show(settles);
  const el = document.querySelector('textarea') as HTMLTextAreaElement;
  act(() => el.focus());
  const type = (text: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const compose = (type: 'compositionstart' | 'compositionend') =>
    act(() => el.dispatchEvent(new CompositionEvent(type, { bubbles: true })));
  const rest = () => act(() => vi.advanceTimersByTime(RESTED));
  return { sent, show, el, type, compose, rest };
}

it('waits for blur once settling on idle is turned off, though typing had begun the wait', () => {
  const { sent, show, el, type, rest } = field(true);
  type('new');
  show(false);
  rest();
  expect(sent).toEqual([]);
  act(() => el.blur());
  expect(sent).toEqual(['new']);
});
