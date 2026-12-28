// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onSpace } from './space';

let release: (() => void) | null = null;
afterEach(() => {
  release?.();
  release = null;
  document.body.innerHTML = '';
});

/** A demo filling the viewport, and how many times the space bar toggled it. */
function demo() {
  const el = document.body.appendChild(document.createElement('figure'));
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    right: 400,
    bottom: 300,
    width: 400,
    height: 300,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect);
  const toggled = { count: 0, el };
  release = onSpace({ el, toggle: () => toggled.count++ });
  return toggled;
}

function press(target: EventTarget, init: KeyboardEventInit = {}): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(e);
  return e;
}

describe('the space bar shortcut', () => {
  it('leaves a key another control already handled alone', () => {
    const toggled = demo();
    const own = document.body.appendChild(document.createElement('div'));
    own.addEventListener('keydown', (e) => e.preventDefault());
    press(own);
    expect(toggled.count).toBe(0);
  });

  it('leaves a space typed into a plaintext editing host alone', () => {
    const toggled = demo();
    const host = document.body.appendChild(document.createElement('div'));
    host.setAttribute('contenteditable', 'plaintext-only');
    const e = press(host);
    expect(toggled.count).toBe(0);
    expect(e.defaultPrevented).toBe(false);
  });

  it('toggles once while held, and keeps the page from scrolling on every repeat', () => {
    const toggled = demo();
    expect(press(document.body).defaultPrevented).toBe(true);
    expect(press(document.body, { repeat: true }).defaultPrevented).toBe(true);
    expect(press(document.body, { repeat: true }).defaultPrevented).toBe(true);
    expect(toggled.count).toBe(1);
  });
});

it('leaves Space to controls inside an open shadow root and to overflowing regions', () => {
  const toggled = demo();
  const host = document.body.appendChild(document.createElement('div'));
  const button = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('button'));
  expect(press(button, { composed: true }).defaultPrevented).toBe(false);
  const region = document.body.appendChild(document.createElement('div'));
  region.style.overflowY = 'auto';
  Object.defineProperty(region, 'scrollHeight', { value: 100 });
  const height = vi.spyOn(region, 'clientHeight', 'get').mockReturnValue(50);
  expect(press(region).defaultPrevented).toBe(false);
  height.mockReturnValue(100);
  expect(press(region).defaultPrevented).toBe(true);
  expect(toggled.count).toBe(1);
});

it('leaves repeats to the page if the initial press scrolled it', () => {
  const toggled = demo();
  const figure = toggled.el;
  const rect = figure.getBoundingClientRect();
  vi.mocked(figure.getBoundingClientRect).mockReturnValueOnce({ ...rect, bottom: 0 });
  expect(press(document.body).defaultPrevented).toBe(false);
  expect(press(document.body, { repeat: true }).defaultPrevented).toBe(false);
  expect(toggled.count).toBe(0);
});

it('leaves an offscreen demo alone after panning the visual viewport', () => {
  const toggled = demo();
  const viewport = vi.spyOn(window, 'visualViewport', 'get');
  try {
    viewport.mockReturnValue({
      offsetLeft: 410,
      offsetTop: 0,
      width: 200,
      height: 300,
    } as VisualViewport);
    expect(press(document.body).defaultPrevented).toBe(false);
    expect(toggled.count).toBe(0);
  } finally {
    viewport.mockRestore();
  }
});

it('keeps a second registration alive when the first is released twice', () => {
  const initial = demo();
  release?.();
  const toggle = vi.fn();
  const entry = { el: initial.el, toggle };
  const first = onSpace(entry);
  release = onSpace(entry);
  first();
  first();
  press(document.body);
  expect(toggle).toHaveBeenCalledOnce();
});
