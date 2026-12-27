// @vitest-environment happy-dom
import { VoiceColumn, type VoiceColumnProps } from '@pg/app/VoiceColumn';
import { compile } from '@pg/blits/compile';
import type { Composition, Voice } from '@pg/blits/composition';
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
