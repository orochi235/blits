// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { claimClicks, isStageClick, toggleOnClick } from './click';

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
      detail: 1,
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

  it('leaves an out-and-back drag alone even when it leaves the stage', () => {
    const { el, toggled } = stage();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    document.body.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 40 }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(toggled.count).toBe(0);
  });

  it('leaves a press that started on a control alone after release on the stage', () => {
    const { el, toggled } = stage('<button type="button">Go</button>');
    el.firstElementChild?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(toggled.count).toBe(0);
  });

  it('rejects a drag for the canvas picker, and accepts an ordinary click', () => {
    const { el } = stage('<canvas data-clicks></canvas>');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const picks: boolean[] = [];
    canvas.addEventListener('click', (event) => picks.push(isStageClick(event, canvas)));
    click(canvas, { x: 0, y: 0 }, { x: 40, y: 0 });
    click(canvas);
    expect(picks).toEqual([false, true]);
  });

  it('marks the stage while it listens', () => {
    const { el } = stage();
    expect('clickToggles' in el.dataset).toBe(true);
    release?.();
    release = null;
    expect('clickToggles' in el.dataset).toBe(false);
  });
});
