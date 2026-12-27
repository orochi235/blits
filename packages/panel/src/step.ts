const STEP_MS = 1000 / 60;

/** What the step button moves a held clock: one grid interval on a grid, else one 60 Hz frame. */
export function stepOf({ grid = 0 }: { grid?: number }): number {
  return grid > 0 ? grid : STEP_MS;
}
