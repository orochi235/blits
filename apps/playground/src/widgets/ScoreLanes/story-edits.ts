export const playheadIn = (time: number, duration: number): number =>
  Math.max(0, Math.min(time, duration));
