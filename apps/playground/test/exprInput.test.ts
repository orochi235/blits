// @vitest-environment happy-dom
import { AimField } from '@pg/app/AimField';
import { compile } from '@pg/blits/compile';
import { Player } from '@pg/blits/player';
import { ExprInput } from '@pg/widgets/ExprInput';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { comp, subjects } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
/** Past the wait a field takes for typing to have rested. */
const RESTED = 2000;
let root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  vi.useRealTimers();
});

/** An expression field holding `old`, focused, and what it commits. */
function field(settles: boolean) {
  const sent: string[] = [];
  const show = (settleOnIdle: boolean) =>
    act(() =>
      root.render(
        createElement(ExprInput, {
          value: 'old',
          label: 'expr',
          settleOnIdle,
          onCommit: (next: string) => sent.push(next),
        }),
      ),
    );
  show(settles);
  const el = document.querySelector('textarea') as HTMLTextAreaElement;
  act(() => el.focus());
  const type = (text: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const compose = (type: 'compositionstart' | 'compositionend') =>
    act(() => el.dispatchEvent(new CompositionEvent(type, { bubbles: true })));
  const rest = () => act(() => vi.advanceTimersByTime(RESTED));
  return { sent, show, el, type, compose, rest };
}

it('waits for blur once settling on idle is turned off, though typing had begun the wait', () => {
  const { sent, show, el, type, rest } = field(true);
  type('new');
  show(false);
  rest();
  expect(sent).toEqual([]);
  act(() => el.blur());
  expect(sent).toEqual(['new']);
});

it.each([true, false])(
  'commits what was being composed as focus left, once composing ends, settling on idle: %s',
  (settles) => {
    const { sent, el, type, compose, rest } = field(settles);
    compose('compositionstart');
    type('new');
    act(() => el.blur());
    rest();
    expect(sent).toEqual([]);
    compose('compositionend');
    rest();
    expect(sent).toEqual(['new']);
  },
);

it.each([true, false])(
  'commits a last change that comes after composing ends in a field already left, settling on idle: %s',
  (settles) => {
    const { sent, el, type, compose } = field(settles);
    compose('compositionstart');
    act(() => el.blur());
    compose('compositionend');
    expect(sent).toEqual([]);
    type('new');
    expect(sent).toEqual(['new']);
  },
);

it('waits for the field to be left again when focus comes back before composing ends', () => {
  const { sent, el, type, compose } = field(false);
  compose('compositionstart');
  type('new');
  act(() => el.blur());
  act(() => el.focus());
  compose('compositionend');
  expect(sent).toEqual([]);
  act(() => el.blur());
  expect(sent).toEqual(['new']);
});

it('leaves the Enter that confirms an IME candidate alone when Safari sends it after composing ends', () => {
  const { sent, el, type, compose } = field(false);
  const enter = (keyCode: number) => {
    const e = new KeyboardEvent('keydown', {
      key: 'Enter',
      keyCode,
      bubbles: true,
      cancelable: true,
    });
    act(() => el.dispatchEvent(e));
    return e.defaultPrevented;
  };
  compose('compositionstart');
  type('new');
  compose('compositionend');
  expect(enter(229)).toBe(false);
  expect(sent).toEqual([]);
  expect(enter(13)).toBe(true);
  expect(sent).toEqual(['new']);
});

it.each([true, false])(
  'commits only the final text when it comes after composing ends in a field already left, settling on idle: %s',
  (settles) => {
    const { sent, el, type, compose, rest } = field(settles);
    compose('compositionstart');
    type('provisional');
    act(() => el.blur());
    compose('compositionend');
    type('final');
    rest();
    expect(sent).toEqual(['final']);
  },
);

it('holds what composing left for the next blur when focus comes back first, and commits it on unmount', () => {
  const { sent, el, type, compose, rest } = field(false);
  const leave = (text: string) => {
    compose('compositionstart');
    type(text);
    act(() => el.blur());
    compose('compositionend');
  };
  leave('one');
  act(() => el.focus());
  rest();
  expect(sent).toEqual([]);
  leave('two');
  act(() => root.render(null));
  expect(sent).toEqual(['two']);
  rest();
  expect(sent).toEqual(['two']);
});

it('applies a pending glide expression once when pressing push again', () => {
  const c = comp([]);
  const player = new Player((listed) => compile(c, subjects, { listed }), subjects, {
    listed: false,
    levels: c.levels,
  });
  const send = vi.fn();
  act(() =>
    root.render(
      createElement(AimField, {
        player,
        id: 'g',
        patch: { kind: 'glide', channel: 'offset', opts: { from: [0, 0] } },
        act: send,
      }),
    ),
  );
  const el = document.querySelector('textarea') as HTMLTextAreaElement;
  const type = (text: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  act(() => el.focus());
  type('s => [1, 0]');
  act(() => vi.advanceTimersByTime(RESTED));
  expect(send).toHaveBeenCalledOnce();

  type('s => [2, 0]');
  const again = document.querySelector('button') as HTMLButtonElement;
  act(() => {
    again.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    el.blur();
  });
  act(() => again.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
  expect(send).toHaveBeenCalledTimes(2);
});
