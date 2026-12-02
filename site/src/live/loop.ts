import type { Handle } from '@msb235/blits';
import { SETTLE } from '../explainers/kit/settle-ms';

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

/** A mix the loop can settle: its voices, and its clock. */
interface Settles {
  voices(): Handle<never>[];
  readonly now: number;
}

const settles = (m: object): m is Settles => typeof (m as Settles).voices === 'function';

export interface LoopOptions {
  /** False keeps going out of focus, for something that should never stop. Default true. */
  focus?: boolean;
  /**
   * The mixes to settle to rest before stopping as the window loses focus: their voices fade out
   * over `SETTLE`, and rise again as it comes back; a function gives the mixes there are now. Default
   * the clock itself where it is a mix;
   * false stops at once, for a demo that seeks back, where a fade would cut off its tape ahead.
   */
  settle?: readonly Settles[] | (() => readonly Settles[]) | false;
  /**
   * False keeps frames coming while the clock and the mixes it settles are inert, for a demo whose
   * frames do more than sync and draw, as one that cues from them does. Default true.
   */
  sleep?: boolean;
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
  m: { rebase(): void },
  root: Element,
  frame: (now: number) => void,
  { focus = true, settle, sleep = true }: LoopOptions = {},
): () => void {
  const mixes = (): readonly Settles[] =>
    settle === false
      ? []
      : typeof settle === 'function'
        ? settle()
        : (settle ?? (settles(m) ? [m] : []));
  let away = focus && !document.hasFocus();
  let held = isHeld(root);
  // The voices a settle faded, which rise again; while settling, the mix it reads, the mix time
  // it stops at, and the frame time it stops by whatever that clock does.
  let faded: Handle<never>[] = [];
  let clock: Settles | undefined;
  let until = Number.NaN;
  let latest = Number.NaN;
  let last = Number.NaN;
  const going = () => !away && !held;
  // What wakes it while it sleeps; empty while frames come.
  let wakers: (() => void)[] = [];
  const wake = () => {
    if (wakers.length === 0) return;
    for (const off of wakers) off();
    wakers = [];
    m.rebase();
    id = requestAnimationFrame(tick);
  };
  const doze = (): boolean => {
    if (!sleep) return false;
    const all = [...new Set<object>([m, ...mixes()])].filter(sleeps);
    if (all.length === 0 || !all.every((x) => x.inert)) return false;
    wakers = all.map((x) => x.onWake(wake));
    for (const type of STIRS) {
      root.addEventListener(type, wake);
      wakers.push(() => root.removeEventListener(type, wake));
    }
    return true;
  };
  let stopped = false;
  const tick = (now: number) => {
    frame(now);
    if (stopped) return;
    // It stops where one more frame like the last would end the fades on the mix's clock: a voice
    // whose fade ends is done, and cannot rise.
    const at = clock?.now ?? Number.NaN;
    // One that comes up while settling, as a voice anchored to start then does, settles with the rest.
    if (clock !== undefined)
      for (const x of mixes())
        for (const h of x.voices())
          if (h.owner === undefined && h.state === 'live' && !faded.includes(h)) {
            // At least 1 ms: a fade over none retires the voice at once, and it could not rise.
            h.fade({ over: Math.max(1, until - at) });
            faded.push(h);
          }
    const step = Number.isNaN(last) ? 0 : at - last;
    last = at;
    if (at + 1.5 * step >= until || now >= latest) {
      until = Number.NaN;
      latest = Number.NaN;
      clock = undefined;
      return;
    }
    if (going() && doze()) return;
    id = requestAnimationFrame(tick);
  };
  // Stopped to begin with, it draws one frame and waits.
  let id = requestAnimationFrame(going() ? tick : frame);
  const rise = () => {
    for (const h of faded) h.rise({ over: SETTLE });
    faded = [];
  };
  const change = (fn: () => void) => {
    wake();
    const was = going();
    const settling = !Number.isNaN(until);
    fn();
    if (was && !going()) {
      const list = mixes();
      if (away && !held && list.length > 0) {
        faded = list.flatMap((x) =>
          x.voices().filter((h) => h.owner === undefined && h.state === 'live'),
        );
        for (const h of faded) h.fade({ over: SETTLE });
        clock = list[0];
        until = (clock?.now ?? 0) + SETTLE;
        last = Number.NaN;
        latest = performance.now() + 2 * SETTLE;
      } else cancelAnimationFrame(id);
    } else if (!was && going()) {
      rise();
      if (settling) {
        until = Number.NaN;
        latest = Number.NaN;
      } else {
        m.rebase();
        id = requestAnimationFrame(tick);
      }
    } else if (held && settling) {
      until = Number.NaN;
      latest = Number.NaN;
      cancelAnimationFrame(id);
    }
  };
  const blur = () => change(() => (away = true));
  const regain = () => change(() => (away = false));
  if (focus) {
    window.addEventListener('blur', blur);
    window.addEventListener('focus', regain);
  }
  const unwatch = watchHeld(root, (h) => change(() => (held = h)));
  return () => {
    stopped = true;
    for (const off of wakers) off();
    wakers = [];
    cancelAnimationFrame(id);
    window.removeEventListener('blur', blur);
    window.removeEventListener('focus', regain);
    unwatch();
  };
}
