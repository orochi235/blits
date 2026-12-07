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
  const toggled = { count: 0 };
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
