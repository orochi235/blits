// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { Timeline } from './Timeline';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

/** A 1000 ms timeline 100 px wide, and every time it was sought to. */
function mount(duration = 1000, t = 0) {
  const host = document.body.appendChild(document.createElement('div'));
  const sought: number[] = [];
  root = createRoot(host);
  act(() =>
    root?.render(
      createElement(Timeline, {
        duration,
        t,
        tracks: [],
        seek: (to: (t: number) => number) => sought.push(to(t)),
      }),
    ),
  );
  const el = host.querySelector('[role="slider"]') as HTMLElement;
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 20 }) as DOMRect;
  el.setPointerCapture = () => undefined;
  return { el, sought };
}

function pointer(el: Element, type: string, pointerId: number, clientX: number) {
  act(() => {
    el.dispatchEvent(new PointerEvent(type, { pointerId, clientX, bubbles: true }));
  });
}

describe('the explainer timeline', () => {
  it('follows the pointer that started a drag, not a second one', () => {
    const { el, sought } = mount();
    pointer(el, 'pointerdown', 1, 10);
    pointer(el, 'pointerdown', 2, 90);
    pointer(el, 'pointermove', 2, 80);
    pointer(el, 'pointerup', 2, 80);
    pointer(el, 'pointermove', 1, 30);
    expect(sought).toEqual([100, 300]);
  });

  it('moves the time on the vertical arrows as on the horizontal ones', () => {
    const { el, sought } = mount(1000, 500);
    for (const key of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'])
      act(() => {
        el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      });
    expect(sought).toEqual([750, 750, 250, 250]);
  });

  it('keeps the value it announces within the range it announces', () => {
    const duration = 1000.6;
    const { el } = mount(duration, duration);
    expect(Number(el.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(
      Number(el.getAttribute('aria-valuemax')),
    );
  });
});
