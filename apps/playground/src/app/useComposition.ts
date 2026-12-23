import type { Composition } from '@pg/blits/composition';
import { fromHash, load, toHash } from '@pg/blits/load';
import { sameJson } from '@pg/blits/same';
import { useCallback, useEffect, useMemo, useState } from 'react';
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

export function useComposition(initial: Composition) {
  const [comp, setComp] = useState<Composition>(() => kept(initial));
  const [refusedLink, setRefusedLink] = useState(false);
  const [edits] = useState(() => createEdits(comp, setComp, { same: sameJson }));
  const [bursts] = useState(() => createBursts(edits));
  useEffect(() => bursts.listen(), [bursts]);
  const set = bursts.set;
  // Counts whole compositions opened, so views kept beside one (the score's folds) start over.
  const [opened, setOpened] = useState(0);
  const open = useMemo(() => {
    const asEdit = openAsEdit(bursts);
    return (c: Composition) => {
      asEdit(c);
      setOpened((n) => n + 1);
    };
  }, [bursts]);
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
    /** How many whole compositions `open` has loaded: a link, a file, or a preset. */
    opened,
    /** For the controls that pass through values on the way to one, or commit a burst of them. */
    drafts: bursts satisfies Drafts,
    /** For `useTrialHistory`: the lab's Undo and Redo step it. */
    history: edits.source,
    share,
    /** The address holds a shared link `load` refused. */
    refusedLink,
  };
}
