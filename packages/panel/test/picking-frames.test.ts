// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from 'vitest';
import { picking } from '../src/picking.js';

let disarm = () => {};
afterEach(() => {
  disarm();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});
const mouse = (type: string, init: MouseEventInit) =>
  new MouseEvent(type, { bubbles: true, detail: 1, ...init });
const move = (x: number, y: number) =>
  new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: x, clientY: y });

function start(subjects: Element[], pick = vi.fn(() => undefined)) {
  const picked = vi.fn();
  const chooser = picking(
    { pick },
    {
      owner: (subject) => (subjects.includes(subject as Element) ? 1 : undefined),
      lists: () => true,
      arming: () => {},
      picked,
      follow: () => {},
      unit: (fn) => fn,
    },
  );
  chooser.arm(true);
  disarm = () => chooser.arm(false);
  return { picked, chooser };
}

const addFrame = (inDocument: Document) => {
  const frame = inDocument.createElement('iframe');
  frame.srcdoc = '<!doctype html><html><body></body></html>';
  return inDocument.body.appendChild(frame);
};

const currentOutline = () => document.querySelector<HTMLElement>('[data-blits-panel="outline"]');
const bounds = (element: Element, x: number, y: number) =>
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, y, 80, 80));

it('picks in a nested same-origin frame added after arming, in page coordinates', async () => {
  const subjects: Element[] = [];
  const pick = vi.fn(() => undefined);
  const { picked } = start(subjects, pick);
  const frame = addFrame(document);
  const inside = frame.contentDocument;
  if (inside === null) throw new Error('missing same-origin frame');
  const nested = addFrame(inside);
  const child = nested.contentDocument;
  if (child === null) throw new Error('missing nested frame');
  const subject = child.body.appendChild(child.createElement('button'));
  subjects.push(subject);
  bounds(frame, 100, 200);
  bounds(nested, 10, 20);
  bounds(subject, 3, 5);
  vi.spyOn(document, 'elementFromPoint').mockReturnValue(frame);
  vi.spyOn(inside, 'elementFromPoint').mockReturnValue(nested);
  vi.spyOn(child, 'elementFromPoint').mockReturnValue(subject);
  await new Promise((resolve) => setTimeout(resolve));
  subject.dispatchEvent(move(4, 6));
  expect(pick).toHaveBeenLastCalledWith(114, 226);
  expect(currentOutline()?.style.left).toBe('113px');
  expect(currentOutline()?.style.top).toBe('225px');
  subject.dispatchEvent(mouse('click', { clientX: 4, clientY: 6 }));
  expect(picked).toHaveBeenCalledWith(subject, 1);
  pick.mockClear();
  subject.dispatchEvent(move(4, 6));
  expect(pick).not.toHaveBeenCalled();
});

it('clears parent hover when the pointer moves into a cross-origin frame', () => {
  const subject = document.body.appendChild(document.createElement('button'));
  const frame = addFrame(document);
  vi.spyOn(frame, 'contentDocument', 'get').mockReturnValue(null);
  vi.spyOn(document, 'elementFromPoint').mockReturnValue(subject);
  bounds(subject, 3, 5);
  const { chooser } = start([subject]);
  subject.dispatchEvent(move(4, 6));
  expect(currentOutline()).not.toBeNull();
  subject.dispatchEvent(
    new PointerEvent('pointerout', { bubbles: true, pointerId: 1, relatedTarget: frame }),
  );
  expect(chooser.following()).toBe(false);
  expect(currentOutline()).toBeNull();
});

it('releases a navigated document and listens in the new one while armed', () => {
  const frame = addFrame(document);
  const old = frame.contentDocument;
  if (old === null) throw new Error('missing frame');
  const previous = old.body.appendChild(old.createElement('button'));
  const read = vi.spyOn(frame, 'contentDocument', 'get');
  const next = document.implementation.createHTMLDocument();
  const current = next.body.appendChild(next.createElement('button'));
  const { picked } = start([previous, current]);
  read.mockReturnValue(next);
  frame.dispatchEvent(new Event('load'));
  previous.dispatchEvent(mouse('click', { detail: 0 }));
  expect(picked).not.toHaveBeenCalled();
  current.dispatchEvent(mouse('click', { detail: 0 }));
  expect(picked).toHaveBeenCalledWith(current, 1);
});
