import { type Mix, type Transport, type Watched, watched } from '@msb235/blits';
import type { Demo } from './demo';
import { hasFuture } from './loop';

/** Labels a play/pause button for what a click does, with the glyph `glyph.css` draws. */
export function showPlay(button: HTMLElement, paused: boolean): void {
  button.textContent = paused ? 'Play' : 'Pause';
  button.dataset.glyph = paused ? 'play' : 'pause';
}

/** A mix or transport whose `rate` a control writes, with a transport's own word of what is on it. */
type Rated = { rate: number } & Partial<Pick<Transport, 'has'>>;

/**
 * Whether a debugger holds `clock`, which puts a write of its rate off until it is freed. A hold
 * takes the whole clock, so any mix on it answers for the rest, and one is looked for only until found.
 */
export function heldBy(clock: Rated): () => boolean {
  let entry: Watched | undefined;
  const on = ({ mix }: Watched) => Object.is(mix, clock) || clock.has?.(mix) === true;
  return () => {
    if (entry === undefined || !on(entry)) entry = watched().entries().find(on) ?? entry;
    return entry?.held === true;
  };
}

/**
 * Has `button` pause and play `clock` through its `rate`, until demo `d` stops. Returns the
 * relabel, for the demo's paint to call: a seek back restores the rate then, and playing on replays
 * the rate writes made since, with no event to tell of either. It also turns the button off while a
 * debugger holds the clock, whose playback is then the debugger's.
 */
export function playPause(
  d: Pick<Demo, 'on'>,
  clock: Rated,
  button: HTMLButtonElement,
): () => void {
  return toggle(d, clock, button).label;
}

/** `playPause`'s button, and a pause that, like the button's, keeps the speed to play on at. */
function toggle(d: Pick<Demo, 'on'>, clock: Rated, button: HTMLButtonElement) {
  const locked = heldBy(clock);
  let shown: boolean | undefined;
  let speed = clock.rate === 0 ? 1 : clock.rate;
  const label = () => {
    const rate = clock.rate;
    const paused = rate === 0;
    if (!paused) speed = rate;
    if (paused !== shown) showPlay(button, paused);
    shown = paused;
    const off = locked();
    if (button.disabled !== off) button.disabled = off;
  };
  const pause = () => {
    if (clock.rate === 0) return;
    speed = clock.rate;
    clock.rate = 0;
    label();
  };
  d.on(button, 'click', () => {
    if (locked()) return;
    if (clock.rate === 0) {
      clock.rate = speed;
      label();
    } else pause();
  });
  label();
  return { label, pause, locked };
}

/**
 * A play button and a slider over sweeps that loop every `period`, until demo `d` stops: dragging
 * pauses `clock` and seeks each of `sweeps()` there. Returns where the first of them is in its
 * pass, for the slider, which the demo's paint calls, and which relabels the button as `playPause`'s
 * does, and turns the slider off with it.
 */
export function scrubbed(
  d: Pick<Demo, 'on'>,
  clock: Rated,
  button: HTMLButtonElement,
  slider: HTMLInputElement,
  period: number,
  sweeps: () => Iterable<{ readonly elapsed: number; seek(elapsed: number): unknown } | undefined>,
): () => number {
  const { label, pause, locked } = toggle(d, clock, button);
  d.on(slider, 'input', () => {
    if (locked()) return;
    pause();
    const to = Number(slider.value);
    for (const s of sweeps()) s?.seek(to);
  });
  return () => {
    label();
    if (slider.disabled !== button.disabled) slider.disabled = button.disabled;
    for (const s of sweeps())
      if (s !== undefined && Number.isFinite(s.elapsed)) {
        const at = ((s.elapsed % period) + period) % period;
        // Paused at the end of a pass, the slider stays at its end rather than its start.
        return at === 0 && s.elapsed > 0 && clock.rate === 0 ? period : at;
      }
    return 0;
  };
}

/** What a debugger knows `mix` by. */
const watchedOf = (mix: unknown) =>
  watched()
    .entries()
    .find((entry) => Object.is(entry.mix, mix));

/**
 * Whether a call on `mix` now would go unrecorded, so a seek would lose it: a debugger holds the
 * mix behind calls its tape still has ahead. A demo's paint turns its controls that call the mix
 * off by this, and their handlers return early on it. At the tape's end a held call is recorded.
 */
export function unrecorded(mix: Pick<Mix<never, never>, 'tape'>): () => boolean {
  const debug = watchedOf(mix);
  return () => debug?.held === true && hasFuture(mix);
}

/** Registers controls whose actions must be recorded, and updates their state after a seek. */
export function recordedControls(
  d: Pick<Demo, 'on' | 'stops'>,
  mix: Pick<Mix<never, never>, 'tape' | 'onWake' | 'onSeek'>,
) {
  const locked = unrecorded(mix);
  const controls = new Set<HTMLElement>();
  const waiting = new Set<() => void>();
  let queued = false;
  let unwatch: (() => void) | undefined;
  const stopWatching = () => {
    unwatch?.();
    unwatch = undefined;
  };
  const changed = () => {
    if (queued || waiting.size === 0) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (waiting.size === 0 || locked()) return;
      stopWatching();
      const ready = [...waiting];
      waiting.clear();
      for (const fn of ready) fn();
    });
  };
  d.stops(() => {
    waiting.clear();
    stopWatching();
  });
  return {
    locked,
    /** Runs once when calls can be recorded, even if playback opens the lock without a seek. */
    whenUnlocked(fn: () => void): () => void {
      if (!locked()) {
        fn();
        return () => {};
      }
      waiting.add(fn);
      if (unwatch === undefined) {
        const offFrame = watchedOf(mix)?.watch(changed);
        const offWake = mix.onWake(changed);
        const offSeek = mix.onSeek(changed);
        unwatch = () => {
          offFrame?.();
          offWake();
          offSeek();
        };
      }
      return () => {
        waiting.delete(fn);
        if (waiting.size === 0) stopWatching();
      };
    },
    on<K extends keyof HTMLElementEventMap>(
      control: HTMLElement,
      type: K,
      action: (event: HTMLElementEventMap[K]) => void,
    ) {
      controls.add(control);
      d.on(control, type, (event) => {
        if (!locked()) action(event);
      });
    },
    paint() {
      const off = locked();
      for (const control of controls) {
        if (control instanceof HTMLButtonElement) {
          if (control.disabled !== off) control.disabled = off;
        } else if (control.ariaDisabled !== String(off)) control.ariaDisabled = String(off);
      }
    },
  };
}

/**
 * A slider over `mix`'s own time, until demo `d` stops: moving it seeks the mix to its value past
 * `from`, or what `from` answers then, no earlier than history reaches. While it is `held` the demo's sync leaves the mix alone, so nothing
 * is recorded over what lies ahead; letting go rebases. A pointer holds it
 * from its press to its release, and a key until the slider loses focus, or, with `keys`, until the
 * key is up. A value set with neither, as assistive technology sets one, lets go once it is
 * committed, on `change`.
 *
 * A debugger's hold puts a seek off until it is freed, so while one has the mix, moving the slider
 * does nothing. `locked` answers whether one has it, for the demo's paint to turn the slider off by,
 * and lets go of a drag under way.
 */
export function timeline(
  d: Pick<Demo, 'on'>,
  mix: Pick<Mix<never, never>, 'seek' | 'rebase' | 'horizon'>,
  slider: HTMLInputElement,
  { from = 0, keys = false }: { from?: number | (() => number); keys?: boolean } = {},
): { readonly held: boolean; locked(): boolean } {
  const hand = { held: false, pointer: undefined as number | undefined, keys: new Set<string>() };
  const release = () => {
    if (!hand.held) return;
    hand.held = false;
    mix.rebase();
  };
  const settle = () => {
    if (hand.pointer === undefined && hand.keys.size === 0) release();
  };
  const leave = () => {
    hand.pointer = undefined;
    hand.keys.clear();
    release();
  };
  const debug = watchedOf(mix);
  const locked = () => {
    const held = debug?.held === true;
    if (held) leave();
    return held;
  };
  d.on(slider, 'pointerdown', (e) => {
    if (e.button !== 0 || hand.pointer !== undefined) return;
    hand.pointer = e.pointerId;
    hand.held = true;
  });
  // Held from the press, since a key at the end of the slider moves nothing and fires no `input`.
  d.on(slider, 'keydown', (e) => {
    if (!SEEKS.has(e.key) || slider.disabled || locked()) return;
    if (keys) hand.keys.add(e.key);
    hand.held = true;
  });
  d.on(slider, 'input', () => {
    if (locked()) return;
    hand.held = true;
    const start = typeof from === 'function' ? from() : from;
    mix.seek(Math.max(start + Number(slider.value), mix.horizon));
  });
  const lift = (e: PointerEvent) => {
    if (e.pointerId !== hand.pointer) return;
    hand.pointer = undefined;
    settle();
  };
  d.on(slider, 'lostpointercapture', lift);
  d.on(window, 'pointerup', lift);
  d.on(window, 'pointercancel', lift);
  if (keys) {
    d.on(window, 'keyup', (e) => {
      if (hand.keys.delete(e.key)) settle();
    });
    d.on(slider, 'change', settle);
  } else
    d.on(slider, 'change', () => {
      if (document.activeElement !== slider) settle();
    });
  d.on(slider, 'blur', leave);
  d.on(window, 'blur', leave);
  return {
    get held() {
      return hand.held;
    },
    locked,
  };
}

/** The keys that move a slider. */
const SEEKS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);
