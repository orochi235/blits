// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { claimClicks, toggleOnClick } from './click';

let release: (() => void) | null = null;
afterEach(() => {
  release?.();
  release = null;
  document.body.innerHTML = '';
});

/** A stage holding `inner`, and how many times a click toggled it. */
function stage(inner = '<p>text</p>') {
  const el = document.body.appendChild(document.createElement('div'));
  el.innerHTML = inner;
  const toggled = { count: 0 };
  release = toggleOnClick(el, () => toggled.count++);
  return { el, toggled };
}

function click(target: Element, from = { x: 10, y: 10 }, to = from): void {
  target.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: from.x, clientY: from.y }),
  );
  target.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientX: to.x,
      clientY: to.y,
    }),
  );
}

describe('a click on a demo stage', () => {
  it('toggles the demo where nothing else takes the click', () => {
    const { el, toggled } = stage();
    click(el.querySelector('p') as Element);
    click(el);
    expect(toggled.count).toBe(2);
  });

  it('leaves a control on the stage alone', () => {
    const { el, toggled } = stage('<button type="button">Go</button>');
    click(el.querySelector('button') as Element);
    expect(toggled.count).toBe(0);
  });

  it('leaves an element the demo bound a click to alone', () => {
    const { el, toggled } = stage('<canvas></canvas>');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    claimClicks(canvas, 'pointerdown');
    click(canvas);
    expect(toggled.count).toBe(0);
  });

  it('leaves a drag alone', () => {
    const { el, toggled } = stage();
    click(el, { x: 0, y: 0 }, { x: 40, y: 0 });
    expect(toggled.count).toBe(0);
  });

  it('leaves a drag alone even when it returns to the starting point', () => {
    const { el, toggled } = stage();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 20 }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(toggled.count).toBe(0);
  });

  it('leaves a press on a control alone when the click lands on the stage', () => {
    const { el, toggled } = stage('<button type="button">Go</button>');
    el.querySelector('button')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(toggled.count).toBe(0);
  });

  it('marks the stage while it listens', () => {
    const { el } = stage();
    expect('clickToggles' in el.dataset).toBe(true);
    release?.();
    release = null;
    expect('clickToggles' in el.dataset).toBe(false);
  });
});
