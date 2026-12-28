import type { Composition } from '@pg/blits/composition';
import { SAMPLES, type Traced, tracing, tracksOf, type Weighed, weighing } from '@pg/blits/course';
import type { Subject } from '@pg/blits/stage';
import type { Track } from '@pg/widgets/ScoreLanes';
import { useEffect, useMemo, useRef, useState } from 'react';

/** How long a slice runs where the browser gives no idle time to measure it by, ms. */
const SLICE_MS = 8;
/**
 * How long a slice waits for idle time before it runs anyway, ms: long enough that on a page with none, the
 * slices take one frame in several from playback, and short enough that a long replay still ends in seconds.
 */
const WAIT_MS = 100;

/** How many ms are left of a slice starting now. */
const slice = () => {
  const end = performance.now() + SLICE_MS;
  return () => end - performance.now();
};

/**
 * Calls `run` when the browser is idle, or has not been for `WAIT_MS`, with how many ms it has; Safari
 * has no idle callbacks.
 */
const idle = (run: (left: () => number) => void): (() => void) => {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback((d) => run(d.didTimeout ? slice() : () => d.timeRemaining()), {
      timeout: WAIT_MS,
    });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(() => run(slice()), 0);
  return () => clearTimeout(id);
};

/** Steps `g` in idle time until it ends, then hands `done` its result; the return cancels it. */
function drive<T>(g: Generator<void, T>, done: (t: T) => void): () => void {
  let cancel = () => {};
  const turn = (left: () => number) => {
    for (;;) {
      const r = g.next();
      if (r.done) return done(r.value);
      if (left() < 1) break;
    }
    cancel = idle(turn);
  };
  cancel = idle(turn);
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
 * done the last ones stay, but not across an opening, which `opened` changes with: another
 * composition may use the same ids. An edit cancels work in progress. Closed, where no new ones
 * come, only tracks of `comp` and `subjects` stay. Picking another subject replays only the solo
 * mixes, not the full one the weights come from.
 */
export function useCourses(
  comp: Composition,
  subjects: readonly Subject[],
  subject: number | null,
  open: boolean,
  opened: number,
  backdrop?: string,
): Map<string, Track> {
  const [weighed, setWeighed] = useState<Sampled<Weighed> | null>(null);
  // The trace, and the backdrop it was asked for with, which its result does not say.
  const [traced, setTraced] = useState<(Sampled<Traced> & { backdrop?: string }) | null>(null);
  useEffect(
    () =>
      open ? drive(weighing(comp, subjects), (run) => setWeighed({ run, subjects })) : undefined,
    [comp, subjects, open],
  );
  useEffect(
    () =>
      open && subject !== null
        ? drive(tracing(comp, subjects, subject, SAMPLES, backdrop), (run) =>
            setTraced({ run, subjects, backdrop }),
          )
        : undefined,
    [comp, subjects, subject, open, backdrop],
  );
  // Weights and channels from two different edits would not line up.
  const lined = useMemo(
    () =>
      weighed !== null &&
      weighed.run.comp === traced?.run.comp &&
      weighed.subjects === traced.subjects
        ? tracksOf(weighed.run, traced.run)
        : null,
    [weighed, traced],
  );
  // A trace of a subject or on a backdrop no longer picked is not what was asked for.
  const ready =
    traced?.run.comp === comp &&
    traced.subjects === subjects &&
    traced.run.subject === subject &&
    traced.backdrop === backdrop;
  // The opening the weights belong to: the latest that showed their composition, since reopening equal
  // content keeps it and replays nothing.
  const scope = useRef({ weighed, opened });
  if (weighed?.run.comp === comp) scope.current = { weighed, opened };
  const scoped = scope.current.weighed === weighed && scope.current.opened === opened;
  const weightsOnly = useMemo(
    () =>
      subject === null && scoped && weighed?.subjects === subjects
        ? tracksOf(weighed.run, null)
        : NONE,
    [subject, weighed, subjects, scoped],
  );
  const fresh = ready ? lined : null;
  const last = useRef({ opened, tracks: NONE, comp, subjects });
  if (fresh !== null) last.current = { opened, tracks: fresh, comp, subjects };
  else if (last.current.opened !== opened) last.current = { opened, tracks: NONE, comp, subjects };
  if (subject === null) {
    const tracks = open || weighed?.run.comp === comp ? weightsOnly : NONE;
    last.current = { opened, tracks, comp, subjects };
    return tracks;
  }
  const kept = last.current;
  return open || (kept.comp === comp && kept.subjects === subjects) ? kept.tracks : NONE;
}
