import type { Composition } from '@pg/blits/composition';
import { fromHash, load, toHash } from '@pg/blits/load';
import { sameJson } from '@pg/blits/same';
import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from 'react';
import { createBursts, type Drafts } from './drafting';
import { createEdits } from './edits';

const KEY = 'blits-playground:composition';

/** The composition last kept here, else `initial`. */
function kept(initial: Composition): Composition {
  try {
    const was = localStorage.getItem(KEY);
    return (was && load(JSON.parse(was))) || initial;
  } catch {
    return initial;
  }
}

/**
 * Opens the shared link in `hash` with `open`, and says how it went: `none` when it holds no link.
 * A link `load` refuses is left for the caller to report, never swapped for another composition.
 */
export function openLink(
  hash: string,
  open: (c: Composition) => void,
  refuse?: (why: string) => void,
): 'none' | 'opened' | 'refused' {
  if (!new URLSearchParams(hash.replace(/^#/, '')).has('c')) return 'none';
  const shared = fromHash(hash, refuse);
  if (!shared) return 'refused';
  open(shared);
  return 'opened';
}

/**
 * Opens a composition as one edit on `edits`, after recording the drafts on screen as their own
 * step, so undo brings back what was showing when it opened.
 */
export const openAsEdit =
  (edits: { settle(): void; set(c: Composition): void }) =>
  (c: Composition): void => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    edits.settle();
    edits.set(c);
  };

/** The link that opens `comp` at `at`, keeping its query, such as the `?panel` that mounts the debug panel. */
export const shareUrl = (
  at: Pick<Location, 'origin' | 'pathname' | 'search'>,
  comp: Composition,
): string => `${at.origin}${at.pathname}${at.search}#${toHash(comp)}`;

/** Something asked to open that is still being read. Each call lands only while nothing has been asked for since. */
export interface OpenRequest {
  open(c: Composition): void;
  /** Says why it cannot open. */
  refuse(why: string): void;
}

/** Why the latest thing asked to open did not. */
interface Refusal {
  of: 'link' | 'file';
  why: string;
}

/**
 * One opening of a composition, the same object for as long as an undo step can return to it, so what a
 * view keeps by it, in a `WeakMap`, goes with the last step that could.
 */
export interface Opening {
  readonly id: number;
}

/** A composition, and which opening it came from: an edit keeps the opening. */
interface Opened {
  comp: Composition;
  opening: Opening;
}

/**
 * The undo history of a composition, whose steps carry the opening each value came from, so undo
 * and redo across an opening say so as the opening itself did. `onRefusal` is told why the latest
 * thing asked to open did not, and null once anything else is asked for or the address drops a refused
 * link.
 */
function createCompositionEdits(
  start: Opened,
  emit: (x: Opened) => void,
  onRefusal: Dispatch<SetStateAction<Refusal | null>>,
) {
  const edits = createEdits<Opened>(start, (x) => tell(x), {
    same: (a, b) => a.opening === b.opening && sameJson(a.comp, b.comp),
  });
  const bursts = createBursts(edits);
  let openings = start.opening.id;
  /**
   * What stands for an opening in the history once the composition it left showing was opened again.
   * That is no undo step, so no step holds it, and undo and redo keep to it.
   */
  const reopened = new WeakMap<Opening, Opening>();
  const tell = (x: Opened) => emit({ comp: x.comp, opening: reopened.get(x.opening) ?? x.opening });
  let requests = 0;
  const show = openAsEdit({
    settle: bursts.settle,
    set(c) {
      const now = edits.now();
      const opening = { id: ++openings };
      // Opening what is already showing changes nothing to undo, but still starts its views over.
      if (sameJson(c, now.comp)) {
        edits.settle();
        reopened.set(now.opening, opening);
        tell(now);
      } else bursts.set({ comp: c, opening });
    },
  });
  const request = (of: Refusal['of']): OpenRequest => {
    const mine = ++requests;
    onRefusal(null);
    return {
      open(c) {
        if (mine === requests) show(c);
      },
      refuse(why) {
        if (mine === requests) onRefusal({ of, why });
      },
    };
  };
  const openNow = (c: Composition) => {
    requests++;
    onRefusal(null);
    show(c);
  };
  /** The address's hash as last looked at. A refused link stays in it, and is not asked for again. */
  let handled: string | undefined;
  /**
   * Opens a shared link the address has taken since it was last looked at. Everything asked to open
   * looks first, since the address changes before `hashchange` says so. The link opens as an edit, so
   * undo brings back the work it replaced, and leaves the address bar, where it would overrule every
   * edit on reload. One that fails stays to retry.
   */
  const takeLink = () => {
    if (location.hash === handled) return;
    handled = location.hash;
    let why: string | undefined;
    const how = openLink(handled, openNow, (message) => {
      why = message;
    });
    if (how === 'refused')
      request('link').refuse(
        why ?? 'The shared link holds no composition the playground can load.',
      );
    // The address no longer holds the link that was refused.
    if (how === 'none') onRefusal((r) => (r?.of === 'link' ? null : r));
    if (how === 'opened') {
      history.replaceState(null, '', location.pathname + location.search);
      handled = location.hash;
    }
  };
  const requestFile = (): OpenRequest => {
    takeLink();
    const asked = request('file');
    return {
      open(c) {
        takeLink();
        asked.open(c);
      },
      refuse(why) {
        takeLink();
        asked.refuse(why);
      },
    };
  };
  const open = (c: Composition) => {
    takeLink();
    openNow(c);
  };
  const set = (c: Composition) => bursts.set({ comp: c, opening: edits.now().opening });
  return { set, open, requestFile, takeLink, bursts, source: edits.source };
}

export function useComposition(initial: Composition) {
  const [now, show] = useState<Opened>(() => ({ comp: kept(initial), opening: { id: 0 } }));
  const { comp, opening } = now;
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [{ set, open, requestFile, takeLink, bursts, source }] = useState(() =>
    createCompositionEdits(now, show, setRefusal),
  );
  useEffect(() => bursts.listen(), [bursts]);
  useEffect(() => {
    takeLink();
    window.addEventListener('hashchange', takeLink);
    return () => window.removeEventListener('hashchange', takeLink);
  }, [takeLink]);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(comp));
    } catch {}
  }, [comp]);
  const share = useCallback(() => shareUrl(location, comp), [comp]);
  return {
    comp,
    set,
    open,
    /**
     * Asks to open a file still being read, and returns what opens or refuses it: any link, file or
     * preset asked for since takes its place, while an edit does not.
     */
    requestFile,
    /**
     * Which `open` of a link, a file or a preset `comp` came from, for views kept beside one (the
     * score's folds) to start over by. Undo and redo across an opening change it too, and within one
     * leave it alone, also past where the composition showing was opened again.
     */
    opened: opening.id,
    /** The opening `opened` numbers, for what a view keeps for each and finds again on an undo back to it. */
    opening,
    /** For the controls that pass through values on the way to one, or commit a burst of them. */
    drafts: bursts satisfies Drafts,
    /** For `useTrialHistory`: the lab's Undo and Redo step it. */
    history: source,
    share,
    /**
     * Why the latest link or file asked to open did not; null once anything else is asked for, or for a
     * link once the address no longer holds it.
     */
    refused: refusal?.why ?? null,
  };
}
