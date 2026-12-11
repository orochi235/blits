import type { Handle, Transport } from '@msb235/blits';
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

/** What `sleep` asks of a clock: whether another frame would change anything, and when one would. */
interface Sleeps {
  readonly inert: boolean;
  onWake(fn: () => void): () => void;
}

const sleeps = (m: object): m is Sleeps => typeof (m as Sleeps).onWake === 'function';

/** The events in a demo that may change what it draws without changing a mix. */
const STIRS = ['pointermove', 'pointerdown', 'click', 'input', 'change', 'keydown'] as const;

export interface LoopOptions {
  /** False keeps going out of focus, for something that should never stop. Default true. */
  focus?: boolean;
  /** False when the demo supplies its own redraw for debugger seeks. */
  seekRedraw?: boolean;
  /**
   * The mixes to settle to rest before stopping as the window loses focus: their voices fade out
   * over `SETTLE`, and rise again as it comes back; a function gives the mixes there are now. Default
   * the clock itself where it is a mix;
   * false stops at once, for a demo that seeks back, where a fade would cut off its tape ahead.
   */
  settle?: readonly Settles[] | (() => readonly Settles[]) | false;
  /** Which settled voices can rise when playback resumes. Defaults to every voice. */
  canRise?: (voice: Handle<never>) => boolean;
  /**
   * False keeps frames coming while the clock and the mixes it settles are inert, for a demo whose
   * frames do more than sync and draw, as one that cues from them does. A function checks whether
   * the clock can sleep at this frame. Default true.
   */
  sleep?: boolean | (() => boolean);
}

/**
 * Calls `frame` with each animation frame's time until the returned function stops it, while the
 * window has focus (unless `focus` is false) and the demo `root` belongs to is not paused. Losing
 * focus, it first settles its mixes to rest; stopped either way, it waits, and on going again
 * `m.rebase()` takes the time it stood still off the clock. While its mixes are inert it sleeps, and
 * the time it slept comes off the clock the same way, so a fade or a retarget that wakes it plays
 * from where it stood.
 */
export function loop(
  m: { rebase(): void; readonly timestamp?: number; onSeek?(fn: () => void): () => void },
  root: Element,
  frame: (now: number) => void,
  { focus = true, seekRedraw = true, settle, canRise, sleep = true }: LoopOptions = {},
): () => void {
  const mixes = (): readonly Settles[] =>
    settle === false
      ? []
      : typeof settle === 'function'
        ? settle()
        : (settle ?? (settles(m) ? [m] : []));
  let away = focus && !document.hasFocus();
  let held = isHeld(root);
  // The last settle, whose voices rise again, and whether it is still under way.
  let rest: Settling | undefined;
  let resting = false;
  const going = () => !away && !held;
  // What wakes it while it sleeps; empty while frames come.
  let wakers: (() => void)[] = [];
  let stopped = false;
  let id: number | null = null;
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
  const unwake = () => {
    for (const off of wakers) off();
    wakers = [];
  };
  const wake = () => {
    if (wakers.length === 0 || !going()) return;
    unwake();
    m.rebase();
    request();
  };
  const doze = (): boolean => {
    if (typeof sleep === 'function' ? !sleep() : !sleep) return false;
    const all = [...new Set<object>([m, ...mixes()])].filter(sleeps);
    if (all.length === 0 || !all.every((x) => x.inert)) return false;
    wakers = all.map((x) => x.onWake(wake));
    for (const type of STIRS) {
      root.addEventListener(type, wake);
      wakers.push(() => root.removeEventListener(type, wake));
    }
    return true;
  };
  const tick = (now: number) => {
    if (!going() && !resting) return;
    if (resting && rest?.ends(now)) {
      resting = false;
      return;
    }
    frame(now);
    if (stopped) return;
    if (resting && rest?.over(now)) {
      resting = false;
      return;
    }
    // Paused by the frame itself, whose own request `change` could not cancel.
    if (!going() && !resting) return;
    if (id === null && going() && doze()) return;
    request();
  };
  // An initially held demo can draw its setup pose without playing time.
  if (going()) request();
  else
    request((now) => {
      const time = m.timestamp;
      frame(held && time !== undefined && Number.isFinite(time) ? time : now);
    });
  const rise = () => {
    rest?.rise();
    rest = undefined;
  };
  const change = (fn: () => void) => {
    const was = going();
    fn();
    if (was && !going()) {
      unwake();
      if (away && !held && mixes().length > 0) {
        rest = fadeToRest(mixes, frameTime(), canRise);
        resting = true;
        request();
      } else clear();
    } else if (!was && going()) {
      rise();
      resting = false;
      m.rebase();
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
  const unseek = m.onSeek?.(() => {
    if (!seekRedraw || going() || resting) return;
    request(() => {
      const time = m.timestamp;
      if (!going() && !resting && time !== undefined && Number.isFinite(time)) frame(time);
    });
  });
  return () => {
    stopped = true;
    unwake();
    clear();
    rise();
    window.removeEventListener('blur', blur);
    window.removeEventListener('focus', regain);
    unwatch();
    unseek?.();
  };
}
