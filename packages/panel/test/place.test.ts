// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Source } from '../src/protocol.js';
import { Panel } from '../src/ui/Panel.js';
import { onScreen, shownAt } from '../src/ui/place.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Node's own `localStorage` is undefined without a file to keep it in, and hides the DOM's.
const stored = new Map<string, string>();
/** The panel's size, and where the block it is fixed to sits in the viewport. */
let box = { w: 120, h: 40 };
let origin = { x: 0, y: 0 };
beforeEach(() => {
  box = { w: 120, h: 40 };
  origin = { x: 0, y: 0 };
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const at = (v: string) => Number.parseFloat(v) || 0;
    return new DOMRect(origin.x + at(this.style.left), origin.y + at(this.style.top), box.w, box.h);
  });
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  });
});

afterEach(() => {
  document.body.innerHTML = '';
  stored.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const quiet: Source = { subscribe: () => () => {}, send: () => {} };

function viewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
  window.dispatchEvent(new Event('resize'));
}

describe('where the floating panel sits', () => {
  it('keeps all of the panel on screen, or the screen covered where it is larger', () => {
    const view = { x: 0, y: 0, w: 375, h: 600 };
    expect(onScreen(16, 16, { w: 360, h: 420 }, view)).toEqual({ x: 15, y: 16 });
    expect(onScreen(900, 500, { w: 200, h: 30 }, view)).toEqual({ x: 175, y: 500 });
    expect(onScreen(16, 16, { w: 640, h: 700 }, view)).toEqual({ x: 0, y: 0 });
    const zoomed = { x: 500, y: 200, w: 300, h: 200 };
    expect(onScreen(16, 16, { w: 120, h: 40 }, zoomed)).toEqual({ x: 500, y: 200 });
    expect(onScreen(400, 100, { w: 640, h: 420 }, zoomed)).toEqual({ x: 400, y: 100 });
  });

  it('stays still as a zoomed-in reader pans across a window that opened past the edge', () => {
    const layout = { w: 400, h: 800 };
    const at = (x: number) =>
      shownAt(200, 16, { w: 400, h: 420 }, layout, { x, y: 0, w: 200, h: 400 });
    expect([0, 100, 200].map((x) => at(x).x)).toEqual([0, 0, 0]);
  });

  it('moves back on screen when the viewport narrows under it', async () => {
    box = { w: 200, h: 30 };
    viewport(1200, 800);
    localStorage.setItem('blits-panel:place', JSON.stringify({ x: 900, y: 16, open: false }));
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(Panel, { source: quiet })));
    const pill = host.querySelector('.bp-pill') as HTMLElement;
    expect(pill.style.left).toBe('900px');
    await act(async () => viewport(800, 800));
    expect(pill.style.left).toBe('600px');
    await act(async () => root.unmount());
  });

  it('comes into the part of the page a pinch zooms in on, as it pans', async () => {
    const visual = Object.assign(new EventTarget(), {
      offsetLeft: 0,
      offsetTop: 0,
      width: 400,
      height: 800,
    });
    vi.stubGlobal('visualViewport', visual);
    localStorage.setItem('blits-panel:place', JSON.stringify({ x: 270, y: 16, open: false }));
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    await act(async () => root.render(createElement(Panel, { source: quiet })));
    const pill = host.querySelector('.bp-pill') as HTMLElement;
    expect([pill.style.left, pill.style.top]).toEqual(['270px', '16px']);
    await act(async () => {
      Object.assign(visual, { width: 200, height: 400, scale: 2 });
      visual.dispatchEvent(new Event('resize'));
    });
    expect([pill.style.left, pill.style.top]).toEqual(['80px', '16px']);
    await act(async () => {
      Object.assign(visual, { offsetLeft: 100, offsetTop: 300 });
      visual.dispatchEvent(new Event('scroll'));
    });
    expect([pill.style.left, pill.style.top]).toEqual(['180px', '300px']);
    // A zoom leaves as much of the page to pan over; a keyboard takes from it.
    const height = () => pill.style.getPropertyValue('--bp-visible-height');
    expect(height()).toBe('800px');
    await act(async () => {
      Object.assign(visual, { height: 200 });
      visual.dispatchEvent(new Event('resize'));
    });
    expect(height()).toBe('400px');
    await act(async () => root.unmount());
  });

  it('stays in the viewport inside a transformed host, which its position counts from', async () => {
    viewport(1200, 800);
    box = { w: 640, h: 420 };
    origin = { x: 800, y: 100 };
    localStorage.setItem('blits-panel:place', JSON.stringify({ x: 900, y: 16, open: true }));
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    await act(async () => root.render(createElement(Panel, { source: quiet })));
    const floating = host.querySelector('.bp-window') as HTMLElement;
    const corner = () => {
      const r = floating.getBoundingClientRect();
      return [r.left, r.top];
    };
    expect(corner()).toEqual([560, 16]);
    // The host scrolls away with the page.
    await act(async () => {
      origin = { x: 800, y: -300 };
      window.dispatchEvent(new Event('scroll'));
    });
    expect(corner()).toEqual([560, 16]);
    await act(async () => root.unmount());
  });

  it('is placed by the viewport, not its host, where the browser has a top layer', async () => {
    viewport(1200, 800);
    const top = new Set<Element>();
    const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
    const matches = Element.prototype.matches;
    proto.showPopover = function (this: HTMLElement) {
      if (this.getAttribute('popover') !== 'manual' || top.has(this)) throw new Error('not shown');
      top.add(this);
    };
    proto.hidePopover = function (this: HTMLElement) {
      top.delete(this);
    };
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      return selector === ':popover-open' ? top.has(this) : matches.call(this, selector);
    });
    // As a host scaled or moving would leave it, were it asked.
    origin = { x: 800, y: 100 };
    localStorage.setItem('blits-panel:place', JSON.stringify({ x: 300, y: 16, open: false }));
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const render = (docked: boolean) =>
      act(async () => root.render(createElement(Panel, { source: quiet, docked })));
    try {
      await render(false);
      const pill = host.querySelector('.bp-pill') as HTMLElement;
      expect(top.has(pill)).toBe(true);
      expect([pill.style.left, pill.style.top]).toEqual(['300px', '16px']);
      const fullscreen = document.createElement('div');
      top.add(fullscreen);
      await act(async () => document.dispatchEvent(new Event('fullscreenchange')));
      expect([...top].at(-1)).toBe(pill);
      // The page took its host out and put it back, which closes a popover.
      top.clear();
      await act(async () => {
        host.remove();
        document.body.append(host);
      });
      expect(top.has(pill)).toBe(true);
      await render(true);
      expect(host.querySelector('.bp-docked')?.hasAttribute('popover')).toBe(false);
    } finally {
      await act(async () => root.unmount());
      delete proto.showPopover;
      delete proto.hidePopover;
    }
  });

  it('follows only the pointer that started the drag, inside a focusable host', async () => {
    viewport(1200, 800);
    const host = document.createElement('div');
    host.tabIndex = 0;
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(Panel, { source: quiet })));
    const pill = host.querySelector('.bp-pill') as HTMLElement;
    const press = (kind: string, pointerId: number, x: number, buttons = 1) =>
      pill.dispatchEvent(
        new PointerEvent(kind, { pointerId, clientX: x, clientY: 20, buttons, bubbles: true }),
      );
    await act(async () => {
      press('pointerdown', 1, 20);
      press('pointerdown', 2, 60);
      press('pointermove', 1, 120);
    });
    expect(pill.style.left).toBe('116px');
    await act(async () => {
      press('pointermove', 2, 400);
      press('pointerup', 2, 400);
      press('pointermove', 1, 220);
    });
    expect(pill.style.left).toBe('216px');
    // The left button let go with the right one still down.
    await act(async () => {
      press('pointermove', 1, 220, 2);
      press('pointermove', 1, 500, 2);
    });
    expect(pill.style.left).toBe('216px');
    await act(async () => root.unmount());
  });
});

it.each([
  createElement('a', { href: '#help' }, 'Help'),
  createElement('span', { role: 'switch' }, 'Switch'),
  createElement('span', null, 'Control'),
])('leaves presses inside a floating bar’s host control to the host', async (control) => {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  localStorage.setItem('blits-panel:place', JSON.stringify({ x: 16, y: 16, open: true }));
  await act(async () =>
    root.render(
      createElement(Panel, {
        source: quiet,
        bar: control,
      }),
    ),
  );
  try {
    const controlElement = host.querySelector('.bp-host-bar > *') as HTMLElement;
    const bar = host.querySelector('.bp-bar') as HTMLElement;
    const capture = vi.spyOn(bar, 'setPointerCapture');
    await act(async () => {
      controlElement.dispatchEvent(
        new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }),
      );
    });
    expect(capture).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
  }
});

it('keeps the panel open and uses its new bounds when the viewport changes mid-drag', async () => {
  viewport(300, 400);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => root.render(createElement(Panel, { source: quiet })));
  try {
    const pill = host.querySelector('.bp-pill') as HTMLElement;
    await act(async () => {
      pill.dispatchEvent(
        new PointerEvent('pointerdown', { pointerId: 1, clientX: 20, bubbles: true }),
      );
    });
    await act(async () => {
      (pill.querySelector('[title="open"]') as HTMLButtonElement).click();
      viewport(1000, 400);
    });
    await act(async () => {
      pill.dispatchEvent(
        new PointerEvent('pointermove', { pointerId: 1, clientX: 800, buttons: 1, bubbles: true }),
      );
    });
    const floating = host.querySelector('.bp-window') as HTMLElement;
    expect(floating.style.left).toBe('796px');
    expect(JSON.parse(localStorage.getItem('blits-panel:place') as string).open).toBe(true);
  } finally {
    await act(async () => root.unmount());
  }
});

it.each(['dock', 'detach'])(
  'can drag again after its previous capture surface was removed by %s',
  async (how) => {
    viewport(1200, 800);
    localStorage.setItem('blits-panel:place', JSON.stringify({ x: 16, y: 16, open: true }));
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const render = (docked: boolean) =>
      act(async () => root.render(createElement(Panel, { source: quiet, docked })));
    const pointer = (target: Element, kind: string, pointerId: number, clientX: number) =>
      target.dispatchEvent(
        new PointerEvent(kind, {
          pointerId,
          clientX,
          buttons: 1,
          bubbles: true,
          pointerType: 'touch',
        }),
      );
    try {
      await render(false);
      await act(async () => {
        pointer(host.querySelector('.bp-bar') as Element, 'pointerdown', 1, 20);
      });
      if (how === 'dock') {
        await render(true);
        await render(false);
      } else {
        await act(async () => {
          host.remove();
          document.body.append(host);
        });
      }
      const bar = host.querySelector('.bp-bar') as Element;
      await act(async () => {
        pointer(bar, 'pointerdown', 2, 20);
        pointer(bar, 'pointermove', 2, 120);
      });
      expect((host.querySelector('.bp-window') as HTMLElement).style.left).toBe('116px');
    } finally {
      await act(async () => root.unmount());
    }
  },
);

it('leaves a press in a portal the host opened from the bar to the host', async () => {
  localStorage.setItem('blits-panel:place', JSON.stringify({ x: 16, y: 16, open: true }));
  const menu = document.body.appendChild(document.createElement('div'));
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const option = createElement('div', { role: 'option' }, 'Reload');
  await act(async () =>
    root.render(createElement(Panel, { source: quiet, bar: createPortal(option, menu) })),
  );
  try {
    const capture = vi.spyOn(host.querySelector('.bp-bar') as HTMLElement, 'setPointerCapture');
    await act(async () => {
      menu.firstElementChild?.dispatchEvent(
        new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }),
      );
    });
    expect(capture).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
  }
});
