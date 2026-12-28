import type { Transport } from '@msb235/blits';
import { fadeToRest, type Settles, type Settling, settles } from './settle';

/** Sent to a live demo's root to pause it (`detail: true`) or resume it (`detail: false`). */
const HOLD = 'blits:hold';
/** Set on a live demo's root while it is paused, for a loop that starts after the event went out. */
const HELD = 'data-held';

/** Pauses or resumes the live demo at `root`, whether its loop is running yet or not. */
export function setHeld(root: Element, held: boolean): void {
  root.toggleAttribute(HELD, held);
  root.dispatchEvent(new CustomEvent(HOLD, { detail: held }));
}

/** Whether the live demo at `root` is paused. */
export const isHeld = (root: Element): boolean => root.hasAttribute(HELD);

/** Calls `fn` each time the live demo at `root` is paused or resumed, until the function returned. */
export function watchHeld(root: Element, fn: (held: boolean) => void): () => void {
  const hold = (e: Event) => fn((e as CustomEvent<boolean>).detail);
  root.addEventListener(HOLD, hold);
  return () => root.removeEventListener(HOLD, hold);
}

/** Whether playback still has a recorded call to reach. */
export function hasFuture(clock: Pick<Transport, 'tape'>): boolean {
  const tape = clock.tape;
  return tape?.timestampAt(tape.undoDepth()) !== undefined;
}

/**
 * The current frame's time, for a sync before the first frame: no animation frame's timestamp is
 * earlier. A voice cued before a mix's first sync starts at 0, so its fade or one pass is long over
 * by the first frame; syncing at this first gives it its start.
 */
export const frameTime = (): number => Number(document.timeline.currentTime ?? performance.now());

/** What the loop asks of a mix or a transport: when to paint, when to sleep, and where time stands. */
export type Clock = Pick<Transport, 'rebase' | 'timestamp' | 'inert' | 'onWake' | 'onSeek'>;

export interface LoopOptions {
  /** False keeps going out of focus, for something that should never stop. Default true. */
  focus?: boolean;
  /**
   * The mixes to settle to rest before stopping as the window loses focus: their gain falls to 0
   * over `SETTLE`, and rises again as it comes back; a function gives the mixes there are now.
   * Default the clocks themselves where they are mixes; false stops at once.
   */
  settle?: readonly Settles[] | (() => readonly Settles[]) | false;
  /**
   * False keeps frames coming while the clock is inert, for a demo whose sync does more than sync,
   * as one that starts over at its end does. A function checks whether the clock can sleep at this
   * frame. Default true.
   */
  sleep?: boolean | (() => boolean);
}

export interface Loop {
  /** Ends it for good. */
  stop(): void;
  /** Paints now, for a change no mix tells of, such as a resize. */
  paint(): void;
  /**
   * Runs `fn`, what a press or a key does, and paints what it changed once it is done. With
   * `soon`, for input that comes as often as frames do, the next frame's paint does where one is due.
   */
  act(fn: () => void, soon?: boolean): void;
}

/**
 * Each animation frame, calls `sync` with the frame's time and then `paint`, until stopped, while
 * the window has focus (unless `focus` is false) and the demo `root` belongs to is not paused.
 * `sync` moves the mixes, and `paint` draws what they read and is told no time. So `paint` also runs,
 * playing or paused, whenever something else moves them: a seek, as the debug panel makes, or a
 * call on a paused mix.
 *
 * Losing focus, it first settles its mixes to rest; stopped either way, it waits, and on going again
 * `rebase()` takes the time it stood still off the clock. While the clock is inert it sleeps, and
 * the time it slept comes off the clock the same way, so a fade or a retarget that wakes it plays
 * from where it stood.
 */
export function loop(
  clock: Clock | readonly Clock[],
  root: Element,
  sync: (now: number) => void,
  paint: () => void,
  { focus = true, settle, sleep = true }: LoopOptions = {},
): Loop {
  const clocks: readonly Clock[] = 'length' in clock ? clock : [clock];
  const mixes = (): readonly Settles[] =>
    settle === false
      ? []
      : typeof settle === 'function'
        ? settle()
        : (settle ?? clocks.filter((c): c is Clock & Settles => settles(c)));
  let away = focus && !document.hasFocus();
  let held = isHeld(root);
  // The settle falling or rising, and whether it is falling: frames come until it ends.
  let rest: Settling | undefined;
  let resting = false;
  let asleep = false;
  let stopped = false;
  let id: number | null = null;
  // Whether the first frame has been painted, before which there is nothing to paint again.
  let shown = false;
  // A sync or an input under way, which paints once when it is done.
  let busy = 0;
  const going = () => !away && !held;
  const rebase = () => {
    for (const c of clocks) c.rebase();
  };
  const clear = () => {
    if (id === null) return;
    cancelAnimationFrame(id);
    id = null;
  };
  const request = (draw: FrameRequestCallback = tick) => {
    if (stopped || id !== null) return;
    id = requestAnimationFrame((now) => {
      id = null;
      if (!stopped) draw(now);
    });
  };
  const frame = (now: number) => {
    busy++;
    try {
      sync(now);
    } finally {
      busy--;
    }
    if (stopped) return;
    shown = true;
    paint();
  };
  const repaint = () => {
    if (shown && !stopped && busy === 0) paint();
  };
  /** A frame at the time the clock already stands at, so a paused demo shows what a call changed. */
  const stand = () => {
    const at = clocks[0]?.timestamp;
    if (!going() && !resting && at !== undefined && Number.isFinite(at)) frame(at);
  };
  const doze = (): boolean => {
    if (typeof sleep === 'function' ? !sleep() : !sleep) return false;
    asleep = clocks.length > 0 && clocks.every((c) => c.inert);
    return asleep;
  };
  const tick = (now: number) => {
    if (!going() && !resting) return;
    const ended = rest?.at(now) === true;
    frame(now);
    if (stopped) return;
    if (ended && resting) {
      resting = false;
      return;
    }
    if (ended) rest = undefined;
    // Paused by the frame itself, whose own request `change` could not cancel.
    if (!going() && !resting) return;
    // A rise back from rest needs its frames, though the clock it rises over may stand still.
    if (id === null && going() && rest === undefined && doze()) return;
    request();
  };
  // An initially held demo can draw its setup pose without playing time.
  if (going()) request();
  else
    request((now) => {
      const time = clocks[0]?.timestamp;
      frame(held && time !== undefined && Number.isFinite(time) ? time : now);
    });
  const change = (fn: () => void) => {
    const was = going();
    fn();
    if (was && !going()) {
      asleep = false;
      if (away && !held && mixes().length > 0) {
        if (rest === undefined) rest = fadeToRest(mixes, frameTime());
        else rest.fall(frameTime());
        resting = true;
        request();
      } else clear();
    } else if (!was && going()) {
      rest?.rise(frameTime());
      resting = false;
      rebase();
      clear();
      request();
    } else if (held && resting) {
      resting = false;
      clear();
    }
  };
  const blur = () => change(() => (away = true));
  const regain = () => change(() => (away = false));
  if (focus) {
    window.addEventListener('blur', blur);
    window.addEventListener('focus', regain);
  }
  const unwatch = watchHeld(root, (h) => change(() => (held = h)));
  const woken = () => {
    if (asleep) {
      asleep = false;
      rebase();
      request();
    } else if (shown && !going() && !resting) request(stand);
  };
  const offs = clocks.flatMap((c) => [c.onWake(woken), c.onSeek(repaint)]);
  return {
    paint: repaint,
    act(fn, soon = false) {
      busy++;
      try {
        fn();
      } finally {
        busy--;
      }
      if (!soon || id === null) repaint();
    },
    stop() {
      stopped = true;
      clear();
      rest?.clear();
      rest = undefined;
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', regain);
      unwatch();
      for (const off of offs) off();
    },
  };
}
