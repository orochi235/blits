// @vitest-environment happy-dom
import { GroupPanel, type GroupPanelProps } from '@pg/app/GroupPanel';
import { compile } from '@pg/blits/compile';
import type { FitStep, Group } from '@pg/blits/composition';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { comp, group, subjects } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let done: () => void = () => {};
afterEach(() => done());

/** The span panel over a fit of `steps`, and its steps as shown. */
function shown(steps: FitStep[]) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  let now: Group = group({ id: 'g', kind: 'span', span: { fit: steps } });
  const show = (next: Group) => {
    now = next;
    const c = comp([], [now]);
    act(() =>
      root.render(
        createElement(GroupPanel, {
          group: now,
          comp: c,
          spanned: false,
          placed: compile(c, subjects, { listed: false }),
          errors: [],
          faultsOf: () => undefined,
          onChange: show,
          onJoin: () => {},
          onDelete: () => {},
        } as unknown as GroupPanelProps),
      ),
    );
  };
  show(now);
  done = () => {
    act(() => root.unmount());
    host.remove();
  };
  const button = (i: number, name: string) =>
    host.querySelectorAll('ol > li')[i]?.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`);
  return {
    kinds: () => now.span?.fit?.map((x) => x.kind),
    button,
    focus: (i: number, name: string) => act(() => button(i, name)?.focus()),
    /** Presses the focused button, as Space does. */
    press: () => act(() => (document.activeElement as HTMLElement).click()),
    put: (fit: FitStep[]) => show({ ...now, kind: 'span', span: { fit } }),
  };
}

it('keeps focus on the step being moved, and on its other button at either end', () => {
  const { kinds, button, focus, press } = shown([
    { kind: 'shed' },
    { kind: 'condense' },
    { kind: 'overrun' },
  ]);
  focus(0, 'move down');
  press();
  expect(document.activeElement).toBe(button(1, 'move down'));
  press();
  expect(kinds()).toEqual(['condense', 'overrun', 'shed']);
  expect(document.activeElement).toBe(button(2, 'move up'));
  press();
  press();
  expect(kinds()).toEqual(['shed', 'condense', 'overrun']);
  expect(document.activeElement).toBe(button(0, 'move down'));
});

it('moves one of two equal steps past the other, and on', () => {
  const { kinds, button, focus, press, put } = shown([
    { kind: 'overrun' },
    { kind: 'overrun' },
    { kind: 'shed' },
  ]);
  focus(0, 'move down');
  press();
  expect(kinds()).toEqual(['overrun', 'overrun', 'shed']);
  press();
  expect(kinds()).toEqual(['overrun', 'shed', 'overrun']);
  expect(document.activeElement).toBe(button(2, 'move up'));

  // A list from elsewhere, longer than the one moved, whose steps are one object.
  const step: FitStep = { kind: 'condense' };
  put([step, step, step, step]);
  focus(3, 'move up');
  press();
  press();
  expect(document.activeElement).toBe(button(1, 'move up'));
  expect(kinds()).toHaveLength(4);
});
