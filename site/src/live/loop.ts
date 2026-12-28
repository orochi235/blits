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
export type Clock = Pick<
  Transport,
  'sync' | 'rebase' | 'timestamp' | 'inert' | 'onWake' | 'onSeek'
>;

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
  // The settle retains its gain while held or fully settled.
  let rest: Settling | undefined;
  let ramping = false;
  let mode: 'live' | 'away' | 'held' | undefined;
  let asleep = false;
  let stopped = false;
  let id: number | null = null;
  // Whether the first frame has been painted, before which there is nothing to paint again.
  let shown = false;
  let standDue = false;
  // A sync or an input under way, which paints once when it is done.
  let busy = 0;
  const rebase = () => {
    for (const c of clocks) c.rebase();
  };
  const clear = () => {
    if (id === null) return;
    cancelAnimationFrame(id);
    id = null;
  };
  const request = () => {
    if (stopped || id !== null) return;
    id = requestAnimationFrame((now) => {
      id = null;
      if (!stopped) tick(now);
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
  const playing = () => mode === 'live' || (mode === 'away' && ramping);
  /** A frame at the time the clock already stands at, so a paused demo shows what a call changed. */
  const stand = () => {
    busy++;
    try {
      for (const c of clocks) {
        const at = c.timestamp;
        if (Number.isFinite(at)) c.sync(at);
      }
    } finally {
      busy--;
    }
    repaint();
  };
  const schedule = () => {
    if (stopped) return;
    const next = held ? 'held' : away ? 'away' : 'live';
    if (mode !== next) {
      if (
        (next === 'live' && mode !== undefined) ||
        (next === 'away' && (asleep || mode === 'held'))
      )
        rebase();
      asleep = false;
      mode = next;
      if (mode === 'away' && mixes().length > 0) {
        if (rest === undefined) rest = fadeToRest(mixes, frameTime());
        else rest.fall(frameTime());
        ramping = true;
      } else if (mode === 'away') ramping = false;
      else if (mode === 'live' && rest !== undefined) {
        rest.rise(frameTime());
        ramping = true;
      }
    }
    if ((playing() && !asleep) || !shown || standDue) request();
    else clear();
  };
  const tick = (now: number) => {
    const wasDue = standDue;
    standDue = false;
    if (!playing()) {
      if (!shown) {
        const at = clocks[0]?.timestamp;
        frame(held && at !== undefined && Number.isFinite(at) ? at : now);
      } else if (wasDue) stand();
      schedule();
      return;
    }
    if (ramping && rest?.at(now)) {
      ramping = false;
      if (mode === 'live') rest = undefined;
    }
    frame(now);
    if (
      mode === 'live' &&
      !ramping &&
      id === null &&
      !stopped &&
      (typeof sleep === 'function' ? sleep() : sleep)
    ) {
      asleep = clocks.length > 0 && clocks.every((c) => c.inert);
    }
    schedule();
  };
  const blur = () => {
    away = true;
    schedule();
  };
  const regain = () => {
    away = false;
    schedule();
  };
  if (focus) {
    window.addEventListener('blur', blur);
    window.addEventListener('focus', regain);
  }
  const unwatch = watchHeld(root, (h) => {
    held = h;
    schedule();
  });
  const woken = () => {
    if (stopped) return;
    if (asleep) {
      asleep = false;
      rebase();
    } else if (shown && !playing()) standDue = true;
    else return;
    schedule();
  };
  const offs = clocks.flatMap((c) => [c.onWake(woken), c.onSeek(repaint)]);
  schedule();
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
