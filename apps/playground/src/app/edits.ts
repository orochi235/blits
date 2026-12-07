import { createHistory, createSwapOp } from '@weasel-js/history';
import type { TrialHistorySource } from '@weasel-js/labkit';

const DEPTH = 200;

/**
 * A value's undo history. `set` records a step; `draft` shows a value a control is passing
 * through (a slider's drag, a number being typed) without recording it, and the `set` that
 * settles it records one step from the value before the first draft.
 */
export function createEdits<T>(start: T, emit: (x: T) => void, depth = DEPTH) {
  const history = createHistory(null, { historyLimit: depth });
  let now = start;
  /** The value from before the drafts on screen, while there are any. */
  let held: { before: T } | null = null;
  let routed = false;
  // A draft changes what undo does without touching the history, so it tells the lab too.
  const listeners = new Set<() => void>();
  const show = (x: T) => {
    now = x;
    emit(x);
    for (const l of listeners) l();
  };
  const draft = (next: T) => {
    if (next === now) return;
    held ??= { before: now };
    show(next);
  };
  const set = (next: T) => {
    if (routed) return draft(next);
    const before = held ? held.before : now;
    held = null;
    if (next === before) {
      if (now !== before) show(before);
      return;
    }
    history.apply(createSwapOp({ name: 'edit', label: 'edit', before, after: next, emit: show }));
  };
  /** Puts back the value from before the drafts, if any are on screen. */
  const drop = () => {
    if (!held) return false;
    const { before } = held;
    held = null;
    show(before);
    return true;
  };
  const edits = {
    now: () => now,
    set,
    draft,
    /** Runs `edit` with every `set` it makes taken as a `draft`. */
    drafting(edit: () => void) {
      const outer = routed;
      routed = true;
      try {
        edit();
      } finally {
        routed = outer;
      }
    },
    /** Records the drafts on screen as one step, as a `set` of the value they reached would. */
    settle() {
      if (held) set(now);
    },
    undo() {
      if (!drop()) history.undo();
    },
    redo() {
      drop();
      history.redo();
    },
    canUndo: () => held !== null || history.canUndo(),
    canRedo: () => history.canRedo(),
  };
  /** The history as labkit's Undo and Redo, and their keys, step it. */
  const source: TrialHistorySource = {
    canUndo: edits.canUndo,
    canRedo: edits.canRedo,
    undo: edits.undo,
    redo: edits.redo,
    dropRedo: () => history.dropRedo(),
    clear() {
      const draftOnly = held !== null && !history.canUndo() && !history.canRedo();
      held = null;
      history.clear();
      if (draftOnly) for (const l of listeners) l();
    },
    subscribe(listener) {
      listeners.add(listener);
      const off = history.subscribe(listener);
      return () => {
        listeners.delete(listener);
        off();
      };
    },
    record: (op, label) => history.recordEntry([op], label),
  };
  return { ...edits, source };
}
