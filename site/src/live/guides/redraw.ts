import type { Transport } from '@msb235/blits';

/** Draws changes made outside the animation loop, without advancing the clock. */
export function redraws(clock: Pick<Transport, 'onSeek' | 'onWake'>, draw: () => void) {
  let frame: number | undefined;
  let stopped = false;
  const request = () => {
    if (stopped || frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      if (!stopped) draw();
    });
  };
  const offSeek = clock.onSeek(request);
  const offWake = clock.onWake(request);
  return {
    request,
    stop() {
      if (stopped) return;
      stopped = true;
      offSeek();
      offWake();
      if (frame !== undefined) cancelAnimationFrame(frame);
    },
  };
}
