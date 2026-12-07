// @vitest-environment happy-dom
import { usePlayback } from '@pg/app/usePlayback';
import type { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { comp } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('suspends playback on blur or scrub and rebases when restarting', () => {
  const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  const frame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const rebase = vi.fn();
  const p = { rebase } as unknown as Player;
  const score = { current: comp([]) };
  const tick = () => {};
  function Runs({ scrubbing }: { scrubbing: boolean }) {
    usePlayback(p, score, { loop: false, scrubbing, tick });
    return null;
  }
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const show = (scrubbing: boolean) => act(() => root.render(createElement(Runs, { scrubbing })));
  try {
    show(false);
    expect(rebase).toHaveBeenCalledTimes(1);
    act(() => window.dispatchEvent(new Event('blur')));
    expect(cancel).toHaveBeenCalledOnce();
    act(() => window.dispatchEvent(new Event('focus')));
    expect(rebase).toHaveBeenCalledTimes(2);
    show(true);
    expect(cancel).toHaveBeenCalledTimes(2);
    show(false);
    expect(rebase).toHaveBeenCalledTimes(3);
    expect(frame).toHaveBeenCalledTimes(3);
  } finally {
    act(() => root.unmount());
    node.remove();
    for (const mock of [focused, frame, cancel]) mock.mockRestore();
  }
});
