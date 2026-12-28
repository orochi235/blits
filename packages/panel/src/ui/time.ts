const two = (n: number) => String(n).padStart(2, '0');

/** A clock reading in ms as `12.34s`, `1:05.20`, or `2:03:07.50`; `—` for one that isn't finite. */
export function clockText(ms: number): string {
  if (!Number.isFinite(ms)) return '—';
  const sign = ms < 0 ? '-' : '';
  const cs = Math.floor(Math.abs(ms) / 10);
  const secs = (cs % 6000) / 100;
  const mins = Math.floor(cs / 6000) % 60;
  const hours = Math.floor(cs / 360000);
  if (hours === 0 && mins === 0) return `${sign}${secs.toFixed(2)}s`;
  const s = secs.toFixed(2).padStart(5, '0');
  return hours === 0 ? `${sign}${mins}:${s}` : `${sign}${hours}:${two(mins)}:${s}`;
}

/** `n` to at most `decimals` places, or to two digits where that keeps more, so one above 0 never reads as 0. */
const rounded = (n: number, decimals: number) =>
  String(Number(n < 10 ** (1 - decimals) ? n.toPrecision(2) : n.toFixed(decimals)));

/** A rate per second with no trailing zeros: to two decimals, or two digits under 0.1. */
const perSecond = (ms: number) => rounded(1000 / ms, 2);

/** A grid as the mix list names it: `grid 83 ms · 12/s`; empty for none. */
export function gridText(ms: number | undefined): string {
  return ms === undefined || !(ms > 0) ? '' : `grid ${rounded(ms, 0)} ms · ${perSecond(ms)}/s`;
}

/**
 * A grid as its menu names it: `12/s`, or `no grid`. One its rounded rate would misname is named in
 * ms, `41.67 ms`, so it never reads as another grid.
 */
export function gridOption(ms: number): string {
  if (!(ms > 0)) return 'no grid';
  const rate = perSecond(ms);
  return 1000 / Number(rate) === ms ? `${rate}/s` : `${Number(ms.toPrecision(5))} ms`;
}
