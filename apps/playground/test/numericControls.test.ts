// @vitest-environment happy-dom
import { RulesPanel } from '@pg/app/RulesPanel';
import { VoicePanel } from '@pg/app/VoicePanel';
import { compile } from '@pg/blits/compile';
import type { Voice } from '@pg/blits/composition';
import { load } from '@pg/blits/load';
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { comp, subjects, voice } from './helpers';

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

it.each([
  ['opacity', { rule: 'mul', bounds: [0, 1], type: 'numeric' }],
  ['color', { rule: 'replace', type: 'ink', note: 'hue' }],
])('shows a loaded %s rule that folds as the default as unchanged', (ch, rule) => {
  const c = load({ ...comp([]), rules: { [ch]: rule } });
  if (!c) throw new Error('missing composition');
  const onChange = vi.fn();
  const host = show(createElement(RulesPanel, { comp: c, onChange }));
  const reset = host.querySelector<HTMLButtonElement>(`[aria-label="default ${ch} rule"]`);
  // A row at its default hides its reset, as those of the channels the file leaves out do.
  const other = host.querySelector('[aria-label="default scale rule"]');
  expect(reset?.parentElement?.className).toBe(other?.parentElement?.className);
  act(() => reset?.click());
  expect(onChange).not.toHaveBeenCalled();
  const all = [...host.querySelectorAll('button')].find((b) =>
    b.textContent?.includes("all to blits' defaults"),
  );
  expect(all?.disabled).toBe(true);
});

it("names each channel's bounds switch after its channel", () => {
  const host = show(createElement(RulesPanel, { comp: comp([]), onChange: () => {} }));
  const switches = [...host.querySelectorAll('button[aria-label$="bounds"]')];
  const names = switches.map((x) => x.getAttribute('aria-label'));
  expect(switches.every((x) => x.textContent === 'bounds')).toBe(true);
  expect(names).toEqual(['offset', 'turn', 'scale', 'opacity', 'glow'].map((ch) => `${ch} bounds`));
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

it.each([
  ['scale', 'norm', 'norm(2)'],
  ['offset', 'norm', 'vec(2, norm(2))'],
  ['scale', 'mul', ''],
] as const)('hints what bounded %s %s folds by beyond its rule', (ch, rule, hint) => {
  const c = { ...comp([]), rules: { [ch]: { rule, bounds: [0, 3] as [number, number] } } };
  const host = show(createElement(RulesPanel, { comp: c, onChange: () => {} }));
  const row = host
    .querySelector(`[aria-label="default ${ch} rule"]`)
    ?.closest('[data-property-row]');
  expect(row?.firstElementChild?.textContent).toBe(`${ch}${hint && ` ${hint}`}`);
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

it('takes a lower bound equal to the upper, which holds the channel at one value', () => {
  const onChange = vi.fn();
  const host = show(createElement(RulesPanel, { comp: comp([]), onChange }));
  const field = host.querySelector<HTMLInputElement>('input[aria-label="opacity lower bound"]');
  if (!field) throw new Error('missing lower bound input');
  act(() => {
    field.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, '1');
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.blur();
  });
  expect(onChange).toHaveBeenCalledWith(
    expect.objectContaining({ rules: { opacity: { rule: 'mul', bounds: [1, 1] } } }),
  );
});

/** The voice panel over a voice of `weight`, showing each edit made. */
function weighted(weight: Voice['weight']) {
  const onChange = vi.fn((v: Voice) => act(() => root?.render(panel(v))));
  const panel = (v: Voice): ReactNode =>
    createElement(VoicePanel, {
      voice: v,
      keptPasses: new Map(),
      comp: comp([v]),
      spanned: false,
      placed: compile(comp([v]), subjects, { listed: false }),
      onJoin: () => {},
      onBlend: () => {},
      errors: [],
      faults: undefined,
      blendMembers: new Map(),
      blendFaults: new Map(),
      onChange,
      onDelete: () => {},
    });
  const host = show(
    panel(voice({ id: 'a', weight, patch: { kind: 'keys', period: 1000, stops: [] } })),
  );
  return { host, onChange };
}

it('lets the voice weight commit a number above one', () => {
  const { host, onChange } = weighted(1);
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

it.each([0, 0.25, 1e-7])('keeps a weight of %s through the signal form and back', (weight) => {
  const { host, onChange } = weighted(weight);
  const form = (name: string) => {
    const group = host.querySelector('[aria-label="weight form"]');
    const button = [...(group?.querySelectorAll<HTMLElement>('button, input') ?? [])].find(
      (b) => (b.textContent || b.closest('label')?.textContent) === name,
    );
    if (!button) throw new Error(`missing ${name}`);
    act(() => button.click());
  };
  form('signal');
  expect(onChange).toHaveBeenLastCalledWith(
    expect.objectContaining({ weight: { code: `() => ${weight}` } }),
  );
  form('number');
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ weight }));
});
