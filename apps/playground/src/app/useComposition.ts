import type { Composition } from '@pg/blits/composition';
import { fromHash, load, toHash } from '@pg/blits/load';
import { sameJson } from '@pg/blits/same';
import { useCallback, useEffect, useState } from 'react';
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
): 'none' | 'opened' | 'refused' {
  if (!new URLSearchParams(hash.replace(/^#/, '')).has('c')) return 'none';
  const shared = fromHash(hash);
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

/** The composition showing, and which opening it came from: an edit keeps the opening's number. */
interface Opened {
  comp: Composition;
  opening: number;
}

/**
 * The undo history of a composition, whose steps carry the opening each value came from, so undo
 * and redo across an opening say so as the opening itself did.
 */
function createCompositionEdits(comp: Composition, emit: (x: Opened) => void) {
  const edits = createEdits<Opened>({ comp, opening: 0 }, emit, {
    same: (a, b) => a.opening === b.opening && sameJson(a.comp, b.comp),
  });
  const bursts = createBursts(edits);
  let openings = 0;
  let requests = 0;
  const requestOpen = () => {
    const request = ++requests;
    return () => request === requests;
  };
  const show = openAsEdit({
    settle: bursts.settle,
    set(c) {
      const now = edits.now();
      const opening = ++openings;
      // Opening what is already showing changes nothing to undo, but still starts its views over.
      if (sameJson(c, now.comp)) edits.replace({ comp: now.comp, opening });
      else bursts.set({ comp: c, opening });
    },
  });
  const open = (c: Composition) => {
    requestOpen();
    show(c);
  };
  const set = (c: Composition) => bursts.set({ comp: c, opening: edits.now().opening });
  return { set, open, requestOpen, bursts, source: edits.source };
}

export function useComposition(initial: Composition) {
  const [{ comp, opening }, show] = useState<Opened>(() => ({ comp: kept(initial), opening: 0 }));
  const [refusedLink, setRefusedLink] = useState(false);
  const [{ set, open, requestOpen, bursts, source }] = useState(() =>
    createCompositionEdits(comp, show),
  );
  useEffect(() => bursts.listen(), [bursts]);
  // A shared link opens as an edit, so undo brings back the work it replaced, and leaves the
  // address bar, where it would overrule every edit on reload. One that fails stays to retry.
  useEffect(() => {
    const take = () => {
      const how = openLink(location.hash, open);
      setRefusedLink(how === 'refused');
      if (how === 'opened') history.replaceState(null, '', location.pathname + location.search);
    };
    take();
    window.addEventListener('hashchange', take);
    return () => window.removeEventListener('hashchange', take);
  }, [open]);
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
     * Asks to open what is still being read, and returns whether that is still the latest asked
     * for: any `open` or `requestOpen` since takes its place, while an edit does not.
     */
    requestOpen,
    /**
     * Which `open` of a link, a file or a preset `comp` came from, for views kept beside one (the
     * score's folds) to start over by. Undo and redo across an opening change it too.
     */
    opened: opening,
    /** For the controls that pass through values on the way to one, or commit a burst of them. */
    drafts: bursts satisfies Drafts,
    /** For `useTrialHistory`: the lab's Undo and Redo step it. */
    history: source,
    share,
    /** The address holds a shared link `load` refused. */
    refusedLink,
  };
}
