// @vitest-environment happy-dom
import { VoiceColumn, type VoiceColumnProps } from '@pg/app/VoiceColumn';
import { withVoice } from '@pg/blits/blend';
import { compile } from '@pg/blits/compile';
import type { Composition, Group, Voice } from '@pg/blits/composition';
import { setGroup } from '@pg/blits/groupEdits';
import { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const patch: Voice['patch'] = {
  kind: 'keys',
  period: 1000,
  stops: [
    { at: 0, delta: { scale: 1 } },
    { at: 1, delta: { scale: 2 } },
  ],
};
const v = (id: string, over: Partial<Voice> = {}) => voice({ id, patch, loop: 1, ...over });

let done: () => void = () => {};
afterEach(() => done());

/** The Voice tab over `start` with voice or group `id` selected, as `App` wires it. */
function column(start: Composition, id: string) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  let now = start;
  const show = (c: Composition) => {
    now = c;
    const placed = compile(c, subjects, { listed: false });
    const player = new Player(() => compile(c, subjects, { listed: false }), subjects, {
      levels: [],
      length: c.length,
      listed: false,
    });
    act(() =>
      root.render(
        createElement(VoiceColumn, {
          comp: c,
          opened: 0,
          onComp: show,
          onVoice: (next: Voice) => show(withVoice(now, next)),
          onGroup: (next: Group) => show(setGroup(now, next)),
          voice: c.voices.find((x) => x.id === id),
          group: c.groups?.find((x) => x.id === id),
          player,
          placed,
          live: false,
          shared: null,
          linkRef: { current: null },
        } as unknown as VoiceColumnProps),
      ),
    );
  };
  show(start);
  done = () => {
    act(() => root.unmount());
    host.remove();
  };
  return { host, show, now: () => now };
}

it('says which freeze a voice or group with none of its own takes from its groups', () => {
  const c = comp(
    [v('a', { owner: 'in' }), v('own', { owner: 'in', freeze: 'after' }), v('free')],
    [group({ id: 'out', freeze: 'both' }), group({ id: 'in', owner: 'out' })],
  );
  const text = (id: string) => {
    const { host } = column(c, id);
    const shown = host.textContent ?? '';
    done();
    return shown;
  };
  expect(text('a')).toContain('inherited from its group (both)');
  expect(text('in')).toContain('inherited from its group (both)');
  expect(text('free')).not.toContain('inherited');
  done = () => {};
});

/** The code field named `label`. */
function field(host: HTMLElement, label: string) {
  const el = () => {
    const found = host.querySelector<HTMLTextAreaElement>(`textarea[aria-label="${label}"]`);
    if (!found) throw new Error(`no ${label} field`);
    return found;
  };
  const key = (key: string) =>
    act(() => el().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
  return {
    text: () => el().value,
    /** Types `text` over what it holds, and commits it with Enter. */
    enter(text: string) {
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
          el(),
          text,
        );
        el().dispatchEvent(new Event('input', { bubbles: true }));
      });
      key('Enter');
    },
    key,
    invalid: () => el().getAttribute('aria-invalid') === 'true',
  };
}

it('shows why an anchor is refused only for as long as the refused text is there', () => {
  const at = (start: number) => comp([v('a', { anchor: { start } }), v('b')]);
  const { host, show, now } = column(at(1000), 'a');
  const anchor = field(host, 'anchor');
  anchor.enter('{"start":2000}');
  const edited = now();
  expect(edited.voices[0]?.anchor).toEqual({ start: 2000 });

  // Undo, then redo, each over a refused draft.
  for (const [c, text] of [
    [at(1000), '{"start":1000}'],
    [edited, '{"start":2000}'],
  ] as const) {
    anchor.enter('{"start":');
    expect(anchor.invalid()).toBe(true);
    expect(now().voices[0]?.anchor).not.toEqual(c.voices[0]?.anchor);
    show(c);
    expect(anchor.text()).toBe(text);
    expect(anchor.invalid()).toBe(false);
  }

  anchor.enter('{"start":');
  anchor.key('Escape');
  expect(anchor.text()).toBe('{"start":2000}');
  expect(anchor.invalid()).toBe(false);
});

it('takes an anchor a span refused once the voice has left the span', () => {
  const held = comp([v('a', { owner: 's' }), v('b')], [group({ id: 's', kind: 'span', span: {} })]);
  const { host, show, now } = column(held, 'a');
  const anchor = field(host, 'anchor');
  anchor.enter('{"start":500}');
  expect(host.textContent).toContain('a span places it, so it takes no start anchor');
  show({ ...held, voices: [v('a'), v('b')] });
  expect(anchor.text()).toBe('{"start":500}');
  expect(anchor.invalid()).toBe(false);
  anchor.key('Enter');
  expect(now().voices[0]?.anchor).toEqual({ start: 500 });
});
