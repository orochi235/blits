import { vi } from 'vitest';

/**
 * Fakes the timers, animation frames and `performance.now` a live demo runs on, with the window
 * focused and `document.timeline` reading the faked clock. Returns the undo.
 */
export function fakeClock(): () => void {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
    ],
  });
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  Object.defineProperty(document, 'timeline', {
    configurable: true,
    value: {
      get currentTime() {
        return performance.now();
      },
    },
  });
  return () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  };
}
