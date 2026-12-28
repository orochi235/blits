// @vitest-environment happy-dom
import { CodePane } from '@pg/widgets/CodePane';
import { ErrorOnLine2 } from '@pg/widgets/CodePane/CodePane.stories';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

function mount(props: Parameters<typeof CodePane>[0]) {
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => root?.render(createElement(CodePane, props)));
  return host.querySelector('textarea') as HTMLTextAreaElement;
}
/** Sets the text as one native edit does, past React's own value setter. */
const type = (el: HTMLTextAreaElement, text: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
const blur = (el: Element) =>
  act(() => {
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  });
const press = (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  act(() => {
    el.dispatchEvent(e);
  });
  return e.defaultPrevented;
};

describe('CodePane', () => {
  it('indents on Tab', () => {
    const el = mount({ value: 'x', onCommit: () => {}, label: 'code' });
    expect(press(el, 'Tab')).toBe(true);
  });
  it('lets Shift+Tab and Tab after Escape move focus on', () => {
    const el = mount({ value: 'x', onCommit: () => {}, label: 'code' });
    expect(press(el, 'Tab', { shiftKey: true })).toBe(false);
    press(el, 'Escape');
    expect(press(el, 'Tab')).toBe(false);
    expect(press(el, 'Tab')).toBe(true);
  });

  it('releases the next Tab through a modifier key, until the editor loses focus', () => {
    const el = mount({ value: 'x', onCommit: () => {}, label: 'code' });
    press(el, 'Escape');
    press(el, 'Shift');
    expect(press(el, 'Tab')).toBe(false);
    press(el, 'Escape');
    blur(el);
    expect(press(el, 'Tab')).toBe(true);
  });

  it.each(['ctrlKey', 'metaKey', 'altKey'])('leaves Tab with %s to the browser', (mod) => {
    const el = mount({ value: 'one', onCommit: () => {}, label: 'code' });
    el.setSelectionRange(0, 3);
    press(el, 'Escape');
    expect(press(el, 'Tab', { [mod]: true })).toBe(false);
    expect(el.value).toBe('one');
    // Escape's release is still there for the next plain Tab.
    expect(press(el, 'Tab')).toBe(false);
  });

  it.each([null, 'bad'])('describes the way out by keyboard, with error %s', (error) => {
    const el = mount({ value: 'x', onCommit: () => {}, label: 'code', error });
    const ids = el.getAttribute('aria-describedby')?.split(' ') ?? [];
    const text = ids.map((id) => document.getElementById(id)?.textContent);
    expect(text).toEqual([...(error ? [error] : []), expect.stringMatching(/Escape, then Tab/)]);
  });

  it('indents at the DOM selection and moves the caret immediately', () => {
    const el = mount({ value: 'one\ntwo', onCommit: () => {}, label: 'code' });
    el.setSelectionRange(4, 7);
    expect(press(el, 'Tab')).toBe(true);
    expect(el.value).toBe('one\n  ');
    expect(el.selectionStart).toBe(6);
    expect(el.selectionEnd).toBe(6);
  });

  it('commits nothing when an edit after Tab puts the text back', () => {
    const onCommit = vi.fn();
    const el = mount({ value: 'one', onCommit, label: 'code' });
    press(el, 'Tab');
    expect(el.value).not.toBe('one');
    type(el, 'one');
    blur(el);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('numbers every line of text broken by CR alone, and commits none of it unedited', () => {
    const onCommit = vi.fn();
    const el = mount({ value: 'a\rb\r\nc\rd', onCommit, label: 'code', rows: 2 });
    expect(el.parentElement?.querySelectorAll('li')).toHaveLength(4);
    blur(el);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('marks lines only while it has an error', () => {
    const el = mount({ value: 'x', onCommit: () => {}, label: 'code', errorLine: 2 });
    expect(el.parentElement?.querySelectorAll('li[class]')).toHaveLength(0);
    expect(el.getAttribute('aria-invalid')).toBeNull();
  });

  it('names the line of an error only while the text is the one it was found in', () => {
    const value = 'a\r\nb';
    const el = mount({ value, onCommit: () => {}, label: 'code', error: 'bad', errorLine: 2 });
    const shown = () => [
      Array.from(el.parentElement?.querySelectorAll('li[class]') ?? [], (li) => li.textContent),
      document.querySelector('[role=alert]')?.textContent,
      el.getAttribute('aria-invalid'),
    ];
    expect(shown()).toEqual([['2'], 'line 2: bad', 'true']);
    type(el, '\na\nb');
    expect(shown()).toEqual([[], 'bad', 'true']);
    type(el, 'a\nb');
    expect(shown()).toEqual([['2'], 'line 2: bad', 'true']);
  });

  it.each([
    ['s => {\u2028  @\n}', 2, 1],
    ['a\u2029b\nc', 3, 2],
    ['a\rb\r\nc', 3, 3],
    ['a\nb', 9, 2],
  ])('marks the row of %j its line %i is on', (value, errorLine, row) => {
    const el = mount({ value, onCommit: () => {}, label: 'code', error: 'bad', errorLine });
    expect(el.parentElement?.querySelector('li[class]')?.textContent).toBe(String(row));
    expect(document.querySelector('[role=alert]')?.textContent).toBe(`line ${row}: bad`);
  });

  it('sends a draft the parent turned down once, not again on blur', () => {
    const onCommit = vi.fn();
    const el = mount({ value: 'x', onCommit, label: 'code', error: 'bad' });
    type(el, 'y');
    expect(press(el, 'Enter', { metaKey: true, isComposing: true })).toBe(false);
    expect(onCommit).not.toHaveBeenCalled();
    expect(press(el, 'Enter', { metaKey: true })).toBe(true);
    blur(el);
    expect(onCommit.mock.calls).toEqual([['y']]);
  });

  it('resubmits a rejected draft when another edit restored its text', () => {
    const onCommit = vi.fn();
    const el = mount({ value: 'x', onCommit, label: 'code' });
    type(el, 'y');
    press(el, 'Enter', { ctrlKey: true });
    type(el, 'z');
    type(el, 'y');
    press(el, 'Enter', { ctrlKey: true });
    expect(onCommit.mock.calls).toEqual([['y'], ['y']]);
  });
});

it("drops the story's error line while another text is committed", () => {
  const { render } = ErrorOnLine2;
  if (render === undefined) throw new Error('missing story render');
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => root?.render(createElement(() => render({} as never, undefined as never))));
  const el = host.querySelector('textarea') as HTMLTextAreaElement;
  const marked = () => host.querySelector('li[class]')?.textContent;
  const authored = el.value;
  expect(marked()).toBe('2');
  type(el, `// first\n${authored}`);
  blur(el);
  expect(marked()).toBeUndefined();
  type(el, authored);
  blur(el);
  expect(marked()).toBe('2');
});
