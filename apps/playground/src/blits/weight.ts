/** A weight as the playground draws it: one that is not a finite number draws as 0. */
export const drawnWeight = (w: number): number => (Number.isFinite(w) ? w : 0);
