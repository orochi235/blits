import type { Transport } from '@msb235/blits';

/** Draws changes made outside the animation loop, without advancing the clock. */
export function redraws(clock: Pick<Transport, 'onSeek' | 'onWake'>, paint: () => void) {
  let frame: number | undefined;
  let fallback: ReturnType<typeof setTimeout> | undefined;
  let painted = Number.NEGATIVE_INFINITY;
  let stopped = false;
  let dirty = false;
  const draw = (now: number) => {
    if (stopped || (!dirty && now <= painted)) return;
    painted = Math.max(painted, now);
    dirty = false;
    paint();
  };
  const request = () => {
    if (stopped) return;
    dirty = true;
    if (frame !== undefined || fallback !== undefined) return;
    frame = requestAnimationFrame((now) => {
      frame = undefined;
      // A sleeping loop can wake after this callback was queued. Let that frame sync and paint
      // before deciding whether an extra redraw is needed.
      fallback = setTimeout(() => {
        fallback = undefined;
        if (dirty) draw(now);
      }, 0);
    });
  };
  const offSeek = clock.onSeek(request);
  const offWake = clock.onWake(request);
  return {
    draw,
    request,
    stop() {
      if (stopped) return;
      stopped = true;
      offSeek();
      offWake();
      if (frame !== undefined) cancelAnimationFrame(frame);
      if (fallback !== undefined) clearTimeout(fallback);
    },
  };
}
