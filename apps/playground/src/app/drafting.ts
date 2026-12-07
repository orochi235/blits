import { createContext, useContext } from 'react';

type Write = (path: string, value: unknown) => void;

export interface Draftable {
  /** Runs an edit with the composition writes it makes shown but not yet recorded as an undo step. */
  drafting(edit: () => void): void;
  /** Records the drafts on screen as one undo step. */
  settle(): void;
}

export const Drafting = createContext<Draftable>({ drafting: (edit) => edit(), settle: () => {} });

/** A `ControlPanel`'s `draftConfig` for its `setConfig` of `write`: a drag is one undo step. */
export function useDraft(write: Write): Write {
  const { drafting } = useContext(Drafting);
  return (path, value) => drafting(() => write(path, value));
}

/** What ends a burst of commits from one control: the key or button let go, or focus leaving it. */
const ENDS = ['pointerup', 'pointercancel', 'focusout', 'click'] as const;
/** How long a burst nothing ends waits before it is one step anyway, ms: longer than a held spinner's repeat. */
const REST_MS = 1000;

type Gesture = { kind: 'key'; key: string } | { kind: 'pointer' } | { kind: 'wheel' };
const wheel: Gesture = { kind: 'wheel' };
const keys = new Map<string, Extract<Gesture, { kind: 'key' }>>();
let gesture: Gesture | undefined;
if (typeof window !== 'undefined') {
  window.addEventListener(
    'keydown',
    (e) => {
      const pressed = keys.get(e.key) ?? ({ kind: 'key', key: e.key } as const);
      keys.delete(e.key);
      keys.set(e.key, pressed);
      gesture = pressed;
    },
    true,
  );
  window.addEventListener(
    'keyup',
    (e) => {
      keys.delete(e.key);
      if (gesture?.kind === 'key' && gesture.key === e.key) gesture = [...keys.values()].at(-1);
    },
    true,
  );
  window.addEventListener(
    'pointerdown',
    () => {
      gesture = { kind: 'pointer' };
    },
    true,
  );
  window.addEventListener(
    'wheel',
    () => {
      gesture = wheel;
    },
    { capture: true, passive: true },
  );
  for (const e of ENDS)
    window.addEventListener(
      e,
      () => {
        gesture = undefined;
        if (e === 'focusout') keys.clear();
      },
      true,
    );
}

const drafts = new WeakMap<
  Draftable,
  { gesture: Gesture | undefined; done(): void; timer: ReturnType<typeof setTimeout> }
>();

function settleOnEnd(to: Draftable) {
  const ending = drafts.get(to);
  if (ending) {
    clearTimeout(ending.timer);
    ending.timer = setTimeout(ending.done, REST_MS);
    return;
  }
  const began = gesture;
  // Window listeners run after React handles the event, so a write on blur settles in that focusout.
  const done = () => {
    clearTimeout(drafts.get(to)?.timer);
    for (const e of ENDS) window.removeEventListener(e, done);
    window.removeEventListener('keyup', released);
    drafts.delete(to);
    to.settle();
  };
  const released = (e: KeyboardEvent) => {
    if (began?.kind === 'key' && began.key === e.key) done();
  };
  for (const e of ENDS) window.addEventListener(e, done);
  window.addEventListener('keyup', released);
  drafts.set(to, { gesture: began, done, timer: setTimeout(done, REST_MS) });
}

/**
 * `write` for a control outside a `ControlPanel` that commits a burst of values: a held spinner,
 * whose every step is a commit. Each is shown as a draft, and the burst is one undo step once the
 * key or button comes up, focus leaves, or it rests.
 */
export function burstOf<A extends unknown[]>(
  to: Draftable,
  write: (...a: A) => void,
): (...a: A) => void {
  return (...a) => {
    const pending = drafts.get(to);
    if (pending && pending.gesture !== gesture) pending.done();
    to.drafting(() => write(...a));
    settleOnEnd(to);
  };
}

export type Burst = <A extends unknown[]>(write: (...a: A) => void) => (...a: A) => void;

/** `burstOf` with the playground's composition. */
export function useBurst(): Burst {
  const to = useContext(Drafting);
  return (write) => burstOf(to, write);
}
