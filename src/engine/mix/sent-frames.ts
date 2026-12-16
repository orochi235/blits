/**
 * The frame each undrained event was sent in, as runs: the index a run starts at, then its frame.
 * A frame's events nearly all share one, so a long seek back keeps a few numbers, not one an event.
 */
export function noteSent(runs: number[], index: number, frame: number): void {
  if (runs.length === 0 || runs[runs.length - 1] !== frame) runs.push(index, frame);
}

/** Keeps the events of `sent`, and their frames in `runs`, that `keep` answers true for, in place. */
export function sift<E>(
  sent: E[],
  runs: number[],
  keep: (event: E, frame: number) => boolean,
): void {
  const was = runs.slice();
  runs.length = 0;
  let kept = 0;
  for (let at = 0; at < was.length; at += 2) {
    const frame = was[at + 1] as number;
    const end = was[at + 2] ?? sent.length;
    for (let i = was[at] as number; i < end; i++) {
      const event = sent[i] as E;
      if (!keep(event, frame)) continue;
      noteSent(runs, kept, frame);
      sent[kept++] = event;
    }
  }
  sent.length = kept;
}
