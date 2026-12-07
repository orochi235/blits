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

/**
 * The score's tracks for `comp`, worked out in idle time and only while `open`. Until new ones are
 * done the last ones stay; an edit cancels work in progress. Picking another subject replays only
 * the solo mixes, not the full one the weights come from.
 */
export function useCourses(
  comp: Composition,
  subjects: readonly Subject[],
  subject: number,
  open: boolean,
  backdrop?: string,
): Map<string, Track> {
  const [weighed, setWeighed] = useState<Weighed | null>(null);
  const [traced, setTraced] = useState<Traced | null>(null);
  useEffect(
    () => (open ? drive(weighing(comp, subjects), setWeighed) : undefined),
    [comp, subjects, open],
  );
  useEffect(
    () =>
      open ? drive(tracing(comp, subjects, subject, SAMPLES, backdrop), setTraced) : undefined,
    [comp, subjects, subject, open, backdrop],
  );
  const last = useRef(NONE);
  return useMemo(() => {
    // Weights and channels from two different edits would not line up, so the last tracks stay.
    if (weighed !== null && weighed.comp === traced?.comp) last.current = tracksOf(weighed, traced);
    return last.current;
  }, [weighed, traced]);
}
