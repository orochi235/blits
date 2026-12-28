import { type Built, compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { applyEdit, clipsOf, type Score } from '@pg/blits/score';
import type { Subject } from '@pg/blits/stage';
import type { ClipEdit } from '@pg/widgets/ScoreLanes';
import { useCallback, useMemo, useState } from 'react';

const NONE: ReadonlySet<string> = new Set();

/** `comp` compiled only to be asked where blits places it. */
const placing = (comp: Composition, subjects: readonly Subject[]): Built =>
  compile(comp, subjects, { listed: false, name: 'score placement' });

/**
 * `folded` less the groups `comp` no longer holds, so the set stays bounded and a group made later
 * under a freed id opens unfolded; `folded` itself when every one is still there.
 */
export function foldsIn(folded: ReadonlySet<string>, comp: Composition): ReadonlySet<string> {
  if (folded.size === 0) return folded;
  const ids = new Set((comp.groups ?? []).map((g) => g.id));
  const kept = [...folded].filter((id) => ids.has(id));
  return kept.length === folded.size ? folded : new Set(kept);
}

/**
 * The score of `comp`, and the folds it is viewed with, which are not part of the composition.
 * Whenever `opened` changes, by an opening or an undo or redo across one, the score starts with no
 * folds, even where the composition reuses a folded group's id.
 * A compile of its own that syncs only at 0 reads where blits placed each clip; `built` is that
 * compile, which `applyEdit` reads a move against. `preview` is the score an edit would leave, made
 * as committing it makes one, or this score where it would change nothing.
 */
export function useScore(
  comp: Composition,
  subjects: readonly Subject[],
  opened = 0,
): Score & {
  built: Built;
  fold(id: string, on: boolean): void;
  preview(edit: ClipEdit): Score;
} {
  const [folds, setFolded] = useState<ReadonlySet<string>>(() => new Set());
  const [foldedFor, setFoldedFor] = useState(opened);
  const fresh = foldedFor !== opened;
  if (fresh) setFoldedFor(opened);
  const folded = fresh ? NONE : foldsIn(folds, comp);
  if (folded !== folds) setFolded(folded);
  const built = useMemo(() => placing(comp, subjects), [comp, subjects]);
  const score = useMemo(
    () => clipsOf(comp, subjects, { built, folded }),
    [comp, subjects, built, folded],
  );
  const preview = useCallback(
    (edit: ClipEdit) => {
      const next = applyEdit(comp, edit, built);
      if (next === comp) return score;
      return clipsOf(next, subjects, { built: placing(next, subjects), folded });
    },
    [comp, subjects, built, folded, score],
  );
  const fold = (id: string, on: boolean) =>
    setFolded((was) => {
      const next = new Set(was);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  return { ...score, built, fold, preview };
}
