// @vitest-environment happy-dom
import { CodePane } from '@pg/widgets/CodePane';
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
    act(() => {
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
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

  it('indents at the DOM selection and moves the caret immediately', () => {
    const el = mount({ value: 'one\ntwo', onCommit: () => {}, label: 'code' });
    el.setSelectionRange(4, 7);
    expect(press(el, 'Tab')).toBe(true);
    expect(el.value).toBe('one\n  ');
    expect(el.selectionStart).toBe(6);
    expect(el.selectionEnd).toBe(6);
  });

  it('marks lines only while it has an error', () => {
    const el = mount({ value: 'x', onCommit: () => {}, label: 'code', errorLine: 2 });
    expect(el.parentElement?.querySelectorAll('li[class]')).toHaveLength(0);
    expect(el.getAttribute('aria-invalid')).toBeNull();
  });

  it('sends a draft the parent turned down once, not again on blur', () => {
    const onCommit = vi.fn();
    const el = mount({ value: 'x', onCommit, label: 'code', error: 'bad' });
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, 'y');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(press(el, 'Enter', { metaKey: true, isComposing: true })).toBe(false);
    expect(onCommit).not.toHaveBeenCalled();
    expect(press(el, 'Enter', { metaKey: true })).toBe(true);
    act(() => {
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    expect(onCommit.mock.calls).toEqual([['y']]);
  });

  it('resubmits a rejected draft when another edit restored its text', () => {
    const onCommit = vi.fn();
    const el = mount({ value: 'x', onCommit, label: 'code' });
    const edit = (text: string) => {
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
          el,
          text,
        );
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
    };
    edit('y');
    press(el, 'Enter', { ctrlKey: true });
    edit('z');
    edit('y');
    press(el, 'Enter', { ctrlKey: true });
    expect(onCommit.mock.calls).toEqual([['y'], ['y']]);
  });
});
