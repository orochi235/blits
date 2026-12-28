// @vitest-environment happy-dom
import { usePlayback } from '@pg/app/usePlayback';
import type { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { comp } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('settles on blur and rebases after stopping', () => {
  const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  let step: FrameRequestCallback = () => {};
  const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
    step = fn;
    return 1;
  });
  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const rebase = vi.fn();
  const p = { rebase, gain: 1, t: 0, sync() {}, redraw() {} } as unknown as Player;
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
    expect(cancel).not.toHaveBeenCalled();
    act(() => step(performance.now() + 401));
    expect(p.gain).toBe(0);
    act(() => window.dispatchEvent(new Event('focus')));
    expect(rebase).toHaveBeenCalledTimes(2);
    show(true);
    expect(cancel).toHaveBeenCalledOnce();
    expect(p.gain).toBe(1);
    show(false);
    expect(rebase).toHaveBeenCalledTimes(3);
    expect(frame).toHaveBeenCalledTimes(3);
  } finally {
    act(() => root.unmount());
    node.remove();
    for (const mock of [focused, frame, cancel]) mock.mockRestore();
  }
});

function controls(at: number) {
  const seek = vi.fn();
  const p = { t: at, seek, rebase() {} } as unknown as Player;
  const score = { current: { ...comp([]), length: 1000 } };
  const opts = { loop: false, tick() {} };
  const node = document.body.appendChild(document.createElement('div'));
  const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
  const root = createRoot(node);
  function Runs() {
    const { playing, play } = usePlayback(p, score, opts);
    return createElement(
      'button',
      { type: 'button', onClick: () => play(!playing) },
      String(playing),
    );
  }
  act(() => root.render(createElement(Runs)));
  const button = node.querySelector('button') as HTMLButtonElement;
  return {
    button,
    seek,
    close: () => {
      act(() => root.unmount());
      node.remove();
      focused.mockRestore();
    },
  };
}

it.each([
  [995, false],
  [1000, true],
])('resumes from %s unless the endpoint has been reached', (at, restarts) => {
  const ui = controls(at);
  try {
    act(() => ui.button.click());
    act(() => ui.button.click());
    expect(ui.seek).toHaveBeenCalledTimes(restarts ? 1 : 0);
  } finally {
    ui.close();
  }
});

it('leaves Space on a focused button available for its native activation', () => {
  const ui = controls(1000);
  try {
    ui.button.focus();
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    act(() => {
      ui.button.dispatchEvent(space);
    });
    expect(space.defaultPrevented).toBe(false);
    expect(ui.button.textContent).toBe('true');
  } finally {
    ui.close();
  }
});

it.each([
  ['auto', 500, true],
  ['scroll', 500, true],
  // Nothing to scroll, so Space still plays.
  ['auto', 100, false],
  ['hidden', 500, false],
])(
  'leaves Space to a focused list with overflow %s and %s px of content: %s',
  (overflow, height, kept) => {
    const ui = controls(500);
    const list = document.body.appendChild(document.createElement('section'));
    list.tabIndex = 0;
    list.style.overflowY = overflow;
    Object.defineProperties(list, {
      clientHeight: { value: 100 },
      scrollHeight: { value: height },
    });
    try {
      list.focus();
      const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
      act(() => {
        list.dispatchEvent(space);
      });
      expect(space.defaultPrevented).toBe(!kept);
      expect(ui.button.textContent).toBe(String(kept));
    } finally {
      list.remove();
      ui.close();
    }
  },
);
