// @vitest-environment happy-dom
import { RulesPanel } from '@pg/app/RulesPanel';
import { VoicePanel } from '@pg/app/VoicePanel';
import { load } from '@pg/blits/load';
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { comp, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

function show(node: ReactNode) {
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => root?.render(node));
  return host;
}

it('does not submit a reset for a rule already at its default', () => {
  const c = {
    ...comp([]),
    rules: { opacity: { bounds: [0, 1] as [number, number], rule: 'mul' as const } },
  };
  const onChange = vi.fn();
  const host = show(createElement(RulesPanel, { comp: c, onChange }));
  const reset = host.querySelector<HTMLButtonElement>('[aria-label="default opacity rule"]');
  expect(reset).not.toBeNull();
  act(() => reset?.click());
  expect(onChange).not.toHaveBeenCalled();
});

it('renders both numeric bounds from a loaded rule carrying extra metadata', () => {
  const c = load({
    ...comp([]),
    rules: { offset: { rule: 'sum', bounds: [-2, 2], type: 'numeric' } },
  });
  if (!c) throw new Error('missing composition');
  const host = show(createElement(RulesPanel, { comp: c, onChange: () => {} }));
  expect(host.querySelector('input[aria-label="offset lower bound"]')).not.toBeNull();
  expect(host.querySelector('input[aria-label="offset upper bound"]')).not.toBeNull();
  expect(host.textContent).toContain('vec(2,');
});

it('applies a relative edit to the held bound after an idle commit was refused', () => {
  vi.useFakeTimers();
  try {
    const c = {
      ...comp([]),
      rules: { opacity: { bounds: [0, 1] as [number, number], rule: 'mul' as const } },
    };
    const onChange = vi.fn();
    const host = show(createElement(RulesPanel, { comp: c, onChange }));
    const field = host.querySelector<HTMLInputElement>('input[aria-label="opacity lower bound"]');
    if (!field) throw new Error('missing lower bound input');
    const type = (text: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, text);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    act(() => {
      field.focus();
      type('2');
      vi.advanceTimersByTime(1_000);
    });
    expect(onChange).not.toHaveBeenCalled();
    act(() => {
      type('-=1.5');
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ rules: { opacity: { rule: 'mul', bounds: [-1.5, 1] } } }),
    );
  } finally {
    vi.useRealTimers();
  }
});

it('lets the voice weight commit a number above one', () => {
  const v = voice({ id: 'a', patch: { kind: 'keys', period: 1000, stops: [] } });
  const onChange = vi.fn();
  const host = show(
    createElement(VoicePanel, {
      voice: v,
      comp: comp([v]),
      spanned: false,
      onJoin: () => {},
      onBlend: () => {},
      errors: [],
      faults: undefined,
      blendMembers: new Map(),
      blendFaults: new Map(),
      onChange,
      onDelete: () => {},
    }),
  );
  const field = host.querySelector<HTMLInputElement>('input[aria-label="weight value"]');
  if (!field) throw new Error('missing weight input');
  act(() => {
    field.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, '2');
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.blur();
  });
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ weight: 2 }));
});
