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

/**
 * The score's tracks for `comp`, worked out in idle time and only while `open`. Until new ones are
 * done the last ones stay, but not across an opening, which `opened` changes with: another
 * composition may use the same ids. An edit cancels work in progress. Picking another subject
 * replays only the solo mixes, not the full one the weights come from.
 */
export function useCourses(
  comp: Composition,
  subjects: readonly Subject[],
  subject: number,
  open: boolean,
  opened: number,
  backdrop?: string,
): Map<string, Track> {
  const [weighed, setWeighed] = useState<Weighed | null>(null);
  // The trace, and the backdrop it was asked for with, which its result does not say.
  const [traced, setTraced] = useState<{ trace: Traced; backdrop?: string } | null>(null);
  useEffect(
    () => (open ? drive(weighing(comp, subjects), setWeighed) : undefined),
    [comp, subjects, open],
  );
  useEffect(
    () =>
      open
        ? drive(tracing(comp, subjects, subject, SAMPLES, backdrop), (trace) =>
            setTraced({ trace, backdrop }),
          )
        : undefined,
    [comp, subjects, subject, open, backdrop],
  );
  // Weights and channels from two different edits would not line up, and a trace of a subject or on a
  // backdrop no longer picked is not what was asked for.
  const ready =
    weighed?.comp === comp &&
    traced?.trace.comp === comp &&
    traced.trace.subject === subject &&
    traced.backdrop === backdrop;
  const fresh = useMemo(
    () => (ready ? tracksOf(weighed, traced.trace) : null),
    [ready, weighed, traced],
  );
  const last = useRef({ opened, tracks: NONE });
  if (fresh !== null) last.current = { opened, tracks: fresh };
  else if (last.current.opened !== opened) last.current = { opened, tracks: NONE };
  return last.current.tracks;
}
