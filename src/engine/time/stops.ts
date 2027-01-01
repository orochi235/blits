/** The hold in force immediately before a stop changed. Null represents an open stop. */
export interface StopChange {
  readonly at: number;
  readonly stop: number | null;
}

/** Invalidates a cached horizon even when a stop on an ancestor changes within the frame. */
export let stopRevision = 0;

export function stopChanged(): void {
  stopRevision++;
}
