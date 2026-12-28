import type { Composition } from '@pg/blits/composition';
import type { Player } from '@pg/blits/player';
import { type RefObject, useCallback, useEffect, useState } from 'react';
import { fadeToRest, type Settling } from '../../../../site/src/live/settle';

/** Whether `el` holds more than it shows and scrolls down to it, as Space does once it has focus. */
const scrollsDown = (el: Element): boolean =>
  el.scrollHeight > el.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(el).overflowY);

/**
 * Plays `player` on the animation frame, syncing its transport at each frame's time, and looping
 * at the composition's length or stopping there. Paused, it stops syncing, and on playing again
 * `rebase` takes the time it stood still off the clock. Space toggles it from anywhere but a text
 * field, a control that uses it, or a focused list it scrolls.
 */
export function usePlayback(
  player: Player,
  comp: RefObject<Composition>,
  opts: { loop: boolean; scrubbing?: boolean; tick(): void },
) {
  const { loop, tick, scrubbing } = opts;
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || scrubbing) return;
    let id: number | null = null;
    let focused = document.hasFocus();
    let settling: Settling | undefined;
    // The gains a settle turns: the player's mixes, and those under reduced motion.
    const full = { gain: 1 };
    const reduced = { gain: 1, reduced: true };
    const ramp = () => (settling ??= fadeToRest(() => [full, reduced], performance.now()));
    const restore = () => {
      settling = undefined;
      if (full.gain === 1 && reduced.gain === 1) return;
      full.gain = 1;
      reduced.gain = 1;
      player.setPlaybackGain(1);
      player.redraw();
      tick();
    };
    const step = (now: number) => {
      id = null;
      const settled = settling?.at(now);
      if (settling) player.setPlaybackGain(full.gain, reduced.gain);
      if (settled && focused) settling = undefined;
      player.sync(now);
      const end = comp.current.length;
      // While something else moves the mix's clock, the score follows it and never loops.
      if (player.t >= end && !player.following) {
        if (!loop) {
          player.finishAt(end);
          restore();
          tick();
          setPlaying(false);
          return;
        }
        player.lap(end);
      }
      tick();
      if (focused || !settled) id = requestAnimationFrame(step);
    };
    const start = () => {
      player.rebase();
      if (id === null) id = requestAnimationFrame(step);
    };
    const stop = () => {
      if (id === null) return;
      cancelAnimationFrame(id);
      id = null;
    };
    const blur = () => {
      if (!focused) return;
      focused = false;
      ramp().fall(performance.now());
    };
    const focus = () => {
      if (focused) return;
      focused = true;
      settling?.rise(performance.now());
      start();
    };
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    if (focused) start();
    return () => {
      stop();
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      restore();
    };
  }, [playing, scrubbing, loop, player, tick, comp]);

  const play = useCallback(
    (on: boolean) => {
      if (on && player.t >= comp.current.length) player.seek(0);
      setPlaying(on);
    },
    [player, comp],
  );

  useEffect(() => {
    const space = (e: KeyboardEvent) =>
      e.key === ' ' && !(e.metaKey || e.ctrlKey || e.altKey || e.shiftKey);
    const toggle = (e: KeyboardEvent) => {
      e.preventDefault();
      if (!e.repeat) play(!playing);
    };
    // Controls and lists that scroll keep the browser’s own Space action, along with custom controls that cancel it.
    const key = (e: KeyboardEvent) => {
      if (!space(e) || e.defaultPrevented) return;
      if (
        e.target instanceof Element &&
        (scrollsDown(e.target) ||
          e.target.closest('button, input, textarea, select, [role="button"], [contenteditable]'))
      )
        return;
      toggle(e);
    };
    // A tab swallows space without using it, so it is heard on the way down.
    const tab = (e: KeyboardEvent) => {
      if (space(e) && e.target instanceof Element && e.target.closest('[role="tab"]')) toggle(e);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keydown', tab, true);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('keydown', tab, true);
    };
  }, [play, playing]);

  return { playing, play };
}
