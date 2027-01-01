// @vitest-environment happy-dom

import { afterEach, beforeEach, expect, it } from 'vitest';
import { Circles } from '../src/circles.js';
import { Outline } from '../src/outline.js';
import { hueColor, voiceHue } from '../src/ui/hue.js';

/** What is in the top layer, bottom first, as a browser keeps it: this DOM has none. */
let top: Element[] = [];
const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
const matches = Element.prototype.matches;
const circles = new Circles();
const outline = new Outline();

beforeEach(() => {
  top = [];
  proto.showPopover = function (this: Element) {
    if (top.includes(this) || !this.isConnected) throw new Error('cannot open');
    top.push(this);
  };
  proto.hidePopover = function (this: Element) {
    this.dispatchEvent(new Event('beforetoggle'));
    top = top.filter((el) => el !== this);
  };
  Element.prototype.matches = function (this: Element, selector: string) {
    return selector === ':popover-open' ? top.includes(this) : matches.call(this, selector);
  } as typeof matches;
});
afterEach(() => {
  outline.show(undefined);
  circles.clear();
  delete proto.showPopover;
  delete proto.hidePopover;
  Element.prototype.matches = matches;
  document.body.innerHTML = '';
});

const names = () =>
  top
    .filter((el) => el.isConnected)
    .map((el) => el.getAttribute('data-blits-panel') ?? el.tagName.toLowerCase());
const ring = [{ voice: 1, x: 0, y: 0, r: 5 }];
const rect = new DOMRect(1, 2, 3, 4);
/** As `showModal` does. */
const openDialog = async () => {
  const dialog = document.body.appendChild(document.createElement('dialog'));
  top.push(dialog);
  dialog.setAttribute('open', '');
  await new Promise((r) => setTimeout(r));
};

it('draws over a dialog open already, with the outline above the circles', async () => {
  await openDialog();
  outline.show(rect);
  circles.draw(ring);
  expect(names()).toEqual(['dialog', 'circles', 'outline']);
});

it('comes back over a dialog or popover opened after it, and stays put otherwise', async () => {
  circles.draw(ring);
  outline.show(rect);
  await openDialog();
  expect(names()).toEqual(['dialog', 'circles', 'outline']);
  const menu = document.body.appendChild(document.createElement('menu'));
  top.push(menu);
  const toggled = (el: Element) =>
    el.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'open' }));
  toggled(menu);
  expect(names()).toEqual(['dialog', 'menu', 'circles', 'outline']);
  top.push(document.body);
  outline.show(rect);
  circles.draw(ring);
  // Its own `toggle`, from being raised, must not raise it again.
  for (const el of document.querySelectorAll('[data-blits-panel]')) toggled(el);
  expect(names().at(-1)).toBe('body');
});

it('is a fixed element of the page in a browser without popovers', () => {
  delete proto.showPopover;
  outline.show(rect);
  const el = document.querySelector<HTMLElement>('[data-blits-panel="outline"]');
  expect(el?.style.position).toBe('fixed');
  expect(el?.style.left).toBe('1px');
});

it('reopens an outline that the page hid while it is still being drawn', () => {
  outline.show(rect);
  const element = document.querySelector<HTMLElement>('[data-blits-panel="outline"]');
  element?.hidePopover();
  expect(names()).toEqual([]);
  element?.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'closed' }));
  expect(names()).toEqual(['outline']);
});

it.each(['circles', 'outline'])('does not recreate %s closed during opening', (name) => {
  const active = new Outline();
  active.show(rect);
  const other = new Outline();
  const draw = name === 'circles' ? () => circles.draw(ring) : () => other.show(rect);
  const clear = name === 'circles' ? () => circles.clear() : () => other.show(undefined);
  const el = document.querySelector('[data-blits-panel="outline"]');
  el?.addEventListener('beforetoggle', clear, { once: true });
  try {
    draw();
    expect(document.querySelectorAll('[data-blits-panel]')).toHaveLength(1);
  } finally {
    active.show(undefined);
    clear();
  }
});

it.each(['circles', 'outline'])('keeps the newer %s draw during opening', (name) => {
  const active = new Outline();
  active.show(rect);
  const other = new Outline();
  const draw = (x: number) =>
    name === 'circles'
      ? circles.draw([{ voice: x, x, y: 0, r: 5 }])
      : other.show(new DOMRect(x, 2, 3, 4));
  const el = document.querySelector('[data-blits-panel="outline"]');
  el?.addEventListener('beforetoggle', () => draw(20), { once: true });
  try {
    draw(1);
    expect(
      name === 'circles'
        ? document.querySelector('svg path')?.getAttribute('d')?.split(' ')[0]
        : document.querySelectorAll<HTMLElement>('[data-blits-panel="outline"]')[1]?.style.left,
    ).toBe(name === 'circles' ? 'M25' : '20px');
    if (name === 'circles')
      expect(document.querySelector<SVGPathElement>('svg path')?.style.stroke).toBe(
        hueColor(voiceHue(20)),
      );
  } finally {
    active.show(undefined);
    other.show(undefined);
  }
});
it('reattaches removed overlays and their backdrop style on the next draw', () => {
  outline.show(rect);
  circles.draw(ring);
  const elements = document.querySelectorAll('[data-blits-panel]');
  const style = Array.from(document.querySelectorAll('style')).find((el) =>
    el.textContent.includes('::backdrop'),
  );
  style?.remove();
  for (const element of elements) {
    top = top.filter((el) => el !== element);
    element.remove();
  }
  circles.draw(ring);
  outline.show(rect);
  expect(Array.from(elements, (el) => el.isConnected)).toEqual([true, true]);
  expect(style?.isConnected).toBe(true);
});
