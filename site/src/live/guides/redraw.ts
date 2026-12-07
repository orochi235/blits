import type { Transport } from '@msb235/blits';

/** Draws changes made outside the animation loop, without advancing the clock. */
export function redraws(clock: Pick<Transport, 'onSeek' | 'onWake'>, draw: () => void) {
  let frame: number | undefined;
  const request = () => {
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      draw();
    });
  };
  const offSeek = clock.onSeek(request);
  const offWake = clock.onWake(request);
  return {
    request,
    stop() {
      offSeek();
      offWake();
      if (frame !== undefined) cancelAnimationFrame(frame);
    },
  };
}
