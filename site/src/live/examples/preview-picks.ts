import type { Transport } from '@msb235/blits';

interface Preview {
  mix: { readonly now: number; voices(): readonly unknown[] };
}

/** Follows the transport's recorded preview without cueing another mix on a rewind. */
export function previewPicks<P extends Preview>(clock: Transport, show: (pick: P) => void) {
  const kept: { at: number; seq: number; pick: P }[] = [];
  let current: P | undefined;
  const display = (pick: P) => {
    current = pick;
    show(pick);
  };
  const follow = (seq = clock.seq) => {
    // Retain the pick that spans the oldest reachable frame, then only changes within history.
    while (kept.length > 1 && (kept[1]?.at ?? Infinity) < clock.horizon) kept.shift();
    const entry = kept.findLast((item) => item.seq <= seq && item.at <= clock.now);
    if (!entry || entry.pick === current) return;
    const { mix } = entry.pick;
    if (mix.now === clock.now && mix.voices().length > 0) display(entry.pick);
  };
  const close = clock.onSeek(({ frame }) => follow(frame));
  return {
    keep(pick: P) {
      const seq = clock.seq;
      const at = Number.isNaN(clock.now) ? Number.NEGATIVE_INFINITY : clock.now;
      while ((kept.at(-1)?.seq ?? Number.NEGATIVE_INFINITY) >= seq) kept.pop();
      kept.push({ at, seq, pick });
      display(pick);
    },
    follow,
    close,
  };
}
