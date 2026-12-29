// @vitest-environment happy-dom
import { spread, stops } from '@pg/widgets/ScoreLanes/track';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readInk } from './ink';
import { Timeline, type Track } from './Timeline';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

/** A 1000 ms timeline 100 px wide, and every time it was sought to. */
function mount(duration = 1000, t = 0, tracks: Track[] = []) {
  const host = document.body.appendChild(document.createElement('div'));
  const sought: number[] = [];
  root = createRoot(host);
  act(() =>
    root?.render(
      createElement(Timeline, {
        duration,
        t,
        tracks,
        seek: (to: (t: number) => number) => sought.push(to(t)),
      }),
    ),
  );
  const el = host.querySelector('[role="slider"]') as HTMLElement;
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 20 }) as DOMRect;
  el.setPointerCapture = () => undefined;
  return { el, sought };
}

function pointer(
  el: Element,
  type: string,
  pointerId: number,
  clientX: number,
  button = 0,
  buttons = type === 'pointerup' ? 0 : 1,
) {
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, { pointerId, clientX, button, buttons, bubbles: true }),
    );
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

it('ignores secondary presses and maps the edges of the drawn track', () => {
  const track = { name: 'a', color: 'v1', at: [0, 1000], weights: [0, 0] };
  const { el, sought } = mount(1000, 0, [track]);
  const graph = el.querySelector('.timeline-track') as HTMLElement;
  graph.getBoundingClientRect = () => ({ left: 1, width: 98 }) as DOMRect;
  pointer(el, 'pointerdown', 1, 25, 2);
  pointer(el, 'pointermove', 1, 75);
  expect(sought).toEqual([]);
  pointer(el, 'pointerdown', 2, 1);
  pointer(el, 'pointermove', 2, 99);
  pointer(el, 'pointerup', 2, 50);
  expect(sought).toEqual([0, 1000, 500]);
  expect(graph.querySelector('.timeline-area')?.getAttribute('d')).toMatch(
    /^M0\.00000,1\.000 L1\.00000,1\.000/,
  );
});

it('clamps a playhead beyond the run for both the graph and the slider', () => {
  const { el } = mount(1000, 1750);
  expect(el.style.getPropertyValue('--at')).toBe('1.00000');
  expect(el.getAttribute('aria-valuenow')).toBe('1000');
  expect(el.getAttribute('aria-valuetext')).toBe('1.00 s');
});

it('reduces long numeric traces without spreading arguments and keeps the final color', () => {
  const values = Array.from({ length: 150_000 }, (_, i) => i);
  const scaled = spread(values);
  expect(scaled[0]).toBe(0);
  expect(scaled.at(-1)).toBe(1);
  const colors = Array.from({ length: 122 }, (_, i) => (i === 121 ? 'red' : 'blue'));
  expect(stops(colors, values.slice(0, 122), 121).at(-1)).toEqual({
    at: 1,
    color: 'red',
    opacity: 1,
  });
});

it('passes non-slot colors through even if they name an inherited property', () => {
  const el = document.body.appendChild(document.createElement('div'));
  el.style.setProperty('--voice-1', 'red');
  const ink = readInk(el);
  expect(ink.voice('v1')).toBe('red');
  expect(ink.voice('constructor')).toBe('constructor');
  expect(ink.voice('__proto__')).toBe('__proto__');
});

function touch(el: HTMLElement, type: string, clientX: number, clientY: number, pointerId = 1) {
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, {
        pointerId,
        isPrimary: pointerId === 1,
        pointerType: 'touch',
        clientX,
        clientY,
        button: 0,
        bubbles: true,
      }),
    );
  });
}

it('lets a vertical touch swipe pass without seeking, then accepts a tap', () => {
  const { el, sought } = mount();
  touch(el, 'pointerdown', 10, 40);
  touch(el, 'pointermove', 13, 60);
  touch(el, 'pointerup', 13, 60);
  expect(sought).toEqual([]);
  touch(el, 'pointerdown', 20, 40);
  expect(sought).toEqual([]);
  touch(el, 'pointerup', 20, 40);
  expect(sought).toEqual([200]);
});

it('seeks only after a horizontal touch drag and stops cleanly when canceled', () => {
  const { el, sought } = mount();
  touch(el, 'pointerdown', 10, 40);
  touch(el, 'pointermove', 13, 41);
  expect(sought).toEqual([]);
  touch(el, 'pointermove', 25, 44);
  touch(el, 'pointermove', 40, 50);
  touch(el, 'pointercancel', 40, 50);
  touch(el, 'pointermove', 60, 50);
  expect(sought).toEqual([250, 400]);
});

it('blocks native scrolling only after accepting a single-touch scrub', () => {
  const { el } = mount();
  const blocksScroll = (count = 1) => {
    const move = new TouchEvent('touchmove', {
      cancelable: true,
      touches: Array.from({ length: count }, (_, identifier) => ({ identifier }) as Touch),
    });
    el.dispatchEvent(move);
    return move.defaultPrevented;
  };
  touch(el, 'pointerdown', 10, 40);
  touch(el, 'pointermove', 13, 41);
  expect(blocksScroll()).toBe(false);
  touch(el, 'pointermove', 20, 42);
  expect(blocksScroll()).toBe(true);
  touch(el, 'pointermove', 22, 70);
  expect(blocksScroll()).toBe(true);
  expect(blocksScroll(2)).toBe(false);
  touch(el, 'pointerup', 22, 70);
  expect(blocksScroll()).toBe(false);

  touch(el, 'pointerdown', 10, 40);
  touch(el, 'pointermove', 13, 60);
  expect(blocksScroll()).toBe(false);
});

it('keeps a one-frame color change between the surrounding flat runs', () => {
  const at = Array.from({ length: 121 }, (_, i) => i);
  const colors = at.map((i) => (i === 31 ? 'blue' : 'red'));
  expect(stops(colors, at, 120)).toEqual([
    { at: 0, color: 'red', opacity: 1 },
    { at: 30 / 120, color: 'red', opacity: 1 },
    { at: 31 / 120, color: 'blue', opacity: 1 },
    { at: 32 / 120, color: 'red', opacity: 1 },
    { at: 1, color: 'red', opacity: 1 },
  ]);
});

it('seeks on a diagonal touch tap inside both slop bounds', () => {
  const { el, sought } = mount();
  touch(el, 'pointerdown', 10, 20);
  touch(el, 'pointermove', 16, 26);
  touch(el, 'pointerup', 16, 26);
  expect(sought).toEqual([160]);
});

it('leaves a two-finger gesture to the browser', () => {
  const { el, sought } = mount();
  touch(el, 'pointerdown', 20, 40);
  touch(el, 'pointerdown', 40, 40, 2);
  touch(el, 'pointerup', 20, 40);
  touch(el, 'pointerup', 40, 40, 2);
  expect(sought).toEqual([]);
});

it.each([false, true])('cancels a touch scrub outside the slider after dragging: %s', (drag) => {
  const { el, sought } = mount();
  touch(el, 'pointerdown', 20, 40);
  if (drag) touch(el, 'pointermove', 40, 40);
  touch(document.body, 'pointerdown', 60, 40, 2);
  touch(el, 'pointermove', 70, 40);
  touch(el, 'pointerup', 80, 40);
  touch(document.body, 'pointerup', 60, 40, 2);
  expect(sought).toEqual(drag ? [400] : []);
});

it('removes the document touch listener when the timeline unmounts', () => {
  const add = vi.spyOn(document, 'addEventListener');
  const remove = vi.spyOn(document, 'removeEventListener');
  try {
    mount();
    const listener = add.mock.calls.find(([type, , capture]) => type === 'pointerdown' && capture);
    expect(listener).toBeDefined();
    act(() => root?.unmount());
    root = null;
    expect(remove).toHaveBeenCalledWith(...(listener ?? []));
  } finally {
    add.mockRestore();
    remove.mockRestore();
  }
});

it('stops scrubbing when the primary button is released during a chord', () => {
  const { el, sought } = mount();
  pointer(el, 'pointerdown', 1, 10);
  pointer(el, 'pointermove', 1, 20, 2, 3);
  pointer(el, 'pointermove', 1, 30, 0, 2);
  pointer(el, 'pointerup', 1, 40, 2);
  expect(sought).toEqual([100, 200]);
});

it.each([
  { names: ['', 'Tint', 'Pulse'], expected: 'Tracks Tint color, Pulse' },
  { names: [''], expected: undefined },
])('describes named tracks with their visible channel labels', ({ names, expected }) => {
  const { el } = mount(
    1000,
    0,
    names.map((name) => ({
      name,
      color: '',
      at: [0, 1000],
      weights: [1, 1],
      channel: name === 'Tint' ? 'color' : undefined,
    })),
  );
  const id = el.getAttribute('aria-describedby');
  expect(id === null ? undefined : document.getElementById(id)?.textContent).toBe(expected);
});
