// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isHeld } from '../live/loop';
import Live from './Live';

const pending = vi.hoisted(() => ({ release: undefined as (() => void) | undefined }));
const starts = vi.hoisted(() => [] as boolean[]);

vi.mock('../live/guides/frame-loop.ts', () => ({
  default(root: HTMLElement) {
    starts.push(isHeld(root));
    const run = document.createElement('div');
    run.className = 'run';
    run.textContent = 'frame loop';
    root.append(run);
    return () => run.remove();
  },
}));

vi.mock('../live/guides/debugging.ts', async () => {
  await new Promise<void>((resolve) => {
    pending.release = resolve;
  });
  return {
    default(root: HTMLElement) {
      root.textContent = 'debugging';
      return () => root.replaceChildren();
    },
  };
});

vi.mock('../live/guides/scrubbing.ts', () => {
  throw new Error('chunk missing');
});

vi.mock('../live/guides/react.ts', () => ({
  default(root: HTMLElement) {
    root.dataset.pending = '';
    return () => root.replaceChildren();
  },
}));

const startup = vi.hoisted(() => ({ fail: true }));

vi.mock('../live/guides/in-order.ts', () => ({
  default(root: HTMLElement) {
    const canvas = document.createElement('canvas');
    root.append(canvas);
    if (startup.fail) throw new Error('canvas unavailable');
    return () => canvas.remove();
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let ReactRoot: Root;
let show: (...states: boolean[]) => void;
let motion: (reduce: boolean) => void;

beforeEach(() => {
  starts.length = 0;
  startup.fail = true;
  host = document.body.appendChild(document.createElement('div'));
  ReactRoot = createRoot(host);
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  let reduced = false;
  const changed = new Set<() => void>();
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return reduced;
    },
    addEventListener: (_: string, cb: () => void) => changed.add(cb),
    removeEventListener: (_: string, cb: () => void) => changed.delete(cb),
  }));
  motion = (value) =>
    act(() => {
      reduced = value;
      for (const cb of changed) cb();
    });
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        show = (...states) => act(() => cb(states.map((isIntersecting) => ({ isIntersecting }))));
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  act(() => ReactRoot.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const stage = () => host.querySelector<HTMLElement>('.live-stage') as HTMLElement;
const button = () => host.querySelector<HTMLButtonElement>('.stage-control') as HTMLButtonElement;
const render = async (of: string) => {
  await act(async () => {
    ReactRoot.render(createElement(Live, { of }));
  });
};
const loaded = () =>
  act(async () => {
    await vi.dynamicImportSettled();
  });

it('follows the latest visibility and motion preference, and preserves the playback controls', async () => {
  await render('guides/frame-loop.ts');
  await loaded();
  show(true, false);
  expect(starts).toEqual([]);
  motion(true);
  show(true);
  expect(starts).toEqual([]);
  const play = button();
  play.focus();
  act(() => play.click());
  expect(button()).toBe(play);
  expect(document.activeElement).toBe(play);
  expect(starts).toEqual([false]);
  act(() => play.click());
  const output = stage().querySelector('.live-output');
  expect(output && isHeld(output)).toBe(true);
  act(() => window.dispatchEvent(new Event('blur')));
  expect(button()).toBe(play);
  expect(play.textContent).toBe('Play');
  expect(host.textContent).not.toContain('focus to resume');
  const restart = Array.from(host.querySelectorAll('button')).find(
    (b) => b.textContent === 'Run again',
  );
  if (!restart) throw new Error('missing restart control');
  restart.focus();
  act(() => window.dispatchEvent(new Event('focus')));
  expect(document.activeElement).toBe(restart);
  act(() => restart.click());
  expect(starts).toEqual([false, false]);

  vi.spyOn(stage(), 'getBoundingClientRect').mockReturnValue({ height: 260 } as DOMRect);
  show(false);
  expect(stage().textContent).toBe('');
  expect(stage().style.minHeight).toBe('260px');
  show(true);
  expect(stage().style.minHeight).toBe('');
});

it('leaves Space to the page when only the part below the stage is visible', async () => {
  await render('guides/frame-loop.ts');
  await loaded();
  show(false);
  vi.spyOn(host.querySelector('figure') as HTMLElement, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, -200, 100, 400),
  );
  vi.spyOn(stage(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -200, 100, 100));
  const press = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
  act(() => document.body.dispatchEvent(press));
  expect(press.defaultPrevented).toBe(false);
});

it.each(['commit', 'failure', 'stop'])('preserves a restarting stage until %s', async (outcome) => {
  await render('guides/react.ts');
  await loaded();
  show(true);
  vi.spyOn(stage(), 'getBoundingClientRect').mockReturnValue({ height: 260 } as DOMRect);
  show(false);
  show(true);
  expect(stage().style.minHeight).toBe('260px');
  const output = stage().querySelector<HTMLElement>('.live-output') as HTMLElement;
  if (outcome === 'stop') show(false);
  else {
    await act(async () => {
      if (outcome === 'commit') delete output.dataset.pending;
      else output.dataset.failed = '';
      await vi.waitFor(() => expect(stage().style.minHeight).toBe(''));
    });
  }
  expect(stage().style.minHeight).toBe(outcome === 'stop' ? '260px' : '');
  if (outcome === 'stop') expect(output.hasAttribute('data-pending')).toBe(false);
});

it('stops the old file while loading, rejects stale imports, and shows a load error', async () => {
  await render('guides/frame-loop.ts');
  await loaded();
  show(true);
  expect(stage().textContent).toBe('frame loop');
  await render('guides/debugging.ts');
  expect(stage().textContent).toBe('');
  await vi.waitFor(() => expect(pending.release).toBeDefined());
  await render('guides/frame-loop.ts');
  expect(stage().textContent).toBe('frame loop');
  pending.release?.();
  await loaded();
  expect(stage().textContent).toBe('frame loop');
  await render('guides/scrubbing.ts');
  await loaded();
  expect(stage().textContent).toContain('This demo could not load.');
  expect(button().textContent).toBe('Run again');
  act(() => button().click());
  expect(button().getAttribute('aria-disabled')).toBe('true');
  expect(stage().textContent).toContain('This demo could not load.');
  await loaded();
  expect(stage().textContent).toContain('Reload the page');
  expect(button().getAttribute('aria-disabled')).toBe('false');

  act(() => button().click());
  await render('guides/frame-loop.ts');
  await loaded();
  expect(stage().textContent).toBe('frame loop');
});

it('waits for a separate Play request for each file under reduced motion', async () => {
  startup.fail = false;
  motion(true);
  await render('guides/frame-loop.ts');
  await loaded();
  show(true);
  act(() => button().click());
  expect(stage().textContent).toBe('frame loop');
  await render('guides/in-order.ts');
  await loaded();
  expect(stage().querySelector('canvas')).toBeNull();
  expect(button().textContent).toBe('Play');
  act(() => button().click());
  expect(stage().querySelector('canvas')).not.toBeNull();
  await render('guides/frame-loop.ts');
  await loaded();
  expect(stage().textContent).toBe('');
  expect(button().textContent).toBe('Play');
});

it('clears partial startup output, announces the failure, and retries successfully', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await render('guides/in-order.ts');
  await loaded();
  show(true);
  expect(stage().querySelector('canvas')).toBeNull();
  expect(stage().querySelector('[role=alert]')?.textContent).toContain('canvas unavailable');
  act(() => window.dispatchEvent(new Event('blur')));
  expect(host.textContent).not.toContain('focus to resume');
  expect(Array.from(host.querySelectorAll('button'), (b) => b.textContent)).toEqual(['Run again']);
  motion(true);
  expect(button().textContent).toBe('Run again');
  expect(stage().querySelector('[role=alert]')?.textContent).toContain('canvas unavailable');
  startup.fail = false;
  act(() => button().click());
  expect(stage().querySelector('[role=alert]')).toBeNull();
  expect(stage().querySelector('canvas')).not.toBeNull();
  expect(button().textContent).toBe('Pause');
});

it('focuses Run again if the keyboard Play request fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  motion(true);
  await render('guides/in-order.ts');
  await loaded();
  show(true);
  const play = button();
  play.focus();
  act(() => play.click());
  expect(button().textContent).toBe('Run again');
  expect(document.activeElement).toBe(button());
});

it('runs the demo after its download succeeds on retry', async () => {
  await render('guides/scrubbing.ts');
  await loaded();
  show(true);
  expect(button().textContent).toBe('Run again');

  vi.doMock('../live/guides/scrubbing.ts', () => ({
    default(root: HTMLElement) {
      root.textContent = 'scrubbing';
      return () => root.replaceChildren();
    },
  }));
  try {
    act(() => button().click());
    await loaded();
    expect(stage().textContent).toBe('scrubbing');
  } finally {
    vi.doUnmock('../live/guides/scrubbing.ts');
  }
});
