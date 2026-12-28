/** The newest time a sample records, even after a seek invalidates its probe. */
export function sampledAt(stepped: number, probed: number): number {
  return Number.isNaN(probed) ? stepped : probed;
}
