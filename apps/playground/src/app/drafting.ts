import { createContext, useContext } from 'react';

type Write = (path: string, value: unknown) => void;

/** The undo history the edits below are recorded in, `createEdits`'s. */
export interface Recorder<T> {
  set(next: T): void;
  /** Runs an edit with the writes it makes shown but not yet recorded as an undo step. */
  drafting(edit: () => void): void;
  /** Records the drafts on screen as one undo step. */
  settle(): void;
}

/**
 * Wraps the write of a control that commits a burst of values: a held spinner, whose every step is
 * a commit. Each is shown as a draft, and the burst is one undo step once the key or button that
 * began it comes up, focus leaves the field, the window loses focus, or, with nothing held, it rests.
 */
export type Burst = <A extends unknown[]>(write: (...a: A) => void) => (...a: A) => void;

/** What a control outside a `ControlPanel`, or a panel's `draftConfig`, wraps its writes in. */
export interface Drafts {
  burst: Burst;
  /** `write` for the values a control passes through; the `set` that follows records them as one step. */
  draft<A extends unknown[]>(write: (...a: A) => void): (...a: A) => void;
}

export interface Bursts<T> extends Drafts {
  /** Records `next`, after any burst still open, which is a step of its own. */
  set(next: T): void;
  /** Records whatever is on screen but not yet recorded. */
  settle(): void;
  /** Follows the keys and pointers bursts are made with, until the returned call. */
  listen(): () => void;
}

/** How long a burst with nothing held waits before it is one step anyway, ms. */
const REST_MS = 1000;
/** The keys a number field steps by. */
const STEPS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
const SPINNER = '[role="spinbutton"]';

/** What is stepping a number field: a key by its name, a pointer by its id, or the wheel. */
type Press = { by: string | number; field: Element };
const WHEEL = 'wheel';

/** The number field an event landed in. */
const fieldAt = (e: Event): Element | null =>
  e.target instanceof Element ? e.target.closest(SPINNER) : null;
/** The number field whose stepper button an event landed on. */
const steppedAt = (e: Event): Element | null =>
  e.target instanceof Element
    ? (e.target.closest('button')?.closest('[data-stepper-side]')?.querySelector(SPINNER) ?? null)
    : null;

/**
 * Groups the edits made to `to` into undo steps. A burst belongs to the press that made its first
 * write, and only that press ending, or another edit, settles it.
 */
export function createBursts<T>(to: Recorder<T>): Bursts<T> {
  /** The keys and pointers down on a number field, oldest first. */
  let held: Press[] = [];
  /** The latest press; undefined once what is written comes from none, such as typing that rests. */
  let press: Press | undefined;
  /** The latest key or wheel event to step a field, with the press it is. */
  let stepped: { event: Event; press: Press } | undefined;
  /** Focus is leaving a field, whose commit no press makes. */
  let leaving = false;
  let burst: { press: Press | undefined; timer?: ReturnType<typeof setTimeout> } | undefined;
  /** A `burst` or `draft` write is running, and the sets it makes are its own. */
  let writing = false;
  let listening = false;

  const end = () => {
    if (!burst) return;
    clearTimeout(burst.timer);
    burst = undefined;
    to.settle();
  };
  const show = (edit: () => void) => {
    const outer = writing;
    writing = true;
    try {
      to.drafting(edit);
    } finally {
      writing = outer;
    }
  };

  /**
   * The press a write made now comes from. A number field steps by a key or the wheel inside that
   * event, and by a held button from a timer, so with neither event being dispatched it is the button.
   */
  const source = (): Press | undefined => {
    if (leaving) return undefined;
    if (stepped && stepped.event.eventPhase !== Event.NONE) return stepped.press;
    return held.filter((p) => typeof p.by === 'number').at(-1) ?? press;
  };

  const begin = (p: Press) => {
    held.push(p);
    press = p;
    return p;
  };
  const release = (by: string | number) => {
    const p = held.find((x) => x.by === by);
    if (!p) return;
    held = held.filter((x) => x !== p);
    if (press === p) press = held.at(-1);
    if (burst?.press === p) end();
  };

  const keydown = (e: KeyboardEvent) => {
    // With a modifier held, a number field takes these as text editing.
    if (!STEPS.has(e.key) || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    const field = fieldAt(e);
    if (!field) return;
    const was = held.find((p) => p.by === e.key);
    if (e.repeat && was?.field === field) {
      press = was;
      stepped = { event: e, press: was };
      return;
    }
    // A key pressed again was let go where no keyup reached the page.
    release(e.key);
    stepped = { event: e, press: begin({ by: e.key, field }) };
  };
  const keyup = (e: KeyboardEvent) => release(e.key);
  const pointerdown = (e: PointerEvent) => {
    release(e.pointerId);
    const field = e.isPrimary && e.button === 0 ? steppedAt(e) : null;
    if (field) begin({ by: e.pointerId, field });
  };
  const pointerup = (e: PointerEvent) => release(e.pointerId);
  const wheel = (e: WheelEvent) => {
    const field = fieldAt(e);
    // A number field steps by the wheel only while focused, and leaves a pinch to the page.
    if (!field || field !== document.activeElement || e.ctrlKey) return;
    if (press?.by !== WHEEL || press.field !== field) press = { by: WHEEL, field };
    stepped = { event: e, press };
  };
  // What is typed commits later, from no press.
  const input = (e: Event) => {
    if (press && typeof press.by === 'string' && press.field === fieldAt(e)) press = undefined;
  };
  const leave = (e: Event) => {
    leaving = true;
    const field = fieldAt(e);
    const stays = (p: Press) => typeof p.by === 'number' || p.field !== field;
    held = held.filter(stays);
    if (press && !stays(press)) press = held.at(-1);
  };
  /** After the field's own handlers, so what it commits as focus leaves is in the step. */
  const left = (e: Event) => {
    leaving = false;
    if (burst && (!burst.press || burst.press.field === fieldAt(e))) end();
  };
  const reset = () => {
    held = [];
    press = undefined;
    stepped = undefined;
    leaving = false;
    end();
  };

  return {
    set(next) {
      if (!writing) end();
      to.set(next);
    },
    settle() {
      end();
      to.settle();
    },
    burst:
      (write) =>
      (...a) => {
        if (writing) return write(...a);
        const by = source();
        if (burst && burst.press !== by) end();
        // What another control is still passing through is a step of its own.
        if (!burst) to.settle();
        show(() => write(...a));
        clearTimeout(burst?.timer);
        // With nothing to say when it ends, a burst is each of its writes.
        if (!listening) return to.settle();
        const holding = by !== undefined && held.includes(by);
        burst = { press: by, timer: holding ? undefined : setTimeout(end, REST_MS) };
      },
    draft:
      (write) =>
      (...a) => {
        if (!writing) end();
        show(() => write(...a));
      },
    listen() {
      const off = new AbortController();
      const { signal } = off;
      const first = { capture: true, signal };
      window.addEventListener('keydown', keydown, first);
      window.addEventListener('keyup', keyup, first);
      window.addEventListener('pointerdown', pointerdown, first);
      window.addEventListener('pointerup', pointerup, first);
      window.addEventListener('pointercancel', pointerup, first);
      window.addEventListener('wheel', wheel, { ...first, passive: true });
      window.addEventListener('input', input, first);
      window.addEventListener('focusout', leave, first);
      window.addEventListener('focusout', left, { signal });
      // Not captured: an element's own blur is no loss of the window's.
      window.addEventListener('blur', reset, { signal });
      listening = true;
      return () => {
        listening = false;
        off.abort();
        reset();
      };
    },
  };
}

export const Drafting = createContext<Drafts>({ burst: (write) => write, draft: (write) => write });

/** A `ControlPanel`'s `draftConfig` for its `setConfig` of `write`: a drag is one undo step. */
export function useDraft(write: Write): Write {
  return useContext(Drafting).draft(write);
}

/** `burst` on the playground's composition. */
export function useBurst(): Burst {
  return useContext(Drafting).burst;
}
