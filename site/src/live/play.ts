import type { Demo } from './demo';

/** Labels a play/pause button for what a click does, with the glyph `glyph.css` draws. */
export function showPlay(button: HTMLElement, paused: boolean): void {
  button.textContent = paused ? 'Play' : 'Pause';
  button.dataset.glyph = paused ? 'play' : 'pause';
}

/**
 * Has `button` pause and play `clock` through its `rate`, until demo `d` stops. Returns the
 * relabel, for the frame loop to call: a seek back restores the rate then, and playing on replays
 * the rate writes made since, with no event to tell of either.
 */
export function playPause(
  d: Pick<Demo, 'on'>,
  clock: { rate: number },
  button: HTMLElement,
): () => void {
  return toggle(d, clock, button).label;
}

/** `playPause`'s button, and a pause that, like the button's, keeps the speed to play on at. */
function toggle(d: Pick<Demo, 'on'>, clock: { rate: number }, button: HTMLElement) {
  let shown: boolean | undefined;
  let speed = clock.rate === 0 ? 1 : clock.rate;
  const label = () => {
    const rate = clock.rate;
    const paused = rate === 0;
    if (!paused) speed = rate;
    if (paused !== shown) showPlay(button, paused);
    shown = paused;
  };
  const pause = () => {
    if (clock.rate === 0) return;
    speed = clock.rate;
    clock.rate = 0;
    label();
  };
  d.on(button, 'click', () => {
    if (clock.rate === 0) {
      clock.rate = speed;
      label();
    } else pause();
  });
  label();
  return { label, pause };
}

/**
 * A play button and a slider over sweeps that loop every `period`, until demo `d` stops: dragging
 * pauses `clock` and seeks each of `sweeps()` there. Returns where the first of them is in its
 * pass, for the slider, which the frame loop calls, and which relabels the button as `playPause`'s
 * does.
 */
export function scrubbed(
  d: Pick<Demo, 'on'>,
  clock: { rate: number },
  button: HTMLElement,
  slider: HTMLInputElement,
  period: number,
  sweeps: () => Iterable<{ readonly elapsed: number; seek(elapsed: number): unknown } | undefined>,
  changed?: () => void,
): () => number {
  const { label, pause } = toggle(d, clock, button);
  d.on(slider, 'input', () => {
    pause();
    const to = Number(slider.value);
    for (const s of sweeps()) s?.seek(to);
    changed?.();
  });
  return () => {
    label();
    for (const s of sweeps())
      if (s !== undefined && Number.isFinite(s.elapsed)) {
        const at = ((s.elapsed % period) + period) % period;
        // Paused at the end of a pass, the slider stays at its end rather than its start.
        return at === 0 && s.elapsed > 0 && clock.rate === 0 ? period : at;
      }
    return 0;
  };
}
