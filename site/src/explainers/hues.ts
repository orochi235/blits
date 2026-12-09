import { logoHues } from '@brand/hues.js';
import { oklab, type Transport } from '@msb235/blits';

/** The logo's hue schedule, defined once in the brand folder, where the playground reads it too. */
export const { GREEN, TURNS, SHADE, CYCLE, hueAt } = logoHues();

/** The brand green turned by `deg`, in OKLab at full coverage, as `oklab` gives a color. */
export function turned(deg: number): number[] {
  const [L = 0, a = 0, b = 0] = oklab(GREEN);
  const r = (deg * Math.PI) / 180;
  return [L, a * Math.cos(r) - b * Math.sin(r), a * Math.sin(r) + b * Math.cos(r), 1];
}

const zero = () => 0;
let logo: () => number = zero;
type LogoClock = { transport: Transport; elapsed: () => number };
let clock: LogoClock | undefined;
const listeners = new Set<(clock: LogoClock | undefined) => void>();

/** How far into a pass of its hues the logo is, ms: where another mix starts, to play in step. */
export const logoAt = (): number => logo();

/** Called by the logo with how it reads its place in the pass. */
export function followLogo(at: () => number): () => void {
  logo = at;
  return () => {
    if (logo === at) logo = zero;
  };
}

/** Connects the Home explainer and the logo to the same clock for the player's lifetime. */
export function shareLogoClock(transport: Transport, elapsed: () => number): () => void {
  const attached = { transport, elapsed };
  clock = attached;
  for (const listener of listeners) listener(clock);
  return () => {
    if (clock !== attached) return;
    clock = undefined;
    for (const listener of listeners) listener(clock);
  };
}

/** Lets the logo follow the currently mounted Home player's transport. */
export function watchLogoClock(change: (clock: LogoClock | undefined) => void): () => void {
  change(clock);
  listeners.add(change);
  return () => listeners.delete(change);
}
