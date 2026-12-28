import type { Composition } from '@pg/blits/composition';
import { SAMPLES, type Traced, tracing, tracksOf, type Weighed, weighing } from '@pg/blits/course';
import type { Subject } from '@pg/blits/stage';
import type { Track } from '@pg/widgets/ScoreLanes';
import { useEffect, useMemo, useRef, useState } from 'react';

/** Calls `run` when the browser is idle, with how many ms it has; Safari has no idle callbacks. */
const idle = (run: (left: () => number) => void): (() => void) => {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback((d) => run(() => d.timeRemaining()));
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(() => {
    const end = performance.now() + 8;
    run(() => end - performance.now());
  }, 0);
  return () => clearTimeout(id);
};

/** Steps `g` in idle time until it ends, then hands `done` its result; the return cancels it. */
function drive<T>(g: Generator<void, T>, done: (t: T) => void): () => void {
  let cancel = () => {};
  const slice = (left: () => number) => {
    for (;;) {
      const r = g.next();
      if (r.done) return done(r.value);
      if (left() < 1) break;
    }
    cancel = idle(slice);
  };
  cancel = idle(slice);
  return () => {
    cancel();
    g.return(undefined as never);
  };
}

const NONE = new Map<string, Track>();

/** A sampling, and the subjects it was made from; it keeps its composition itself. */
interface Sampled<T> {
  run: T;
  subjects: readonly Subject[];
}

/**
 * The score's tracks for `comp`, worked out in idle time and only while `open`. Until new ones are
 * done the last ones stay; an edit cancels work in progress. Closed, where no new ones come, only
 * tracks of `comp` and `subjects` stay. Picking another subject replays only the solo mixes, not
 * the full one the weights come from.
 */
export function useCourses(
  comp: Composition,
  subjects: readonly Subject[],
  subject: number,
  open: boolean,
  backdrop?: string,
): Map<string, Track> {
  const [weighed, setWeighed] = useState<Sampled<Weighed> | null>(null);
  const [traced, setTraced] = useState<Sampled<Traced> | null>(null);
  useEffect(
    () =>
      open ? drive(weighing(comp, subjects), (run) => setWeighed({ run, subjects })) : undefined,
    [comp, subjects, open],
  );
  useEffect(
    () =>
      open
        ? drive(tracing(comp, subjects, subject, SAMPLES, backdrop), (run) =>
            setTraced({ run, subjects }),
          )
        : undefined,
    [comp, subjects, subject, open, backdrop],
  );
  const last = useRef({ tracks: NONE, comp, subjects });
  const kept = useMemo(() => {
    // Weights and channels from two different edits would not line up, so the last tracks stay.
    if (
      weighed !== null &&
      weighed.run.comp === traced?.run.comp &&
      weighed.subjects === traced.subjects
    )
      last.current = {
        tracks: tracksOf(weighed.run, traced.run),
        comp: weighed.run.comp,
        subjects: weighed.subjects,
      };
    return last.current;
  }, [weighed, traced]);
  return open || (kept.comp === comp && kept.subjects === subjects) ? kept.tracks : NONE;
}
