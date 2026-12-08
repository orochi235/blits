import { vi } from 'vitest';

/**
 * Fakes the timers, animation frames and `performance.now` a live demo runs on, with the window
 * focused and `document.timeline` reading the faked clock. Returns the undo.
 */
export function fakeClock(): () => void {
  const timeline = Object.getOwnPropertyDescriptor(document, 'timeline');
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
    if (timeline === undefined) Reflect.deleteProperty(document, 'timeline');
    else Object.defineProperty(document, 'timeline', timeline);
  };
}
